import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { artwork, coffee } from "../../apps/web/features/studio/media/coffee.ts";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const prompts = [
	"Slow push towards the glass of iced Vietnamese coffee. The ice shifts gently and tiny droplets form on the glass.",
	"A wisp of steam curls above the warm metal filter. Slowly tilt the camera down towards the milk in the glass.",
	"Ground coffee settles evenly in the filter. Slowly move closer to the texture of the grounds.",
	"A thin stream of hot water flows into the filter as the coffee blooms and steam rises.",
	"Animate a single dark coffee drop slowly falling from the filter into the glass. Show the ripple at the surface.",
	"Ice settles in the finished milk coffee. Finish with a slow pull back, sunlight glinting on the glass.",
];
const scenes = [];
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
	const page = await browser.newPage({ offline: true });
	for (const [i, prompt] of prompts.entries()) {
		const png = await page.evaluate(
			async (svg) => {
				const image = new Image();
				image.src = URL.createObjectURL(
					new Blob([svg], { type: "image/svg+xml" }),
				);
				await image.decode();
				const c = document.createElement("canvas");
				c.width = 720;
				c.height = 1280;
				c.getContext("2d").drawImage(image, 0, 0);
				return c.toDataURL().split(",")[1];
			},
			await artwork(i).text(),
		);
		scenes.push({
			png,
			subtitle: coffee[i],
			prompt: `${prompt} Keep the original illustration style, layout and text unchanged. No new text or music.`,
		});
	}
} finally {
	await browser.close();
}
const args =
	"run --rm -i --network none --read-only --cap-drop ALL --security-opt no-new-privileges=true --user 65534:65534 --tmpfs /tmp:rw,noexec,nosuid,nodev,size=64m,mode=1777 --pids-limit 48 --cpus 1 --memory 512m --entrypoint python nextsocial-flow:trial -I -c".split(
		" ",
	);
const run = spawnSync(
	"docker",
	[...args, readFileSync("infra/flow-trial/check.py", "utf8")],
	{ input: JSON.stringify(scenes), encoding: "utf8", timeout: 240000 },
);
if (run.status !== 0) throw run.error ?? Error(run.stderr);
const plans = JSON.parse(run.stdout);
for (const [i, s] of scenes.entries()) s.options = plans[i];
const dir = ".local/flow-trial";
mkdirSync(dir, { recursive: true });
for (const [i, s] of scenes.entries())
	writeFileSync(`${dir}/scene-0${i + 1}.png`, Buffer.from(s.png, "base64"));
const html = readFileSync("infra/flow-trial/template.html", "utf8").replace(
	"/*SCENES*/",
	() => JSON.stringify(scenes).replaceAll("<", "\\u003c"),
);
writeFileSync(`${dir}/index.html`, html);
console.log(
	`PASS 6 scenes, 12 offline gflow request keys, network disabled. ${dir}/index.html`,
);
