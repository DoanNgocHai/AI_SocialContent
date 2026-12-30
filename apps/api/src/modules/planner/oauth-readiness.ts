import type { OAuthReadiness } from "@ns/contracts";

const profiles = [
	{
		provider: "facebook",
		prefix: "OAUTH_FACEBOOK",
		scopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
	},
	{
		provider: "youtube",
		prefix: "OAUTH_YOUTUBE",
		scopes: [
			"https://www.googleapis.com/auth/youtube.readonly",
			"https://www.googleapis.com/auth/youtube.upload",
		],
	},
	{
		provider: "tiktok",
		prefix: "OAUTH_TIKTOK",
		scopes: ["user.info.basic", "video.publish"],
	},
] as const;

function validRedirect(value: string, loopbackAllowed: boolean) {
	const url = URL.parse(value);
	if (!url || url.username || url.password || url.search || url.hash)
		return false;
	if (url.protocol === "https:") return true;
	return (
		loopbackAllowed &&
		url.protocol === "http:" &&
		["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
	);
}

export function oauthReadiness(
	env: NodeJS.ProcessEnv = process.env,
): OAuthReadiness[] {
	return profiles.map(({ provider, prefix, scopes }) => {
		const redirect = env[`${prefix}_REDIRECT_URI`]?.trim();
		return {
			provider,
			scopes:
				env.OAUTH_LINK_ONLY === "true" && provider !== "facebook"
					? scopes.slice(0, 1)
					: [...scopes],
			clientIdConfigured: Boolean(env[`${prefix}_CLIENT_ID`]?.trim()),
			clientSecretConfigured: Boolean(env[`${prefix}_CLIENT_SECRET`]?.trim()),
			redirect: !redirect
				? "MISSING"
				: validRedirect(redirect, provider === "youtube")
					? "VALID"
					: "INVALID",
		};
	});
}
