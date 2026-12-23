"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";

const links = [
  ["Projects", "/projects"],
  ["Hackathon", "/hackathon"],
  ["Team", "/people"],
  ["About", "/about"],
] as const;

// how long the full-screen menu takes to fade out (matches menu-out in globals.css)
const CLOSE_MS = 220;

export function SiteHeader() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);

  // close with the fade-out: <details> would otherwise drop its content at once
  const close = useCallback((focusToggle = false) => {
    const details = menu.current;
    if (!details?.open || details.dataset.closing) return;
    const done = () => {
      delete details.dataset.closing;
      details.open = false;
      if (focusToggle) details.querySelector("summary")?.focus();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    details.dataset.closing = "";
    window.setTimeout(done, CLOSE_MS);
  }, []);

  // a new page closes the menu; leaving it open never leaves the page locked
  useEffect(() => {
    const details = menu.current;
    if (details) {
      delete details.dataset.closing;
      details.open = false;
    }
  }, [pathname]);
  useEffect(() => () => document.documentElement.classList.remove("menu-open"), []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [close]);

  const navigation = (
    <>
      {links.map(([label, href], i) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          style={{ "--i": i } as CSSProperties}
        >
          {label}
        </Link>
      ))}
      <Button
        size="small"
        href={clubLinks.signup}
        target="_blank"
        rel="noopener noreferrer"
        style={{ "--i": links.length } as CSSProperties}
      >
        Join the club
      </Button>
    </>
  );

  return (
    <header className="site-header">
      <div className="container header-bar">
        <Link className="logo" href="/" aria-label="Claude Builder Club McGill, home">
          Claude Builder Club <small>McGill</small>
        </Link>
        <nav className="site-nav" aria-label="Main">
          {navigation}
        </nav>
        <details
          ref={menu}
          className="mobile-menu"
          onToggle={(e) => document.documentElement.classList.toggle("menu-open", e.currentTarget.open)}
          onBlur={(e) => {
            const nextFocus = e.relatedTarget;
            if (nextFocus && !e.currentTarget.contains(nextFocus)) close();
          }}
        >
          <summary
            aria-label="Menu"
            onClick={(e) => {
              if (!e.currentTarget.parentElement?.hasAttribute("open")) return;
              e.preventDefault();
              close();
            }}
          >
            <span className="menu-icon" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </span>
          </summary>
          <nav
            aria-label="Main"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) close();
            }}
          >
            {navigation}
          </nav>
        </details>
      </div>
    </header>
  );
}
