import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WeberRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/weber";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { COUNTS, LINE_SPREAD, PRACTICE, figures, pair, take, type Hand, type WeberFigures } from "./simulate/weber";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WeberRun } from "./weber-run";
import { WeberComputed, WeberModel, WeberTrick } from "./weber-sections";
import { CurveView, HeapsView, PairView } from "./weber-views";

/** The sliders' ends, within the engine's. */
const WEIGHT_G = { lowest: 10, highest: 2000 } as const;
const MORE_G = { lowest: 1, highest: 100 } as const;
const SPREAD_PCT = { lowest: 0.5, highest: 15 } as const;
const FLOOR_G = { lowest: 0, highest: 10 } as const;
/** The two buttons: the same five grams on a light weight and on a heavy one. */
const PAIRS = [
  { weight_g: 100, more_g: 5 },
  { weight_g: 1000, more_g: 5 },
] as const;
/** The preview: the model's run from this seed, a pair every so many seconds, from this moment on, and a
 *  rest at the end, in pairs. */
const PREVIEW = { seed: 1834, pair_s: 0.8, from_s: 23.3, rest: 5 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * A gram more or less (`experiments.weber`): the visitor compares lines, short ones and long ones, each
 * pair harder until it is only just seen, and a model of scattering impressions says why the share
 * counts and not the amount, from the browser port (`simulate/weber.ts`, held to the engine by
 * `simulate.test.ts`). No route: the model's start comes with the defaults; the visitor's answers stay
 * on the page.
 */
export function WeberPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.weber as WeberRequest | undefined) ?? null;
  const [chosen, setHand] = useState<Hand | null>(null);
  const hand = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="weber"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.weber.at.card")}</p>
          <p>{t("experiments.weber.at.do")}</p>
          <p>{t("experiments.weber.at.private")}</p>
        </>
      }
      whatHappens={<WeberModel />}
      computed={<WeberComputed />}
      sweetSpot={start && <WeberTrick hand={start} />}
    >
      {defaults.isPending || !hand ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WeberRun />
          <ModelCard hand={hand} onHand={setHand} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model at the lines, pair by pair, its course growing, for the overview. */
export function WeberPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.weber ? <PreviewRun paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ paused }: { paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from_s);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const count = COUNTS[0];
  const answers = useMemo(() => take(LINE_SPREAD, PREVIEW.seed, count), [count]);
  const at = Math.floor(clock / PREVIEW.pair_s) % (count + PREVIEW.rest);
  const { long, step } = answers[Math.min(at, count - 1)];
  return (
    <PairView
      shown={pair(PREVIEW.seed, PRACTICE + Math.min(at, count - 1), long, step)}
      answers={answers.slice(0, at)}
      count={count}
      progress={null}
    />
  );
}

/** A weight in words: tenths only where it has them. */
function useGrams() {
  const locale = useLocale();
  return (value: number) => formatNumber(value, Math.abs(value - Math.round(value)) < 0.05 ? 0 : 1, locale);
}

/** What the reader is told of the model: whether the chosen difference is noticed. */
function useModelStatus(hand: Hand, shown: WeberFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const grams = useGrams();
  const values = {
    more: grams(hand.more_g),
    weight: grams(hand.weight_g),
    need: formatNumber(shown.noticeable_g, 1, locale),
    right: formatNumber(100 * shown.right, 0, locale),
  };
  const key = shown.right >= 0.995 ? "sure" : hand.more_g >= shown.noticeable_g ? "noticed" : "missed";
  return t(`experiments.weber.play.status.${key}`, values);
}

/** The two weights, the hand's two spreads, and the model's figures. */
function ModelControls({ hand, shown, onHand }: { hand: Hand; shown: WeberFigures; onHand: (next: Hand) => void }) {
  const { t } = useTranslation();
  const grams = useGrams();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.weber.play.${key}`, values);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(hand, shown)}
      </p>
      <div role="group" aria-label={p("pairs")} className="flex flex-wrap gap-2">
        {PAIRS.map((two) => (
          <Button key={two.weight_g} size="sm" variant="secondary" onClick={() => onHand({ ...hand, ...two })}>
            {p("pair", { light: grams(two.weight_g), heavy: grams(two.weight_g + two.more_g) })}
          </Button>
        ))}
      </div>
      <SliderField
        label={p("weight")}
        unit="g"
        value={hand.weight_g}
        min={WEIGHT_G.lowest}
        max={WEIGHT_G.highest}
        step={1}
        digits={0}
        log
        marks={[100, 1000]}
        onChange={(v) => onHand({ ...hand, weight_g: Math.round(clamp(v, WEIGHT_G)) })}
      />
      <SliderField
        label={p("more")}
        unit="g"
        value={hand.more_g}
        min={MORE_G.lowest}
        max={MORE_G.highest}
        step={1}
        digits={1}
        marks={[5]}
        onChange={(v) => onHand({ ...hand, more_g: clamp(v, MORE_G) })}
      />
      <SliderField
        label={p("spread")}
        unit="%"
        value={hand.spread * 100}
        min={SPREAD_PCT.lowest}
        max={SPREAD_PCT.highest}
        step={0.1}
        digits={1}
        marks={[3.6]}
        hint={p("spread_hint")}
        onChange={(v) => onHand({ ...hand, spread: clamp(v, SPREAD_PCT) / 100 })}
      />
      <SliderField
        label={p("floor")}
        unit="g"
        value={hand.floor_g}
        min={FLOOR_G.lowest}
        max={FLOOR_G.highest}
        step={0.1}
        digits={1}
        marks={[1.9]}
        hint={p("floor_hint")}
        onChange={(v) => onHand({ ...hand, floor_g: clamp(v, FLOOR_G) })}
      />
      <Figures
        tiles={[
          { key: "need", label: p("need_tile"), value: shown.noticeable_g, digits: 1, unit: "g", note: p("need_note") },
          { key: "share", label: p("share_tile"), value: 100 * shown.noticeable_share, digits: 1, unit: "%" },
          { key: "right", label: p("right_tile"), value: 100 * shown.right, digits: 0, unit: "%" },
          { key: "steps", label: p("steps_tile"), value: shown.tenfold, digits: 0, unit: "", note: p("steps_note") },
        ]}
      />
    </>
  );
}

/** The model: two weights whose impressions scatter, and how often the heavier one is named. */
function ModelCard({ hand, onHand }: { hand: Hand; onHand: (next: Hand) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.weber.play.${key}`);
  const shown = useMemo(() => figures(hand), [hand]);

  // A check case's "Set it up": the two weights and the hand's two spreads.
  useCheckSetting("weber", (setting) => {
    const n = (key: "weight_g" | "more_g" | "spread" | "floor_g") => settingNumber(setting, key, hand[key]);
    onHand({ ...hand, weight_g: n("weight_g"), more_g: n("more_g"), spread: n("spread"), floor_g: n("floor_g") });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <HeapsView hand={hand} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_heaps")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CurveView hand={hand} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_curve")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls hand={hand} shown={shown} onHand={onHand} />
        </div>
      </div>
    </WidgetCard>
  );
}
