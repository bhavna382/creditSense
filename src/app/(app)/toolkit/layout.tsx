import Link from "next/link";

/** White page with a back link, like the dispute guide. */
export default function ToolkitLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-white pb-20 leading-relaxed">
      <p className="border-b border-line px-5 py-3 text-sm font-semibold"><Link href="/home" className="text-brand hover:underline">← Dashboard</Link></p>
      <article>{children}</article>
    </div>
  );
}
