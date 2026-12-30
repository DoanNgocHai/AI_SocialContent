import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { Login } from "@ns/contracts";
import { database, passwordHash, settings } from "@ns/database";

const output = ".local/owner-login.txt";
const email = "owner@nextsocial.test";
const workspace = "NextSocial Local";

async function createOwner() {
	process.loadEnvFile(process.argv[2] ?? ".env");
	const { DATABASE_URL } = settings.parse(process.env);
	const { APP_BASE_URL } = process.env;
	const web = new URL(APP_BASE_URL);
	const local = ["localhost", "127.0.0.1"];
	if (
		!local.includes(web.hostname) ||
		!local.includes(new URL(DATABASE_URL).hostname)
	) {
		throw new Error("Use a local web and database");
	}

	const password = randomBytes(24).toString("base64url");
	Login.parse({ email, password });
	const hash = await passwordHash(password);
	const db = database();
	try {
		if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
			throw new Error(
				"Local Owner already exists. Use its existing credentials.",
			);
		}
		await mkdir(".local", { recursive: true });
		await writeFile(
			output,
			`URL: ${new URL("/workspaces", web)}\nEmail: ${email}\nPassword: ${password}\nWorkspace: ${workspace}\n`,
			{ flag: "wx", mode: 0o600 },
		);
		try {
			await db.user.create({
				data: {
					email,
					passwordHash: hash,
					memberships: {
						create: {
							role: "OWNER",
							workspace: { create: { name: workspace } },
						},
					},
				},
			});
		} catch {
			await unlink(output);
			throw new Error(
				"Could not create the local Owner. Check database availability and migrations.",
			);
		}
		console.log(`Local Owner created. Credentials saved to ${output}`);
	} finally {
		await db.$disconnect();
	}
}

createOwner().catch((error) => {
	if (error.code === "EEXIST")
		console.error(
			`${output} already exists. Existing credentials were preserved.`,
		);
	else if (
		[
			"Local Owner already exists. Use its existing credentials.",
			"Use a local web and database",
			"Could not create the local Owner. Check database availability and migrations.",
		].includes(error.message)
	)
		console.error(error.message);
	else
		console.error(
			"Could not prepare the local Owner. Check local configuration, database and file permissions.",
		);
	process.exitCode = 1;
});
