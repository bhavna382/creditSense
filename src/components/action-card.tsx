type Props = { title: string; value?: string; detail: string; cta: string; onClick: () => void };

/** The large, fully clickable card used for every action in the app. */
export function ActionCard({ title, value, detail, cta, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className="flex w-full flex-col items-start rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand hover:shadow-md"
    >
      <span className="block text-lg font-semibold">{title}</span>
      {value && <span className="mt-1 block text-3xl font-bold tracking-tight">{value}</span>}
      <span className="mt-1 block text-muted">{detail}</span>
      <span className="mt-auto pt-4 text-sm font-semibold text-brand">{cta} →</span>
    </button>
  );
}
