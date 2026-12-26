import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BankedcurveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BankedcurveComputed, BankedcurveModel, BankedcurveTrick } from "./bankedcurve-sections";
import { BendView, GripChart, RoadView } from "./bankedcurve-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bankedcurve";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, WAY_M, type CurveFigures, type Setup } from "./simulate/bankedcurve";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const SPEED = { lowest: 0, highest: 250 } as const;
const RADIUS = { lowest: 15, highest: 2000 } as const;
const BANK = { lowest: 0, highest: 45 } as const;
const GRIP = { lowest: 0.01, highest: 0.9 } as const;
/** Below this the grip needed reads 0.00, and the page says that road and load fit. */
const NO_GRIP = 0.005;
/** The preview's speed goes up and down about the one that fits: by how much, km/h, and how long there and back, s. */
const SWAY = { by_kmh: 10, seconds: 12 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The two limits as the page shows them: to a tenth on the side that does hold. */
const tenthUp = (kmh: number) => Math.ceil(kmh * 10 - 1e-9) / 10;
const tenthDown = (kmh: number) => Math.floor(kmh * 10 + 1e-9) / 10;

/** The car's way since the start, m, and the seconds since the last change. */
interface Ride {
  way: number;
  seconds: number;
}
const AT_REST: Ride = { way: 0, seconds: 0 };

/** How far the car has slipped, m, outwards positive: to the road's edge at most, and not at all if it stays. */
const slipped = (shown: CurveFigures, seconds: number) =>
  shown.edge_s > 0 ? Math.sign(shown.grip_needed) * WAY_M * Math.min(1, seconds / shown.edge_s) ** 2 : 0;

/** What a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    speed_kmh: settingNumber(setting, "speed_kmh", now.speed_kmh),
    radius_m: settingNumber(setting, "radius_m", now.radius_m),
    bank_deg: settingNumber(setting, "bank_deg", now.bank_deg),
    grip: settingNumber(setting, "grip", now.grip),
  };
}

/**
 * The banked curve (`experiments.bankedcurve`): how the load leans in a bend, the speed at which a tilted road stands square to
 * it, and how far the grip lets one stray from that speed, from the browser port (`simulate/bankedcurve.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BankedcurvePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bankedcurve as BankedcurveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bankedcurve"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bankedcurve.at.road")}</p>
          <p>{t("experiments.bankedcurve.at.here")}</p>
        </>
      }
      whatHappens={<BankedcurveModel />}
      computed={<BankedcurveComputed />}
      sweetSpot={<BankedcurveTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BankedcurvePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The car on the slope, now slower and now faster than the speed that fits, for the overview. */
export function BankedcurvePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bankedcurve as BankedcurveRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const sway = SWAY.by_kmh * Math.sin((2 * Math.PI * seconds) / SWAY.seconds);
  const setup = { ...start, speed_kmh: figures(start).neutral_kmh + sway };
  return <RoadView setup={setup} shown={figures(setup)} slip={0} />;
}

/** Which of the page's sentences holds. */
function verdict(setup: Setup, shown: CurveFigures): string {
  if (shown.edge_s > 0) return shown.grip_needed > 0 ? "slips_out" : "slips_in";
  if (Math.abs(shown.grip_needed) < NO_GRIP) return "fits";
  if (setup.bank_deg === 0) return "flat";
  return shown.grip_needed > 0 ? "faster" : "slower";
}

function Status({ setup, shown }: { setup: Setup; shown: CurveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const values: Record<string, string> = {
    edge: n(shown.edge_s),
    slowest: n(tenthUp(shown.slowest_kmh)),
    fastest: n(tenthDown(shown.fastest_kmh)),
    neutral: n(shown.neutral_kmh),
    needed: n(Math.abs(shown.grip_needed), 2),
    grip: n(setup.grip, 2),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.bankedcurve.play.status.${verdict(setup, shown)}`, values)}
    </p>
  );
}

function CurveSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bankedcurve.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.5}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_kmh: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
      <SliderField
        label={p("bank")}
        unit="°"
        value={setup.bank_deg}
        min={BANK.lowest}
        max={BANK.highest}
        step={0.5}
        digits={1}
        marks={[15]}
        hint={p("bank_hint")}
        onChange={(v) => onChange({ bank_deg: clamp(v, BANK.lowest, BANK.highest) })}
      />
      <SliderField
        label={p("radius")}
        unit="m"
        value={setup.radius_m}
        min={RADIUS.lowest}
        max={RADIUS.highest}
        step={1}
        digits={0}
        log
        marks={[100]}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_m: clamp(v, RADIUS.lowest, RADIUS.highest) })}
      />
      <SliderField
        label={p("grip")}
        unit=""
        value={setup.grip}
        min={GRIP.lowest}
        max={GRIP.highest}
        step={0.01}
        digits={2}
        marks={[0.1, 0.7]}
        hint={p("grip_hint")}
        onChange={(v) => onChange({ grip: clamp(v, GRIP.lowest, GRIP.highest) })}
      />
    </>
  );
}

function CurveTiles({ shown }: { shown: CurveFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bankedcurve.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "neutral", label: p("neutral"), value: shown.neutral_kmh, digits: 1, unit: "km/h" },
        { key: "needed", label: p("needed"), value: Math.abs(shown.grip_needed), digits: 2 },
        { key: "slowest", label: p("slowest"), value: tenthUp(shown.slowest_kmh), digits: 1, unit: "km/h" },
        { key: "fastest", label: p("fastest"), value: tenthDown(shown.fastest_kmh), digits: 1, unit: "km/h" },
        { key: "lean", label: p("lean"), value: shown.lean_deg, digits: 1, unit: "°" },
        { key: "felt", label: p("felt"), value: shown.felt_g, digits: 2, unit: "g", note: p("felt_note") },
      ]}
    />
  );
}

function BankedcurvePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bankedcurve.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [ride, setRide] = useState(AT_REST);
  const shown = useMemo(() => figures(setup), [setup]);

  // A frame moves the car only, never the setup, so a number being typed stays as it is.
  useFrameLoop(running, (dt) =>
    setRide((was) => ({ way: was.way + (setup.speed_kmh / 3.6) * dt, seconds: was.seconds + dt })),
  );

  /** With every change the car is back in the middle of the road, and slips anew if it does not hold. */
  const change = (some: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...some }));
    setRide((was) => ({ ...was, seconds: 0 }));
  };

  // A check case's "Set it up": its bend and speed.
  useCheckSetting("bankedcurve", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const slip = slipped(shown, ride.seconds);
  const fitting = clamp(Math.round(shown.neutral_kmh * 10) / 10, SPEED.lowest, SPEED.highest);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={ride !== AT_REST} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRide(AT_REST)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" onClick={() => change({ speed_kmh: fitting })}>
            {p("fit")}
          </Button>
          <Button size="sm" onClick={() => change({ bank_deg: 0 })}>
            {p("flat")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RoadView setup={setup} shown={shown} slip={slip} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <BendView setup={setup} way={ride.way} slip={slip} />
            <figcaption className="text-center text-caption text-muted">{p("bend_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <GripChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bankedcurve.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          <CurveSliders setup={setup} onChange={change} />
          <CurveTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
