import { REMOTE_URL } from "./tools.js";

export type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };
type Env = Record<string, string | undefined>;

/** The sign-in header from the environment: an API key wins over an Apify token. */
export function authHeaders(env: Env): Record<string, string> {
	if (env.PROFILE_STRENGTH_API_KEY) return { authorization: `Bearer ${env.PROFILE_STRENGTH_API_KEY}` };
	if (env.APIFY_TOKEN) return { "x-apify-token": env.APIFY_TOKEN };
	return {}; // the remote server answers with how to sign in
}

const fail = (text: string): ToolResult => ({ content: [{ type: "text", text }], isError: true });

/** Sends one tools/call to the remote server and returns its result unchanged. */
export async function callRemote(
	name: string,
	args: Record<string, unknown>,
	env: Env = process.env,
	fetchImpl: typeof fetch = fetch,
): Promise<ToolResult> {
	const url = env.PROFILE_STRENGTH_MCP_URL || REMOTE_URL;
	let res: Response;
	try {
		res = await fetchImpl(url, {
			method: "POST",
			headers: {
				"content-type": "application/json",
				accept: "application/json, text/event-stream",
				"mcp-protocol-version": "2025-06-18",
				...authHeaders(env),
			},
			body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
			// score_profile waits for the run (about a minute; the server stops a run at 5 minutes)
			signal: AbortSignal.timeout(330_000),
		});
	} catch (e) {
		return fail(`Could not reach ${url}: ${(e as Error).message}`);
	}
	const body = await res.text();
	if (!res.ok) return fail(`The server answered HTTP ${res.status}: ${body.slice(0, 300)}`);

	// The answer is either plain JSON or a server-sent event stream with one JSON message.
	const json = body.trimStart().startsWith("{")
		? body
		: body
				.split("\n")
				.filter((l) => l.startsWith("data:"))
				.map((l) => l.slice(5).trim())
				.pop();
	try {
		const msg = JSON.parse(json ?? "");
		if (msg.error) return fail(`Error ${msg.error.code}: ${msg.error.message}`);
		return msg.result as ToolResult;
	} catch {
		return fail(`Unreadable answer from the server: ${body.slice(0, 300)}`);
	}
}
