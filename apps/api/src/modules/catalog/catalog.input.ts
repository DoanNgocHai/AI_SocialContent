import {
	NotFoundException,
	UnprocessableEntityException,
} from "@nestjs/common";
import {
	BrandCreate,
	BrandUpdate,
	ChannelCreate,
	ChannelUpdate,
	ConnectionCreate,
	ConnectionUpdate,
	GroupCreate,
	GroupUpdate,
} from "@ns/contracts";
export type Resource = "brands" | "groups" | "connections" | "channels";
export type Action = "create" | "update" | "delete";

export const schemas = {
	brands: { create: BrandCreate, update: BrandUpdate },
	groups: { create: GroupCreate, update: GroupUpdate },
	connections: { create: ConnectionCreate, update: ConnectionUpdate },
	channels: { create: ChannelCreate, update: ChannelUpdate },
};

export function parse<T>(
	schema: {
		safeParse(value: unknown): { success: true; data: T } | { success: false };
	},
	value: unknown,
) {
	const parsed = schema.safeParse(value);
	if (!parsed.success) throw new UnprocessableEntityException();
	return parsed.data;
}

export function resource(value: string): Resource {
	switch (value) {
		case "brands":
		case "groups":
		case "connections":
		case "channels":
			return value;
		default:
			throw new NotFoundException();
	}
}
