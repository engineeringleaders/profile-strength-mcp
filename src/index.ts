#!/usr/bin/env node
// Local stdio bridge to the remote Engineering Profile Strength MCP server.
// For MCP clients that start servers as local processes. Each tool call goes to
// https://mcp.engineeringleaders.io/mcp/profile-strength with the key from the environment.
import { Server } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { callRemote } from "./forward.js";
import { TOOLS } from "./tools.js";

const server = new Server(
	{ name: "io.engineeringleaders/profile-strength", title: "Engineering Profile Strength", version: "0.2.2" },
	{
		capabilities: { tools: {} },
		instructions:
			"Scores the requester's own public engineering profile and returns a plan with the fixes. Call get_balance first, then score_profile (requested_by_subject must be true); buy_credits returns a checkout link.",
	},
);

server.setRequestHandler("tools/list", async () => ({ tools: TOOLS as never }));
server.setRequestHandler("tools/call", async (req) =>
	callRemote(req.params.name, (req.params.arguments ?? {}) as Record<string, unknown>),
);

await server.connect(new StdioServerTransport());
