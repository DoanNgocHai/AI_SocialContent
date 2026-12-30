import { type VieNeuVoice, VieNeuCatalog } from "@ns/contracts";
import { useState, useEffect } from "react";
import { request } from "../../lib/api";

export function useVieNeu(apiBase: string, path: string, enabled: boolean) {
	const [voices, set] = useState<VieNeuVoice[]>([]);
	const [failed, fail] = useState(false);
	useEffect(() => {
		if (!enabled || failed) return;
		const ctrl = new AbortController();
		request(apiBase, path + "/vieneu", { signal: ctrl.signal }, 15000)
			.then((raw) => {
				if (!ctrl.signal.aborted) set(VieNeuCatalog.parse(raw).voices);
			})
			.catch(() => {
				if (!ctrl.signal.aborted) fail(true);
			});
		return () => ctrl.abort();
	}, [enabled, apiBase, path, failed]);
	return { voices, failed, retry: () => fail(false) };
}
const zones = [
	["north", "Miền Bắc"],
	["central", "Miền Trung"],
	["south", "Miền Nam"],
	["", "Khác"],
] as const;
export function VoiceGroups({
	voices,
	prefix = "",
}: {
	voices: VieNeuVoice[];
	prefix?: string;
}) {
	return zones.map(([key, label]) => {
		const list = voices.filter((v) => (v.region ?? "") === key);
		return list.length ? (
			<optgroup key={key} label={"VieNeu · " + label}>
				{list.map((v) => (
					<option key={v.id} value={prefix + v.id}>
						{v.name}
						{v.gender === "male"
							? " · Nam"
							: v.gender === "female"
								? " · Nữ"
								: ""}
					</option>
				))}
			</optgroup>
		) : null;
	});
}
const normalized = (value: string) =>
	value
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replaceAll("đ", "d");
export function VieNeuPicker({
	voices,
	voice,
	select,
}: {
	voices: VieNeuVoice[];
	voice: string;
	select: (id: string) => void;
}) {
	const [q, search] = useState("");
	const [region, zone] = useState("");
	const [gender, kind] = useState("");
	const matches = (term: string, r: string, g: string) =>
		voices.filter(
			(v) =>
				(!r || v.region === r) &&
				(!g || v.gender === g) &&
				normalized(v.name + " " + v.description).includes(
					normalized(term.trim()),
				),
		);
	const list = matches(q, region, gender);
	function filter(term: string, r: string, g: string) {
		search(term);
		zone(r);
		kind(g);
		const rows = matches(term, r, g);
		select(rows.some((x) => x.id === voice) ? voice : (rows[0]?.id ?? ""));
	}
	const row = list.find((v) => v.id === voice);
	return (
		<>
			<div className="voice-filters">
				<label>
					Tìm giọng
					<input
						type="search"
						placeholder="Tên, kể chuyện, tin tức…"
						value={q}
						onChange={(e) => filter(e.target.value, region, gender)}
					/>
				</label>
				<label>
					Vùng miền
					<select
						value={region}
						onChange={(e) => filter(q, e.target.value, gender)}
					>
						<option value="">Tất cả</option>
						{zones
							.filter(([id]) => id)
							.map(([id, label]) => (
								<option key={id} value={id}>
									{label}
								</option>
							))}
					</select>
				</label>
				<label>
					Giới tính
					<select
						value={gender}
						onChange={(e) => filter(q, region, e.target.value)}
					>
						<option value="">Tất cả</option>
						<option value="female">Nữ</option>
						<option value="male">Nam</option>
					</select>
				</label>
			</div>
			<label>
				Giọng VieNeu · {list.length} kết quả
				<select
					value={voice}
					disabled={!list.length}
					onChange={(e) => select(e.target.value)}
				>
					{!list.length && <option value="">Không có giọng phù hợp</option>}
					<VoiceGroups voices={list} />
				</select>
			</label>
			{row && <small>{row.description}</small>}
		</>
	);
}
