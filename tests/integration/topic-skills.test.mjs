import { topicRequest, studioTopic } from "@ns/contracts";
import { editorialFixture } from "./editorial-fixture.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createStoryboard } from "../../apps/api/dist/modules/ai/storyboard.js";

test("edited knowledge prompt reaches the provider with matching structure and domain", async (t) => {
	const content = JSON.stringify(
		editorialFixture(
			JSON.parse(readFileSync("tests/fixtures/sky-example.json", "utf8")),
		),
	);
	const transport = t.mock.method(globalThis, "fetch", async () =>
		Response.json({ choices: [{ message: { content } }] }),
	);
	const command = {
		task: "creative",
		mode: "topic",
		instruction: "Dẫn chuyện bằng một câu hỏi ngắn.",
		packId: "knowledge@1",
		model: "openai:offline",
		text: JSON.stringify({
			topic: "Vì sao ánh sáng bị tán xạ?",
			pace: 6,
			direction: "",
			style: "",
		}),
	};
	const provider = { provider: "openai", model: "offline", key: "unused" };
	const { result } = await createStoryboard(command, provider);
	assert.equal(result.task, "creative");
	assert.equal(result.output.shots.length, 18);
	const system = JSON.parse(transport.mock.calls[0].arguments[1].body)
		.messages[0].content;
	assert.ok(system.includes(command.instruction));
	assert.match(system, /điều kiện giới hạn/);
	for (const section of ["observe", "explain", "apply", "answer"])
		assert.ok(system.includes(section));
	const bad = await createStoryboard({ ...command, text: "{}" }, provider);
	assert.equal(bad.result.reason, "INVALID_OUTPUT");
	assert.equal(transport.mock.callCount(), 1);
});

const example = () =>
	editorialFixture({
		shots: JSON.parse(readFileSync("specs/fixtures/topic-output.json", "utf8"))
			.shots,
	});
test("What If, audience, requirements and editorial checks use the same single request", async (t) => {
	const brief = {
		topic: "Nếu bạn không nhớ lần đầu pha cà phê?",
		facts: "Chỉ có chiếc phin.",
		mustCover: "Nêu giới hạn ký ức.",
		goal: "Kể chuyện",
		audience: "Bạn trẻ",
		direction: "Máy tĩnh",
		style: "Cận cảnh",
		pace: 4,
	};
	const model = "openai:offline",
		instruction = "Kể như hồi ký.";
	const request = topicRequest("auto@1", instruction, brief);
	assert.equal(request.whatIf, true);
	assert.deepEqual(JSON.parse(request.text), brief);
	assert.equal(
		request.system,
		studioTopic("auto@1", brief.topic, instruction).system,
	);
	assert.ok(!request.system.includes(brief.facts));
	const response = example();
	response.editorial.selected = 2;
	response.editorial.hooks[1].opening = brief.topic;
	response.shots[0].narration = brief.topic;
	const mock = t.mock.method(globalThis, "fetch", async () =>
		Response.json({
			choices: [{ message: { content: JSON.stringify(response) } }],
		}),
	);
	const command = {
		task: "creative",
		mode: "topic",
		packId: "auto@1",
		text: request.text,
		model,
		instruction,
	};
	const provider = { provider: "openai", model: "offline", key: "unused" };
	const good = await createStoryboard(command, provider);
	assert.equal(mock.mock.callCount(), 1);
	const body = JSON.parse(mock.mock.calls[0].arguments[1].body);
	assert.ok(body.messages[0].content.startsWith(request.system));
	assert.equal(body.messages[1].content, request.text);
	assert.equal(good.summary.angle, "PREDICT");
	assert.deepEqual(good.result.output, {
		mode: "topic",
		shots: response.shots,
	});
	response.editorial.selected = 1;
	const bad = await createStoryboard(command, provider);
	assert.equal(bad.result.reason, "INVALID_OUTPUT");
	assert.equal(mock.mock.callCount(), 2);
});
test("inconsistent hooks, missing payoff, repeated frames and forged review status stop generation", () => {
	const request = studioTopic("auto@1", "Pha cà phê", "Theo từng bước");
	for (const edit of [
		(f) => {
			f.editorial.hooks[1].opening = f.editorial.hooks[0].opening.toUpperCase();
		},
		(f) => {
			f.editorial.hooks[1].angle = "VISUAL";
		},
		(f) => {
			f.editorial.payoff = 24;
		},
		(f) => {
			f.editorial.hooks.pop();
		},
		(f) => {
			f.shots.at(-1).narration = "Vậy kết quả ra sao?";
		},
		(f) => {
			f.shots[1].visual = f.shots[0].visual + "!";
		},
		(f) => {
			f.editorial.verified = true;
		},
		(f) => {
			delete f.editorial;
		},
	]) {
		const response = example();
		edit(response);
		assert.throws(() => request.parse(response));
	}
	assert.throws(() =>
		studioTopic("auto@1", "Nếu thay chiếc phin?", "Kể chuyện").parse(example()),
	);
});
