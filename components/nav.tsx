"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { dict } from "@/lib/i18n";
import { href, routeSegments, type Locale } from "@/lib/paths";

export type NavItem = { route: string; label: string };

// Di layar lebar menu tampil sebaris; di HP menu dibuka lewat tombol "Menu".
// Menu memakai nama rute Indonesia untuk mencocokkan halaman aktif di kedua bahasa.
export function Nav({ items, lang }: { items: NavItem[]; lang: Locale }) {
  const segments = useSelectedLayoutSegments();
  const [first, ...rest] = segments;
  const route = first ? `/${[lang === "en" ? (routeSegments[first] ?? first) : first, ...rest].join("/")}` : "/";
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const t = dict(lang).site;
  const other = t.switchTo;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        nav.current?.querySelector("button")?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <nav aria-label={t.navLabel} className="nav" ref={nav} data-open={open || undefined}>
      <button
        type="button"
        className="menu-button"
        aria-expanded={open}
        aria-controls="menu-utama"
        onClick={() => setOpen(!open)}
      >
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} stroke="currentColor" strokeWidth="1.6" fill="none" />
        </svg>
        {t.menu}
      </button>
      <ul id="menu-utama" className="menu">
        {items.map((item) => {
          const current = route === item.route || route.startsWith(`${item.route}/`);
          return (
            <li key={item.route}>
              <Link
                href={href(lang, item.route)}
                aria-current={current ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="language">
          <a href={href(other.lang as Locale, route)} hrefLang={other.lang} lang={other.lang}>
            <span aria-hidden="true">{other.short}</span>
            <span className="sr-only">{other.name}</span>
            <span className="language-name" aria-hidden="true">
              {other.name}
            </span>
          </a>
        </li>
      </ul>
    </nav>
  );
}
