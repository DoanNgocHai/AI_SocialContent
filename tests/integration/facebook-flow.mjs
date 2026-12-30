import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { FacebookPages, SocialAccounts } from "@ns/contracts";
import { database, passwordHash } from "@ns/database";
import { AppModule } from "../../apps/api/dist/app.module.js";
import {
	discover,
	facebookConfig,
	open,
} from "../../apps/api/dist/modules/facebook/meta.js";

const requireApi = createRequire(
	new URL("../../apps/api/package.json", import.meta.url),
);
const { NestFactory } = requireApi("@nestjs/core");
const { DATABASE_URL, REDIS_URL, APP_BASE_URL } = process.env;
for (const value of [DATABASE_URL, REDIS_URL, APP_BASE_URL])
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(value).hostname));
assert.equal(new URL(DATABASE_URL).pathname, "/ns_video_test");
const db = database();
const id = randomUUID(),
	email = `${id}@example.test`,
	password = randomUUID();
const encryption = randomBytes(32),
	secret = randomUUID(),
	pageToken = randomUUID();
Object.assign(process.env, {
	OAUTH_LINK_ONLY: "true",
	OAUTH_FACEBOOK_ENABLED: "true",
	OAUTH_FACEBOOK_CLIENT_ID: "123",
	OAUTH_FACEBOOK_CLIENT_SECRET: secret,
	OAUTH_FACEBOOK_REDIRECT_URI:
		"https://test.invalid/api/v1/oauth/facebook/callback",
	OAUTH_FACEBOOK_TOKEN_KEY: encryption.toString("hex"),
});
for (const p of ["YOUTUBE", "TIKTOK"]) {
	const prefix = `OAUTH_${p}_`;
	Object.assign(process.env, {
		[`${prefix}ENABLED`]: "true",
		[`${prefix}CLIENT_ID`]: "fixture",
		[`${prefix}CLIENT_SECRET`]: secret,
		[`${prefix}TOKEN_KEY`]: encryption.toString("hex"),
		[`${prefix}REDIRECT_URI`]: `https://localhost:44409/api/v1/integrations/${p.toLowerCase()}/callback`,
	});
}
const send = globalThis.fetch;
const app = await NestFactory.create(AppModule, { logger: false });
const w = { workspaceId: id };
try {
	app.setGlobalPrefix("api/v1");
	await app.listen(0, "127.0.0.1");
	const root = `${await app.getUrl()}/api/v1`;
	const base = `${root}/workspaces/${id}/oauth/facebook`;
	const headers = {
		Origin: APP_BASE_URL,
		"X-NextSocial": "1",
		"Content-Type": "application/json",
	};
	await db.workspace.create({ data: { id, name: "Page test" } });
	await db.user.create({
		data: {
			id,
			email,
			passwordHash: await passwordHash(password),
			memberships: { create: { ...w, role: "OWNER" } },
		},
	});
	const login = await send(`${root}/session`, {
		method: "POST",
		headers,
		body: JSON.stringify({ email, password }),
	});
	assert.equal(login.status, 200);
	headers.Cookie = login.headers.get("set-cookie").split(";")[0];
	const sample = { id: "123", name: "Page", access_token: pageToken };
	for (const [data, status] of [
		[[], "no_pages"],
		[[sample], "incomplete"],
		[[{ ...sample, tasks: ["PROFILE_PLUS_ANALYZE"] }], "missing_task"],
		[
			[{ ...sample, tasks: ["CREATE_CONTENT"], access_token: "" }],
			"incomplete",
		],
		[[{ ...sample, tasks: ["CREATE_CONTENT"] }], "select"],
		[[{ ...sample, tasks: ["PROFILE_PLUS_CREATE_CONTENT"] }], "select"],
	]) {
		const result = await discover(facebookConfig(), "fixture", async (url) =>
			Response.json(
				url.pathname.endsWith("/me/accounts")
					? { data }
					: { access_token: "fake" },
			),
		);
		assert.equal(result.status, status);
		assert.equal(result.pages.length, status === "select" ? 1 : 0);
	}
	let calls = 0;
	globalThis.fetch = async (url, options) => {
		assert.equal(url.origin, "https://graph.facebook.com");
		calls++;
		if (url.pathname.endsWith("/oauth/access_token")) {
			assert.equal(url.searchParams.get("client_secret"), secret);
			if (calls === 1) assert.equal(url.searchParams.get("code"), "fixture");
			else assert.equal(url.searchParams.get("fb_exchange_token"), "short");
			return Response.json({ access_token: calls === 1 ? "short" : "long" });
		}
		assert.equal(options.headers.Authorization, "Bearer long");
		if (!url.searchParams.has("after"))
			return Response.json({
				data: [
					{ id: "111", name: "Hidden", tasks: [], access_token: "excluded" },
				],
				paging: { next: "https://invalid.test", cursors: { after: "next" } },
			});
		return Response.json({
			data: [
				{
					id: "222",
					name: "Page test",
					tasks: ["PROFILE_PLUS_CREATE_CONTENT"],
					access_token: pageToken,
				},
			],
		});
	};
	const post = (route, data = {}) =>
		send(`${base}/${route}`, {
			method: "POST",
			headers,
			body: JSON.stringify(data),
		});
	const start = await post("connect");
	assert.equal(start.status, 200);
	const target = new URL((await start.json()).url);
	assert.equal(target.origin, "https://www.facebook.com");
	assert.ok(!target.href.includes(secret));
	const cookie = start.headers.get("set-cookie").split(";")[0];
	const callback = await send(
		`${root}/oauth/facebook/callback?state=${target.searchParams.get("state")}&code=fixture`,
		{ redirect: "manual", headers: { Cookie: cookie } },
	);
	assert.equal(callback.status, 303);
	assert.equal(
		callback.headers.get("location"),
		`${APP_BASE_URL}/workspaces/${id}/operations?facebook=select`,
	);
	assert.equal(calls, 4);
	const list = async () =>
		FacebookPages.parse(
			await (await send(`${base}/pages`, { headers })).json(),
		);
	const pending = await list();
	assert.deepEqual(pending.available, [{ id: "222", name: "Page test" }]);
	const selection = pending.selection;
	assert.equal((await post("select", { selection, id: "111" })).status, 409);
	const selected = await post("select", { selection, id: "222" });
	assert.equal(selected.status, 200);
	assert.ok(!(await selected.text()).includes(pageToken));
	assert.equal((await post("select", { selection, id: "222" })).status, 409);
	assert.deepEqual((await list()).linked, pending.available);
	assert.equal(await db.channel.count({ where: w }), 1);
	const row = await db.facebookPage.findFirstOrThrow({ where: w });
	assert.ok(!row.credential.includes(pageToken));
	assert.ok(
		open(encryption, JSON.stringify([id, "222"]), row.credential) === pageToken,
	);
	assert.throws(() => open(encryption, "wrong", row.credential));
	console.log(
		"PASS Facebook flow, provider fixture, pagination, selection, encryption, replay",
	);
	for (const provider of ["youtube", "tiktok"]) {
		const google = provider === "youtube";
		const prefix = `${root}/workspaces/${id}/integrations/${provider}`;
		const connect = () =>
			send(`${prefix}/connect`, { method: "POST", headers });
		const start = await connect();
		assert.equal(start.status, 200);
		const target = new URL((await start.json()).url);
		assert.equal(
			target.hostname,
			google ? "accounts.google.com" : "www.tiktok.com",
		);
		assert.equal(
			target.searchParams.get("scope"),
			google
				? "https://www.googleapis.com/auth/youtube.readonly"
				: "user.info.basic",
		);
		const token = randomUUID(),
			refresh = randomUUID();
		globalThis.fetch = async (url, options) => {
			if (options.method === "POST") {
				assert.equal(
					String(url),
					google
						? "https://oauth2.googleapis.com/token"
						: "https://open.tiktokapis.com/v2/oauth/token/",
				);
				assert.equal(options.body.get("code"), "fixture");
				const verifier = options.body.get("code_verifier");
				assert.match(verifier, /^[a-f0-9]{64}$/);
				assert.equal(target.searchParams.has("code_verifier"), false);
				assert.equal(target.searchParams.get("code_challenge_method"), "S256");
				assert.equal(
					target.searchParams.get("code_challenge"),
					createHash("sha256")
						.update(verifier)
						.digest(google ? "base64url" : "hex"),
				);
				return Response.json({
					access_token: token,
					refresh_token: refresh,
					expires_in: 3600,
					scope: target.searchParams.get("scope"),
					open_id: "channel",
				});
			}
			assert.ok(options.headers.Authorization === `Bearer ${token}`);
			assert.equal(
				url.hostname,
				google ? "www.googleapis.com" : "open.tiktokapis.com",
			);
			return Response.json(
				google
					? { items: [{ id: "channel", snippet: { title: "Example" } }] }
					: {
							error: { code: "ok" },
							data: { user: { open_id: "channel", display_name: "Example" } },
						},
			);
		};
		const callbackUrl = `${root}/integrations/${provider}/callback?code=fixture&state=${target.searchParams.get("state")}`;
		const receive = () =>
			send(callbackUrl, {
				redirect: "manual",
				headers: { Cookie: start.headers.get("set-cookie").split(";")[0] },
			});
		const result = await receive();
		assert.equal(result.status, 303);
		assert.ok(result.headers.get("location").endsWith(`?${provider}=select`));
		assert.equal((await receive()).status, 403);
		const list = async () =>
			SocialAccounts.parse(
				await (await send(`${prefix}/accounts`, { headers })).json(),
			);
		const accounts = await list();
		assert.deepEqual(accounts.available, [{ id: "channel", name: "Example" }]);
		const choose = (account) =>
			send(`${prefix}/select`, {
				method: "POST",
				headers,
				body: JSON.stringify({ id: account, selection: accounts.selection }),
			});
		assert.equal((await choose("unknown")).status, 409);
		const attempts = await Promise.all([choose("channel"), choose("channel")]);
		assert.deepEqual(attempts.map((a) => a.status).sort(), [200, 409]);
		assert.deepEqual((await list()).linked, accounts.available);
		const saved = await db.socialAccount.findFirstOrThrow({
			where: { ...w, provider },
		});
		assert.ok(!saved.credential.includes(token));
		const decoded = JSON.parse(
			open(
				encryption,
				JSON.stringify([id, provider, "channel"]),
				saved.credential,
			),
		);
		assert.ok(decoded.access === token && decoded.refresh === refresh);
		console.log(
			"PASS",
			provider,
			"OAuth fixture, replay, concurrent selection, encrypted credentials",
		);
	}
	const webRedirect =
		"https://test.example/api/v1/integrations/tiktok/callback";
	Object.assign(process.env, { OAUTH_TIKTOK_REDIRECT_URI: webRedirect });
	for (const [scenario, expected] of [
		["invalid_client", "oauth_client"],
		["invalid_grant", "oauth_grant"],
		["invalid_request", "oauth_request"],
		["scope", "oauth_scope"],
		["profile", "oauth_profile_auth"],
		["mismatch", "oauth_identity"],
		["web", "select"],
	]) {
		const start = await send(
			`${root}/workspaces/${id}/integrations/tiktok/connect`,
			{ method: "POST", headers },
		);
		assert.equal(start.status, 200);
		const target = new URL((await start.json()).url);
		assert.equal(target.searchParams.has("code_challenge"), false);
		assert.equal(target.searchParams.get("redirect_uri"), webRedirect);
		globalThis.fetch = async (url, options) => {
			assert.equal(new URL(url).origin, "https://open.tiktokapis.com");
			if (options.method === "POST") {
				assert.equal(
					options.headers["Content-Type"],
					"application/x-www-form-urlencoded",
				);
				assert.equal(options.body.get("code"), "fixture+/=");
				assert.equal(options.body.has("code_verifier"), false);
				assert.equal(
					options.body.get("redirect_uri"),
					target.searchParams.get("redirect_uri"),
				);
				if (scenario.startsWith("invalid"))
					return Response.json(
						{ error: scenario, error_description: "private" },
						{ status: 400 },
					);
				return Response.json({
					access_token: "private",
					refresh_token: "private",
					open_id: "channel",
					expires_in: 7200,
					scope: scenario === "scope" ? "" : "user.info.basic",
				});
			}
			if (scenario === "profile")
				return Response.json(
					{ error: { code: "access_token_invalid" } },
					{ status: 401 },
				);
			return Response.json({
				data: {
					user: {
						open_id: scenario === "mismatch" ? "other" : "channel",
						display_name: "Test",
					},
				},
				error: { code: "ok" },
			});
		};
		const response = await send(
			`${root}/integrations/tiktok/callback?code=fixture%2B%2F%3D&state=${target.searchParams.get("state")}`,
			{
				redirect: "manual",
				headers: { Cookie: start.headers.get("set-cookie").split(";")[0] },
			},
		);
		assert.equal(response.status, 303);
		assert.equal(
			response.headers.get("location"),
			`${APP_BASE_URL}/workspaces/${id}/operations?tiktok=${expected}`,
		);
	}
	console.log(
		"PASS TikTok Web exchange, encoded code, scope, profile, identity and safe errors",
	);
	const api = `${root}/workspaces/${id}`;
	const channels = async (suffix = "") => {
		const response = await send(`${api}/planner${suffix}`, { headers });
		assert.equal(response.status, 200);
		const value = await response.json();
		assert.ok(!JSON.stringify(value).includes("credential"));
		return value.channels;
	};
	const mutate = (row, action = "sync", workspace = id) =>
		send(`${root}/workspaces/${workspace}/channel-links`, {
			method: "POST",
			headers,
			body: JSON.stringify({
				channelId: row.id,
				version: row.profile.version,
				action,
			}),
		});
	const original = await channels();
	assert.equal(original.length, 3);
	for (const c of original) assert.equal(c.profile.state, "SAVED");
	assert.equal((await mutate(original[0], "sync", randomUUID())).status, 403);
	await db.membership.updateMany({ where: w, data: { role: "ANALYST" } });
	assert.equal((await mutate(original[0], "disconnect")).status, 403);
	await db.membership.updateMany({ where: w, data: { role: "OWNER" } });
	await db.socialAccount.updateMany({
		where: w,
		data: { expiresAt: new Date(0) },
	});
	const get = async (p) =>
		(await channels("/operations")).find((c) => c.platform === p);
	let rotations = 0,
		mode = "valid";
	globalThis.fetch = async (url, options) => {
		if (options.method === "POST") {
			rotations++;
			assert.equal(options.body.get("grant_type"), "refresh_token");
			assert.ok(options.body.get("refresh_token"));
			if (mode === "denied")
				return Response.json({ error: "invalid_grant" }, { status: 400 });
			return Response.json({
				access_token: "rotated",
				refresh_token: "replacement",
				expires_in: 7200,
				open_id: "channel",
			});
		}
		if (mode === "down") return Response.json({}, { status: 503 });
		if (url.hostname === "graph.facebook.com")
			return Response.json({
				id: "222",
				name: "Page mới",
				picture: { data: { url: "https://outside.example/a.png" } },
			});
		assert.equal(options.headers.Authorization, "Bearer rotated");
		return Response.json(
			url.hostname === "www.googleapis.com"
				? {
						items: [
							{
								id: "channel",
								snippet: {
									title: "YT mới",
									thumbnails: {
										default: { url: "https://yt3.ggpht.com/a.png" },
									},
								},
							},
						],
					}
				: {
						error: { code: "ok" },
						data: {
							user: {
								open_id: mode === "mismatch" ? "other" : "channel",
								display_name: "TT mới",
							},
						},
					},
		);
	};
	for (const provider of ["facebook", "youtube", "tiktok"]) {
		const c = await get(provider);
		if (provider !== "facebook") assert.equal(c.profile.state, "EXPIRED");
		const both = await Promise.all([mutate(c), mutate(c)]);
		assert.deepEqual(both.map((x) => x.status).sort(), [200, 409]);
		const changed = (await both.find((x) => x.ok).json()).profile;
		assert.equal(changed.state, "VERIFIED");
		assert.equal(
			changed.avatar,
			provider === "youtube" ? "https://yt3.ggpht.com/a.png" : null,
		);
		assert.notEqual(changed.name, c.name);
		assert.equal((await mutate(c, "disconnect")).status, 409);
		const updated = (await channels()).find((x) => x.id === c.id);
		assert.equal(updated.name, c.name);
		assert.deepEqual(updated.profile, changed);
	}
	assert.equal(rotations, 2);
	mode = "mismatch";
	assert.equal(
		(await (await mutate(await get("tiktok"))).json()).profile.state,
		"RECONNECT",
	);
	mode = "down";
	assert.equal(
		(await (await mutate(await get("facebook"))).json()).profile.state,
		"ERROR",
	);
	await db.socialAccount.updateMany({
		where: w,
		data: { expiresAt: new Date(0) },
	});
	assert.equal(
		(await (await mutate(await get("tiktok"))).json()).profile.state,
		"ERROR",
	);
	const rotated = await db.socialAccount.findFirstOrThrow({
		where: { ...w, provider: "tiktok" },
	});
	assert.equal(
		JSON.parse(
			open(
				encryption,
				JSON.stringify([id, "tiktok", "channel"]),
				rotated.credential,
			),
		).refresh,
		"replacement",
	);
	mode = "denied";
	assert.equal(
		(await (await mutate(await get("youtube"))).json()).profile.state,
		"RECONNECT",
	);
	for (const row of await channels()) {
		assert.equal((await mutate(row, "disconnect")).status, 200);
		assert.equal((await mutate(row, "disconnect")).status, 409);
	}
	assert.ok((await channels()).every((c) => c.profile === null));
	assert.equal(
		await db.auditEvent.count({
			where: { ...w, action: { endsWith: ".disconnect" } },
		}),
		3,
	);
	console.log(
		"PASS link lifecycle, isolation, concurrency, rotation, provider errors and local unlink",
	);
	assert.equal(await db.channel.count({ where: w }), 3);
} finally {
	globalThis.fetch = send;
	await app.close();
	await db.$transaction([
		db.loginSession.deleteMany({ where: { userId: id } }),
		db.channel.deleteMany({ where: w }),
		db.auditEvent.deleteMany({ where: w }),
		db.membership.deleteMany({ where: w }),
		db.workspace.deleteMany({ where: { id } }),
		db.user.deleteMany({ where: { id, email } }),
	]);
	await db.$disconnect();
}
