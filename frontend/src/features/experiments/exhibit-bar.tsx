/**
 * An exhibit's parts and the way on, as a bar along a phone's foot (Marcel,
 * 2026-12-04: on a phone "eine bottom bar mit Icons anstatt der Tabs", and the
 * next and a random exhibit "immer sichtbar"). One row: the parts the page has,
 * each an icon over a short word, the one being read marked; after a line, a
 * random exhibit and the next. From `md` up it is not shown: the parts are the
 * kit's bar under the header, the way on is at the page's end.
 *
 * Built as the kit's AppShell draws its bottom bar (cells of one width, the
 * caption's size, the mark a line on top), which an app without the AppShell
 * cannot use on its own. Up to seven cells where that bar takes five: the
 * words are this bar's own short ones, and from the large text size on they
 * are left to screen readers, the icons alone shown.
 *
 * In a portal on the body: the page fades in with a transform, and a fixed bar
 * inside it would stand at the page's foot until the fade ends. The body keeps
 * the bar's height clear under the footer, and the kit's toasts stand above it
 * (`app.css`, `body:has(> [data-exhibit-bar])`).
 */

import { useEffect, useState, type ComponentType, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Dices } from "lucide-react";
import { cn, PAGE_CONTENTS_BAR_TARGET, prefersReducedMotion } from "@eifi1/ui-kit";

/** The headings the parts jump to: under the kit's bar from `md` up, under the
 *  header alone on a phone, where that bar is not shown. */
export const PART_TARGET = `${PAGE_CONTENTS_BAR_TARGET} max-md:scroll-mt-20`;

export interface BarPart {
  /** The id of the part's heading. */
  id: string;
  /** The short word under the icon. */
  label: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

/** A cell: the icons on one line, whether a word under one takes two lines;
 *  centred where the words are left to screen readers. */
const CELL = cn(
  "relative flex h-full min-w-0 flex-col items-center justify-start gap-0.5 px-0.5 pt-2 text-caption transition-colors",
  "[[data-text-size$=large]_&]:justify-center [[data-text-size$=large]_&]:pt-0",
  "before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:content-['']",
);
/** The word: two lines at most, split where the language allows; a screen
 *  reader's alone from the large text size on, where seven do not fit. */
const WORD =
  "line-clamp-2 max-w-full break-words text-center leading-tight hyphens-auto [[data-text-size$=large]_&]:sr-only";

export function ExhibitBar({
  parts,
  active,
  randomHref,
  nextHref,
}: {
  parts: readonly BarPart[];
  /** The part being read, from the page's scroll spy. */
  active: string | null;
  randomHref: string;
  /** The next exhibit's page; none where it would be this one. */
  nextHref?: string;
}) {
  const { t } = useTranslation();
  // A part jumped to is marked at once, until the reader scrolls on: the spy
  // would mark each part the smooth scroll passes on its way.
  const [clicked, setClicked] = useState<string | null>(null);
  useEffect(() => {
    if (!clicked) return;
    const release = () => setClicked(null);
    const events = ["wheel", "touchmove", "keydown"] as const;
    for (const event of events) window.addEventListener(event, release, { passive: true, once: true });
    return () => {
      for (const event of events) window.removeEventListener(event, release);
    };
  }, [clicked]);
  const shown = clicked ?? active;

  // As the kit's bar: no history entry, focus on the heading for the keyboard.
  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setClicked(id);
    target.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    if (!target.hasAttribute("tabindex") && target.tabIndex < 0) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };

  const cells = parts.length + 1 + (nextHref ? 1 : 0);
  return createPortal(
    <nav
      data-exhibit-bar=""
      aria-label={t("experiments.frame.bar.label")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-subtle bg-surface pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul
        className="mx-auto grid h-14 max-w-xl [[data-text-size$=large]_&]:h-12"
        style={{ gridTemplateColumns: `repeat(${cells}, minmax(0, 1fr))` }}
      >
        {parts.map(({ id, label, icon: Icon }) => {
          const current = id === shown;
          return (
            <li key={id} className="min-w-0">
              <a
                href={`#${id}`}
                aria-current={current ? "location" : undefined}
                onClick={(event) => jump(event, id)}
                className={cn(
                  CELL,
                  current ? "font-semibold text-brand before:bg-brand" : "text-muted before:bg-transparent",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className={WORD}>{label}</span>
              </a>
            </li>
          );
        })}
        <li className="min-w-0 border-s border-subtle">
          <Link to={randomHref} className={cn(CELL, "text-muted hover:text-primary")}>
            <Dices className="size-5 shrink-0" aria-hidden />
            <span className={WORD}>{t("experiments.frame.bar.random")}</span>
          </Link>
        </li>
        {nextHref && (
          <li className="min-w-0">
            <Link to={nextHref} className={cn(CELL, "text-muted hover:text-primary")}>
              <ArrowRight className="size-5 shrink-0" aria-hidden />
              <span className={WORD}>{t("experiments.frame.bar.next")}</span>
            </Link>
          </li>
        )}
      </ul>
    </nav>,
    document.body,
  );
}
