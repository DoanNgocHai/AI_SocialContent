import {
	createCipheriv,
	createDecipheriv,
	createHmac,
	randomBytes,
} from "node:crypto";
import { oauthReadiness } from "../planner/oauth-readiness.js";
export const callbackPath = "/api/v1/oauth/facebook/callback";

export function facebookConfig(env: NodeJS.ProcessEnv = process.env) {
	const {
		OAUTH_FACEBOOK_CLIENT_ID: id,
		OAUTH_FACEBOOK_CLIENT_SECRET: secret,
		OAUTH_FACEBOOK_REDIRECT_URI: redirect,
		OAUTH_FACEBOOK_TOKEN_KEY: key,
	} = env;
	if (
		env.OAUTH_FACEBOOK_ENABLED !== "true" ||
		!id ||
		!/^\d+$/.test(id) ||
		!secret?.trim() ||
		!redirect ||
		!key ||
		!/^([a-f0-9]{64})$/i.test(key)
	)
		return null;
	const url = URL.parse(redirect);
	if (
		url?.protocol !== "https:" ||
		url.username ||
		url.password ||
		redirect !== url.origin + callbackPath
	)
		return null;
	return { id, secret, redirect, key: Buffer.from(key, "hex") };
}
type Config = NonNullable<ReturnType<typeof facebookConfig>>;
export function seal(key: Buffer, context: string, text: string) {
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	cipher.setAAD(Buffer.from(context));
	return Buffer.concat([
		iv,
		cipher.update(text, "utf8"),
		cipher.final(),
		cipher.getAuthTag(),
	]).toString("base64");
}
export function open(key: Buffer, context: string, encoded: string) {
	const bytes = Buffer.from(encoded, "base64");
	const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
	cipher.setAAD(Buffer.from(context));
	cipher.setAuthTag(bytes.subarray(-16));
	return Buffer.concat([
		cipher.update(bytes.subarray(12, -16)),
		cipher.final(),
	]).toString("utf8");
}
export function loginUrl(config: Config, state: string) {
	const url = new URL("https://www.facebook.com/v27.0/dialog/oauth");
	const profile = oauthReadiness().find((p) => p.provider === "facebook");
	if (!profile) throw Error("Missing profile");
	url.search = new URLSearchParams({
		client_id: config.id,
		redirect_uri: config.redirect,
		response_type: "code",
		scope: profile.scopes.join(","),
		state,
	}).toString();
	return url.href;
}
export type Page = { id: string; name: string; token: string };
export async function discover(config: Config, code: string, send = fetch) {
	const signal = AbortSignal.timeout(20000);
	async function graph(
		path: string,
		params: Record<string, string>,
		token?: string,
	) {
		const url = new URL(`https://graph.facebook.com/v27.0/${path}`);
		url.search = new URLSearchParams(params).toString();
		const response = await send(url, {
			signal,
			redirect: "error",
			cache: "no-store",
			headers: token ? { Authorization: `Bearer ${token}` } : {},
		});
		if (!response.ok) throw Error("Meta request failed");
		return response.json();
	}
	async function exchange(params: Record<string, string>) {
		const value = await graph("oauth/access_token", {
			client_id: config.id,
			client_secret: config.secret,
			...params,
		});
		if (typeof value.access_token !== "string" || !value.access_token)
			throw Error("Missing token");
		return value.access_token as string;
	}
	const short = await exchange({ code, redirect_uri: config.redirect });
	const token = await exchange({
		grant_type: "fb_exchange_token",
		fb_exchange_token: short,
	});
	const proof = createHmac("sha256", config.secret).update(token).digest("hex");
	const pages = new Map<string, Page>();
	let after = "";
	let reason = "no_pages";
	for (let i = 0; i < 20; i++) {
		const result = await graph(
			"me/accounts",
			{
				fields: "id,name,access_token,tasks",
				limit: "100",
				appsecret_proof: proof,
				...(after ? { after } : {}),
			},
			token,
		);
		if (!Array.isArray(result.data)) throw Error("Missing accounts");
		for (const page of result.data) {
			if (!Array.isArray(page?.tasks)) {
				reason = "incomplete";
				continue;
			}
			if (
				!page.tasks.includes("CREATE_CONTENT") &&
				!page.tasks.includes("PROFILE_PLUS_CREATE_CONTENT")
			) {
				if (reason === "no_pages") reason = "missing_task";
				continue;
			}
			reason = "incomplete";
			if (
				typeof page.id === "string" &&
				/^\d+$/.test(page.id) &&
				typeof page.name === "string" &&
				page.name.trim() &&
				typeof page.access_token === "string" &&
				page.access_token.trim()
			)
				pages.set(page.id, {
					id: page.id,
					name: page.name,
					token: page.access_token,
				});
		}
		if (!result.paging?.next)
			return {
				pages: [...pages.values()],
				status: pages.size ? "select" : reason,
			};
		after = result.paging.cursors?.after;
		if (typeof after !== "string" || !after) throw Error("Missing cursor");
	}
	throw Error("Too many pages");
}
