import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TwotasksRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twotasks";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type Pair, type TwotasksFigures } from "./simulate/twotasks";
import { SIDE } from "./stage";
import { TwotasksRun } from "./twotasks-run";
import { TwotasksComputed, TwotasksModel, TwotasksTrick } from "./twotasks-sections";
import { StagesView, WaitView } from "./twotasks-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders: their ends, the engine's own, and their steps, ms. */
const SLIDERS = [
  { key: "delay_ms", lowest: 0, highest: 1000, step: 10 },
  { key: "see_ms", lowest: 50, highest: 400, step: 10 },
  { key: "decide_ms", lowest: 100, highest: 800, step: 10 },
  { key: "switch_ms", lowest: 0, highest: 400, step: 10 },
  { key: "press_ms", lowest: 50, highest: 400, step: 10 },
] as const;
/** The preview: the second card's delay goes to this and back, ms, once in so many seconds. */
const PREVIEW = { delay_ms: 700, period_s: 9 } as const;

/**
 * Two things at once (`experiments.twotasks`): the visitor judges digits by one question, then by two in turn, against the clock; and a
 * model of two cards says why the second of two decisions waits, from the browser port (`simulate/twotasks.ts`, held to the engine by
 * `simulate.test.ts`). No route: the model's start comes with the defaults; the visitor's times stay on the page.
 */
export function TwotasksPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.twotasks as TwotasksRequest | undefined) ?? null;
  const [chosen, setPair] = useState<Pair | null>(null);
  const pair = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="twotasks"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twotasks.at.cards")}</p>
          <p>{t("experiments.twotasks.at.do")}</p>
          <p>{t("experiments.twotasks.at.private")}</p>
        </>
      }
      whatHappens={<TwotasksModel />}
      computed={<TwotasksComputed />}
      sweetSpot={<TwotasksTrick />}
    >
      {defaults.isPending || !pair ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <TwotasksRun />
          <ModelCard pair={pair} onPair={setPair} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The two cards in time, the second one coming later and earlier again, for the overview. */
export function TwotasksPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twotasks as TwotasksRequest | undefined;
  return start ? <PreviewStages start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewStages({ start, paused }: { start: Pair; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.period_s));
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.period_s)) / 2;
  const pair = { ...start, delay_ms: PREVIEW.delay_ms * share };
  return <StagesView pair={pair} shown={figures(pair)} />;
}

/** What the reader is told of the model: how long the second decision waits, or that it need not. */
function useModelStatus(pair: Pair, shown: TwotasksFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.twotasks.play.status.${key}`, values);
  if (shown.wait_ms > 0)
    return s("waits", { wait: n(shown.wait_ms), second: n(shown.second_ms), alone: n(shown.alone_ms) });
  return s(pair.delay_ms >= shown.alone_ms ? "in_turn" : "free", { alone: n(shown.alone_ms) });
}

/** The delay, the three stages and the change, and the model's figures. */
function ModelControls({ pair, shown, onPair }: { pair: Pair; shown: TwotasksFigures; onPair: (next: Pair) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.twotasks.play.${key}`, values);
  const n = (ms: number) => formatNumber(ms, 0, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(pair, shown)}
      </p>
      {SLIDERS.map(({ key, lowest, highest, step }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="ms"
          value={pair[key]}
          min={lowest}
          max={highest}
          step={step}
          digits={0}
          hint={p(`${key}_hint`)}
          onChange={(v) => onPair({ ...pair, [key]: Math.round(Math.min(highest, Math.max(lowest, v))) })}
        />
      ))}
      <Figures
        tiles={[
          { key: "first", label: p("first_tile"), value: shown.alone_ms, digits: 0, unit: "ms", note: p("first_note") },
          {
            key: "second",
            label: p("second_tile"),
            value: shown.second_ms,
            digits: 0,
            unit: "ms",
            note: p("second_note", { wait: n(shown.wait_ms) }),
          },
          {
            key: "both",
            label: p("both_tile"),
            value: shown.both_ms,
            digits: 0,
            unit: "ms",
            note: p("both_note", { ms: n(shown.in_turn_ms) }),
          },
          { key: "free", label: p("free_tile"), value: shown.free_ms, digits: 0, unit: "ms", note: p("free_note") },
        ]}
      />
    </>
  );
}

/** The model: two cards in time, and how the second answer's time falls with the delay. */
function ModelCard({ pair, onPair }: { pair: Pair; onPair: (next: Pair) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twotasks.play.${key}`);
  const shown = useMemo(() => figures(pair), [pair]);

  // A check case's "Set it up": the model's five times.
  useCheckSetting("twotasks", (setting) => {
    const n = (key: keyof Pair) => settingNumber(setting, key, pair[key]);
    onPair({
      delay_ms: n("delay_ms"),
      see_ms: n("see_ms"),
      decide_ms: n("decide_ms"),
      switch_ms: n("switch_ms"),
      press_ms: n("press_ms"),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <StagesView pair={pair} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_stages")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <WaitView pair={pair} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_wait")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls pair={pair} shown={shown} onPair={onPair} />
        </div>
      </div>
    </WidgetCard>
  );
}
