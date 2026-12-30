const store = chrome.storage.session;
const key = (id) => `job-${id}`;
const drop = (id) => store.remove(key(id));
chrome.tabs.onRemoved.addListener(async (id) => {
	const all = await store.get(null);
	const active = all[key(id)];
	if (active && !active.idle)
		await chrome.tabs
			.sendMessage(active.studio, { type: "cancelled", id: active.id })
			.catch(() => {});
	await store.remove(
		Object.keys(all).filter((k) => k === key(id) || all[k].studio === id),
	);
});
async function badge(tabId, text, title) {
	await chrome.action.setBadgeText({ tabId, text });
	await chrome.action.setTitle({ tabId, title });
}
async function restore(tabId) {
	try {
		if (await chrome.tabs.sendMessage(tabId, { type: "show" }, { frameId: 0 }))
			return true;
	} catch {}
	try {
		const tab = await chrome.tabs.get(tabId);
		if (tab.url && new URL(tab.url).origin === "https://flow.google.com") {
			const [result] = await chrome.scripting.executeScript({
				target: { tabId },
				files: ["flow.js"],
			});
			if (result?.result === true) return true;
		}
	} catch {}
	await badge(
		tabId,
		"!",
		"Cho phép NextSocial chạy trên flow.google.com rồi tải lại tab Flow.",
	);
	return false;
}
chrome.action.onClicked.addListener(async (tab) => {
	const job = (await store.get(key(tab.id)))[key(tab.id)];
	if (!job || job.idle || Date.now() >= job.until) {
		await badge(
			tab.id,
			"?",
			"Tab chưa có cảnh hoặc đã hết hạn. Gửi cảnh từ Video Studio.",
		);
		return;
	}
	await restore(tab.id);
});
async function dispatch(m, sender) {
	const tab = sender.tab?.id;
	if (!tab || sender.frameId !== 0) return;
	const url = new URL(sender.url);
	if (url.origin === "https://localhost:44409" && m.type === "recover") {
		for (const [name, active] of Object.entries(await store.get(null))) {
			if (
				active.studio === tab &&
				active.id === m.id &&
				Date.now() < active.until
			)
				return restore(Number(name.slice(4)));
		}
		return false;
	}
	if (url.origin === "https://localhost:44409" && m.type === "cancel") {
		for (const [name, active] of Object.entries(await store.get(null))) {
			if (active?.studio !== tab || active.id !== m.id) continue;
			await store.remove(name);
			await chrome.tabs
				.sendMessage(Number(name.slice(4)), { type: "stop", id: m.id })
				.catch(() => {});
		}
		return;
	}
	if (
		url.origin === "https://localhost:44409" &&
		// Chrome may retain the initial /workspaces sender URL after pushState.
		// The content script checks the live Studio pathname.
		m.type === "start"
	) {
		if (
			!/^[0-9a-f-]{36}$/.test(m.id) ||
			!Number.isInteger(m.slot) ||
			m.slot < 0 ||
			m.slot > 5 ||
			typeof m.prompt !== "string" ||
			!m.prompt.trim() ||
			m.prompt.length > (m.kind === "image" ? 1600 : 600) ||
			(m.kind === "image"
				? m.image !== undefined
				: typeof m.image !== "string" ||
					m.image.length > 320000 ||
					!m.image.startsWith("/9j/"))
		)
			return;
		const credits =
			m.kind === "image" &&
			m.autoImages === true &&
			m.credits === true &&
			/^[0-9a-f-]{36}$/.test(m.batch);
		// A completed paid scene leaves only its tab association for this batch.
		const idle =
			credits &&
			Object.entries(await store.get(null)).find(
				([, entry]) =>
					entry.idle &&
					entry.studio === tab &&
					entry.batch === m.batch &&
					Date.now() < entry.until,
			);
		const prior =
			idle &&
			(await chrome.tabs.get(Number(idle[0].slice(4))).catch(() => null));
		if (
			idle &&
			(!prior?.url || new URL(prior.url).origin !== "https://flow.google.com")
		)
			return;
		const next = prior || (await chrome.tabs.create({ url: "about:blank" }));
		try {
			await store.set({
				[key(next.id)]: {
					studio: tab,
					credits,
					batch: credits ? m.batch : undefined,
					id: m.id,
					slot: m.slot,
					prompt: m.prompt,
					kind: m.kind === "image" ? "image" : "video",
					image: m.image,
					autoImages: m.kind === "image" && m.autoImages === true,
					until: Date.now() + 3600000,
				},
			});
			await badge(next.id, "…", "Đang kết nối cảnh với Flow");
			if (prior) {
				await chrome.tabs.update(next.id, { active: true });
				await restore(next.id);
			} else
				await chrome.tabs.update(next.id, { url: "https://flow.google.com/" });
			return { ok: true };
		} catch {
			await drop(next.id);
			if (!prior) await chrome.tabs.remove(next.id);
			return;
		}
	}
	if (url.origin !== "https://flow.google.com") return;
	const job = (await store.get(key(tab)))[key(tab)];
	if (!job || job.idle) return;
	if (Date.now() >= job.until || m.type === "cancel") {
		await chrome.tabs
			.sendMessage(job.studio, { type: "cancelled", id: job.id })
			.catch(() => {});
		await drop(tab);
		return;
	}
	if (m.type === "get") return job;
	if (
		m.type === "claim-image" &&
		job.kind === "image" &&
		job.autoImages &&
		m.id === job.id &&
		!job.imageAttempted
	) {
		const live = await chrome.tabs.sendMessage(job.studio, {
			type: "live",
			id: job.id,
		});
		const current = (await store.get(key(tab)))[key(tab)];
		if (!live || current?.id !== job.id || current.imageAttempted) return;
		await store.set({ [key(tab)]: { ...current, imageAttempted: true } });
		return true;
	}
	if (
		m.type === "claim-frame" &&
		job.kind === "video" &&
		job.id === m.id &&
		!job.frameAttempted
	) {
		await store.set({ [key(tab)]: { ...job, frameAttempted: true } });
		return true;
	}
	if (
		m.type === "step" &&
		job.credits &&
		m.id === job.id &&
		typeof m.text === "string" &&
		m.text.length < 200
	) {
		return chrome.tabs.sendMessage(job.studio, {
			type: "step",
			id: job.id,
			text: m.text,
			slot: job.slot,
		});
	}
	if (m.type === "panel-ready" && m.id === job.id) {
		await badge(tab, "OK", `Hiện lại bảng NextSocial · Cảnh ${job.slot + 1}`);
		await chrome.tabs.sendMessage(job.studio, {
			type: "panel-ready",
			kind: job.kind,
			id: job.id,
		});
		return { ok: true };
	}
	if (
		m.type !== (job.kind === "image" ? "picture" : "clip") ||
		job.id !== m.id ||
		typeof m.data !== "string" ||
		m.data.length > 20971520
	)
		return;
	const ok = await chrome.tabs.sendMessage(job.studio, {
		type: m.type,
		id: job.id,
		data: m.data,
	});
	if (ok) {
		if (job.credits) {
			await store.set({
				[key(tab)]: {
					idle: true,
					studio: job.studio,
					batch: job.batch,
					until: Date.now() + 1800000,
				},
			});
			await badge(tab, "", "NextSocial · Ảnh đã về Studio");
		} else await drop(tab);
		await chrome.tabs.update(job.studio, { active: true });
		return { ok: true };
	}
}
// Serialize mutations so a duplicate claim cannot race a cancellation or return.
let chain = Promise.resolve();
chrome.runtime.onMessage.addListener((message, sender, respond) => {
	const action = () => dispatch(message, sender);
	const result = message.type === "get" ? action() : chain.then(action);
	if (message.type !== "get") chain = result.catch(() => {});
	result.then((value) => respond(value ?? null)).catch(() => respond(null));
	return true;
});
