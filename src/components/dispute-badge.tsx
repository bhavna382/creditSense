import { track, type Tracker } from "@/lib/disputes";
import { todayInIndia } from "@/lib/reminder";
import type { Dispute } from "@/lib/store";

const STYLE: Record<Tracker["state"], string> = {
  "to raise": "bg-amber-100 text-amber-900",
  waiting: "bg-white text-brand ring-1 ring-brand/30",
  late: "bg-red-100 text-red-800",
  corrected: "bg-green-100 text-green-800",
  "not changed": "bg-red-100 text-red-800",
  reported: "bg-green-100 text-green-800",
};

export function DisputeBadge({ dispute }: { dispute: Dispute }) {
  const { state, label } = track(dispute, todayInIndia());
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STYLE[state]}`}>{label}</span>;
}
