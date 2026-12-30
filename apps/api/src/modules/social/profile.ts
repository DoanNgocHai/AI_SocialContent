import { createHmac } from "node:crypto";
import { facebookConfig } from "../facebook/meta.js";
import { config, type Provider } from "./providers.js";

export type Platform = Provider | "facebook";
export type Credential = { access: string; refresh: string; scopes: string[] };
export class Reconnect extends Error {}
export function settings(p: Platform) {
	return p === "facebook" ? facebookConfig() : config(p);
}

function avatar(value: unknown) {
	if (typeof value !== "string" || value.length > 4096) return null;
	const url = URL.parse(value);
	if (
		url?.protocol !== "https:" ||
		url.username ||
		url.password ||
		url.port ||
		url.searchParams.has("access_token")
	)
		return null;
	return /\.(?:ytimg\.com|ggpht\.com|googleusercontent\.com|tiktokcdn(?:-us|-eu)?\.com|tiktokcdn\.eu|fbcdn\.net|fbsbx\.com)$/i.test(
		url.hostname,
	)
		? url.href
		: null;
}

export async function renew(
	p: Provider,
	id: string,
	previous: Credential,
	signal: AbortSignal,
) {
	const c = config(p);
	if (!c) throw Error();
	const google = p === "youtube";
	const body = new URLSearchParams({
		client_secret: c.secret,
		grant_type: "refresh_token",
		refresh_token: previous.refresh,
	});
	body.set(google ? "client_id" : "client_key", c.id);
	const res = await fetch(
		google
			? "https://oauth2.googleapis.com/token"
			: "https://open.tiktokapis.com/v2/oauth/token/",
		{
			method: "POST",
			body,
			signal,
			redirect: "error",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
		},
	);
	const data = await res.json();
	if (data.error === "invalid_grant" || data.error === "invalid_refresh_token")
		throw new Reconnect();
	if (
		!res.ok ||
		typeof data.access_token !== "string" ||
		!data.access_token ||
		!Number.isSafeInteger(data.expires_in) ||
		data.expires_in < 1
	)
		throw Error();
	if (!google && data.open_id !== id) throw new Reconnect();
	const refresh = data.refresh_token ?? previous.refresh;
	if (typeof refresh !== "string" || !refresh) throw new Reconnect();
	const credential: Credential = {
		access: data.access_token,
		refresh,
		scopes:
			typeof data.scope === "string"
				? data.scope.split(/[ ,]+/)
				: previous.scopes,
	};
	return {
		credential,
		expiresAt: new Date(Date.now() + data.expires_in * 1000),
	};
}

export async function readProfile(
	p: Platform,
	id: string,
	access: string,
	secret: string,
	signal: AbortSignal,
) {
	const page = p === "facebook",
		google = p === "youtube";
	const url = new URL(
		page
			? "https://graph.facebook.com/v27.0/me"
			: google
				? "https://www.googleapis.com/youtube/v3/channels"
				: "https://open.tiktokapis.com/v2/user/info/",
	);
	if (page) {
		url.searchParams.set("fields", "id,name,picture");
		url.searchParams.set(
			"appsecret_proof",
			createHmac("sha256", secret).update(access).digest("hex"),
		);
	} else if (google) {
		url.searchParams.set("mine", "true");
		url.searchParams.set("part", "snippet");
		url.searchParams.set("maxResults", "50");
	} else url.searchParams.set("fields", "open_id,display_name,avatar_url");
	for (let i = 0; i < 20; i++) {
		const res = await fetch(url, {
			signal,
			redirect: "error",
			cache: "no-store",
			headers: { Authorization: `Bearer ${access}` },
		});
		const data = await res.json();
		if (
			res.status === 401 ||
			[190, 10, 200, "access_token_invalid", "scope_not_authorized"].includes(
				data.error?.code,
			) ||
			data.error?.errors?.[0]?.reason === "insufficientPermissions"
		)
			throw new Reconnect();
		if (!res.ok) throw Error();
		const item = page
			? data
			: google
				? data.items?.find((entry: { id: string }) => entry.id === id)
				: data.data?.user;
		if (google && !item && data.nextPageToken) {
			url.searchParams.set("pageToken", data.nextPageToken);
			continue;
		}
		if (!google && !page && data.error?.code !== "ok") throw Error();
		if (!item || (p === "tiktok" ? item.open_id : item.id) !== id)
			throw new Reconnect();
		const name = page
			? item.name
			: google
				? item.snippet?.title
				: item.display_name;
		if (typeof name !== "string" || !name.trim()) throw Error();
		return {
			name: name.trim(),
			avatarUrl: avatar(
				page
					? item.picture?.data?.url
					: google
						? item.snippet?.thumbnails?.default?.url
						: item.avatar_url,
			),
		};
	}
	throw Error();
}
