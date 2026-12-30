(async () => {
	const send = (message) => chrome.runtime.sendMessage(message);
	if (location.origin !== "https://flow.google.com" || window.top !== window)
		return false;
	const job = await send({ type: "get" }).catch(() => null);
	if (!job) return false;
	if (!document.documentElement)
		await new Promise((resolve) => {
			const ready = new MutationObserver(() => {
				if (document.documentElement) {
					ready.disconnect();
					resolve();
				}
			});
			ready.observe(document, { childList: true });
		});
	if (globalThis.nsFlowMounted) return true;
	const host = document.createElement("aside");
	const root = host.attachShadow({ mode: "closed" });
	const panel = document.createElement("details");
	panel.open = true;
	root.append(panel);
	const css = document.createElement("style");
	css.textContent =
		"details{font:14px/1.5 system-ui;color:#eaeaff;background:#18192a;border:1px solid #7775ac;box-shadow:0 10px 38px #0006;border-radius:14px;padding:12px;width:min(305px,80vw);max-height:75vh;overflow:auto}summary{font-weight:700;cursor:pointer}button,a{background:#393954;color:white;border:0;padding:8px 10px;border-radius:8px;display:inline-block;margin:4px;cursor:pointer;font:inherit}button:first-of-type{background:#5145bf}img{height:96px;float:left;margin:8px}p{white-space:pre-wrap;overflow-wrap:anywhere}output{display:block;color:#bcbaff;clear:both}input{width:100%;color:white}";
	root.append(css);
	// Keep the panel outside Flow's application tree and above page overlays.
	let closed = false;
	const observer = new MutationObserver(() => {
		if (!host.isConnected) mount();
	});
	function mount() {
		if (closed) return;
		host.style.cssText =
			"all:initial!important;display:block!important;position:fixed!important;inset:72px 12px auto auto!important;margin:0!important;padding:0!important;width:fit-content!important;height:fit-content!important;z-index:2147483647!important;pointer-events:auto!important";
		if (!host.isConnected) document.documentElement.append(host);
		if (host.showPopover && !host.matches(":popover-open")) {
			host.popover = "manual";
			try {
				host.showPopover();
			} catch {
				host.removeAttribute("popover");
			}
		}
	}
	function report() {
		if (
			!closed &&
			host.isConnected &&
			host.getBoundingClientRect().height > 0
		) {
			send({ type: "panel-ready", id: job.id }).catch(() => {});
		}
	}
	function reveal(m, _, reply) {
		if (m.type === "stop" && job.id === m.id) {
			dispose();
			reply(true);
			return;
		}
		if (m.type !== "show" || closed) return;
		panel.open = true;
		mount();
		report();
		reply(true);
	}

	function add(tag, text) {
		const el = document.createElement(tag);
		el.textContent = text;
		panel.append(el);
		return el;
	}
	add("summary", `NextSocial · Cảnh ${job.slot + 1} · 9:16`);
	const picture = job.kind === "image";
	const paid = picture && job.autoImages && job.credits === true;
	if (!picture) {
		const img = add("img", "");
		img.src = `data:image/jpeg;base64,${job.image}`;
		img.alt = "Khung đầu";
		const download = add("a", "Tải ảnh");
		download.href = img.src;
		download.download = `nextsocial-${job.slot + 1}.jpg`;
	}
	const description = add("p", job.prompt);
	description.style.cssText = "max-height:115px;overflow:auto";
	add(
		"p",
		picture
			? paid
				? "Dùng credit Flow cho 1 ảnh. Tự gửi khi nhận diện đúng chế độ. Dừng cả lượt bằng Đóng kết nối."
				: "Chọn tạo ảnh dọc 9:16. Kiểm tra prompt và credit trước khi bấm Generate. Chọn ảnh lớn để gửi về Studio."
			: "Trong tab này, mở dự án và chọn Video → Frames, 9:16, 3–10 giây. Kiểm tra ảnh, prompt và credit trước khi bấm Generate.",
	);
	const status = add("output", "");
	let mode = "";
	function button(text, action) {
		const el = add("button", text);
		el.type = "button";
		el.onclick = async (event) => {
			if (!event.isTrusted) return;
			mode = "";
			try {
				await action();
			} catch {
				status.textContent =
					"Không thực hiện được. Hãy thử cách thủ công bên dưới.";
			}
		};
	}
	function arm(next, tip) {
		pause();
		mode = next;
		status.textContent = tip;
	}
	if (!picture)
		button("Gắn ảnh đầu", () =>
			arm(
				"image",
				"Bấm vào vùng thả ảnh Add start frame. Nếu Flow không nhận, tải ảnh bên dưới.",
			),
		);
	button("Điền prompt", () =>
		arm("text", "Bấm vào ô nhập prompt trống trên Flow."),
	);
	button(picture ? "Lấy ảnh về Studio" : "Lấy video về Studio", () =>
		arm(
			"video",
			picture
				? "Bấm ảnh muốn gửi. Nếu bị chặn, tải ảnh rồi chọn tệp bên dưới."
				: "Bấm vào video muốn gửi. Nếu bị chặn, tải MP4 về rồi chọn tệp bên dưới.",
		),
	);

	button("Sao chép", async () => {
		await navigator.clipboard.writeText(job.prompt);
		status.textContent = "Đã sao chép.";
	});
	add(
		"p",
		picture
			? "Hoặc chọn ảnh JPG, PNG, WebP đã tải về · tối đa 15 MB"
			: "Hoặc gửi MP4 đã tải về · H.264, tối đa 15 MB",
	);
	const input = add("input", "");
	input.type = "file";
	input.accept = picture ? "image/png,image/jpeg,image/webp" : "video/mp4";
	input.onchange = async (e) => {
		if (e.isTrusted && input.files[0]) await transfer(input.files[0]);
		input.value = "";
	};
	async function transfer(blob, matched = false) {
		if (!blob.size || blob.size > 15 * 1024 * 1024) {
			status.textContent = "Chọn tệp tối đa 15 MB.";
			return;
		}
		if (
			!(matched && automatic && submitted) &&
			!confirm(
				`Gửi ${picture ? "ảnh" : "clip"} đang chọn về NextSocial cho cảnh ${job.slot + 1}?`,
			)
		)
			return;
		try {
			const data = await new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () => resolve(reader.result.split(",")[1]);
				reader.onerror = reject;
				reader.readAsDataURL(blob);
			});
			if (
				!(await send({ type: picture ? "picture" : "clip", id: job.id, data }))
					?.ok
			)
				throw Error();
			dispose();
		} catch {
			status.textContent =
				"Studio không nhận tệp. Mở lại cảnh hoặc nhập tệp thủ công.";
		}
	}
	function dispose() {
		closed = true;
		globalThis.nsFlowMounted = false;
		pause();
		observer.disconnect();
		chrome.runtime.onMessage.removeListener(reveal);
		clearTimeout(expiry);
		window.removeEventListener("pointerdown", resetSettings, true);
		window.removeEventListener("keydown", resetSettings, true);
		window.removeEventListener("click", watchManualImage, true);
		window.removeEventListener("click", capture, true);
		host.remove();
	}
	button("Đóng kết nối", () => {
		dispose();
		return send({ type: "cancel" });
	});
	async function capture(event) {
		if (!mode || !event.isTrusted || event.composedPath().includes(host))
			return;
		const action = mode;
		mode = "";
		event.preventDefault();
		event.stopImmediatePropagation();
		try {
			const el = event.target;
			if (action === "image") {
				dropFrame(el);
				status.textContent =
					"Kiểm tra khung đầu trong Flow trước khi tạo video.";
			} else if (action === "text") {
				const field = el.closest(editor);
				status.textContent =
					field && fill(field)
						? "Kiểm tra prompt trong Flow."
						: "Chọn ô prompt trống hoặc dùng Sao chép.";
			} else {
				await pick(el, event);
			}
		} catch {
			status.textContent =
				"Flow không cho thao tác trực tiếp. Hãy dùng các nút thủ công.";
		}
	}
	function dropFrame(el) {
		const bytes = Uint8Array.from(atob(job.image), (c) => c.charCodeAt(0));
		const file = new File([bytes], `canh-${job.slot + 1}.jpg`, {
			type: "image/jpeg",
		});
		const dt = new DataTransfer();
		dt.items.add(file);
		for (const type of ["dragenter", "dragover", "drop"])
			el.dispatchEvent(
				new DragEvent(type, {
					bubbles: true,
					cancelable: true,
					dataTransfer: dt,
				}),
			);
	}
	const editor =
		'textarea,input[type="text"],input:not([type]),[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]';
	function textOf(el) {
		const copy = el.cloneNode(true);
		copy.querySelectorAll("[data-slate-placeholder]").forEach((node) => {
			node.remove();
		});
		// ProseMirror stores line breaks in block nodes and hard breaks.
		for (const node of copy.querySelectorAll("br,p,div,li")) node.after("\n");
		return (el.value ?? copy.textContent ?? "")
			.replace(/[\u200B\uFEFF]/g, "")
			.trim();
	}
	function fill(el) {
		if (textOf(el) || el.matches(":disabled,[readonly]")) return false;
		el.focus();
		if (document.activeElement !== el || textOf(el)) return false;
		if (el.matches("textarea,input")) {
			const single = el.tagName === "INPUT";
			const value = single ? job.prompt.replace(/[\r\n]+/g, " ") : job.prompt;
			Object.getOwnPropertyDescriptor(
				single ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype,
				"value",
			).set.call(el, value);
			el.dispatchEvent(
				new InputEvent("input", {
					inputType: "insertText",
					bubbles: true,
					data: value,
				}),
			);
		} else document.execCommand("insertText", false, job.prompt);
		return textOf(el).length > 0;
	}
	async function pick(el, event, matched = false) {
		try {
			{
				const selector = picture ? "img" : "video";
				const video =
					el.closest(selector) ??
					document
						.elementsFromPoint(event.clientX, event.clientY)
						.find((node) => node.localName === selector);
				if (!video?.currentSrc) throw Error();
				const src = new URL(video.currentSrc);
				if (
					!(
						(picture &&
							src.protocol === "data:" &&
							/^data:image\/(jpeg|png|webp);base64,/.test(src.href)) ||
						(src.protocol === "blob:" && src.origin === location.origin) ||
						(src.protocol === "https:" &&
							(src.origin === location.origin ||
								src.hostname.endsWith(".googleusercontent.com") ||
								src.hostname.endsWith(".googlevideo.com") ||
								src.hostname === "storage.googleapis.com"))
					)
				)
					throw Error();
				if (picture && /^data:image\/(jpeg|png|webp);base64,/.test(src.href)) {
					if (src.href.length > 20971560) throw Error();
					await transfer(await (await fetch(src)).blob(), matched);
					return;
				}
				const res = await fetch(src, {
					credentials: "omit",
					redirect: "error",
					signal: AbortSignal.timeout(30000),
				});
				if (!res.ok || Number(res.headers.get("content-length")) > 15728640)
					throw Error();
				const reader = res.body.getReader(),
					parts = [];
				let size = 0;
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					size += value.length;
					if (size > 15728640) {
						await reader.cancel();
						throw Error();
					}
					parts.push(value);
				}
				await transfer(
					new Blob(parts, {
						type: picture ? "application/octet-stream" : "video/mp4",
					}),
					matched,
				);
			}
		} catch {
			status.textContent =
				"Flow không cho thao tác trực tiếp. Hãy tải kết quả xuống rồi chọn tệp trong bảng.";
		}
	}
	const progress = add("output", "");
	progress.style.display = "block";
	panel.insertBefore(progress, status);
	let timer,
		until = 0,
		scanning = false;
	let attempted = !!job.frameAttempted;
	const tried = new WeakSet();
	function pause() {
		clearInterval(timer);
		until = 0;
		progress.textContent = "";
	}
	function visible(el) {
		const rect = el.getBoundingClientRect();
		return (
			rect.width > 1 &&
			rect.height > 1 &&
			rect.bottom > 0 &&
			rect.top < innerHeight &&
			rect.left < innerWidth &&
			rect.right > 0 &&
			!el.closest(
				'[inert],[aria-hidden="true"],[aria-disabled="true"],[role="search"]',
			) &&
			getComputedStyle(el).visibility === "visible"
		);
	}
	function label(el) {
		const hint = Array.from(el.parentElement?.children ?? []).find(
			(node) =>
				node !== el &&
				/^(tạo quảng cáo, phim ngắn, bảng cảm hứng|create ads, short films, moodboards)/i.test(
					node.textContent.trim(),
				),
		);
		return [
			"placeholder",
			"aria-label",
			"aria-placeholder",
			"data-placeholder",
			"title",
			"name",
		]
			.map((a) => el.getAttribute(a) ?? "")
			.concat(
				hint?.textContent ?? "",
				document.getElementById(el.getAttribute("aria-labelledby") ?? "")
					?.textContent ?? "",
			)
			.concat(el.querySelector("[data-slate-placeholder]")?.textContent ?? "")
			.join(" ")
			.trim();
	}
	// Free mode requires a dedicated, explicitly zero-cost action.
	const normalized = (value) => value.trim().replace(/\s+/g, " ");
	const automatic = picture && job.autoImages === true;
	let submitted = false;
	let readyButton,
		readySince = 0,
		submittedAt = 0,
		native = false,
		received = false;
	if (paid && !job.imageAttempted)
		button("Gửi qua Windows", () => {
			if (submitted || job.imageAttempted || !until) return;
			native = true;
			status.textContent = "Đã chọn Windows cho lần gửi này.";
		});
	function checkReceipt() {
		if (!paid || !project || !submittedAt) return;
		const editor = document.querySelector(".ProseMirror[contenteditable=true]");
		const pending = [
			...document.querySelectorAll(".tiles-container .prompt-text"),
		].some(
			(node) =>
				initialPrompts.get(node) !== normalized(textOf(node)) &&
				normalized(textOf(node)) === normalized(job.prompt),
		);
		if (pending) received = true;
		if (received) {
			step("Flow đã nhận mô tả. Đang chờ ảnh khớp cảnh.");
			return;
		}
		if (Date.now() - submittedAt < 6000) return;
		if (
			editor &&
			normalized(textOf(editor)) === normalized(job.prompt) &&
			projectSubmit()?.matches(":enabled")
		) {
			step(
				"Flow chưa xác nhận. Nếu chưa có tác vụ, bấm Bắt đầu tạo một lần. Ảnh sẽ tự về Studio.",
			);
		} else
			step(
				"Đang kiểm tra kết quả trên Flow. Không gửi lại khi tác vụ đang chạy.",
			);
	}

	const initialSources = new Set();
	const initialPrompts = new WeakMap();
	function snapshotResults() {
		for (const img of document.images)
			initialSources.add(img.currentSrc || img.src);
		for (const node of document.querySelectorAll(
			".tiles-container .prompt-text",
		))
			initialPrompts.set(node, normalized(textOf(node)));
	}
	// Flow may label the tile generically and place its prompt beside it.
	function matchesTile(img) {
		if (!paid || !project || !img.matches("img.image.fluid-image"))
			return false;
		const list = img.closest(
			".tiles-container .cdk-virtual-scroll-content-wrapper",
		);
		if (!list) return false;
		const tiles = [...list.querySelectorAll("img.image.fluid-image")].filter(
			(item) => !initialSources.has(item.currentSrc || item.src),
		);
		const prompts = [...list.querySelectorAll(".prompt-text")].filter(
			(node) => initialPrompts.get(node) !== normalized(textOf(node)),
		);
		return (
			tiles.length === 1 &&
			tiles[0] === img &&
			prompts.length === 1 &&
			normalized(textOf(prompts[0])) === normalized(job.prompt)
		);
	}
	// Only select explicit, scoped options. Never submit a generic homepage prompt.
	const chosen = new WeakSet();
	// The project composer and Angular CDK settings overlay are separate DOM trees.
	function nameOf(el) {
		const explicit = el.getAttribute("aria-label");
		if (explicit?.trim()) return normalized(explicit);
		const refs = el
			.getAttribute("aria-labelledby")
			?.trim()
			.split(/\s+/)
			.map((id) => document.getElementById(id))
			.filter(Boolean);
		const text = (node) => {
			const copy = node.cloneNode(true);
			for (const icon of copy.querySelectorAll(
				"mat-icon,svg,[aria-hidden=true],.material-symbols-outlined,.mat-icon",
			))
				icon.remove();
			return copy.textContent || "";
		};
		const value = refs?.length ? refs.map(text).join(" ") : text(el);
		return normalized(value.replace(/[\u200B\uFEFF]/g, ""));
	}
	function single(selector, pattern, scope = document) {
		const matches = [...scope.querySelectorAll(selector)].filter(
			(el) => visible(el) && pattern.test(nameOf(el)),
		);
		return matches.length === 1 ? matches[0] : null;
	}
	const trigger = () =>
		single(
			"button.settings-trigger-button",
			/^(?:Điều kiện kích hoạt cài đặt|Settings trigger|Settings|Cài đặt)$/i,
		);
	const agent = () =>
		single("button,[role=switch]", /^(?:Tác nhân Flow|Flow agent)$/i);
	const projectSubmit = () =>
		single(
			"button.generate-icon-button",
			/^(?:Bắt đầu tạo|Start creating|Start generation|Generate)$/i,
		);
	const activeOption = (el) =>
		el?.matches("[aria-checked=true],[aria-pressed=true],:checked") ||
		el?.closest(".mat-button-toggle-checked");
	let verified,
		settingsOwner,
		opened = false,
		attempts = 0,
		nextOpen = 0,
		started = false,
		project = false,
		lastStep = "";
	function step(text) {
		progress.textContent = text;
		if (lastStep === text) return;
		lastStep = text;
		send({ type: "step", id: job.id, text }).catch(() => {});
	}
	function resetSettings(e) {
		if (e.isTrusted && !e.composedPath().includes(host)) {
			verified = null;
			opened = false;
			attempts = 0;
			nextOpen = 0;
		}
	}
	function prepareProject() {
		const settings =
			trigger() ||
			(opened && settingsOwner?.isConnected ? settingsOwner : null);
		const toggle = agent();
		if (!settings && !toggle && !project) {
			const creates = [
				...document.querySelectorAll("button,[role=button]"),
			].filter(
				(el) =>
					/^(?:(?:add|add_2|\+)\s*)?(?:Dự án mới|New project)$/i.test(
						nameOf(el),
					) &&
					el.getBoundingClientRect().height > 1 &&
					!el.closest("[inert],[aria-hidden=true]"),
			);
			const create = creates.length === 1 ? creates[0] : null;
			if (!create && !started) {
				if (
					creates.length ||
					(single(
						"button,[role=button]",
						/^(?:Bắt đầu tạo|Start creating)$/i,
					) &&
						[...document.querySelectorAll(editor)].some(
							(el) =>
								visible(el) && /tạo quảng cáo|create ads/i.test(label(el)),
						))
				) {
					step("Chờ nút Dự án mới. Nếu chưa thấy, chọn thẻ Dự án trong Flow.");
					return true;
				}
				return false;
			}
			step("Đang mở dự án mới trong Flow…");
			if (!started && create && !create.disabled) {
				started = true;
				create.scrollIntoView({ block: "nearest" });
				create.click();
			}
			return true;
		}
		project = true;
		if (
			toggle?.matches("[aria-pressed=true],[aria-checked=true]") ||
			(!settings &&
				toggle &&
				single("button", /^(?:Cài đặt tác nhân|Agent settings)$/i))
		) {
			step("Đang chuyển từ Tác nhân Flow sang chế độ tạo ảnh…");
			if (!chosen.has(toggle)) {
				chosen.add(toggle);
				toggle.click();
			}
			return true;
		}
		if (!settings) {
			step("Đang chờ nút cài đặt tạo ảnh trong dự án.");
			return true;
		}
		if (
			verified?.settings === settings &&
			verified.expires > Date.now() &&
			verified.summary === settings.textContent
		)
			return false;
		const radios = "button.mat-button-toggle-button,[role=radio]";
		const panes = [...document.querySelectorAll(".cdk-overlay-pane")].filter(
			(node) =>
				[
					...node.querySelectorAll(
						radios + ",button.aspect-ratio-menu-trigger",
					),
				].some(visible),
		);
		if (panes.length > 1) {
			step("Có nhiều bảng lựa chọn. Đóng bảng phụ để tiếp tục.");
			return true;
		}
		const pane = panes[0];
		if (!pane) {
			if (
				settings.matches("[aria-expanded=true]") ||
				document.querySelector(".cdk-overlay-backdrop-showing")
			) {
				step(
					"Flow đã mở bảng nổi nhưng chưa thấy tùy chọn ảnh. Đóng bảng phụ rồi bấm Thử tự điền lại.",
				);
				return true;
			}
			if (Date.now() < nextOpen) return true;
			if (attempts >= 3) {
				step(
					"Chưa mở được cài đặt sau 3 lần. Bấm nút cài đặt cạnh Tác nhân Flow, tiện ích sẽ đọc bảng đang mở.",
				);
				return true;
			}
			if (settings.matches(":disabled,[aria-disabled=true]")) {
				step("Nút cài đặt chưa sẵn sàng.");
				return true;
			}
			attempts++;
			step("Đang mở cài đặt ảnh của Flow (" + attempts + "/3)…");
			opened = true;
			settingsOwner = settings;
			nextOpen = Date.now() + 2400;
			settings.focus({ preventScroll: true });
			settings.click();
			return true;
		}
		opened = true;
		settingsOwner = settings;
		const ratio = single("button.aspect-ratio-menu-trigger", /./, pane);
		const image = single(radios, /^(?:Hình ảnh|Images?)$/i, pane);
		const one = single(radios, /^[x×]\s*1$/i, pane);
		for (const [option, title] of [
			[image, "Hình ảnh"],
			[one, "x1"],
		]) {
			if (!option) {
				step(
					"Đã mở bảng cài đặt nhưng chưa xác định được " +
						title +
						". Hãy kiểm tra lựa chọn này trên Flow.",
				);
				return true;
			}
			if (activeOption(option)) continue;
			step("Đang chọn " + title + " trong cài đặt Flow.");
			if (!chosen.has(option) && !option.disabled) {
				chosen.add(option);
				option.click();
			}
			return true;
		}
		if (!ratio || !/(?:^|\s)9:16$/i.test(nameOf(ratio))) {
			step("Đang chọn khung dọc 9:16.");
			const portrait = single(
				".cdk-overlay-pane [role=menuitem],.cdk-overlay-pane [role=menuitemradio],.cdk-overlay-pane [role=option]",
				/^(?:.*\s)?9:16(?:\s.*)?$/i,
			);
			const control = portrait || ratio;
			if (control && !chosen.has(control)) {
				chosen.add(control);
				control.click();
			}
			return true;
		}
		if (
			[...pane.querySelectorAll(radios)].some(
				(el) =>
					activeOption(el) && /^(video|[x×]\s*(?!1$)\d+)$/i.test(nameOf(el)),
			)
		) {
			step("Cài đặt không nhất quán. Kiểm tra Hình ảnh và x1.");
			return true;
		}
		verified = {
			settings,
			summary: settings.textContent,
			expires: Date.now() + 15000,
		};
		step("Đã chọn Hình ảnh · x1 · 9:16. Đang điền mô tả.");
		const backdrops = document.querySelectorAll(
			".cdk-overlay-backdrop.cdk-overlay-backdrop-showing",
		);
		if (backdrops.length === 1) backdrops[0].click();
		else settings.click();
		opened = false;
		attempts = 0;
		nextOpen = 0;
		return true;
	}
	function checkedSubmit(field) {
		if (
			!verified ||
			verified.settings !== trigger() ||
			verified.expires < Date.now() ||
			verified.summary !== verified.settings.textContent ||
			agent()?.matches("[aria-pressed=true],[aria-checked=true]") ||
			document.querySelector(".cdk-overlay-backdrop-showing")
		)
			return;
		const submit = projectSubmit();
		if (
			!submit ||
			submit.matches(":disabled,[aria-disabled=true],.mat-mdc-button-disabled")
		)
			return;
		let scope = field.parentElement;
		while (scope && !scope.matches("body,main,html")) {
			if (
				scope.contains(submit) &&
				scope.contains(verified.settings) &&
				scope.querySelectorAll(".ProseMirror[contenteditable=true]").length ===
					1
			)
				return submit;
			scope = scope.parentElement;
		}
	}
	function paidButton(form, configure) {
		const selected =
			'[aria-checked="true"],[aria-pressed="true"],[aria-selected="true"],[data-state="active"],[data-state="checked"],[data-state="on"],option:checked';
		const controls = [
			...form.querySelectorAll(
				"button,[role=button],[role=tab],[role=radio],[role=combobox],select,[aria-haspopup]",
			),
		].filter(visible);
		function caption(el) {
			if (el.tagName === "SELECT")
				return normalized(el.selectedOptions[0]?.textContent || "");
			return normalized(el.getAttribute("aria-label") || el.textContent || "");
		}
		const current = controls
			.filter(
				(el) =>
					el.matches(selected + ",select,[role=combobox],[aria-haspopup]") &&
					!el.matches(
						"[aria-pressed=false],[aria-checked=false],[aria-selected=false]",
					),
			)
			.flatMap((el) =>
				[caption(el), normalized(el.textContent || "")].flatMap((text) =>
					text.split(/\s*[·|•]\s*/u),
				),
			);
		const image = /^(?:images?|ảnh|hình ảnh|chế độ ảnh|image mode)$/iu;
		const one =
			/^(?:(?:outputs per prompt|số ảnh|số lượng)\s*:?\s*)?(?:[x×]\s*1|1\s*[x×]|1 (?:ảnh|images?|outputs?))$/iu;
		const portrait = /^(?:portrait|dọc|khổ dọc)?\s*\(?9:16\)?$/iu;
		for (const pattern of [image, one, portrait]) {
			if (current.some((text) => pattern.test(text))) continue;
			const options = controls.filter(
				(el) =>
					el.matches("[role=tab],[role=radio],button[aria-pressed]") &&
					!el.matches(":disabled,[aria-disabled=true]") &&
					pattern.test(caption(el)),
			);
			if (configure && options.length === 1 && !chosen.has(options[0])) {
				chosen.add(options[0]);
				options[0].click();
			}
			return;
		}
		if (
			current.some((text) =>
				/video|veo|[x×]\s*[2-9]|[2-9]\s*[x×]|[2-9] (?:ảnh|images?|outputs?)|16:9/iu.test(
					text,
				),
			)
		)
			return;
		const action =
			/^(?:generate(?: image)?|create(?: image)?|tạo(?: ảnh| hình ảnh)?|gửi|send|arrow_forward|→)(?:\s*(?:[·:–-]\s*)?\(?\d+ (?:ai credits?|credits?|tín dụng(?: ai)?)\)?)?$/iu;
		const buttons = controls.filter((el) => {
			if (
				!el.matches("button,[role=button]") ||
				el.matches(
					":disabled,[aria-disabled=true],[aria-haspopup],[aria-pressed]",
				)
			)
				return false;
			const text = normalized(el.textContent || "");
			return action.test(caption(el)) && (!text || action.test(text));
		});
		return buttons.length === 1 ? buttons[0] : undefined;
	}
	function imageButton(field, configure = false) {
		if (
			!field?.isConnected ||
			!visible(field) ||
			normalized(textOf(field)) !== normalized(job.prompt)
		)
			return;
		if (paid && project) return checkedSubmit(field);
		const form = field.closest('form,[role="form"]') ?? field.parentElement;
		if (form?.querySelectorAll(editor).length !== 1) return;
		if (paid) {
			let scope = form;
			// Some editors nest the textbox below a toolbar without a form.
			if (!field.closest("form,[role=form]")) {
				for (
					let depth = 0;
					depth < 4 && !scope.querySelector("button,[role=button]");
					depth++
				) {
					const parent = scope.parentElement;
					if (
						!parent ||
						parent.matches("main,body,html") ||
						parent.querySelectorAll(editor).length !== 1
					)
						break;
					scope = parent;
				}
			}
			return paidButton(scope, configure);
		}
		const buttons = [...form.querySelectorAll('button,[role="button"]')].filter(
			(el) => {
				if (!visible(el) || el.matches(":disabled,[aria-disabled=true]"))
					return false;
				// biome-ignore lint/performance/useDomNodeTextContent: hidden pricing labels must not count as visible credit evidence.
				const caption = normalized(el.innerText || "");
				const accessible = normalized(el.getAttribute("aria-label") || "");
				const price =
					/^(?:generate image|create image|tạo ảnh|tạo hình ảnh)\s*(?:[·:–-]\s*)?\(?0 (?:ai credits?|credits?|tín dụng(?: ai)?)\)?$/iu;
				const name = /^(?:generate image|create image|tạo ảnh|tạo hình ảnh)$/iu;
				return (
					price.test(caption) &&
					(!accessible || name.test(accessible) || price.test(accessible))
				);
			},
		);
		return buttons.length === 1 ? buttons[0] : undefined;
	}
	// Also follow manual image submissions.
	function watchManualImage(event) {
		if (
			!automatic ||
			!event.isTrusted ||
			submitted ||
			closed ||
			!until ||
			mode ||
			event.composedPath().includes(host)
		)
			return;
		const button = event.target.closest?.('button,[role="button"]');
		if (!button || button.matches(":disabled,[aria-disabled=true]")) return;
		const name = normalized(
			button.getAttribute("aria-label") || button.textContent || "",
		);
		if (
			!(
				paid &&
				/^(?:bắt đầu tạo|start creating|generate|create|tạo|gửi|send|arrow_forward|→)$/iu.test(
					name,
				)
			) &&
			!/^(generate image|create image|tạo ảnh|tạo hình ảnh)(?:$|\s*[·:(–-])/iu.test(
				name,
			)
		)
			return;
		const form = button.closest('form,[role="form"]') ?? button.parentElement;
		const fields = [...form.querySelectorAll(editor)].filter(visible);
		if (
			fields.length !== 1 ||
			normalized(textOf(fields[0])) !== normalized(job.prompt)
		)
			return;
		snapshotResults();
		submitted = true;
		if (paid) void send({ type: "claim-image", id: job.id }).catch(() => {});
	}
	async function autoImage(field) {
		if (!automatic) return;
		if (submitted) {
			const results = [...document.images].filter(
				(img) =>
					img.complete &&
					img.naturalWidth >= 256 &&
					img.naturalHeight > img.naturalWidth &&
					img.currentSrc &&
					!initialSources.has(img.currentSrc) &&
					(matchesTile(img) ||
						[img.alt, img.closest("[data-prompt]")?.dataset.prompt].some(
							(text) => text && normalized(text) === normalized(job.prompt),
						)),
			);
			if (results.length === 1) {
				pause();
				await pick(results[0], null, true);
				if (!closed && paid && project)
					step(
						"Có ảnh nhưng chưa chuyển được. Chọn Lấy ảnh về Studio hoặc tải tệp.",
					);
			} else if (results.length > 1) {
				pause();
				status.textContent = "Có nhiều kết quả. Chọn ảnh muốn dùng.";
			}
			return;
		}
		if (job.imageAttempted) {
			status.textContent =
				"Cảnh này đã được đánh dấu gửi. Kiểm tra kết quả rồi chọn Lấy ảnh về Studio. Không tự gửi lại.";
			return;
		}
		const button = imageButton(field, true);
		if (!button) {
			status.textContent = paid
				? "Cần khung tạo ảnh có lựa chọn Ảnh, x1, 9:16 và một nút gửi. Nếu đang ở trang chủ, mở dự án trong tab này."
				: "Chỉ tự tạo khi nút tạo ảnh ghi rõ 0 credit. Nếu cần, chọn chế độ ảnh và kiểm tra chi phí trên Flow.";
			return;
		}
		// Let the editor commit its value and the settings overlay finish closing.
		if (paid && project) {
			if (readyButton !== button) {
				readyButton = button;
				readySince = Date.now();
				button.focus({ preventScroll: true });
				return;
			}
			if (Date.now() - readySince < 2000) return;
		}
		if (!(await send({ type: "claim-image", id: job.id }))) return;
		job.imageAttempted = true;
		if (
			!until ||
			submitted ||
			closed ||
			document.hidden ||
			imageButton(field) !== button
		)
			return;
		snapshotResults();
		submitted = true;
		status.textContent = paid
			? "Đã gửi tạo một ảnh bằng credit Flow. Đang chờ kết quả."
			: "Đã gửi một yêu cầu ảnh 0 credit. Đang chờ ảnh khớp mô tả.";
		submittedAt = Date.now();
		if (!native || !project) button.click();
	}
	async function scan() {
		if (closed || scanning) return;
		if (Date.now() > until) {
			pause();
			status.textContent = "Đã dừng tự điền. Bấm Thử tự điền lại nếu cần.";
			return;
		}
		if (document.hidden || document.readyState === "loading") return;
		scanning = true;
		try {
			if (submitted) {
				checkReceipt();
				await autoImage(null);
				return;
			}
			if (paid && project && verified && !job.imageAttempted) {
				const existing = [
					...document.querySelectorAll(".ProseMirror[contenteditable=true]"),
				].filter(visible);
				if (
					existing.length === 1 &&
					textOf(existing[0]) &&
					normalized(textOf(existing[0])) !== normalized(job.prompt)
				) {
					pause();
					step(
						"Nội dung trong ô khác mô tả cảnh. Đã dừng để giữ bản sửa. Xóa nội dung rồi bấm Thử tự điền lại nếu muốn dùng mô tả từ Studio.",
					);
					return;
				}
			}
			if (paid && !job.imageAttempted && prepareProject()) return;
			const targets = [...document.querySelectorAll(editor)].filter(
				(el) =>
					visible(el) &&
					!el.matches(":disabled,[readonly]") &&
					!/search|tìm kiếm|comment|bình luận|title|tiêu đề/i.test(label(el)) &&
					(/prompt|describe|what (do|would) you|create (an? |ads|videos)|mô tả|bạn muốn tạo|tạo quảng cáo|câu lệnh|nhập yêu cầu|tạo (ảnh|video|hình ảnh)/i.test(
						label(el),
					) ||
						el.matches('[data-slate-editor="true"]') ||
						(paid && project && el.matches(".ProseMirror"))),
			);
			const field = targets.length === 1 ? targets[0] : null;
			let info = "Chờ ô prompt. Có thể dùng Điền prompt để chỉ định ô.";
			if (field) {
				if (!tried.has(field)) {
					tried.add(field);
					if (!textOf(field)) fill(field);
				}
				const value = textOf(field);
				info =
					value.replace(/\s+/g, " ") === job.prompt.trim().replace(/\s+/g, " ")
						? "Đã có prompt."
						: value
							? "Giữ nguyên nội dung trong ô."
							: "Chưa điền được. Dùng Điền prompt hoặc Sao chép.";
			}
			if (
				paid &&
				project &&
				field &&
				textOf(field) &&
				normalized(textOf(field)) !== normalized(job.prompt)
			) {
				pause();
				step(
					"Ô nhập có nội dung khác. Đã dừng để giữ bản sửa. Xóa nội dung rồi bấm Thử tự điền lại nếu muốn dùng mô tả từ Studio.",
				);
				return;
			}
			if (automatic) await autoImage(field);
			if (paid && project) {
				status.textContent = "";
				step(
					submitted
						? native
							? "Windows sẵn sàng · " + job.batch + " · " + (job.slot + 1)
							: "Đã thử gửi. Đang chờ Flow xác nhận."
						: job.imageAttempted
							? "Đã có lần gửi trước. Kiểm tra kết quả trên Flow."
							: field && normalized(textOf(field)) === normalized(job.prompt)
								? "Đã điền mô tả. Chờ nút Bắt đầu tạo sẵn sàng."
								: info,
				);
				return;
			}
			if (
				picture &&
				!submitted &&
				field &&
				normalized(textOf(field)) === normalized(job.prompt) &&
				!paid &&
				!imageButton(field)
			) {
				info =
					"Đã điền prompt. Chọn Ảnh 9:16 và kiểm tra chi phí. Tiện ích không tự bấm mũi tên khi chưa rõ số credit.";
			}
			if (!picture && !attempted) {
				const pattern =
					/^(?:\+\s*)?(?:(?:add|upload) start frame|(?:thêm|tải lên) khung (?:hình )?(?:đầu(?: tiên)?|bắt đầu))$/i;
				const candidates = [
					...document.querySelectorAll(
						'button,[role="button"],[aria-label],[data-testid],label,span,div',
					),
				].filter(
					(el) =>
						(pattern.test(el.getAttribute("aria-label") ?? "") ||
							pattern.test(el.getAttribute("title") ?? "") ||
							(el.childElementCount === 0 &&
								pattern.test(el.textContent.trim()))) &&
						visible(el),
				);
				const zones = [
					...new Set(
						candidates.map(
							(el) => el.closest('button,[role="button"],label') ?? el,
						),
					),
				].filter(
					(el) =>
						!el.matches(":disabled") &&
						!el.querySelector("img,video,canvas") &&
						!el.style.backgroundImage,
				);
				if (zones.length === 1) {
					attempted = true;
					const zone = zones[0];
					if (
						(await send({ type: "claim-frame", id: job.id })) &&
						until &&
						zone.isConnected &&
						visible(zone) &&
						!zone.querySelector("img,video,canvas")
					)
						dropFrame(zone);
				}
			}
			if (submitted) info = "Chờ ảnh mới khớp prompt.";
			if (!picture)
				info += attempted
					? " Kiểm tra ảnh đầu. Nếu trống, bấm Gắn ảnh đầu."
					: " Chờ vùng Thêm khung hình đầu.";
			if (until && info !== progress.textContent) progress.textContent = info;
		} catch {
			if (paid) step("Không đọc được điều khiển Flow. Bấm Thử tự điền lại.");
			else progress.textContent = "Dùng các nút bên dưới để chọn ô thủ công.";
		} finally {
			scanning = false;
		}
	}
	function startAuto() {
		pause();
		mode = "";
		until = Date.now() + (paid ? 290000 : 120000);
		timer = setInterval(scan, 800);
		void scan();
	}
	button("Thử tự điền lại", () => {
		attempts = 0;
		nextOpen = 0;
		verified = null;

		for (const field of document.querySelectorAll(editor)) tried.delete(field);
		startAuto();
	});
	button("Dừng tự điền", () => {
		pause();
		status.textContent = "Đã dừng tự điền.";
		if (paid && project) step("Đã dừng tự điền.");
	});
	if (paid) {
		window.addEventListener("pointerdown", resetSettings, true);
		window.addEventListener("keydown", resetSettings, true);
	}
	window.addEventListener("click", watchManualImage, true);
	window.addEventListener("click", capture, true);
	chrome.runtime.onMessage.addListener(reveal);
	observer.observe(document.documentElement, { childList: true });
	mount();
	globalThis.nsFlowMounted = true;
	requestAnimationFrame(report);
	startAuto();
	const expiry = setTimeout(
		() => {
			dispose();
			send({ type: "cancel" });
		},
		Math.max(0, job.until - Date.now()),
	);
	return true;
})();
