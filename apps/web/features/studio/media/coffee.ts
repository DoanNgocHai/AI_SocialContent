// Original illustrations and Vietnamese narration for the offline Studio example.
export const coffee = [
	"Chỉ với một chiếc phin nhỏ, bạn có thể pha cà phê sữa đá ngay tại nhà.",
	"Tráng phin bằng nước nóng. Cho hai thìa sữa đặc vào đáy ly.",
	"Thêm cà phê vào phin. Gõ nhẹ cho đều rồi đặt nắp gài.",
	"Rót một chút nước nóng, chờ cà phê nở rồi châm thêm nước.",
	"Đợi từng giọt cà phê rơi xuống. Khuấy đều cho lớp sữa tan hết.",
	"Cho đá vào ly. Vậy là bạn đã có một ly cà phê sữa đá thơm ngon.",
];

export function artwork(n: number) {
	const [bg, ground, ink, light] = [
		["#f7bb57", "#b74722", "#4a241b", "#fff4d6"],
		["#f4e6bf", "#37766a", "#133e37", "#ffb05d"],
		["#f38d51", "#6b3026", "#481c1f", "#fff4cf"],
		["#bcdacb", "#1d5b58", "#203631", "#f9c45d"],
		["#edbb96", "#7e3926", "#471c26", "#fff3d6"],
		["#f5d46c", "#208171", "#173e39", "#fff1cc"],
	][n];
	const title = [
		"Cà phê sữa đá",
		"Tráng phin",
		"Nén thật nhẹ",
		"Ủ cà phê",
		"Giọt đậm đà",
		"Thêm đá",
	][n];
	const ice = (x: number, y: number, r: number) =>
		`<g transform="translate(${x} ${y}) rotate(${r})"><rect width="82" height="82" rx="16" fill="#e6faf4" fill-opacity=".68" stroke="#fffbe6" stroke-width="5"/><path d="M12 48V14H54" stroke="white" stroke-width="6" stroke-linecap="round" fill="none"/></g>`;
	const beans = Array.from(
		{ length: 9 },
		(_, i) =>
			`<g transform="translate(${95 + i * 65} ${880 - (i % 3) * 19}) rotate(${i * 51})"><ellipse rx="23" ry="15" fill="#521f15"/><path d="M-20 0 Q0 -12 20 0" stroke="#cf8b50" fill="none" stroke-width="3"/></g>`,
	).join("");
	const filter = `<g stroke="#3c3833" stroke-width="7" stroke-linejoin="round"><rect x="151" y="515" width="418" height="33" rx="15" fill="#b7c8c2"/><path d="M218 343H502L485 515H235Z" fill="#c8d2cb"/><path d="M263 365L274 493M297 367L307 492" stroke="#fff6dc" stroke-width="19"/><path d="M455 367L443 493" stroke="#809491" stroke-width="34"/><ellipse cx="360" cy="345" rx="142" ry="28" fill="${n === 2 || n === 3 ? "#54291d" : "#f8f0cc"}"/>${n === 4 ? '<rect x="339" y="301" width="42" height="41" rx="12" fill="#c8d2cb"/>' : ""}</g>`;
	const full = n === 0 || n === 5;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280">
 <rect width="720" height="1280" fill="${bg}"/>
 <circle cx="360" cy="525" r="286" fill="${light}"/>
 <path d="M0 648 Q310 542 720 664V1280H0Z" fill="${ground}"/>
 <g fill="${ink}" font-family="DejaVu Sans,Arial,sans-serif" text-anchor="middle"><text x="360" y="103" font-size="21" font-weight="bold" letter-spacing="7">BẾP NHÀ    /    0${n + 1}</text><text x="360" y="189" font-weight="bold" font-size="56">${title}</text></g>
 <g fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"><path d="M0 288Q155 366 180 588M720 245Q589 302 569 477"/></g>
 <g fill="${ink}"><path d="M95 394Q-20 396 -5 300Q81 326 95 394 M130 448Q68 345 120 293Q169 356 130 448 M161 513Q58 522 48 425Q138 443 161 513 M622 328Q639 215 708 221Q691 308 622 328M600 370Q708 287 741 342Q679 429 600 370"/></g>
 <ellipse cx="364" cy="805" rx="238" ry="41" fill="#321816" opacity=".38"/>
 <g transform="${full ? "translate(-106 -250) scale(1.3)" : ""}">
 <path d="M207 536 L240 779 Q244 812 360 812 Q476 812 480 779 L513 536Z" fill="#fcf7e3" fill-opacity=".77" stroke="#3c3833" stroke-width="7"/>
 <path d="M246 717Q360 753 474 717L468 774Q360 808 252 774Z" fill="#fff2c3"/>
 ${full || n === 4 ? `<path d="M231 ${full ? 581 : 673}H489L472 723Q360 762 248 723Z" fill="${n === 5 ? "#b45627" : "#713018"}"/><ellipse cx="360" cy="${full ? 581 : 673}" rx="${full ? 129 : 116}" ry="24" fill="#341813"/>` : ""}
 ${full ? ice(248, 558, -17) + ice(354, 558, 14) + ice(404, 635, -13) : ""}
 <path d="M243 569L262 713" stroke="white" stroke-width="10" stroke-linecap="round" opacity=".7"/>
 </g>
 ${full ? '<path d="M388 475L466 296L548 261" fill="none" stroke="#37251c" stroke-width="19" stroke-linejoin="round"/>' : filter}
 ${n === 3 ? '<path d="M532 228Q373 214 364 342" stroke="#60adbe" stroke-width="18" fill="none" stroke-linecap="round"/>' : ""}
 ${n === 2 ? '<path d="M255 241L360 280" stroke="#684531" stroke-width="17"/><ellipse cx="378" cy="283" rx="58" ry="16" fill="#422214"/>' : ""}
 ${n === 1 ? '<path d="M287 278q25 -23 0 -49 M351 278q25 -23 0 -49 M415 278q25 -23 0 -49" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>' : ""}
 ${n === 4 ? '<path d="M360 560 Q325 621 360 621 Q395 621 360 560" fill="#401b12"/>' : ""}
 ${n === 5 ? ice(272, 249, 13) : ""}
 ${beans}</svg>`;
	return new Blob([svg], { type: "image/svg+xml" });
}
