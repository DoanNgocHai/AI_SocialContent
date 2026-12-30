if (location.origin === "https://localhost:44409") {
	// Native confirmation may stay open beyond Chrome's transient activation.
	let startClick = 0;
	let approved = 0,
		batch = "";
	const consumed = new Set();
	const creditSlots = new Set();
	window.addEventListener(
		"click",
		(event) => {
			const paid = event.target.closest?.("button[data-flow-credits]");
			if (
				event.isTrusted &&
				!pending &&
				paid &&
				/bằng credit Flow$/.test(paid.textContent.trim()) &&
				/^[0-5](,[0-5]){0,5}$/.test(paid.dataset.flowCredits)
			) {
				approved = Date.now();
				batch = "";
				consumed.clear();
				creditSlots.clear();
				for (const slot of paid.dataset.flowCredits.split(","))
					creditSlots.add(Number(slot));
			} else if (
				event.isTrusted &&
				!pending &&
				event.target.closest?.("button[data-flow-approve=true]") &&
				(event.target.closest("button").textContent.includes("0 credit") ||
					event.target
						.closest(".studio-ai")
						?.querySelector('input[data-flow-opt-in="true"]:checked'))
			) {
				creditSlots.clear();
				approved = Date.now();
				batch = "";
				consumed.clear();
			}
			if (
				event.isTrusted &&
				!pending &&
				event.target
					.closest?.("button")
					?.textContent?.trim()
					.match(/^Tạo (ảnh|video) cảnh [1-6] với Flow$/)
			)
				startClick = Date.now();
		},
		true,
	);
	let pending;
	let timer;
	function status(id, text) {
		const target = document.querySelector(`[data-flow-session="${id}"]`);
		if (!target) return;
		const output =
			target.querySelector("[data-ns-flow-status]") ??
			document.createElement("p");
		output.dataset.nsFlowStatus = id;
		output.setAttribute("role", "status");
		output.textContent = text;
		if (!output.isConnected) {
			target.append(output);
			const observer = new MutationObserver(() => {
				if (target.dataset.flowSession !== id) {
					output.remove();
					observer.disconnect();
				}
			});
			observer.observe(target, {
				attributes: true,
				attributeFilter: ["data-flow-session"],
			});
		}
	}
	const post = (message) =>
		window.postMessage(
			{
				source: "ns-flow-extension",
				images: true,
				autoImages: true,
				creditImages: true,
				...message,
			},
			location.origin,
		);
	window.addEventListener("message", async (event) => {
		const m = event.data;
		if (
			event.source !== window ||
			event.origin !== location.origin ||
			m?.source !== "ns-flow-studio" ||
			!/^\/workspaces\/[^/]+\/studio\/?$/.test(location.pathname)
		)
			return;
		if (m.type === "ping") return post({ type: "ready" });
		if (m.type === "cancel" && pending === m.id) {
			pending = undefined;
			batch = "";
			approved = 0;
			clearTimeout(timer);
			await chrome.runtime.sendMessage({ type: "cancel", id: m.id });
			return;
		}
		if (m.type !== "start") return;
		if (pending === m.id) return;
		if (
			pending &&
			document.querySelector('[data-flow-session="' + pending + '"]')
		)
			return post({ type: "failed", id: m.id });
		const automatic =
			m.kind === "image" &&
			typeof m.batch === "string" &&
			/^[0-9a-f-]{36}$/.test(m.batch);
		const credits = automatic && m.credits === true;
		if (automatic) {
			if (
				pending ||
				!approved ||
				credits !== creditSlots.size > 0 ||
				(credits && !creditSlots.has(m.slot)) ||
				Date.now() - approved > (batch ? 1800000 : 120000) ||
				consumed.has(m.slot) ||
				(batch && m.batch !== batch)
			)
				return post({ type: "failed", id: m.id });
			batch = m.batch;
			consumed.add(m.slot);
		}
		if (
			!automatic &&
			!navigator.userActivation.isActive &&
			Date.now() - startClick > 120000
		)
			return post({ type: "failed", id: m.id });
		startClick = 0;
		clearTimeout(timer);
		pending = m.id;
		timer = setTimeout(async () => {
			if (pending !== m.id) return;
			const recovered = await chrome.runtime
				.sendMessage({ type: "recover", id: m.id })
				.catch(() => false);
			if (!recovered && pending === m.id)
				status(
					m.id,
					"Chưa kết nối được tab Flow. Cho phép NextSocial trên flow.google.com rồi bấm biểu tượng N trong chính tab đó. Không cần gửi lại cảnh.",
				);
		}, 6000);
		try {
			const res = await chrome.runtime.sendMessage({
				type: "start",
				id: m.id,
				slot: m.slot,
				kind: m.kind,
				autoImages: automatic,
				credits,
				batch: credits ? batch : undefined,
				image: m.image,
				prompt: m.prompt,
			});
			if (!res?.ok && pending === m.id) pending = undefined;
			post({ type: res?.ok ? "opened" : "failed", id: m.id });
		} catch {
			if (pending === m.id) pending = undefined;
			post({ type: "failed", id: m.id });
		}
	});
	post({ type: "ready" });
	chrome.runtime.onMessage.addListener((m, _, reply) => {
		if (m.type === "cancelled" && m.id === pending) {
			approved = 0;
			pending = undefined;
			clearTimeout(timer);
			post(m);
			reply(true);
			return;
		}
		if (m.type === "live") {
			reply(
				pending === m.id &&
					!!document.querySelector('[data-flow-session="' + m.id + '"]') &&
					/^\/workspaces\/[^/]+\/studio\/?$/.test(location.pathname),
			);
			return;
		}
		if (m.type === "step" && pending === m.id) {
			status(m.id, "Flow · Cảnh " + (m.slot + 1) + " · " + m.text);
			reply(true);
			return;
		}
		if (m.type === "panel-ready" && pending === m.id) {
			clearTimeout(timer);
			status(
				m.id,
				m.kind === "image"
					? "Bảng NextSocial đã nhận prompt. Mở dự án, chọn tạo ảnh dọc 9:16."
					: "Bảng NextSocial đã nhận ảnh và prompt. Trong tab Flow, mở dự án → Video → Frames.",
			);
			post(m);
			reply(true);
			return;
		}
		if (
			(m.type === "picture" || m.type === "clip") &&
			document.querySelector(`[data-flow-session="${m.id}"]`)
		) {
			clearTimeout(timer);
			pending = undefined;
			document.querySelector(`[data-ns-flow-status="${m.id}"]`)?.remove();
			post({ type: m.type, id: m.id, data: m.data });
			reply(true);
		}
	});
}
