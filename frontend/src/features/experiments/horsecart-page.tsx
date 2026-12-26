import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HorsecartRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/horsecart";
import { ExhibitFrame } from "./exhibit-frame";
import { HorsecartComputed, HorsecartModel, HorsecartTrick } from "./horsecart-sections";
import { newtonText, PairsView, SceneView, type Bodies } from "./horsecart-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CART_KG,
  figures,
  GROUND_KEYS,
  HORSE_KG,
  PUSH_N,
  ROLLING,
  travel,
  type Ground,
  type HorsecartFigures,
  type Setup,
} from "./simulate/horsecart";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a run lasts, s: where nothing sets off; after the walk is reached; at most. */
const STUCK_S = 4;
const WALKING_S = 6;
const MOST_S = 40;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

const runEnd = ({ walk_s }: HorsecartFigures) => (walk_s === null ? STUCK_S : Math.min(MOST_S, walk_s + WALKING_S));

/** The forces of a moment: as they push off until both go at a walk, then the steady ones. */
const forcesAt = ({ walk_s, first, steady }: HorsecartFigures, seconds: number) =>
  walk_s !== null && steady && seconds >= walk_s ? steady : first;

/** The way gone and how long the hooves have been slipping: from the first push until the walk, where they no longer push so hard. */
const movedBy = ({ slips, walk_s, accel_m_s2 }: HorsecartFigures, seconds: number) => ({
  way: travel(accel_m_s2, seconds)[1],
  slippedS: slips ? Math.min(seconds, walk_s ?? seconds) : 0,
});

/**
 * The cart pulls back (`experiments.horsecart`): the forces on a horse, its cart and the ground, set apart, from the browser port
 * (`simulate/horsecart.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HorsecartPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.horsecart as HorsecartRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="horsecart"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.horsecart.at.cart")}</p>
          <p>{t("experiments.horsecart.at.page")}</p>
        </>
      }
      whatHappens={<HorsecartModel />}
      computed={<HorsecartComputed />}
      sweetSpot={<HorsecartTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HorsecartPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Horse and cart setting off again and again, for the overview. */
export function HorsecartPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.horsecart as HorsecartRequest | undefined;
  return start ? <HorsecartLoop start={start} paused={paused} /> : <PreviewPending />;
}

function HorsecartLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  const end = runEnd(shown);
  useFrameLoop(running, (dt) => setSeconds((was) => (was >= end ? 0 : Math.min(end, was + dt))));
  return (
    <PairsView
      forces={forcesAt(shown, seconds)}
      scaleN={shown.first.ground_n}
      bodies="apart"
      moved={movedBy(shown, seconds)}
    />
  );
}

