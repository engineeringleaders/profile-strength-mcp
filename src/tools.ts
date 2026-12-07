// The three tools as the remote server lists them (tools/list on
// https://mcp.engineeringleaders.io/mcp/profile-strength, 2026-12-07).
// Listing them here lets a client see the tools before any key is set.
// `npm run test:live` checks that this copy still matches the live list.

export const REMOTE_URL = "https://mcp.engineeringleaders.io/mcp/profile-strength";

export const TOOLS = [
	{
		name: "score_profile",
		title: "Score an engineering profile",
		description:
			"Scores how a developer or engineering manager looks to recruiters and AI screening from public evidence, and returns the fixes as a plan. Only for the requester's own profile (requested_by_subject must be true). $0.09 per successful score ($0.07 with batch=true), charged only after success. Career advice, not a hiring assessment.",
		inputSchema: {
			type: "object",
			properties: {
				full_name: { type: "string", minLength: 1, description: "Full name as on LinkedIn" },
				requested_by_subject: {
					type: "boolean",
					description:
						"REQUIRED, must be true: the person whose profile this is asked for this check and will receive the result. Never a candidate or an employee.",
				},
				role: { type: "string", enum: ["engineer", "engineering_manager", "graduate"], description: "Default engineer. graduate = final-year student or fresh graduate, scored on its own scale" },
				country: {
					type: "string",
					minLength: 2,
					maxLength: 2,
					description: "ISO 3166 alpha-2, drives local Google results and language",
				},
				github: { type: "string", description: "GitHub handle or URL" },
				website_url: { type: "string", description: "Personal site, blog or CV page" },
				linkedin_url: { type: "string", description: "The person's own public LinkedIn profile URL" },
				linkedin_pdf: { type: "string", description: "File URL or key-value-store key of the person's own LinkedIn PDF" },
				linkedin_text: { type: "string", description: "Pasted LinkedIn profile text" },
				linkedin_json: {
					type: "object",
					propertyNames: { type: "string" },
					additionalProperties: {},
					description: "Output of a LinkedIn scraper Actor",
				},
				aim: { type: "string", description: "Target role, or up to 2 job-ad URLs" },
				batch: { type: "boolean", description: "true = the cheaper batch event ($0.07 instead of $0.09)" },
				member_code: { type: "string", description: "ELC member code (passed through to the Actor)" },
			},
			required: ["full_name"],
		},
		annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
	},
	{
		name: "get_balance",
		title: "Get credit balance",
		description: "Returns the prepaid credit balance of the API key used for this call.",
		inputSchema: { type: "object", properties: {} },
		annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
	},
	{
		name: "buy_credits",
		title: "Buy credits",
		description:
			"Returns a Stripe Checkout URL to top up credits by $10 or $50. Open the URL to pay; credits arrive after payment.",
		inputSchema: {
			type: "object",
			properties: { pack: { type: "string", enum: ["10", "50"], description: "Top-up size in USD" } },
			required: ["pack"],
		},
		annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
	},
] as const;
