import Image from "next/image";
import type { Card } from "@/lib/cards";
import { Icon } from "./icons";

/** `trim` cuts off empty space above and below the card in the file. `zoom` makes up for space on every side. */
type Picture = { width: number; height: number; trim?: string; zoom?: string };
const PICTURES: Record<string, Picture> = {
  "idfc-wow": { width: 576, height: 475, zoom: "scale-125" },
  "kotak-dream": { width: 441, height: 453, zoom: "scale-115" },
  "sbi-unnati": { width: 303, height: 189 },
  "icici-platinum": { width: 613, height: 561, trim: "aspect-[613/387] object-cover" },
  "hdfc-pixel-go": { width: 500, height: 500, zoom: "scale-135 [clip-path:inset(11%)]" },
  "suryoday-platinum": { width: 367, height: 544, zoom: "scale-110" },
  "utkarsh-supercard": { width: 1200, height: 751 },
  "idfc-millennia": { width: 214, height: 327 },
  "icici-platinum-chip": { width: 613, height: 561, trim: "aspect-[613/387] object-cover" },
  "icici-amazon": { width: 613, height: 561, trim: "aspect-[613/387] object-cover" },
  "sbi-simplysave": { width: 172, height: 270 },
};

/** The files are wide, tall or tilted, so each one is centred in a space of the same size. A card without a picture gets a plain icon. */
export function CardImage({ card, className }: { card: Card; className: string }) {
  const picture = PICTURES[card.id];
  return (
    <div className={`flex items-center justify-center ${className}`}>
      {picture ? (
        <Image src={`/cards/${card.id}.png`} alt="" width={picture.width} height={picture.height} className={`h-auto max-h-full w-auto max-w-full rounded-lg ${picture.trim ?? ""} ${picture.zoom ?? ""}`} />
      ) : (
        <span className="flex aspect-[1.586] w-4/5 max-w-60 items-center justify-center rounded-lg bg-brand-soft text-brand"><Icon name="card" className="size-8" /></span>
      )}
    </div>
  );
}