/** How hard the hooves push, what the cart and the horse weigh, how hard the cart rolls. */
function HorsecartSliders({ setup, onChange }: { setup: Setup; onChange: (part: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.horsecart.play.${key}`);
  const sliders = [
    { key: "push_n", ends: PUSH_N, unit: "N", step: 10, digits: 0 },
    { key: "cart_kg", ends: CART_KG, unit: "kg", step: 10, digits: 0 },
    { key: "horse_kg", ends: HORSE_KG, unit: "kg", step: 10, digits: 0 },
    { key: "rolling", ends: ROLLING, unit: "", step: 0.005, digits: 3 },
  ] as const;
  return sliders.map(({ key, ends, unit, step, digits }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit={unit}
      value={setup[key]}
      min={ends[0]}
      max={ends[1]}
      step={step}
      digits={digits}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(Number(v.toFixed(digits)), ends) })}
    />
  ));
}

function HorsecartTiles({ shown, seconds }: { shown: HorsecartFigures; seconds: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.horsecart.play.${key}`);
  const now = forcesAt(shown, seconds);
  return (
    <Figures
      tiles={[
        { key: "ground", label: p("ground_n"), value: now.ground_n, digits: 0, unit: "N" },
        { key: "trace", label: p("trace_n"), value: now.trace_n, digits: 0, unit: "N" },
        { key: "wheels", label: p("wheels_n"), value: now.wheels_n, digits: 0, unit: "N" },
        { key: "grip", label: p("grip_n"), value: shown.grip_n, digits: 0, unit: "N" },
        { key: "accel", label: p("accel"), value: shown.accel_m_s2, digits: 2, unit: "m/s²" },
        { key: "walk", label: p("walk_s"), value: shown.walk_s, digits: 1, unit: "s" },
      ]}
    />
  );
}

/** Two forces as the page writes them, with as many decimals as it takes to tell them apart. */
function told(more: number, less: number, locale: string): [string, string] {
  const digits = [0, 1, 2].find((n) => more.toFixed(n) !== less.toFixed(n)) ?? 0;
  const text = (n: number) => (digits ? `${formatNumber(n, digits, locale)}\u00a0N` : newtonText(n, locale));
  return [text(more), text(less)];
}

/** The line under the drawings: before the start, why nothing sets off, setting off, slipping along, or at a steady walk. */
function useStatus(setup: Setup, shown: HorsecartFigures, seconds: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.horsecart.status.${key}`, values);
  if (seconds <= 0) return p("start");
  const { ground_n } = shown.first;
  const push = newtonText(setup.push_n, locale);
  if (shown.walk_s === null) {
    if (setup.ground === "smooth") return p("smooth");
    const [wheels, ground] = told(shown.rolling_n, ground_n, locale);
    return p(shown.slips ? "stuck_slips" : "stuck", { push, ground, wheels });
  }
  if (seconds >= shown.walk_s) return p("walk", { wheels: newtonText(shown.rolling_n, locale) });
  const [ground, wheels] = told(ground_n, shown.rolling_n, locale);
  const speed = formatNumber(travel(shown.accel_m_s2, seconds)[0] * 3.6, 1, locale);
  return p(shown.slips ? "slips" : "gathers", { speed, push, ground, wheels });
}

function HorsecartPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.horsecart.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [bodies, setBodies] = useState<Bodies>("apart");
  const [seconds, setSeconds] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);
  const end = runEnd(shown);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, seconds + dt);
    setSeconds(next);
    if (next >= end) setRunning(false);
  });

  /** A new setting begins with both at rest. */
  const set = (next: Setup) => {
    setRunning(false);
    setSeconds(0);
    setSetup(next);
  };
  const go = (on: boolean) => {
    if (on && seconds >= end) setSeconds(0);
    setRunning(on);
  };

  // A check case's "Set it up": its push, its ground, its horse and its cart, both at rest.
  useCheckSetting("horsecart", (setting) => {
    const at = (key: Exclude<keyof Setup, "ground">) => settingNumber(setting, key, setup[key]);
    set({
      push_n: at("push_n"),
      ground: GROUND_KEYS.find((ground) => ground === setting.ground) ?? setup.ground,
      horse_kg: at("horse_kg"),
      cart_kg: at("cart_kg"),
      rolling: at("rolling"),
    });
    return true;
  });

  const [speed] = travel(shown.accel_m_s2, seconds);
  const moved = movedBy(shown, seconds);
  const status = useStatus(setup, shown, seconds);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={seconds > 0 && seconds < end} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-4`}>
          <figure className="space-y-2">
            <SceneView ground={setup.ground} speed={speed} moved={moved} />
            <figcaption className="text-center text-caption text-muted">{p("scene_caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PairsView forces={forcesAt(shown, seconds)} scaleN={shown.first.ground_n} bodies={bodies} moved={moved} />
            <figcaption className="text-center text-caption text-muted">{p("pairs_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={p("bodies")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={bodies}
            onChange={(v: Bodies) => setBodies(v)}
            options={[
              { value: "apart", label: p("apart") },
              { value: "together", label: p("together") },
            ]}
          />
          <ToggleGroup
            label={p("ground")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.ground}
            onChange={(ground: Ground) => set({ ...setup, ground })}
            options={GROUND_KEYS.map((ground) => ({ value: ground, label: p(`grounds.${ground}`) }))}
          />
          <div className="space-y-4">
            <HorsecartSliders setup={setup} onChange={(part) => set({ ...setup, ...part })} />
          </div>
          <HorsecartTiles shown={shown} seconds={seconds} />
        </div>
      </div>
    </WidgetCard>
  );
}
