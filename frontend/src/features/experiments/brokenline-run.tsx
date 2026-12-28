/**
 * The visitor's own settings on the page "The line behind the bar": `BrokenlineRun`, two pieces of a
 * line, the far one to set until both look like one line, then the bar lifted, and every setting's turn.
 *
 * Apart from `brokenline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). While a
 * setting is on, the page names only the height that is being set. Nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trash2 } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { KINDS, RunView, TriesView, signed, type Kind } from "./brokenline-views";
import { IconAction } from "./play-controls";
import { ROUNDS, reading } from "./simulate/brokenline";
import { TRIES_MAX, summary } from "./simulate/misjudge";
import { SIDE } from "./stage";

/** The set height's ends, in the drawing's units: every round's answer lies well inside. */
const HEIGHT = { lowest: 0, highest: 140 } as const;
/** Set closer than this, one step of the slider, the page speaks of no direction. */
const EXACT = 0.5;
type Tries = Record<Kind, readonly number[]>;
const NO_TRIES: Tries = { bar: [], open: [] };

interface Round {
  kind: Kind;
  angle: number;
  width: number;
  height: number;
  told: boolean;
}

/** A figure's next round; the one without a bar begins three further on, so that the answers differ. */
function fresh(kind: Kind, done: number): Round {
  const [angle, width, height] = ROUNDS[(done + 3 * KINDS.indexOf(kind)) % ROUNDS.length];
  return { kind, angle, width, height, told: false };
}

/** What the reader is told: what to do, or how the setting came out and what all of this figure's come to. */
function useStatus(round: Round, turns: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.brokenline.run.status.${key}`, values);
  if (!round.told) return s(turns.length >= TRIES_MAX ? "full" : "set");
  const { offset, turn_deg: turn } = reading(round.angle, round.width, round.height);
  const way = Math.abs(offset) < EXACT ? "exact" : offset > 0 ? "low" : "high";
  const one = s(way, {
    offset: formatNumber(Math.abs(offset), 1, locale),
    turn: formatNumber(Math.abs(turn), 1, locale),
  });
  const all = summary(turns);
  if (all.band === null) return `${one} ${s("again")}`;
  const values = {
    n: String(all.count),
    mean: signed(all.mean, locale),
    band: formatNumber(all.band, 1, locale),
  };
  return `${one} ${s(Math.abs(all.mean) > all.band ? "directed" : "chance", values)}`;
}

/** `onMean` hears the mean turn of the settings with the bar, or null once they are cleared. */
export function BrokenlineRun({ onMean }: { onMean: (turn: number | null) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.brokenline.run.${key}`);
  const [tries, setTries] = useState(NO_TRIES);
  const [round, setRound] = useState<Round>(() => fresh("bar", 0));
  const { kind, angle, width, height, told } = round;
  const turns = tries[kind];
  const status = useStatus(round, turns);
  const full = turns.length >= TRIES_MAX;
  const here = reading(angle, width, height);

  const tell = () => {
    const next = [...turns, here.turn_deg];
    setTries({ ...tries, [kind]: next });
    setRound({ ...round, told: true });
    if (kind === "bar") onMean(summary(next).mean);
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
            onClick={() => setRound(fresh(kind, turns.length))}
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
            label={p("figure")}
            labelPlacement="above"
            size="sm"
            value={kind}
            onChange={(next: Kind) => setRound(fresh(next, tries[next].length))}
            options={KINDS.map((k) => ({ value: k, label: p(`pick_${k}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView
              kind={kind}
              angle={angle}
              width={width}
              height={height}
              straight={height + here.offset}
              told={told}
            />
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
            label={p("height")}
            unit=""
            value={height}
            min={HEIGHT.lowest}
            max={HEIGHT.highest}
            step={0.5}
            digits={1}
            hint={p("height_hint")}
            disabled={told || full}
            onChange={(v) => setRound({ ...round, height: Math.min(HEIGHT.highest, Math.max(HEIGHT.lowest, v)) })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
