import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ClimbingropeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/climbingrope";
import { ClimbingropeComputed, ClimbingropeModel, ClimbingropeTrick } from "./climbingrope-sections";
import { FallsView, PullChart } from "./climbingrope-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_KG,
  LEAST_KN,
  LEAST_ROPE_M,
  MOST_FACTOR,
  MOST_KG,
  MOST_KN,
  MOST_ROPE_M,
  STATIC_KN,
  type FallFigures,
  type Setup,
} from "./simulate/climbingrope";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slower than the falls the film runs, and how long the preview shows the end, s. */
const SLOWER = 2;
const HOLD_S = 3;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The two falls a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    left_rope_m: n("left_rope_m"),
    left_fall_m: n("left_fall_m"),
    right_rope_m: n("right_rope_m"),
    right_fall_m: n("right_fall_m"),
    mass_kg: n("mass_kg"),
    stiffness_kn: n("stiffness_kn"),
  };
}

/** How long until both weights are at their lowest point, s. */
const lastS = ({ left, right }: FallFigures): number =>
  Math.max(left.fall_s + left.brake_s, right.fall_s + right.brake_s);

/**
 * Not how far, but how much rope (`experiments.climbingrope`): a short fall on a short rope beside a
 * deep one on a long rope, from the browser port (`simulate/climbingrope.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ClimbingropePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.climbingrope as ClimbingropeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="climbingrope"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.climbingrope.at.weights")}</p>
          <p>{t("experiments.climbingrope.at.play")}</p>
        </>
      }
      whatHappens={start ? <ClimbingropeModel setup={start} /> : null}
      computed={<ClimbingropeComputed />}
      sweetSpot={start ? <ClimbingropeTrick setup={start} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ClimbingropePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both weights at their lowest point, then the fall, again and again, for the overview. */
export function ClimbingropePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const setup = defaults.data?.climbingrope as ClimbingropeRequest | undefined;
  if (!setup) return <PreviewPending />;
  const shown = figures(setup);
  const into = (clock % (HOLD_S + SLOWER * lastS(shown))) - HOLD_S;
  return <FallsView setup={setup} shown={shown} at={into < 0 ? null : into / SLOWER} />;
}

/** What the reader is told: which rope pulls harder, and how much fall came to each metre of it. */
function statusOf(p: Say, { left, right }: FallFigures, locale: string): string {
  const two = (v: number) => formatNumber(v, 2, locale);
  const kn = { left: two(left.peak_kn), right: two(right.peak_kn) };
  if (kn.left === kn.right) return p("status.same", { kn: kn.left, factor: two(left.factor) });
  return p(left.peak_kn > right.peak_kn ? "status.left" : "status.right", {
    ...kn,
    left_factor: two(left.factor),
    right_factor: two(right.factor),
  });
}

