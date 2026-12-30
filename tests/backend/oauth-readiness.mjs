import assert from "node:assert/strict";
import { test } from "node:test";
import { oauthReadiness } from "../../apps/api/src/modules/planner/oauth-readiness.ts";

test("OAuth readiness checks callbacks without exposing configuration", () => {
	assert.ok(oauthReadiness({}).every((p) => p.redirect === "MISSING"));
	const env = {
		OAUTH_FACEBOOK_CLIENT_ID: "example-id",
		OAUTH_FACEBOOK_CLIENT_SECRET: "example-secret",
		OAUTH_FACEBOOK_REDIRECT_URI: "https://example.test/cb",
		OAUTH_YOUTUBE_REDIRECT_URI: "http://localhost:4000/cb",
		OAUTH_TIKTOK_REDIRECT_URI: "http://localhost:4000/cb",
	};
	const result = oauthReadiness(env);
	assert.deepEqual(
		result.map((p) => p.redirect),
		["VALID", "VALID", "INVALID"],
	);
	assert.equal(result[0].clientIdConfigured, true);
	assert.equal(result[0].clientSecretConfigured, true);
	for (const value of Object.values(env))
		assert.ok(!JSON.stringify(result).includes(value));
	assert.equal(
		oauthReadiness({
			...env,
			OAUTH_FACEBOOK_REDIRECT_URI: "https://app.test/cb?token=x",
		})[0].redirect,
		"INVALID",
	);
});
