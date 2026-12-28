import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PredatorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/predator";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PredatorComputed, PredatorModel, PredatorTrick } from "./predator-sections";
import { PhaseView, SceneView } from "./predator-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAPACITY,
  GROWTH,
  RATE,
  START,
  START_YEAR,
  figures,
  growth,
  moment,
  run,
  still,
  type PredatorFigures,
  type Run,
  type Woods,
} from "./simulate/predator";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the twin's years run: one, two and five a second. */
const SPEEDS = [1, 2, 5] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's years a second, in a loop over the page's run. */
const PREVIEW_RATE = 4;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The woods a check case asks for, over the reader's. */
function setupFrom(current: Woods, setting: CheckSetting): Woods {
  const n = (key: Exclude<keyof Woods, "limited">) => settingNumber(setting, key, current[key]);
  const limited = setting.limited === "on" ? true : setting.limited === "off" ? false : current.limited;
  return {
    alpha: n("alpha"),
    beta: n("beta"),
    gamma: n("gamma"),
    delta: n("delta"),
    hares: n("hares"),
    lynxes: n("lynxes"),
    limited,
    capacity: n("capacity"),
  };
}

/**
 * The lynx and the hare (`experiments.predator`): two numbers in a forest
 * that rise and fall in turn, the Lotka–Volterra equations from Howard's fit to
 * the Hudson's Bay pelts of 1900–1920. From the browser port
 * (`simulate/predator.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PredatorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.predator as PredatorRequest | undefined) ?? null;
  const [chosen, setWoods] = useState<Woods | null>(null);
  const woods = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="predator"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.predator.at.woods")}</p>
          <p>{t("experiments.predator.at.play")}</p>
          <p>{t("experiments.predator.at.pelts")}</p>
        </>
      }
      whatHappens={<PredatorModel />}
      computed={<PredatorComputed />}
      sweetSpot={<PredatorTrick woods={start} />}
    >
      {defaults.isPending || !woods ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PredatorPlay woods={woods} onWoods={setWoods} />
      )}
    </ExhibitFrame>
  );
}

/** The page's woods through the years, again and again, for the overview. */
export function PredatorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.predator as PredatorRequest | undefined;
  return start ? <PredatorPlay woods={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the year, and which kind grows and which shrinks now. */
function statusOf(s: Say, woods: Woods, r: Run, clock: number, locale: string): string {
  const now = moment(r, clock);
  const n = (v: number) => formatNumber(v, 1, locale);
  if (still(woods)) return s("still", { hares: n(now.hares), lynxes: n(now.lynxes) });
  const [hares, lynxes] = growth(woods, now.hares, now.lynxes);
  const key = hares > 0 ? (lynxes > 0 ? "both_up" : "hare_up") : lynxes > 0 ? "lynx_up" : "both_down";
  return s(key, { year: String(Math.floor(START_YEAR + clock)), hares: n(now.hares), lynxes: n(now.lynxes) });
}

/** The figures of a closed cycle, or of the spiral where the food is limited. */
function tilesOf(p: (key: string) => string, u: (key: string) => string, f: PredatorFigures) {
  const years = u("years");
  const k = u("k_short");
  const balance = [
    { key: "hares_eq", label: p("hares_eq_tile"), value: f.hares_eq, digits: 1, unit: k },
    { key: "lynxes_eq", label: p("lynxes_eq_tile"), value: f.lynxes_eq, digits: 1, unit: k },
  ];
  if (f.cycle) {
    const c = f.cycle;
    return [
      { key: "period", label: p("period_tile"), value: c.period_yr, digits: 2, unit: years },
      { key: "small", label: p("small_tile"), value: f.small_period_yr, digits: 2, unit: years },
      { key: "lag", label: p("lag_tile"), value: c.lag_yr, digits: 2, unit: years },
      { key: "share", label: p("share_tile"), value: 100 * c.lag_share, digits: 0, unit: "%" },
      ...balance,
      { key: "hares_max", label: p("hares_max_tile"), value: c.hares_max, digits: 1, unit: k },
      { key: "lynxes_max", label: p("lynxes_max_tile"), value: c.lynxes_max, digits: 1, unit: k },
      { key: "misfit", label: p("misfit_tile"), value: f.misfit, digits: 1, unit: "" },
    ];
  }
  const s = f.settle;
  const settling = s && s.kind !== "starve";
  return [
    ...balance,
    ...(settling ? [{ key: "halving", label: p("halving_tile"), value: s.halving_yr, digits: 2, unit: years }] : []),
    ...(s?.kind === "spiral"
      ? [{ key: "swing", label: p("swing_tile"), value: s.swing_yr, digits: 2, unit: years }]
      : []),
  ];
}

/** The four rates as sliders: α and γ a year, β and δ as the share in per cent. */
function RateSliders({ woods, onWoods }: { woods: Woods; onWoods: (next: Woods) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.predator.play.${key}`);
  const rate = (key: "alpha" | "gamma", mark: number) => (
    <SliderField
      label={p(key)}
      unit={t("experiments.predator.units.per_year")}
      readoutClassName="w-40"
      value={woods[key]}
      min={GROWTH[0]}
      max={GROWTH[1]}
      step={0.01}
      digits={2}
      marks={[mark]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onWoods({ ...woods, [key]: clamp(v, GROWTH) })}
    />
  );
  const share = (key: "beta" | "delta", mark: number) => (
    <SliderField
      label={p(key)}
      unit="%"
      value={100 * woods[key]}
      min={100 * RATE[0]}
      max={100 * RATE[1]}
      step={0.1}
      digits={1}
      marks={[mark]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onWoods({ ...woods, [key]: clamp(v / 100, RATE) })}
    />
  );
  return (
    <>
      {rate("alpha", 0.55)}
      {share("beta", 2.8)}
      {rate("gamma", 0.84)}
      {share("delta", 2.6)}
    </>
  );
}

function StartSliders({ woods, onWoods }: { woods: Woods; onWoods: (next: Woods) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.predator.play.${key}`);
  const start = (key: "hares" | "lynxes", mark: number) => (
    <SliderField
      label={p(key)}
      unit={t("experiments.predator.units.k")}
      value={woods[key]}
      min={START[0]}
      max={START[1]}
      step={1}
      digits={0}
      marks={[mark]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onWoods({ ...woods, [key]: clamp(v, START) })}
    />
  );
  return (
    <>
      {start("hares", 30)}
      {start("lynxes", 4)}
      {woods.limited && (
        <SliderField
          label={p("capacity")}
          unit={t("experiments.predator.units.k")}
          value={woods.capacity}
          min={CAPACITY[0]}
          max={CAPACITY[1]}
          step={5}
          digits={0}
          marks={[100]}
          hint={p("capacity_hint")}
          onChange={(v) => onWoods({ ...woods, capacity: clamp(v, CAPACITY) })}
        />
      )}
    </>
  );
}

/** The speed and the food, above the views. */
function TopRow(props: { woods: Woods; onWoods: (next: Woods) => void; speed: Speed; onSpeed: (s: Speed) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.predator.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("food")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={props.woods.limited ? "on" : "off"}
        onChange={(v: string) => props.onWoods({ ...props.woods, limited: v === "on" })}
        options={[
          { value: "off", label: p("food_off") },
          { value: "on", label: p("food_on") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={props.speed} onChange={props.onSpeed} label={p("speed")} labelOf={String} />
    </div>
  );
}

function PredatorPlay({
  woods,
  onWoods,
  preview = false,
  paused = false,
}: { woods: Woods; onWoods?: (next: Woods) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(2);
  const f = useMemo(() => figures(woods), [woods]);
  const r = useMemo(() => run(woods, f.span_yr), [woods, f.span_yr]);
  const now = Math.min(clock, f.span_yr);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW_RATE) % f.span_yr);
      return;
    }
    // The clock stops at the run's end.
    const next = now + dt * speed;
    setClock(Math.min(next, f.span_yr));
    if (next >= f.span_yr) setRunning(false);
  });

  // A check case's "Set it up": its woods from 1900, running.
  useCheckSetting("predator", (setting) => {
    if (preview || !onWoods) return false;
    onWoods(setupFrom(woods, setting));
    setClock(0);
    setRunning(true);
    return true;
  });

  const scene = <SceneView r={r} clock={now} />;
  if (preview || !onWoods) return scene;

  const p = (key: string) => t(`experiments.predator.play.${key}`);
  /** Run from 1900 again where the run has ended. */
  const runFrom = (on: boolean) => {
    if (on && now >= f.span_yr) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={runFrom} started={now > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TopRow woods={woods} onWoods={onWoods} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PhaseView woods={woods} r={r} clock={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_phase")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RateSliders woods={woods} onWoods={onWoods} />
          <StartSliders woods={woods} onWoods={onWoods} />
          <StatusLine>
            {statusOf((key, o) => t(`experiments.predator.play.status.${key}`, o), woods, r, now, locale)}
          </StatusLine>
          <Figures tiles={tilesOf(p, (key) => t(`experiments.predator.units.${key}`), f)} />
        </div>
      </div>
    </WidgetCard>
  );
}
