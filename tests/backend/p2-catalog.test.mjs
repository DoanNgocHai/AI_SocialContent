import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
	Brand,
	BrandCreate,
	CatalogMutationKey,
	Channel,
	ChannelCreate,
	ChannelGroup,
	ChannelPage,
	ChannelUpdate,
	ConnectionCreate,
	SimulateConsent,
	GroupCreate,
	GroupUpdate,
	SimulatedConnection,
} from "@ns/contracts";

const data = JSON.parse(
	readFileSync(
		new URL("../../specs/fixtures/p2-catalog.json", import.meta.url),
		"utf8",
	),
);

test("catalog and mutation fixtures use the public P2 shapes", () => {
	assert.deepEqual(Brand.parse(data.brand), data.brand);
	assert.deepEqual(ChannelGroup.parse(data.group), data.group);
	for (const value of data.connections)
		assert.deepEqual(SimulatedConnection.parse(value), value);
	for (const value of data.channels)
		assert.deepEqual(Channel.parse(value), value);
	for (const [schema, value] of [
		[BrandCreate, data.inputs.brand],
		[GroupCreate, data.inputs.group],
		[ConnectionCreate, data.inputs.connection],
		[ChannelCreate, data.inputs.channel],
		[ChannelUpdate, data.inputs.channelUpdate],
	])
		assert.deepEqual(schema.parse(value), value);
	assert.deepEqual(
		ChannelPage.parse({ items: data.channels, nextCursor: null }).items,
		data.channels,
	);
	assert.deepEqual(
		ChannelPage.parse(data.pagination.empty),
		data.pagination.empty,
	);
});

test("catalog rejects scope injection, live access, invalid identifiers and empty writes", () => {
	const [{ id }] = data.channels;
	for (const [schema, value] of [
		[ChannelCreate, { ...data.inputs.channel, workspaceId: "another" }],
		[ChannelCreate, { ...data.inputs.channel, platform: "unknown" }],
		[ChannelCreate, { ...data.inputs.channel, externalId: "" }],
		[
			ChannelCreate,
			{ ...data.inputs.channel, capabilities: { canSync: true } },
		],
		[ConnectionCreate, { ...data.inputs.connection, secretRef: "example" }],
		[SimulatedConnection, { ...data.connections[0], mode: "live" }],
		[GroupCreate, { ...data.inputs.group, channelIds: [id, id] }],
		[GroupUpdate, {}],
		[ChannelUpdate, {}],
		[ChannelUpdate, { externalId: "other" }],
		[ChannelPage, { items: [], nextCursor: "" }],
		[BrandCreate, { name: "  " }],
		[CatalogMutationKey, "forbidden / separator"],
	])
		assert.equal(schema.safeParse(value).success, false);
	assert.equal(
		CatalogMutationKey.safeParse("catalog:operation-1").success,
		true,
	);
});

test("fixture relations identify a group and matching connections across all three platforms", () => {
	assert.deepEqual(
		data.channels.map(({ id }) => id),
		data.group.channelIds,
	);
	for (const channel of data.channels) {
		assert.equal(channel.brandId, data.brand.id);
		assert.ok(channel.groupIds.includes(data.group.id));
		assert.equal(
			data.connections.find(({ id }) => id === channel.connectionId)?.provider,
			channel.platform,
		);
	}
	assert.equal(data.delivery.mode, "simulation");
	assert.equal(data.delivery.status, "UNKNOWN");
});

test("simulation accepts the documented scenarios and rejects client-supplied scopes", () => {
	for (const fixture of data.consent)
		assert.deepEqual(SimulateConsent.parse(fixture), fixture);
	assert.equal(
		SimulateConsent.safeParse({
			outcome: "success",
			scopes: ["videos:publish"],
		}).success,
		false,
	);
});
