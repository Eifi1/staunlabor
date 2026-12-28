/**
 * The visitor's own settings on the page "The giant at the end of the corridor": `CorridorRun`, two figures,
 * the far one to set until both look equally tall, then how tall they really are, and every setting so far.
 *
 * Apart from `corridor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). While a setting
 * is on, the page names only the height that is being set. Nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trash2 } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { KINDS, RunView, TriesView, signed, type Kind } from "./corridor-views";
import { IconAction } from "./play-controls";
import { ROUNDS, RUN_FAR_M, reading } from "./simulate/corridor";
import { TRIES_MAX, summary } from "./simulate/misjudge";
import { SIDE } from "./stage";

/** The far figure's ends, in the drawing's units: every round's answer lies well inside. */
const TALL = { lowest: 30, highest: 100 } as const;
/** Set closer than this to the near one's height, one step of the slider, the page speaks of no direction. */
const EXACT = 0.5;
type Tries = Record<Kind, readonly number[]>;
const NO_TRIES: Tries = { whole: [], edges: [], none: [] };

interface Round {
  kind: Kind;
  near: number;
  far: number;
  told: boolean;
}

/** A ground's next round; each begins three further on than the one before, so that the answers differ. */
function fresh(kind: Kind, done: number): Round {
  const [near, far] = ROUNDS[(done + 3 * KINDS.indexOf(kind)) % ROUNDS.length];
  return { kind, near, far, told: false };
}

/** What the reader is told: what to do, or how the setting came out and what all on this ground come to. */
function useStatus(round: Round, larger: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.corridor.run.status.${key}`, values);
  if (!round.told) return s(larger.length >= TRIES_MAX ? "full" : "set");
  const off = round.near - round.far;
  const way = Math.abs(off) < EXACT ? "exact" : off > 0 ? "small" : "tall";
  const one = s(way, {
    set: formatNumber((100 * Math.abs(off)) / round.near, 1, locale),
    larger: formatNumber(Math.abs(reading(RUN_FAR_M, round.far / round.near).larger_pct), 1, locale),
  });
  const all = summary(larger);
  if (all.band === null) return `${one} ${s("again")}`;
  const values = {
    n: String(all.count),
    mean: signed(all.mean, locale),
    band: formatNumber(all.band, 1, locale),
  };
  return `${one} ${s(Math.abs(all.mean) > all.band ? "directed" : "chance", values)}`;
}

/** `onMean` hears by how much larger, per cent, the far one looked in the whole corridor on average, or null once cleared. */
export function CorridorRun({ onMean }: { onMean: (largerPct: number | null) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.corridor.run.${key}`);
  const [tries, setTries] = useState(NO_TRIES);
  const [round, setRound] = useState<Round>(() => fresh("whole", 0));
  const { kind, near, far, told } = round;
  const larger = tries[kind];
  const status = useStatus(round, larger);
  const full = larger.length >= TRIES_MAX;

  const tell = () => {
    const next = [...larger, reading(RUN_FAR_M, far / near).larger_pct];
    setTries({ ...tries, [kind]: next });
    setRound({ ...round, told: true });
    if (kind === "whole") onMean(summary(next).mean);
  };
  const clear = () => {
    setTries(NO_TRIES);
    setRound(fresh(kind, 0));
    onMean(null);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={told || full} onClick={tell}>
            {p("tell")}
          </Button>
          <IconAction
            icon={ArrowRight}
            variant={told && !full ? "default" : "secondary"}
            label={p("next")}
            disabled={!told || full}
            onClick={() => setRound(fresh(kind, larger.length))}
          />
          <IconAction
            icon={Trash2}
            variant="secondary"
            label={p("clear")}
            disabled={KINDS.every((k) => tries[k].length === 0)}
            onClick={clear}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("ground")}
            labelPlacement="above"
            size="sm"
            value={kind}
            onChange={(next: Kind) => setRound(fresh(next, tries[next].length))}
            options={KINDS.map((k) => ({ value: k, label: p(`pick_${k}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView kind={kind} near={near} far={far} told={told} />
            <figcaption className="text-center text-caption text-muted">
              {p(told ? "caption_told" : "caption_set")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <TriesView tries={tries} />
            <figcaption className="text-center text-caption text-muted">{p("caption_tries")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("tall")}
            unit=""
            value={far}
            min={TALL.lowest}
            max={TALL.highest}
            step={0.5}
            digits={1}
            hint={p("tall_hint")}
            disabled={told || full}
            onChange={(v) => setRound({ ...round, far: Math.min(TALL.highest, Math.max(TALL.lowest, v)) })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