/** One fall's two sliders: how much rope is out, and how far the weight falls until it is straight. */
function FallSliders({
  side,
  setup,
  onSetup,
}: {
  side: "left" | "right";
  setup: Setup;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.climbingrope.play.${key}`);
  const rope = setup[`${side}_rope_m`];
  const fall = setup[`${side}_fall_m`];
  /** No fall is deeper than twice the rope: a shorter rope takes the fall with it. */
  const change = (ropeM: number, fallM: number) => {
    const long = clamp(ropeM, LEAST_ROPE_M, MOST_ROPE_M);
    onSetup({ ...setup, [`${side}_rope_m`]: long, [`${side}_fall_m`]: clamp(fallM, 0, MOST_FACTOR * long) });
  };
  return (
    <>
      <SliderField
        label={p(`${side}_fall`)}
        unit="m"
        value={fall}
        min={0}
        max={MOST_FACTOR * rope}
        step={0.1}
        digits={1}
        hint={p("fall_hint")}
        onChange={(v) => change(rope, v)}
      />
      <SliderField
        label={p(`${side}_rope`)}
        unit="m"
        value={rope}
        min={LEAST_ROPE_M}
        max={MOST_ROPE_M}
        step={0.1}
        digits={1}
        hint={p("rope_hint")}
        onChange={(v) => change(v, fall)}
      />
    </>
  );
}

function ClimbingropeSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.climbingrope.play.${key}`);
  return (
    <>
      <FallSliders side="left" setup={setup} onSetup={onSetup} />
      <FallSliders side="right" setup={setup} onSetup={onSetup} />
      <SliderField
        label={p("stiffness")}
        unit="kN"
        value={setup.stiffness_kn}
        min={LEAST_KN}
        max={MOST_KN}
        step={0.1}
        digits={1}
        marks={[24, STATIC_KN]}
        hint={p("stiffness_hint")}
        onChange={(v) => onSetup({ ...setup, stiffness_kn: clamp(v, LEAST_KN, MOST_KN) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.mass_kg}
        min={LEAST_KG}
        max={MOST_KG}
        step={1}
        digits={0}
        marks={[80]}
        hint={p("mass_hint")}
        onChange={(v) => onSetup({ ...setup, mass_kg: clamp(v, LEAST_KG, MOST_KG) })}
      />
    </>
  );
}

function ClimbingropeTiles({ shown }: { shown: FallFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.climbingrope.play.${key}`);
  const { left, right } = shown;
  return (
    <Figures
      tiles={[
        { key: "left_pull", label: p("left_pull"), value: left.peak_kn, digits: 2, unit: "kN" },
        { key: "right_pull", label: p("right_pull"), value: right.peak_kn, digits: 2, unit: "kN" },
        { key: "left_brake", label: p("left_brake"), value: left.brake_s, digits: 2, unit: "s" },
        { key: "right_brake", label: p("right_brake"), value: right.brake_s, digits: 2, unit: "s" },
        { key: "left_speed", label: p("left_speed"), value: left.speed_m_s, digits: 1, unit: "m/s" },
        { key: "right_speed", label: p("right_speed"), value: right.speed_m_s, digits: 1, unit: "m/s" },
        { key: "test", label: p("test_tile"), value: shown.test_kn, digits: 1, unit: "kN" },
        { key: "test_stretch", label: p("test_stretch"), value: 100 * shown.test_stretch, digits: 0, unit: "%" },
      ]}
    />
  );
}

function ClimbingropePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  /** Seconds of the film since the weights were let go; null once both hang at their lowest, as the page opens. */
  const [at, setAt] = useState<number | null>(null);
  const shown = figures(setup);
  const falling = at !== null && at < SLOWER * lastS(shown);

  useFrameLoop(falling, (dt) => setAt((s) => (s === null ? null : s + dt)));

  /** Other falls: at once at their lowest point, no film left running for the ones before. */
  const change = (next: Setup) => {
    setAt(null);
    setSetup(next);
  };

  // A check case's "Set it up": both of its falls.
  useCheckSetting("climbingrope", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.climbingrope.play.${key}`, o);
  const falls = { left_rope_m: start.left_rope_m, left_fall_m: start.left_fall_m, right_rope_m: start.right_rope_m };
  const presets = [
    { key: "factor", next: { ...setup, ...falls, right_fall_m: start.right_fall_m } },
    { key: "more_rope", next: { ...setup, ...falls, right_fall_m: start.left_fall_m } },
    { key: "climbing", next: { ...setup, stiffness_kn: start.stiffness_kn } },
    { key: "static", next: { ...setup, stiffness_kn: STATIC_KN } },
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={() => setAt(falling ? null : 0)}>
          {p(falling ? "skip" : "drop")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {presets.map(({ key, next }) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => change(next)}>
                {p(key)}
              </Button>
            ))}
          </div>
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {falling ? p("status.falling") : statusOf(p, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FallsView setup={setup} shown={shown} at={falling ? at / SLOWER : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PullChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.climbingrope.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ClimbingropeSliders setup={setup} onSetup={change} />
          <ClimbingropeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
