# Engineering Profile Strength MCP server

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.engineeringleaders%2Fprofile--strength-black)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.engineeringleaders/profile-strength)
[![Glama connector score](https://glama.ai/mcp/connectors/io.engineeringleaders/profile-strength/badges/score.svg)](https://glama.ai/mcp/connectors/io.engineeringleaders/profile-strength)
[![mcptry](https://mcptry.com/badge/io.engineeringleaders/profile-strength)](https://mcptry.com/servers/io.engineeringleaders/profile-strength)

**How does my developer profile look to a recruiter, or to the AI that screens CVs before a recruiter does?** Ask your AI assistant. This MCP server reads your own public footprint (LinkedIn, GitHub and 41 professional sites), scores it from 0.4 to 1.7 with quoted evidence, and returns the fixes as a plan: today, this week, this month, this quarter.

It's for software engineers and engineering managers checking **their own** profile. Run by [Engineering Leaders Community](https://www.engineeringleaders.io/). Product page: **[Engineering Profile Strength](https://www.engineeringleaders.io/engineering-profile-strength/)**.

![Sample report for Dorota Zelvická, a fictional senior backend engineer: first check 0.72x (Warming up, step 3 of 9), re-check after 30 days 1.02x (On the radar, step 5 of 9)](docs/sample-report.png)

*An example. The person, companies and numbers are invented to show the report format. [Full sample report (PDF)](https://www.engineeringleaders.io/engineering-profile-strength/sample-report.pdf).*

## What's in this repo

This repo is the open connector, MIT licensed: the server card, client setup, examples and a small stdio bridge. The scoring runs on our hosted service and is paid per check. The method is described below, but the engine is not part of this repo.

| | |
|---|---|
| Remote MCP endpoint | `https://mcp.engineeringleaders.io/mcp/profile-strength` (streamable HTTP) |
| REST API | `https://api.engineeringleaders.io/v1/` ([OpenAPI 3.1](https://api.engineeringleaders.io/v1/openapi.json), [reference](https://www.engineeringleaders.io/engineering-profile-strength/api/)) |
| A2A endpoint | `https://api.engineeringleaders.io/a2a/profile-strength` ([agent card](https://api.engineeringleaders.io/a2a/profile-strength/agent-card.json)) |
| Server card | [`/mcp/profile-strength/server-card`](https://mcp.engineeringleaders.io/mcp/profile-strength/server-card), and [`server.json`](server.json) here |
| For AI assistants | [llms.txt](https://api.engineeringleaders.io/llms.txt) |
| Official MCP Registry | `io.engineeringleaders/profile-strength` |
| Tools | `score_profile`, `get_balance`, `buy_credits` |

## Price

- **$0.09 per check**, or **$0.07** with `batch: true` for work that can wait.
- You pay only for a completed result. A refused or failed call costs nothing, and `get_balance` and `buy_credits` cost nothing to call.
- No subscription.

Without an AI assistant, the [€10 report](https://app.engineeringleaders.io/s/profile-strength) is the same check as a web page, and the [Apify Actor](https://apify.com/engineering-leaders/engineering-profile-strength) runs it from the Apify Store. Apify's own price per check moves to the same $0.09 / $0.07 on 16 December 2026.

## Sign in

Send one of two headers. There's no OAuth step.

| Header | Who bills you |
|---|---|
| `Authorization: Bearer <API key>` | Prepaid credits on the key. Create a key in the [ELC app](https://app.engineeringleaders.io/account/keys) (you sign in with your email). A new key starts at $0.00, and `buy_credits` returns a Stripe Checkout link to top it up |
| `x-apify-token: <your Apify token>` | Apify bills your own Apify account per check. The token is in the Apify Console under Settings, API & Integrations |

`tools/list` works without a header. Each tool call without one answers "Authentication required".

## Consent: your own profile only

`score_profile` checks the profile of the person who asked. By setting `requested_by_subject` to `true`, your assistant confirms:

> The person whose profile this is asked for this check, in this session, and will receive the result. This is not a check on a candidate or an employee.

Without it the call is refused and nothing is charged. It's career advice, not a hiring assessment, and it's not for hiring, promotion or pay decisions. [What the check refuses](https://www.engineeringleaders.io/engineering-profile-strength/compliance/).

## Connect your assistant

The server signs you in with a header, so your client has to be able to send one.

### Claude Code

```bash
claude mcp add --transport http engineering-profile-strength \
  https://mcp.engineeringleaders.io/mcp/profile-strength \
  --header "x-apify-token: <YOUR_APIFY_TOKEN>"
```

With an API key, send `--header "Authorization: Bearer <YOUR_API_KEY>"` instead. We ran this against the live endpoint, and `claude mcp list` showed the server as connected.

### Claude Desktop

Settings, Developer, Edit Config. The `mcp-remote` bridge adds the header (it needs Node.js):

```json
{
  "mcpServers": {
    "engineering-profile-strength": {
      "command": "npx",
      "args": [
        "-y", "mcp-remote", "https://mcp.engineeringleaders.io/mcp/profile-strength",
        "--header", "x-apify-token:${APIFY_TOKEN}"
      ],
      "env": { "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>" }
    }
  }
}
```

Or use the [stdio bridge](#stdio-bridge) from this repo.

### Codex (CLI, IDE extension, ChatGPT desktop app)

In `~/.codex/config.toml`, with `APIFY_TOKEN` set in your shell:

```toml
[mcp_servers.engineering-profile-strength]
url = "https://mcp.engineeringleaders.io/mcp/profile-strength"
env_http_headers = { "x-apify-token" = "APIFY_TOKEN" }
```

With an API key, use `bearer_token_env_var = "EPS_API_KEY"` as the last line instead. This follows OpenAI's documented format; we haven't run it in Codex ourselves.

### Cursor

In `~/.cursor/mcp.json`, or `.cursor/mcp.json` in one project:

```json
{
  "mcpServers": {
    "engineering-profile-strength": {
      "url": "https://mcp.engineeringleaders.io/mcp/profile-strength",
      "headers": { "x-apify-token": "<YOUR_APIFY_TOKEN>" }
    }
  }
}
```

Cursor's documented format for a remote server with headers; we haven't run it in Cursor ourselves.

### VS Code

In `.vscode/mcp.json`. VS Code asks for the token once and stores it:

```json
{
  "inputs": [
    { "type": "promptString", "id": "apify-token", "description": "Apify token", "password": true }
  ],
  "servers": {
    "engineering-profile-strength": {
      "type": "http",
      "url": "https://mcp.engineeringleaders.io/mcp/profile-strength",
      "headers": { "x-apify-token": "${input:apify-token}" }
    }
  }
}
```

The format from VS Code's MCP configuration reference; we haven't run it in VS Code ourselves.

### ChatGPT and claude.ai in the browser

Not yet. Both connect with OAuth or with no sign-in, and they can't send the header. Use one of the clients above.

### Any MCP client

```bash
curl -s -X POST https://mcp.engineeringleaders.io/mcp/profile-strength \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "x-apify-token: <YOUR_APIFY_TOKEN>" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Python's built-in `urllib` gets HTTP 403 at the edge. httpx, requests, aiohttp, Node's fetch and curl work.

### Long calls

`score_profile` stays open for about a minute. If your client cuts calls that long, use the [A2A endpoint](https://www.engineeringleaders.io/engineering-profile-strength/a2a/): your agent sends a task, gets its id at once and polls it. Same price, keys, consent rule and result.

## Stdio bridge

For clients that only start local servers. It lists the three tools without a key and sends each tool call to the remote endpoint with your key. Your key goes nowhere else.

```bash
git clone https://github.com/engineeringleaders/profile-strength-mcp
cd profile-strength-mcp && npm ci && npm run build
```

```json
{
  "mcpServers": {
    "engineering-profile-strength": {
      "command": "node",
      "args": ["/path/to/profile-strength-mcp/dist/index.js"],
      "env": { "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>" }
    }
  }
}
```

Set `PROFILE_STRENGTH_API_KEY` for an API key, or `APIFY_TOKEN` for an Apify token; with both set, the API key wins. A [Dockerfile](Dockerfile) builds the same bridge. `npm test` runs the tests; `npm run test:live` also checks that the tool list here still matches the live server.

## Tools

| Tool | What it does | Cost |
|---|---|---|
| `score_profile` | Scores the profile of the person who asked and returns the step, the evidence and the plan. Takes about a minute | $0.09 per check ($0.07 with `batch`) |
| `get_balance` | Returns the credit on your API key | Free |
| `buy_credits` | Returns a Stripe Checkout link for a $10 or $50 credit pack | Free to call |

`score_profile` needs `full_name`, `requested_by_subject: true` and at least one source: `linkedin_url`, `github`, `website_url`, or your own LinkedIn as `linkedin_pdf`, `linkedin_text` or `linkedin_json`. Optional: `role` (`engineer`, `engineering_manager` or `graduate`; a graduate is scored on its own scale), `country` (two letters, for local search results), `aim` (a target role or up to two job-ad links; the plan then serves it), `batch`, `member_code`. [The docs](https://www.engineeringleaders.io/engineering-profile-strength/docs/) describe each field.

Try it in your assistant:

```text
Score my engineering profile. I'm Jane Example, my LinkedIn is https://www.linkedin.com/in/janeexample/ and my GitHub is janeexample. It's my own profile.
```

## REST API

The same check without an MCP client: a REST API with a live endpoint, background tasks (`task-post`, `tasks-ready`, `task-get`), signed postbacks and a free sandbox that returns a fictional sample. Same keys and prices as MCP. The [API reference](https://www.engineeringleaders.io/engineering-profile-strength/api/) has each endpoint with code in curl, Python, Node.js and PHP, and the [OpenAPI 3.1 document](https://api.engineeringleaders.io/v1/openapi.json) works with code generators, Postman and ChatGPT Actions.

```bash
# free: the sandbox returns the fictional sample result at cost 0
curl -X POST "https://api.engineeringleaders.io/v1/sandbox/profile-strength/live" \
  -H "Authorization: Bearer $ELC_API_KEY" \
  -H "Content-Type: application/json" \
  -d '[{"full_name": "Jane Example", "requested_by_subject": true, "github": "janeexample"}]'
```

Drop `/sandbox` from the URL to run a real check ($0.09). Each answer has the same envelope: `status_code` (20000 = ok), `status_message`, `cost` and `tasks[]` with the result.

## Examples

All examples use Dorota Zelvická, a fictional engineer. Nothing in them comes from a real person's report.

- [`score_profile` request](examples/score_profile.request.json)
- [`score_profile` result, trimmed](examples/score_profile.result.trimmed.json)
- [Refused without consent](examples/score_profile.no-consent.response.json) (nothing charged)
- [`get_balance` with no header](examples/get_balance.no-key.response.json) and [with an Apify token](examples/get_balance.apify-token.response.json)
- [What the Apify Actor returns on an empty form](examples/apify-actor.empty-input.demo-item.json)

A result holds `multiplier` (0.4 to 1.7, where 1.0 is a typical 2026 profile), `step` and `step_name` (one of nine), `role`, `on_edge` and `step_range` (when the score sits close to a step boundary), `areas[]` (level, quoted evidence with links and dates, one fix), `plan` (today, week, month, quarter), `facts_that_disagree[]`, `could_not_see[]`, `sources_checked[]`, `ownership` and `label`.

## How the check works

One run takes about a minute and has four parts.

1. **Footprint.** It reads public pages only: your LinkedIn profile, GitHub, 41 professional sites such as npm, Stack Overflow and ORCID, search results for your name in your country, your own website, and your talks, writing, papers and patents. No logins, follows or messages.
2. **Verify.** A page found by your name counts only when two signals tie it to you. A quote that can't be found at its source is dropped.
3. **Score.** Each area gets a level from 0 to 2, and a level above 0 needs at least one checked quote. Engineers are read on 10 areas and engineering managers on 11. A fixed script turns the levels into one number from 0.4 to 1.7 and one of nine steps, from Hidden gem to Magnet. It measures how visible your proof is, not skill or pay.
4. **Plan.** Each area below the top level gets one fix, and the fixes are sorted into today, this week, this month and this quarter.

More on the [how it works page](https://www.engineeringleaders.io/engineering-profile-strength/how-it-works/).

## Links

- [Engineering Profile Strength](https://www.engineeringleaders.io/engineering-profile-strength/): product page
- [Use with AI (MCP)](https://www.engineeringleaders.io/engineering-profile-strength/mcp/) · [A2A](https://www.engineeringleaders.io/engineering-profile-strength/a2a/) · [REST API](https://www.engineeringleaders.io/engineering-profile-strength/api/) · [Docs](https://www.engineeringleaders.io/engineering-profile-strength/docs/) · [Pricing](https://www.engineeringleaders.io/engineering-profile-strength/pricing/)
- [€10 report on the web](https://app.engineeringleaders.io/s/profile-strength) · [Apify Store](https://apify.com/engineering-leaders/engineering-profile-strength) · [Sample report (PDF)](https://www.engineeringleaders.io/engineering-profile-strength/sample-report.pdf)

For a question or a bug, [open an issue](https://github.com/engineeringleaders/profile-strength-mcp/issues). If the server helps you, a star helps others find it.

MIT © Engineering Leaders Community s.r.o.
