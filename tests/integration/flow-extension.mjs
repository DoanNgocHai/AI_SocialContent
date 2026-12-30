import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const path = resolve("tools/flow-bridge");
const ctx = await chromium.launchPersistentContext("", {
	channel: "chromium",
	headless: true,
	args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
});
try {
	ctx.setDefaultTimeout(10000);
	await ctx.route("**/*", (r) => {
		const u = new URL(r.request().url());
		if (u.origin === "https://localhost:44409")
			return r.fulfill({
				contentType: "text/html",
				body: `<button>start</button><script>
 const id=crypto.randomUUID();document.body.dataset.flowSession=id;
 onmessage=e=>{if(e.data.source==="ns-flow-extension")document.title=e.data.type+":"+(e.data.data||"")};
 document.querySelector("button").onclick=()=>postMessage({source:"ns-flow-studio",type:"start",slot:4,id,prompt:"Slow pan",image:"/9j/AA=="},location.origin)
 </script>`,
			});
		if (u.origin === "https://flow.google.com")
			return r.fulfill({
				contentType: "text/html",
				body: `<textarea></textarea><div id=drop style="height:80px;width:150px" ondragover="event.preventDefault()" ondrop="event.preventDefault();this.textContent=event.dataTransfer.files[0].name">Start frame</div><video width="180" height="120"></video><script>document.querySelector("video").src=URL.createObjectURL(new Blob(["0000ftypclip"],{type:"video/mp4"}))</script>`,
			});
		return r.abort();
	});
	const page = await ctx.newPage();
	await page.goto("https://localhost:44409/workspaces");
	await page.evaluate(() =>
		history.pushState({}, "", "/workspaces/demo/studio?item=demo"),
	);
	const next = ctx.waitForEvent("page");
	await page.getByText("start").click();
	let flow = await next;
	await flow.waitForURL("https://flow.google.com/");
	await flow.locator("aside").waitFor({ state: "attached" });
	// Simulate a client app hydrating after the extension ran.
	await flow.evaluate(() => {
		const css = document.createElement("style");
		css.textContent = "aside { display:none !important }";
		document.head.append(css);
		const replacement = document.createElement("body");
		replacement.append(...document.querySelectorAll("textarea,#drop,video"));
		document.body.replaceWith(replacement);
	});
	await flow.locator("aside").waitFor({ state: "visible", timeout: 3000 });
	await page.waitForFunction(() => document.title === "panel-ready:");
	await flow.locator("aside").evaluate((el) => el.remove());
	await flow.locator("aside").waitFor({ state: "visible", timeout: 3000 });
	assert.equal(await flow.locator("aside").count(), 1);
	// Lose the first receiver while the job is still live, then restore on the same tab.
	const worker = ctx.serviceWorkers()[0];
	const jobId = await page.evaluate(() => document.body.dataset.flowSession);
	await worker.evaluate(async (id) => {
		const jobs = await chrome.storage.session.get(null);
		const name = Object.keys(jobs).find((k) => jobs[k].id === id);
		const tab = Number(name.slice(4));
		await chrome.tabs.sendMessage(tab, { type: "stop", id });
		if (!(await restore(tab))) throw Error("restore failed");
		if (!(await restore(tab))) throw Error("second restore failed");
	}, jobId);
	assert.equal(await flow.locator("aside").count(), 1);
	await flow.evaluate(() => {
		document.body.innerHTML =
			'<input aria-label="Tìm kiếm"><form><input type="text" placeholder="Tạo quảng cáo, phim ngắn, bảng cảm hứng"><button type="button" onclick="window.arrow=true">→</button></form>';
	});
	await flow.waitForFunction(
		() => document.querySelector("form input").value === "Slow pan",
	);
	assert.equal(await flow.locator("body > input").inputValue(), "");
	assert.equal(await flow.evaluate(() => !!window.arrow), false);
	await flow.reload();
	await flow.locator("aside").waitFor({ state: "visible" });
	let cdp = await ctx.newCDPSession(flow);
	async function press(label) {
		const { nodes } = await cdp.send("DOM.getFlattenedDocument", {
			depth: -1,
			pierce: true,
		});
		const text = nodes.find((n) => n.nodeValue === label);
		assert.ok(text, label);
		await cdp.send("DOM.scrollIntoViewIfNeeded", { nodeId: text.parentId });
		const { model } = await cdp.send("DOM.getBoxModel", {
			nodeId: text.parentId,
		});
		const [x, y, , , x2, y2] = model.content;
		await flow.mouse.click((x + x2) / 2, (y + y2) / 2);
	}
	await cdp.send("DOM.enable");
	await flow.evaluate(() => {
		const field = document.querySelector("textarea");
		field.placeholder = "Tạo quảng cáo, phim ngắn, bảng cảm hứng";
		const drop = document.querySelector("#drop");
		drop.setAttribute("aria-label", "Thêm khung hình đầu");
		window.drops = 0;
		drop.addEventListener("drop", () => window.drops++);
	});
	await flow.waitForFunction(
		() =>
			window.drops === 1 &&
			document.querySelector("textarea").value === "Slow pan",
	);
	assert.equal(await flow.locator("#drop").textContent(), "canh-5.jpg");
	await flow.locator("textarea").fill("");
	await flow.waitForTimeout(1050);
	assert.equal(await flow.locator("textarea").inputValue(), "");
	assert.equal(await flow.evaluate(() => window.drops), 1);
	await flow.reload();
	await flow.locator("aside").waitFor({ state: "visible" });
	await flow.evaluate(() =>
		document
			.querySelector("#drop")
			.setAttribute("aria-label", "Add start frame"),
	);
	await flow.waitForTimeout(1000);
	assert.equal(await flow.locator("#drop").textContent(), "Start frame");
	console.log(
		"PASS auto video prompt, one start frame drop, manual edits and reload",
	);
	await press("Gắn ảnh đầu");
	await flow.locator("#drop").click();
	assert.equal(await flow.locator("#drop").textContent(), "canh-5.jpg");
	await press("Điền prompt");
	await flow.locator("textarea").click();
	assert.equal(await flow.locator("textarea").inputValue(), "Slow pan");
	await press("Lấy video về Studio");
	flow.once("dialog", (d) => d.accept());
	await flow.locator("video").click();
	await page.waitForFunction(() => document.title.startsWith("clip:"));
	assert.equal(
		await page.title(),
		`clip:${Buffer.from("0000ftypclip").toString("base64")}`,
	);
	await page.evaluate(() => {
		const id = crypto.randomUUID();
		document.body.dataset.flowSession = id;
		document.querySelector("button").onclick = () =>
			window.postMessage(
				{
					source: "ns-flow-studio",
					type: "start",
					kind: "image",
					image: undefined,
					slot: 2,
					id,
					prompt: "A vertical still of a blue basket boat",
				},
				location.origin,
			);
	});
	const picTab = ctx.waitForEvent("page");
	await page.getByText("start").click();
	flow = await picTab;
	await flow.waitForURL("https://flow.google.com/");
	await flow.locator("aside").waitFor();
	cdp = await ctx.newCDPSession(flow);
	await cdp.send("DOM.enable");
	const expected = await flow.evaluate(() => {
		const canvas = document.createElement("canvas");
		canvas.width = 80;
		canvas.height = 120;
		const img = new Image();
		img.src = canvas.toDataURL();
		document.body.append(img);
		return img.src.split(",")[1];
	});
	await flow.evaluate(() => {
		const el = document.querySelector("textarea");
		el.placeholder = "Describe the image";
		el.value = "Draft";
		const twin = el.cloneNode();
		twin.value = "";
		el.after(twin);
	});
	await flow.waitForTimeout(1050);
	assert.deepEqual(
		await flow
			.locator("textarea")
			.evaluateAll((els) => els.map((el) => el.value)),
		["Draft", ""],
	);
	await flow
		.locator("textarea")
		.last()
		.evaluate((el) => el.remove());
	await flow.waitForTimeout(1050);
	assert.equal(await flow.locator("textarea").inputValue(), "Draft");
	await flow.evaluate(() => {
		const el = document.createElement("div");
		el.contentEditable = "true";
		el.setAttribute("aria-label", "Nhập câu lệnh");
		el.style.cssText = "width:300px;height:40px";
		document.querySelector("textarea").replaceWith(el);
	});
	await flow.waitForFunction(
		() =>
			document.querySelector("[contenteditable]").textContent ===
			"A vertical still of a blue basket boat",
	);
	console.log(
		"PASS auto image prompt, ambiguous and existing fields protected",
	);
	await press("Lấy ảnh về Studio");
	flow.once("dialog", (d) => d.accept());
	await flow.locator("img").click();
	await page.waitForFunction(() => document.title.startsWith("picture:"));
	assert.equal(await page.title(), `picture:${expected}`);
	console.log(
		"PASS Flow text-to-image job without start frame, full PNG returned",
	);
	await page.evaluate(() => {
		const button = document.querySelector("button");
		button.dataset.flowApprove = "true";
		window.batch = crypto.randomUUID();
		button.textContent = "start 0 credit";
		button.onclick = () => {
			const id = crypto.randomUUID();
			document.body.dataset.flowSession = id;
			window.postMessage(
				{
					type: "start",
					source: "ns-flow-studio",
					id,
					slot: 0,
					batch: window.batch,
					kind: "image",
					prompt: "One blue boat",
				},
				location.origin,
			);
		};
	});
	const opened = ctx.waitForEvent("page");
	await page.getByText("start").click();
	flow = await opened;
	await flow.waitForURL("https://flow.google.com/");
	await flow.locator("aside").waitFor();
	await flow.evaluate(() => {
		const form = document.createElement("form");
		const prompt = document.createElement("textarea");
		prompt.placeholder = "Describe the image";
		const action = document.createElement("button");
		action.type = "button";
		action.textContent = "Generate image · 10 credits";
		window.sent = 0;
		action.onclick = () => {
			window.sent++;
		};
		form.append(prompt, action);
		document.body.replaceChildren(form);
	});
	await flow.waitForFunction(
		() => document.querySelector("textarea").value === "One blue boat",
	);
	for (const label of [
		"Generate image · 10 credits",
		"Generate video · 0 credits",
		"Generate image",
		"Generate image · 0.5 credits",
	]) {
		await flow.locator("button").evaluate((el, value) => {
			el.textContent = value;
		}, label);
		await flow.waitForTimeout(950);
		assert.equal(await flow.evaluate(() => window.sent), 0);
	}
	await flow.locator("button").evaluate((el) => {
		el.textContent = "Generate image · 0 credits";
	});
	await flow.waitForFunction(() => window.sent === 1);
	await flow.waitForTimeout(1700);
	assert.equal(await flow.evaluate(() => window.sent), 1);
	const returned = await flow.evaluate(() => {
		const canvas = document.createElement("canvas");
		canvas.width = 360;
		canvas.height = 640;
		const img = new Image();
		img.src = canvas.toDataURL();
		img.alt = "One blue boat";
		document.body.append(img);
		return img.src.split(",")[1];
	});
	await page.waitForFunction(() => document.title.startsWith("picture:"));
	assert.equal(await page.title(), "picture:" + returned);
	console.log(
		"PASS explicit free image once, automatic return, paid, ambiguous and video actions untouched",
	);
	const continuation = ctx.waitForEvent("page");
	await page.evaluate(() => {
		const id = crypto.randomUUID();
		document.body.dataset.flowSession = id;
		window.postMessage(
			{
				source: "ns-flow-studio",
				type: "start",
				kind: "image",
				batch: window.batch,
				slot: 1,
				prompt: "Another boat",
				id,
			},
			location.origin,
		);
	});
	const second = await continuation;
	await second.waitForURL("https://flow.google.com/");
	await second.locator("aside").waitFor();
	await page.evaluate(() =>
		window.postMessage(
			{
				type: "cancel",
				source: "ns-flow-studio",
				id: document.body.dataset.flowSession,
			},
			location.origin,
		),
	);
	await second.locator("aside").waitFor({ state: "detached" });
	console.log("PASS next scene without click and cancel clears the Flow panel");
	// Simulate a lost first job lookup. Studio must recover without a second click.
	await worker.evaluate(() => {
		const original = globalThis.dispatch;
		globalThis.dispatch = (m, sender) => {
			if (m.type === "get") {
				globalThis.dispatch = original;
				globalThis.lostLookup = true;
				return Promise.resolve(null);
			}
			return original(m, sender);
		};
	});
	const before = ctx.pages().length;
	const thirdTab = ctx.waitForEvent("page");
	await page.getByText("start 0 credit").click();
	const third = await thirdTab;
	await third.waitForURL("https://flow.google.com/");
	await third.locator("aside").waitFor({ timeout: 15000 });
	assert.equal(await worker.evaluate(() => globalThis.lostLookup), true);
	assert.equal(ctx.pages().length, before + 1);
	assert.equal(await third.locator("aside").count(), 1);
	console.log(
		"PASS lost initial lookup recovered automatically on the same Flow tab",
	);
	await third.evaluate(() => {
		document.body.innerHTML =
			'<form><span>Tạo quảng cáo, phim ngắn, bảng cảm hứng</span><textarea></textarea><button type="button">Generate image</button></form>';
		document.querySelector("button").onclick = () => {
			const canvas = document.createElement("canvas");
			canvas.width = 360;
			canvas.height = 640;
			const img = new Image();
			img.src = canvas.toDataURL();
			img.alt = "Generated image";
			img.dataset.prompt = "One blue boat";
			document.body.append(img);
		};
	});
	await third.waitForFunction(
		() => document.querySelector("textarea").value === "One blue boat",
	);
	assert.equal(await third.locator("img").count(), 0);
	await third.locator("button").click();
	await page.waitForFunction(() => document.title.startsWith("picture:"));
	assert.equal(await page.title(), "picture:" + returned);
	console.log(
		"PASS manual generation automatically returns exact data-prompt match",
	);
	// A paid batch is granted by a trusted click for specific slots only.
	await page.evaluate(() => {
		const button = document.querySelector("button");
		delete button.dataset.flowApprove;
		button.dataset.flowCredits = "0,1";
		button.textContent = "Tạo 2 ảnh bằng credit Flow";
		window.batch = crypto.randomUUID();
		window.startCredit = (slot) => {
			const id = crypto.randomUUID();
			document.body.dataset.flowSession = id;
			window.postMessage(
				{
					source: "ns-flow-studio",
					type: "start",
					kind: "image",
					id,
					slot,
					batch: window.batch,
					credits: true,
					prompt: slot === 0 ? "One blue boat" : "Next boat",
				},
				location.origin,
			);
		};
		button.onclick = () => window.startCredit(0);
	});
	const paidTab = ctx.waitForEvent("page");
	await page.getByText("Tạo 2 ảnh bằng credit Flow").click();
	const paid = await paidTab;
	await paid.waitForURL("https://flow.google.com/");
	await paid.locator("aside").waitFor();
	await paid.evaluate(() => {
		document.body.innerHTML =
			'<form><textarea placeholder="Tạo quảng cáo, phim ngắn, bảng cảm hứng"></textarea><button type="button" role="tab" aria-selected="false">Ảnh</button><button type="button" aria-pressed="true">x4</button><button type="button" aria-pressed="true">9:16</button><button type="button" id="send">Generate image · 10 credits</button></form>';
		window.sends = 0;
		document.querySelector("[role=tab]").onclick = (e) =>
			e.target.setAttribute("aria-selected", "true");
		document.querySelector("#send").onclick = () => window.sends++;
	});
	await paid.locator("[aria-selected=true]").waitFor();
	await paid.waitForTimeout(1100);
	assert.equal(await paid.evaluate(() => window.sends), 0);
	await paid.evaluate(() => {
		document.querySelector("[aria-pressed]").textContent = "x1";
		document.querySelector("#send").textContent = "Generate video · 10 credits";
	});
	await paid.waitForTimeout(1100);
	assert.equal(await paid.evaluate(() => window.sends), 0);
	await paid.locator("#send").evaluate((el) => {
		el.textContent = "Generate image · 10 credits";
	});
	await paid.waitForFunction(() => window.sends === 1);
	await paid.waitForTimeout(1100);
	assert.equal(await paid.evaluate(() => window.sends), 1);
	await paid.evaluate(() => {
		const canvas = document.createElement("canvas");
		canvas.width = 360;
		canvas.height = 640;
		const img = new Image();
		img.src = canvas.toDataURL();
		img.alt = "One blue boat";
		document.body.append(img);
		document.querySelector("textarea").value = "";
	});
	await page.waitForFunction(() => document.title.startsWith("picture:"));
	await paid.locator("aside").waitFor({ state: "detached" });
	const count = ctx.pages().length;
	await page.evaluate(() => window.startCredit(1));
	await paid.waitForFunction(
		() => document.querySelector("textarea").value === "Next boat",
	);
	await paid.waitForFunction(() => window.sends === 2);
	const markup = await paid.locator("form").evaluate((el) => el.outerHTML);
	await paid.reload();
	await paid.locator("aside").waitFor();
	await paid.evaluate((html) => {
		document.body.innerHTML = html;
		window.sends = 0;
		document.querySelector("#send").onclick = () => window.sends++;
	}, markup);
	await paid.waitForFunction(
		() => document.querySelector("textarea").value === "Next boat",
	);
	await paid.waitForTimeout(1100);
	assert.equal(await paid.evaluate(() => window.sends), 0);
	assert.equal(ctx.pages().length, count);
	await page.evaluate(() =>
		window.postMessage(
			{
				type: "cancel",
				source: "ns-flow-studio",
				id: document.body.dataset.flowSession,
			},
			location.origin,
		),
	);
	await paid.locator("aside").waitFor({ state: "detached" });
	await page.evaluate(() => window.startCredit(2));
	await page.waitForFunction(() => document.title === "failed:");
	assert.equal(ctx.pages().length, count);
	console.log(
		"PASS scoped credit approval, x4 and video blocked, two images in same tab, stop",
	);
	const projectTab = ctx.waitForEvent("page");
	await page.getByText("Tạo 2 ảnh bằng credit Flow").click();
	const project = await projectTab;
	await project.waitForURL("https://flow.google.com/");
	await project.locator("aside").waitFor();
	await project.evaluate(() => {
		window.steps = [];
		document.body.innerHTML =
			'<input placeholder="Tạo quảng cáo, phim ngắn, bảng cảm hứng"><button aria-label="Bắt đầu tạo" onclick="window.steps.push(99)">→</button><button id="new">Dự án mới</button>';
		document.querySelector("#new").onclick = () => {
			window.steps.push("project");
			document.body.innerHTML =
				'<div><div class="ProseMirror" contenteditable="true" aria-label="Mô tả mục tiêu của bạn"></div><button aria-label="Cài đặt tác nhân"></button><button id="toggle" aria-pressed="true" aria-label="Tác nhân Flow"></button><button class="generate-icon-button" aria-label="Bắt đầu tạo">arrow_forward</button></div>';
			const field = document.querySelector(".ProseMirror");
			document.querySelector(".generate-icon-button").onclick = () =>
				window.steps.push(field.innerText.replace(/\s+/g, " ").trim());
			document.querySelector("#toggle").onclick = (e) => {
				window.steps.push("manual");
				e.target.setAttribute("aria-pressed", "false");
				field.setAttribute("aria-label", "Bạn muốn tạo những gì?");
				field.innerHTML = "<p>One<br>blue</p><p>boat</p>";
				const trigger = document.querySelector("button");
				trigger.className = "settings-trigger-button";
				trigger.setAttribute("aria-label", "Điều kiện kích hoạt cài đặt");
				window.settingsClicks = 0;
				trigger.onclick = () => {
					if (++window.settingsClicks === 1) return;
					const overlay = document.createElement("div");
					overlay.style.cssText = "position:fixed;top:20px;left:20px";
					overlay.innerHTML =
						'<div class="cdk-overlay-backdrop cdk-overlay-backdrop-showing"></div><div class="cdk-overlay-pane"><button role="radio" aria-checked="false"><mat-icon aria-hidden="true">image</mat-icon><span>Hình ảnh</span></button><span id="count-label">x1</span><button role="radio" aria-labelledby="count-label" aria-checked="false">one</button><button class="aspect-ratio-menu-trigger" aria-label="Tỷ lệ khung hình: 9:16">ratio</button></div>';
					document.body.append(overlay);
					trigger.parentElement.setAttribute("aria-hidden", "true");
					overlay.firstChild.onclick = () => {
						trigger.parentElement.removeAttribute("aria-hidden");
						overlay.remove();
					};
					for (const button of overlay.querySelectorAll("[role=radio]"))
						button.onclick = () => {
							window.steps.push(
								button.querySelector("span")?.textContent ??
									document.querySelector("#count-label").textContent,
							);
							button.setAttribute("aria-checked", "true");
						};
				};
			};
		};
	});
	await project.waitForFunction(() => window.steps.length >= 5, null, {
		timeout: 22000,
	});
	assert.equal(await project.evaluate(() => window.settingsClicks), 2);
	assert.deepEqual(await project.evaluate(() => window.steps), [
		"project",
		"manual",
		"Hình ảnh",
		"x1",
		"One blue boat",
	]);
	await page
		.locator("[data-ns-flow-status]")
		.filter({ hasText: "Đã thử gửi" })
		.waitFor();
	await page
		.locator("[data-ns-flow-status]")
		.filter({ hasText: "Flow chưa xác nhận" })
		.waitFor();
	assert.equal(await project.evaluate(() => window.steps.length), 5);
	await project.evaluate(() => {
		const canvas = document.createElement("canvas");
		canvas.width = 360;
		canvas.height = 640;
		const viewport = document.createElement("div");
		viewport.className = "tiles-container";
		viewport.innerHTML =
			'<div class="cdk-virtual-scroll-content-wrapper"><img class="image fluid-image" alt="Ô hiển thị hình ảnh của người dùng"><div class="prompt-text">Different boat</div></div>';
		viewport.querySelector("img").src = canvas.toDataURL();
		document.body.append(viewport);
	});
	await project.waitForTimeout(1100);
	assert.equal(await project.locator("aside").count(), 1);
	await project.locator(".prompt-text").evaluate((el) => {
		el.innerHTML = "One<br>blue boat";
	});
	await page.waitForFunction(() => document.title.startsWith("picture:"));
	assert.equal(await page.title(), "picture:" + returned);
	console.log(
		"PASS multi-line ProseMirror and separate Flow tile prompt, unrelated tile rejected",
	);
	console.log(
		"PASS Vietnamese homepage to new project, agent off, CDK overlay, ProseMirror, submit, Studio status",
	);
	await project.evaluate(() => {
		document.querySelector(".ProseMirror").textContent = "";
	});
	await page.evaluate(() => window.startCredit(1));
	await project.locator("aside").waitFor();
	flow = project;
	cdp = await ctx.newCDPSession(project);
	await cdp.send("DOM.enable");
	await press("Gửi qua Windows");
	await page
		.locator("[data-ns-flow-status]")
		.filter({ hasText: "Windows sẵn sàng" })
		.waitFor({ timeout: 15000 });
	assert.equal(
		await project.evaluate(() => window.steps.includes("Next boat")),
		false,
	);
	await project.locator(".generate-icon-button").click();
	await project.evaluate(() => {
		const row = document.createElement("div");
		row.className = "prompt-text";
		row.textContent = "Next boat";
		document.querySelector(".cdk-virtual-scroll-content-wrapper").append(row);
	});
	await page
		.locator("[data-ns-flow-status]")
		.filter({ hasText: "Flow đã nhận mô tả" })
		.waitFor();
	assert.equal(
		await project.evaluate(
			() => window.steps.filter((step) => step === "Next boat").length,
		),
		1,
	);
	console.log(
		"PASS Windows handoff disables synthetic submit and waits for Flow receipt",
	);
	console.log(
		"PASS unpacked extension, local test pages, image + prompt + returned video, no Google calls",
	);
} finally {
	await ctx.close();
}
