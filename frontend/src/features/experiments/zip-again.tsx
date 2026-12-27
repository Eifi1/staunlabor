/**
 * The second card of shorter without loss, `AgainCard`: the file packed again
 * and again, and how few files any method can shorten that far. Apart from
 * `zip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { WidgetCard } from "@/shared/ui/widget";
import { passes, rarity } from "./simulate/zip";
import { SIDE } from "./stage";
import { Bars } from "./zip-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.zip.play.status",
  widest: {
    letter: { i: "00" },
    pointer: { back: "00", length: "00" },
  },
};

/** A whole power as raised figures: 36 as "³⁶". */
const raised = (power: number) => [...String(power)].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");

/** Which packing gave the shortest file: the first, a later one, or none that beats the text. */
function outcome(sizes: readonly number[]): "first" | "later" | "never" {
  const least = Math.min(...sizes.slice(1));
  if (least >= sizes[0]) return "never";
  return least === sizes[1] ? "first" : "later";
}

export function AgainCard({ data, back }: { data: readonly number[]; back: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sizes = useMemo(() => passes(data, back), [data, back]);
  const n = (value: number) => formatNumber(value, 0, locale);
  const a = (key: string, o?: Record<string, string>) => t(`experiments.zip.again.${key}`, o);
  const saved = sizes[0] - sizes[1];
  const least = Math.min(...sizes.slice(1));
  return (
    <WidgetCard title={a("title")} hint={a("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <Bars
              label={t("experiments.zip.view_again")}
              bars={sizes.map((bytes, i) => ({
                key: String(i),
                label: a(i === 0 ? "raw" : i === 1 ? "once" : "times", { k: n(i), n: n(bytes) }),
                bytes,
                hue: i === 0 ? 2 : 0,
              }))}
            />
            <figcaption className="text-center text-caption text-muted">{a("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>
            {a(outcome(sizes), {
              raw: n(sizes[0]),
              once: n(sizes[1]),
              last: n(sizes[sizes.length - 1]),
              // After the least one the file grows again, so the line names that packing, not the fifth.
              least: n(least),
              k: n(sizes.indexOf(least, 1)),
            })}
          </StatusLine>
          <p className="text-sm text-secondary">
            {saved > 0
              ? a("rare", { raw: n(sizes[0]), saved: n(saved), power: raised(Math.floor(rarity(saved))) })
              : a("rare_none")}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
