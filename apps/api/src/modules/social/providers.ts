import { createHash } from "node:crypto";
import { oauthReadiness } from "../planner/oauth-readiness.js";

export type Provider = "youtube" | "tiktok";
export const path = (provider: Provider) =>
	`/api/v1/integrations/${provider}/callback`;
export function config(provider: Provider) {
	const prefix = `OAUTH_${provider.toUpperCase()}_`;
	const get = (field: string) => process.env[prefix + field]?.trim();
	const id = get("CLIENT_ID"),
		secret = get("CLIENT_SECRET"),
		redirect = get("REDIRECT_URI"),
		key = get("TOKEN_KEY");
	const profile = oauthReadiness().find((p) => p.provider === provider);
	if (
		get("ENABLED") !== "true" ||
		!id ||
		!secret ||
		!redirect ||
		!key ||
		!/^[a-f0-9]{64}$/i.test(key) ||
		profile?.redirect !== "VALID"
	)
		return null;
	const uri = new URL(redirect);
	if (redirect !== uri.origin + path(provider)) return null;
	return {
		provider,
		id,
		secret,
		redirect,
		key: Buffer.from(key, "hex"),
		scopes: profile.scopes,
		pkce:
			provider === "youtube" ||
			["localhost", "127.0.0.1"].includes(uri.hostname),
	};
}
type Config = NonNullable<ReturnType<typeof config>>;
export function authorize(c: Config, state: string, verifier: string) {
	const google = c.provider === "youtube";
	const url = new URL(
		google
			? "https://accounts.google.com/o/oauth2/v2/auth"
			: "https://www.tiktok.com/v2/auth/authorize/",
	);
	const params = new URLSearchParams({
		state,
		response_type: "code",
		redirect_uri: c.redirect,
		scope: c.scopes.join(google ? " " : ","),
	});
	if (google) {
		params.set("client_id", c.id);
		params.set("access_type", "offline");
		params.set("prompt", "consent");
	} else params.set("client_key", c.id);
	if (c.pkce) {
		params.set("code_challenge_method", "S256");
		params.set(
			"code_challenge",
			createHash("sha256")
				.update(verifier)
				.digest(google ? "base64url" : "hex"),
		);
	}
	url.search = params.toString();
	return url.href;
}
export class GrantError extends Error {
	constructor(
		readonly reason:
			| "client"
			| "grant"
			| "request"
			| "scope"
			| "network"
			| "token"
			| "profile"
			| "identity"
			| "limit"
			| "profile_auth",
	) {
		super(reason);
	}
}

async function providerRequest(url: URL | string, options: RequestInit) {
	try {
		return await fetch(url, options);
	} catch {
		throw new GrantError("network");
	}
}

export type Account = { id: string; name: string };
export async function exchange(c: Config, code: string, verifier: string) {
	const google = c.provider === "youtube";
	const signal = AbortSignal.timeout(20000);
	const body = new URLSearchParams({
		grant_type: "authorization_code",
		client_secret: c.secret,
		redirect_uri: c.redirect,
		code,
	});
	body.set(google ? "client_id" : "client_key", c.id);
	if (c.pkce) body.set("code_verifier", verifier);
	const response = await providerRequest(
		google
			? "https://oauth2.googleapis.com/token"
			: "https://open.tiktokapis.com/v2/oauth/token/",
		{
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body,
			signal,
			redirect: "error",
		},
	);
	const token = await response.json().catch(() => null);
	if (response.status === 429) throw new GrantError("limit");
	if (!response.ok || !token || token.error) {
		switch (token?.error) {
			case "invalid_client":
			case "unauthorized_client":
				throw new GrantError("client");
			case "invalid_grant":
				throw new GrantError("grant");
			case "invalid_request":
				throw new GrantError("request");
			case "invalid_scope":
				throw new GrantError("scope");
			default:
				throw new GrantError("token");
		}
	}
	const scopes = String(token.scope).split(/[ ,]+/);
	if (!c.scopes.every((s) => scopes.includes(s))) throw new GrantError("scope");
	if (
		typeof token.access_token !== "string" ||
		!token.access_token ||
		typeof token.refresh_token !== "string" ||
		!token.refresh_token ||
		!Number.isSafeInteger(token.expires_in) ||
		token.expires_in <= 0
	)
		throw new GrantError("token");
	const expiresAt = Date.now() + token.expires_in * 1000;
	const accounts: Account[] = [];
	async function read(url: URL) {
		const result = await providerRequest(url, {
			headers: { Authorization: `Bearer ${token.access_token}` },
			signal,
			redirect: "error",
		});
		const data = await result.json().catch(() => null);
		if (result.status === 429) throw new GrantError("limit");
		if (data?.error?.code === "scope_not_authorized")
			throw new GrantError("scope");
		if ([401, 403].includes(result.status))
			throw new GrantError("profile_auth");
		if (!result.ok || !data) throw new GrantError("profile");
		return data;
	}
	if (google) {
		const url = new URL(
			"https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&maxResults=50",
		);
		for (let i = 0; i < 20; i++) {
			const page = await read(url);
			for (const item of page.items ?? [])
				accounts.push({ id: item.id, name: item.snippet.title });
			if (!page.nextPageToken) break;
			if (i === 19) throw Error("Too many channels");
			url.searchParams.set("pageToken", page.nextPageToken);
		}
	} else {
		const result = await read(
			new URL(
				"https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name",
			),
		);
		const user = result.data?.user;
		if (result.error?.code !== "ok" || !user?.display_name)
			throw new GrantError("profile");
		if (!token.open_id || user.open_id !== token.open_id)
			throw new GrantError("identity");
		accounts.push({ id: user.open_id, name: user.display_name });
	}
	return {
		accounts,
		expiresAt,
		credential: {
			access: token.access_token,
			refresh: token.refresh_token,
			scopes,
		},
	};
}
