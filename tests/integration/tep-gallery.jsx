import { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../apps/web/app/style.css";
import "../../apps/web/app/v21.css";
import "../../apps/web/features/studio/film.css";
import { SequenceGallery } from "../../apps/web/features/studio/sequence/sequence-gallery";

function Gallery() {
	const [view, set] = useState(window.initial),
		[index, select] = useState(0),
		[error, show] = useState("");
	async function persist(sequence, revision) {
		const res = await fetch("/save", {
			method: "POST",
			body: JSON.stringify({ sequence, revision }),
		});
		if (!res.ok) throw Error("stale");
		const next = await res.json();
		set(next);
		return next.revision;
	}
	return (
		<>
			<output>{error}</output>
			<SequenceGallery
				apiBase={location.origin}
				path="board"
				plan={view.board.sequence}
				revision={view.revision}
				index={index}
				select={select}
				persist={persist}
				run={async (job) => {
					try {
						await job();
					} catch (e) {
						show(e.message);
					}
				}}
				direction={() => "fixture"}
				approvePage={(start) =>
					persist(
						{
							...view.board.sequence,
							shots: view.board.sequence.shots.map((s, i) =>
								i >= start && i < start + 8 && s.image
									? { ...s, image: { ...s.image, approved: true } }
									: s,
							),
						},
						view.revision,
					)
				}
			/>
		</>
	);
}
createRoot(document.querySelector("main")).render(<Gallery />);
