"use client";

import { useState } from "react";
import { Modal } from "./modal";

type Props = { label: string; className: string; title: string; detail: string; confirm: string; onConfirm: () => void };

/** A button for something that can't be undone. It asks first. */
export function ConfirmButton({ label, className, title, detail, confirm, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button onClick={() => setAsking(true)} className={className}>{label}</button>
      {asking && (
        <Modal title={title} onClose={() => setAsking(false)}>
          {(close) => (
            // The pop-up sits inside the button's row, so it must not copy that row's text style.
            <div className="space-y-6 text-left text-base font-normal">
              <p>{detail} This can&apos;t be undone.</p>
              <div className="flex flex-wrap justify-end gap-3">
                <button onClick={close} className="rounded-xl border border-line bg-white px-5 py-2.5 font-semibold hover:bg-canvas">Cancel</button>
                <button onClick={() => { close(); onConfirm(); }} className="rounded-xl bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800">{confirm}</button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
