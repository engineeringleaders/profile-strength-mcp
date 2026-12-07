import { spawn } from "node:child_process";
import { describe, expect, it } from "vitest";
import { authHeaders, callRemote } from "../src/forward.js";
import { REMOTE_URL, TOOLS } from "../src/tools.js";

const ok = (body: string, type = "text/event-stream") =>
	(async () => new Response(body, { status: 200, headers: { "content-type": type } })) as unknown as typeof fetch;

describe("authHeaders", () => {
	it("prefers the API key", () => {
		expect(authHeaders({ PROFILE_STRENGTH_API_KEY: "k", APIFY_TOKEN: "a" })).toEqual({ authorization: "Bearer k" });
	});
	it("falls back to the Apify token", () => {
		expect(authHeaders({ APIFY_TOKEN: "a" })).toEqual({ "x-apify-token": "a" });
	});
	it("sends nothing without either", () => {
		expect(authHeaders({})).toEqual({});
	});
});

describe("callRemote", () => {
	it("sends one tools/call with the header to the remote endpoint", async () => {
		let seen: { url: string; init: RequestInit } | undefined;
		const f = (async (url: string, init: RequestInit) => {
			seen = { url, init };
			return new Response('event: message\ndata: {"jsonrpc":"2.0","id":1,"result":{"content":[{"type":"text","text":"hi"}]}}\n\n');
		}) as unknown as typeof fetch;
		const r = await callRemote("get_balance", {}, { APIFY_TOKEN: "a" }, f);
		expect(r).toEqual({ content: [{ type: "text", text: "hi" }] });
		expect(seen?.url).toBe(REMOTE_URL);
		expect((seen?.init.headers as Record<string, string>)["x-apify-token"]).toBe("a");
		expect(JSON.parse(String(seen?.init.body))).toMatchObject({ method: "tools/call", params: { name: "get_balance" } });
	});
	it("reads a plain JSON answer", async () => {
		const r = await callRemote("get_balance", {}, {}, ok('{"jsonrpc":"2.0","id":1,"result":{"content":[{"type":"text","text":"x"}],"isError":true}}', "application/json"));
		expect(r.isError).toBe(true);
	});
	it("turns a JSON-RPC error into a tool error", async () => {
		const r = await callRemote("nope", {}, {}, ok('data: {"jsonrpc":"2.0","id":1,"error":{"code":-32602,"message":"Unknown tool"}}'));
		expect(r).toEqual({ content: [{ type: "text", text: "Error -32602: Unknown tool" }], isError: true });
	});
	it("turns an HTTP error into a tool error", async () => {
		const f = (async () => new Response("Forbidden", { status: 403 })) as unknown as typeof fetch;
		const r = await callRemote("get_balance", {}, {}, f);
		expect(r.isError).toBe(true);
		expect(r.content[0].text).toContain("HTTP 403");
	});
	it("turns a network failure into a tool error", async () => {
		const f = (async () => {
			throw new Error("offline");
		}) as unknown as typeof fetch;
		const r = await callRemote("get_balance", {}, {}, f);
		expect(r.content[0].text).toContain("offline");
	});
});

describe("stdio server", () => {
	it("answers initialize and tools/list over stdio without a key or network", async () => {
		const child = spawn(process.execPath, ["dist/index.js"], { env: { PATH: process.env.PATH } });
		const lines: unknown[] = [];
		let buf = "";
		child.stdout.on("data", (d) => {
			buf += d;
			let i: number;
			while ((i = buf.indexOf("\n")) >= 0) {
				lines.push(JSON.parse(buf.slice(0, i)));
				buf = buf.slice(i + 1);
			}
		});
		const send = (m: object) => child.stdin.write(JSON.stringify(m) + "\n");
		send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } });
		send({ jsonrpc: "2.0", method: "notifications/initialized" });
		send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
		const deadline = Date.now() + 10_000;
		while (lines.length < 2 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
		child.kill();
		const list = lines.find((l) => (l as { id?: number }).id === 2) as { result: { tools: { name: string }[] } };
		expect(list.result.tools.map((t) => t.name)).toEqual(["score_profile", "get_balance", "buy_credits"]);
	}, 15_000);
});

describe.runIf(process.env.LIVE)("live", () => {
	it("the local tool list matches the remote one", async () => {
		const res = await fetch(REMOTE_URL, {
			method: "POST",
			headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" },
			body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
		});
		const text = await res.text();
		const msg = JSON.parse(text.trimStart().startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:"))!.slice(5));
		const strip = (o: unknown): unknown => JSON.parse(JSON.stringify(o, (k, v) => (k === "$schema" ? undefined : v)));
		expect(strip(msg.result.tools)).toEqual(strip(TOOLS));
	});
	it("a tool call without a key gets the sign-in message", async () => {
		const r = await callRemote("get_balance", {}, {});
		expect(r.isError).toBe(true);
		expect(r.content[0].text).toContain("Authentication required");
	});
});
