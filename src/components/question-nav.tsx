"use client";

import { useEffect, useRef, useState } from "react";

/** Jumps between the questions on a page and marks the one being read. A side menu on a laptop, a row on top on a phone. */
export function QuestionNav({ questions }: { questions: { id: string; title: string }[] }) {
  const [active, setActive] = useState(questions[0].id);
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    function update() {
      const passed = questions.filter(({ id }) => document.getElementById(id)!.getBoundingClientRect().top < window.innerHeight * 0.35);
      const page = row.current!.closest("main")!;
      const atEnd = page.scrollTop > 0 && page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
      setActive((atEnd ? questions.at(-1)! : (passed.at(-1) ?? questions[0])).id);
    }
    // The page scrolls inside <main>, and scroll events don't bubble, so listen on the way down.
    document.addEventListener("scroll", update, true);
    return () => document.removeEventListener("scroll", update, true);
  }, [questions]);

  /** On a phone, keeps the marked question in view. */
  useEffect(() => {
    const link = row.current!.querySelector<HTMLElement>("[aria-current]")!;
    row.current!.scrollTo({ left: link.offsetLeft - 20, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Questions on this page" className="sticky top-0 z-10 -mx-5 border-b border-line bg-white md:top-8 md:mx-0 md:self-start md:border-0">
      <ul ref={row} className="flex gap-1 overflow-x-auto [scrollbar-width:none] px-5 py-2.5 md:flex-col md:p-0">
        {questions.map(({ id, title }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={id === active ? "location" : undefined}
              className={`block rounded-xl px-4 py-2.5 font-semibold transition-colors ${id === active ? "bg-brand-soft text-brand" : "text-muted hover:bg-canvas hover:text-ink"}`}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
