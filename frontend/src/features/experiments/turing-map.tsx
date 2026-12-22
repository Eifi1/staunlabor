/**
 * All machines of two cards on the page of the machine of four rules:
 * `MapCard`, the second card of the play, with a map of 144 by 144 squares, a
 * machine each, coloured by how long it runs.
 *
 * Apart from `turing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). Whether and when each stops is the port's `census`, worked out
 * once as the card is first drawn (some fifty thousandths of a second).
 */

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button, SectionLabel, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WidgetCard } from "@/shared/ui/widget";
import { census, letterOf, pair, SIDE, writeCards } from "./simulate/turing";
import { SIDE as BESIDE, VIEW_FRAME } from "./stage";
import { ruleText } from "./turing-views";

const RUNS_HUE = 0;
const LONGEST_HUE = 3;
/** The kinds in the legend: stopped after so many steps, or, as 0, never. */
const KINDS = [1, 2, 3, 4, 5, 6, 0] as const;
/** How full a square's colour is by its steps: the longer, the fuller; never is left empty. */
const FULL = [0, 0.2, 0.4, 0.6, 0.8, 1, 1];

/** The colour of a kind, as red, green, blue and opacity. */
function shadeOf(steps: number, hue: (index: number) => string): string {
  const alpha = Math.round(255 * FULL[steps]);
  return `${hue(steps === 6 ? LONGEST_HUE : RUNS_HUE).slice(0, 7)}${alpha.toString(16).padStart(2, "0")}`;
}

function paint(canvas: HTMLCanvasElement | null, all: readonly number[], shades: readonly string[]) {
  const ctx = canvas?.getContext?.("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, SIDE, SIDE);
  all.forEach((steps, index) => {
    if (steps === 0) return;
    ctx.fillStyle = shades[steps];
    ctx.fillRect(index % SIDE, Math.floor(index / SIDE), 1, 1);
  });
}

/** The map: card A's rules across, card B's down; the machine chosen ringed. A tap takes another. */
function MapView({
  all,
  chosen,
  onChoose,
}: {
  all: readonly number[];
  chosen: number;
  onChoose: (index: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      paint(
        canvas.current,
        all,
        FULL.map((_, steps) => shadeOf(steps, hue)),
      ),
    [all, hue],
  );
  const take = (e: PointerEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!p) return;
    const [x, y] = p.map((v) => Math.max(0, Math.min(SIDE - 1, Math.floor(v))));
    onChoose(y * SIDE + x);
  };
  return (
    <div className={`${VIEW_FRAME} mx-auto max-w-[50svh] p-2`}>
      <div className="relative aspect-square w-full">
        <canvas
          ref={canvas}
          width={SIDE}
          height={SIDE}
          aria-hidden
          className="absolute inset-0 size-full"
          style={{ imageRendering: "pixelated" }}
        />
        <svg
          viewBox={`0 0 ${SIDE} ${SIDE}`}
          role="img"
          aria-label={t("experiments.turing.view_map")}
          className="absolute inset-0 size-full cursor-pointer"
          onPointerDown={take}
        >
          <circle
            cx={(chosen % SIDE) + 0.5}
            cy={Math.floor(chosen / SIDE) + 0.5}
            r={3.5}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.2}
          />
        </svg>
      </div>
    </div>
  );
}

/** Every machine of two cards, the reader's pick among them, and the way up into the play. */
export function MapCard({ onTake }: { onTake: (code: string) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const m = (key: string, values?: Record<string, string>) => t(`experiments.turing.map.${key}`, values);
  const all = useMemo(() => census(), []);
  // The first of the longest: the map opens on a machine worth running.
  const [chosen, setChosen] = useState(() => all.indexOf(6));
  const cards = pair(chosen);
  const steps = all[chosen];
  const counts = useMemo(() => KINDS.map((kind) => all.filter((s) => s === kind).length), [all]);
  /** Another of the same kind: the next on the map, a good way on, so that it is not its neighbour. */
  const another = (kind: number) => {
    const those = all.flatMap((s, index) => (s === kind ? [index] : []));
    const here = those.findIndex((index) => index > chosen);
    setChosen(those[(Math.max(0, here) + Math.floor(those.length * 0.382)) % those.length]);
  };
  return (
    <WidgetCard title={m("title")} hint={m("hint")}>
      <div className={`${BESIDE.grid} ${BESIDE.own} ${BESIDE.cap.xl}`}>
        <div className={`${BESIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <MapView all={all} chosen={chosen} onChoose={setChosen} />
            <figcaption className="text-center text-caption text-muted">{m("caption")}</figcaption>
          </figure>
        </div>
        <div className={BESIDE.column}>
          <SectionLabel as="h4">{m("kinds")}</SectionLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label={m("kinds")}>
            {KINDS.map((kind, i) => (
              <Button key={kind} variant="secondary" size="sm" onClick={() => another(kind)}>
                <span
                  aria-hidden
                  className="inline-block size-3 rounded-sm border border-current"
                  style={{ background: shadeOf(kind, hue) }}
                />
                {`${kind || m("never")}: ${formatNumber(counts[i], 0, locale)}`}
              </Button>
            ))}
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {steps > 0 ? m("stops", { steps: String(steps) }) : m("runs_on")}
          </p>
          <p className="font-mono text-sm">
            {cards.map((rule, i) => (
              <span key={i} className="mr-4 inline-block">{`${letterOf(i >> 1)}${i % 2}: ${ruleText(rule)}`}</span>
            ))}
          </p>
          <Button size="sm" onClick={() => onTake(writeCards(cards))}>
            {m("take")}
          </Button>
        </div>
      </div>
    </WidgetCard>
  );
}
