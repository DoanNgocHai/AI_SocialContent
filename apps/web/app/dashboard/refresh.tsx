"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
export default function Refresh() {
	const router = useRouter();
	const [pending, start] = useTransition();
	return (
		<button
			type="button"
			disabled={pending}
			onClick={() => start(() => router.refresh())}
		>
			{pending ? "Đang kiểm tra…" : "Kiểm tra lại"}
		</button>
	);
}
