"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import gsap from "gsap";
import { dict } from "@/lib/i18n";
import { formats, render, type Card, type Format } from "./render";
import s from "./dialog.module.css";

type Props = { card: Card; close: () => void };
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function download(file: File) {
  const a = document.createElement("a");
  a.download = file.name;
  a.href = URL.createObjectURL(file);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function CardDialog({ card, close }: Props) {
  const en = card.lang === "en",
    t = dict(card.lang).player;
  const key = "sgx:card:" + card.slug;
  const [art, setArt] = useState(() => {
    const stored = read(key + ":art");
    return card.artwork.find((a) => a.image === stored) ?? card.artwork[0];
  });
  const [format, setFormat] = useState<Format>(() => formats.find((f) => f === read(key + ":format")) ?? "Kartu");
  const [flipped, flip] = useState(false);
  const [status, message] = useState("");
  const [retry, attempt] = useState(0);
  const [failed, fail] = useState(false);
  const [result, ready] = useState<Awaited<ReturnType<typeof render>> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    front = useRef<HTMLSpanElement>(null),
    back = useRef<HTMLSpanElement>(null),
    tilt = useRef<HTMLSpanElement>(null);
  const start = useRef<{ x: number; y: number; drag: boolean } | null>(null);
  const revealed = useRef(false);
  const interactive = format === "Kartu";
  const formatLabel = (f: Format) => (f === "Kartu" && en ? "Card" : f);
  const flipLabel = flipped ? (en ? "Show front" : "Lihat depan") : en ? "Flip card" : "Balik kartu";
  const selected = flipped ? result?.backFile : result?.file;

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    return () => {
      el.close();
      gsap.killTweensOf(el.querySelectorAll("*"));
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    ready(null);
    fail(false);
    message("");
    try {
      localStorage.setItem(key + ":format", format);
      localStorage.setItem(key + ":art", art.image);
    } catch {
      /* Private browsing */
    }
    render(card, art, format, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const face = front.current!;
        const old = face.querySelector("canvas[data-art]");
        face.replaceChildren(...data.layers);
        back.current!.replaceChildren();
        if (data.back) back.current!.append(data.back);
        if (!reduced()) {
          if (!revealed.current) {
            if (interactive) face.classList.add(s.sweep);
            gsap.from(tilt.current, {
              rotateY: -50,
              rotateX: 12,
              scale: 0.8,
              opacity: 0,
              duration: 0.8,
              ease: "power3.out",
            });
            gsap.fromTo(
              dialog.current!.querySelector("section"),
              { opacity: 0 },
              { opacity: 1, delay: 0.16, duration: 0.4 },
            );
          } else if (old && data.portraitLayer) {
            data.portraitLayer.before(old);
            gsap.to(old, { opacity: 0, duration: 0.25 });
            gsap.from(data.portraitLayer, { opacity: 0, duration: 0.25, onComplete: () => old.remove() });
          }
        }
        revealed.current = true;
        ready(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => {
      controller.abort();
    };
  }, [card, art, format, key, retry, interactive]);
  function reset() {
    gsap.to(tilt.current, {
      rotateX: 0,
      rotateY: 0,
      "--dx": "0px",
      "--dy": "0px",
      duration: reduced() ? 0 : 0.65,
      ease: "elastic.out(1,0.55)",
      overwrite: "auto",
    });
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 6)
      start.current.drag = true;
    if (reduced() || !interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clamp = gsap.utils.clamp(-1, 1);
    const x = clamp((2 * (e.clientX - rect.left)) / rect.width - 1),
      y = clamp((2 * (e.clientY - rect.top)) / rect.height - 1);
    gsap.to(tilt.current, {
      rotateX: -y * 16,
      rotateY: x * 16,
      "--dx": x * 5 + "px",
      "--dy": y * 5 + "px",
      duration: 0.15,
      overwrite: "auto",
    });
  }
  async function share() {
    if (!result) return;
    message("");
    if (!navigator.share || !navigator.canShare?.({ files: [result.file] })) {
      message(
        en
          ? "This browser cannot share images directly. Download the card to share it."
          : "Browser ini belum mendukung berbagi gambar langsung. Unduh kartu untuk membagikannya.",
      );
      flip(false);
      return;
    }
    try {
      await navigator.share({ files: [result.file] });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        message(en ? "Sharing failed. Download the image instead." : "Gagal berbagi. Silakan unduh gambar.");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(card.url);
      message(t.copied);
    } catch {
      message(t.copyFailed);
    }
  }
  return (
    <dialog
      className={s.dialog}
      ref={dialog}
      aria-labelledby="card-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <button className={s.close} onClick={close} aria-label={en ? "Close" : "Tutup"}>
        ×
      </button>
      <div className={s.layout}>
        <div className={s.preview}>
          <button
            className={s.stage}
            data-format={format}
            aria-busy={!result}
            disabled={!interactive || !result}
            aria-label={interactive ? flipLabel : format}
            onPointerDown={(e) => {
              start.current = { x: e.clientX, y: e.clientY, drag: false };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={move}
            onPointerLeave={reset}
            onPointerUp={reset}
            onPointerCancel={reset}
            onClick={(e) => {
              if (!e.detail || !start.current?.drag) flip(!flipped);
            }}
          >
            <span ref={tilt} className={s.tilt}>
              <span className={s.turn} data-back={flipped}>
                <span ref={front} className={s.face} />
                <span ref={back} className={s.back} />
              </span>
            </span>
          </button>
          <span className="sr-only" aria-live="polite">
            {card.name} · {art.name} · ELO {art.rating ?? "—"} · {art.rank?.name ?? (en ? "Unranked" : "Belum Ranked")}
          </span>
          {failed ? (
            <button className={s.flip} onClick={() => attempt(retry + 1)}>
              {en ? "Image failed. Retry" : "Gambar gagal dibuat. Coba lagi"}
            </button>
          ) : !result ? (
            <span role="status">{en ? "Preparing image…" : "Menyiapkan gambar…"}</span>
          ) : interactive ? (
            <button className={s.flip} onClick={() => flip(!flipped)}>
              ↻　{flipLabel}
            </button>
          ) : (
            <span>Story · 1080 × 1920</span>
          )}
        </div>
        <section>
          <h2 id="card-title">{en ? "Player card" : "Kartu pemain"}</h2>
          <h3>
            {en ? "Character" : "Pilih karakter"} <strong>{art.name}</strong>
          </h3>
          <div className={s.art}>
            {card.artwork.map((a) => (
              <button
                key={a.image}
                aria-pressed={a === art}
                title={a.name}
                onClick={() => {
                  flip(false);
                  setArt(a);
                }}
              >
                <img
                  width="60"
                  height="60"
                  src={a.image}
                  alt={a.name}
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith("/sgx-logo.webp")) e.currentTarget.src = "/sgx-logo.webp";
                  }}
                />
              </button>
            ))}
          </div>
          <h3>{en ? "Image format" : "Format gambar"}</h3>
          <div className={s.formats}>
            {formats.map((f) => (
              <button
                key={f}
                aria-pressed={format === f}
                onClick={() => {
                  reset();
                  flip(false);
                  setFormat(f);
                }}
              >
                {formatLabel(f)}
              </button>
            ))}
          </div>
          <button className="button button-red" onClick={share} disabled={!result}>
            {en ? "Share image" : "Bagikan Gambar"}
          </button>
          <button className={s.download} disabled={!selected} onClick={() => selected && download(selected)}>
            {en ? "Download" : "Unduh"} {flipped ? (en ? "Back" : "Sisi Belakang") : formatLabel(format)}
          </button>
          <button className={s.copy} onClick={copy}>
            {en ? "Copy link" : "Salin Tautan"}
          </button>
          <p role="status">{status}</p>
        </section>
      </div>
    </dialog>
  );
}
