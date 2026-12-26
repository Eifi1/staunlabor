/**
 * The visitor's own settings on the page "Among giants": `EbbinghausRun`, a disc among circles and a bare one to set
 * until both look equally large, then the measure, and every setting's error beside the twelve people's mean.
 *
 * Apart from `ebbinghaus-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). While a setting is on,
 * the page names only the disc that is being set: the other one's number would do the eye's work. The page keeps the
 * settings, since its chart shows their means; nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trash2 } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { KINDS, MatchView, PLACES, RINGS, TriesView, kindOf, twelve, type Kind, type Place } from "./ebbinghaus-views";
import { IconAction } from "./play-controls";
import { ROUNDS, type Ring } from "./simulate/ebbinghaus";
import { TRIES_MAX, summary } from "./simulate/misjudge";
import { SIDE } from "./stage";

/** The set disc's ends, in the drawing's units: every round's answer lies well inside. */
const SIZE = { lowest: 60, highest: 150 } as const;
export type Tries = Record<Kind, readonly number[]>;
export const NO_TRIES: Tries = { small_near: [], small_far: [], large_near: [], large_far: [] };

interface Round {
  ring: Ring;
  place: Place;
  given: number;
  match: number;
  told: boolean;
}

/** A figure's `done`-th setting: each figure begins two rounds further on, so the discs differ. */
function fresh(ring: Ring, place: Place, done: number): Round {
  const [given, match] = ROUNDS[(done + 2 * KINDS.indexOf(kindOf(ring, place))) % ROUNDS.length];
  return { ring, place, given, match, told: false };
}

/** What the reader is told: what to do, or how the setting came out, what all of this figure's come to, and the twelve. */
function useStatus(round: Round, errors: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.ebbinghaus.run.status.${key}`, values);
  if (!round.told) return s(errors.length >= TRIES_MAX ? "full" : "set");
  const percent = (share: number) => formatNumber(100 * Math.abs(share), 1, locale);
  const way = (share: number) => (Math.abs(share) < 0.0005 ? "same" : share > 0 ? "larger" : "smaller");
  const off = round.match / round.given - 1;
  const all = summary(errors);
  const others = twelve(kindOf(round.ring, round.place));
  const lines = [s(way(off), { error: percent(off) })];
  if (all.band !== null) {
    const values = { n: String(all.count), mean: percent(all.mean), band: percent(all.band) };
    lines.push(s(`mean_${way(all.mean)}`, values));
    lines.push(s(Math.abs(all.mean) > all.band ? "directed" : "open"));
  }
  lines.push(s(others > 0 ? "twelve_larger" : "twelve_smaller", { others: percent(others) }));
  return lines.join(" ");
}

export function EbbinghausRun({ tries, onTries }: { tries: Tries; onTries: (next: Tries) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.ebbinghaus.run.${key}`);
  const [round, setRound] = useState<Round>(() => fresh("small", "near", 0));
  const { ring, place, given, match, told } = round;
  const kind = kindOf(ring, place);
  const errors = tries[kind];
  const full = errors.length >= TRIES_MAX;
  const status = useStatus(round, errors);
  const choose = (nextRing: Ring, nextPlace: Place) =>
    setRound(fresh(nextRing, nextPlace, tries[kindOf(nextRing, nextPlace)].length));

  const tell = () => {
    onTries({ ...tries, [kind]: [...errors, match / given - 1] });
    setRound({ ...round, told: true });
  };
  const clear = () => {
    onTries(NO_TRIES);
    setRound(fresh(ring, place, 0));
  };
  const percent = (share: number) => `${formatNumber(100 * share, 1, locale)} %`;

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
            onClick={() => setRound(fresh(ring, place, errors.length))}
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
        <div className={`${SIDE.top} flex flex-wrap gap-4`}>
          <ToggleGroup
            label={p("ring")}
            labelPlacement="above"
            size="sm"
            value={ring}
            onChange={(next: Ring) => choose(next, place)}
            options={RINGS.map((r) => ({ value: r, label: p(`ring_${r}`) }))}
          />
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            value={place}
            onChange={(next: Place) => choose(ring, next)}
            options={(["near", "far"] as const).map((r) => ({ value: r, label: p(`place_${r}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <MatchView
              label={t(`experiments.ebbinghaus.view.set_${ring}`)}
              setup={{ ring, gap: PLACES[place] }}
              given={given}
              match={match}
              told={told ? [percent(1), percent(match / given)] : undefined}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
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
            label={p("size")}
            unit=""
            value={match}
            min={SIZE.lowest}
            max={SIZE.highest}
            step={1}
            digits={0}
            hint={p("size_hint")}
            disabled={told || full}
            onChange={(v) =>
              setRound({ ...round, match: Math.round(Math.min(SIZE.highest, Math.max(SIZE.lowest, v))) })
            }
          />
        </div>
      </div>
    </WidgetCard>
  );
}
