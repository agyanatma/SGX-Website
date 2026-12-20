"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { dict } from "@/lib/i18n";
import type { Card } from "./card/render";

const CardDialog = dynamic(() => import("./card/dialog"), {
  loading: () => <span role="status">…</span>,
  ssr: false,
});

export function ShareButton({ card }: { card: Card }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="share">
      <button type="button" className="button button-line" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {dict(card.lang).player.share}
      </button>
      {open && <CardDialog card={card} close={() => setOpen(false)} />}
    </div>
  );
}
