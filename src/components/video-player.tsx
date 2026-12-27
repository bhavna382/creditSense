"use client";

import { useState } from "react";
import { LINK } from "./section";

/** Plays a YouTube video on our page. Nothing loads from YouTube until the user presses play. */
export function VideoPlayer({ href, title, source }: { href: string; title: string; source: string }) {
  const [playing, setPlaying] = useState(false);
  const id = new URL(href).searchParams.get("v");
  const frame = "block aspect-video w-full rounded-2xl border border-line";

  return (
    <div className="max-w-160">
      {playing ? (
        <iframe
          ref={(player) => player?.focus()}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className={`${frame} bg-ink`}
        />
      ) : (
        <button onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`} className={`group ${frame} bg-brand-soft px-4 hover:border-brand`}>
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-brand text-white transition-transform group-hover:scale-105 md:size-19">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-5 md:size-8"><path d="M7 4v16l13-8z" /></svg>
          </span>
          <span className="mt-2 block text-base leading-snug font-semibold md:mt-4 md:text-xl">{title}</span>
        </button>
      )}
      <p className="mt-2 text-base text-muted">
        {source} <a href={href} target="_blank" rel="noreferrer" className={LINK}>Watch on YouTube</a>
      </p>
    </div>
  );
}
