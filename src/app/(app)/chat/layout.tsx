import Link from "next/link";

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <p className="sticky top-0 z-[5] border-b border-line bg-white px-4 py-3 text-sm font-semibold md:px-8">
        <Link href="/home/chats" className="text-brand hover:underline">← All chats</Link>
      </p>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
