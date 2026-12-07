# Installing the Engineering Profile Strength MCP server

For AI agents setting this server up for a user.

## 1. Ask the user for a key

The server needs one of these. Ask which one the user has. Do not invent a key.

- An Apify token (Apify Console, Settings, API & Integrations). Apify then bills the user's Apify account per check.
- An API key from https://app.engineeringleaders.io/account/keys. A new key starts at $0.00. Once connected, the `buy_credits` tool returns a checkout link to top it up.

A check costs $0.09, or $0.07 with `batch: true`. A refused or failed call costs nothing.

## 2. Add the server

Preferred: the remote server, if the client supports streamable HTTP with headers.

```json
{
  "mcpServers": {
    "engineering-profile-strength": {
      "type": "streamableHttp",
      "url": "https://mcp.engineeringleaders.io/mcp/profile-strength",
      "headers": { "x-apify-token": "<USER_APIFY_TOKEN>" }
    }
  }
}
```

With an API key, use `"headers": { "Authorization": "Bearer <USER_API_KEY>" }` instead.

If the client runs only local (stdio) servers, build the bridge from this repo:

```bash
git clone https://github.com/engineeringleaders/profile-strength-mcp
cd profile-strength-mcp && npm ci && npm run build
```

```json
{
  "mcpServers": {
    "engineering-profile-strength": {
      "command": "node",
      "args": ["<ABSOLUTE_PATH>/profile-strength-mcp/dist/index.js"],
      "env": { "APIFY_TOKEN": "<USER_APIFY_TOKEN>" }
    }
  }
}
```

Use `PROFILE_STRENGTH_API_KEY` in `env` for an API key.

## 3. Check it

Call `get_balance`. With an Apify token it answers that Apify bills the user. With an API key it shows the credit.

## Consent

`score_profile` is only for the user's own profile. Set `requested_by_subject: true` only when the person whose profile it is asked for the check in this session and will receive the result. It is not for checking a candidate, an employee or anyone else.
