/**
 * The visitor's own settings on the page "Equal by eye": `MisjudgeRun`, a figure, one length to set
 * until it looks like the other, then the ruler, and every setting's error on one line.
 *
 * Apart from `misjudge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). While a
 * setting is on, the page names only the length that is being set: the other one's number would do
 * the eye's work. Nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trash2 } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { FigureView, KINDS, RulerView, TriesView, signed, type Kind } from "./misjudge-views";
import { IconAction } from "./play-controls";
import { ROUNDS, TRIES_MAX, summary, type Setup } from "./simulate/misjudge";
import { SIDE } from "./stage";

/** The set length's ends, in the drawing's units: every round's answer lies well inside. */
const LENGTH = { lowest: 100, highest: 260 } as const;
const NO_TRIES: Record<Kind, readonly number[]> = { arrows: [], plain: [], rails: [], circles: [] };

/** The round a figure's `k`-th setting takes: each figure begins two further on, so the lengths differ. */
const roundOf = (kind: Kind, k: number) => ROUNDS[(k + 2 * KINDS.indexOf(kind)) % ROUNDS.length];

interface Round {
  kind: Kind;
  match: number;
  other: number;
  told: boolean;
}

function fresh(kind: Kind, done: number): Round {
  const [match, other] = roundOf(kind, done);
  return { kind, match, other, told: false };
}

/** What the reader is told: what to do, or how the setting came out and what all of this figure's come to. */
function useStatus(round: Round, errors: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.misjudge.run.status.${key}`, values);
  if (!round.told) return s(`set_${round.kind}`);
  const off = round.other / round.match - 1;
  const way = off === 0 ? "exact" : off > 0 ? "long" : "short";
  const one = s(way, { error: formatNumber(100 * Math.abs(off), 1, locale) });
  const all = summary(errors);
  if (all.band === null) return `${one} ${s("again")}`;
  const values = {
    n: String(all.count),
    mean: signed(all.mean, locale),
    band: formatNumber(100 * all.band, 1, locale),
  };
  return `${one} ${s(Math.abs(all.mean) > all.band ? "directed" : "open", values)}`;
}

export function MisjudgeRun({ wings }: { wings: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.misjudge.run.${key}`);
  const [tries, setTries] = useState(NO_TRIES);
  const [round, setRound] = useState<Round>(() => fresh("arrows", 0));
  const { kind, match, other, told } = round;
  const errors = tries[kind];
  const status = useStatus(round, errors);

  const tell = () => {
    setTries({ ...tries, [kind]: [...errors, other / match - 1] });
    setRound({ ...round, told: true });
  };
  const clear = () => {
    setTries(NO_TRIES);
    setRound(fresh(kind, 0));
  };
  const full = errors.length >= TRIES_MAX;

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
            onClick={() => setRound(fresh(kind, errors.length))}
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
            <FigureView kind={kind} match={match} other={other} wings={wings} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${kind}`)}</figcaption>
          </figure>
          <RulerView match={match} other={other} told={told} />
          <figure className="space-y-1">
            <TriesView tries={tries} />
            <figcaption className="text-center text-caption text-muted">{p("caption_tries")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {full && !told ? p("status.full") : status}
          </p>
          <SliderField
            label={p("length")}
            unit=""
            value={other}
            min={LENGTH.lowest}
            max={LENGTH.highest}
            step={1}
            digits={0}
            hint={p("length_hint")}
            disabled={told || full}
            onChange={(v) =>
              setRound({ ...round, other: Math.round(Math.min(LENGTH.highest, Math.max(LENGTH.lowest, v))) })
            }
          />
        </div>
      </div>
    </WidgetCard>
  );
}
