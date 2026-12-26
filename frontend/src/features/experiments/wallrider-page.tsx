import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WallriderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wallrider";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, WAY_M, type Setup, type WallFigures } from "./simulate/wallrider";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WallriderComputed, WallriderModel, WallriderTrick } from "./wallrider-sections";
import { BarrelView, LoadChart, WallView } from "./wallrider-views";

/** The sliders' ends. */
const SPEED = { lowest: 10, highest: 130 } as const;
const ACROSS = { lowest: 6, highest: 40 } as const;
const GRIP = { lowest: 0.3, highest: 1.2 } as const;
const HEIGHT = { lowest: 0, highest: 0.9 } as const;
/** Guy Martin's ride of 2016: 78.15 mph on a wall 37.5 m across. */
const RECORD = { speed_kmh: 125.8, diameter_m: 37.5 } as const;
/** What weighs on the rider from which the page names the fainting, in weights (H. Hunt, 2016). */
const FAINT_G = 7;
/** Where on his lap the rider starts: at the back of the wall, on the left. */
const START_TURNS = 0.62;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The least speed as the page shows it: rounded up, so that the figure shown does hold. */
const tenthUp = (kmh: number) => Math.ceil(kmh * 10 - 1e-9) / 10;

/** The rider's way since the last change: laps, and seconds on the wall. */
interface Ride {
  turns: number;
  seconds: number;
}
const AT_REST: Ride = { turns: START_TURNS, seconds: 0 };

const further = (was: Ride, dt: number, shown: WallFigures): Ride => ({
  turns: (was.turns + dt / shown.lap_s) % 1,
  seconds: was.seconds + dt,
});

/** How far he has slid, m: down to the wall's foot at most, and not at all if he holds. */
const dropped = (shown: WallFigures, seconds: number) =>
  shown.down_s > 0 ? WAY_M * Math.min(1, seconds / shown.down_s) ** 2 : 0;

/** What a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    speed_kmh: settingNumber(setting, "speed_kmh", now.speed_kmh),
    diameter_m: settingNumber(setting, "diameter_m", now.diameter_m),
    grip: settingNumber(setting, "grip", now.grip),
    height_m: settingNumber(setting, "height_m", now.height_m),
  };
}

/**
 * Round the wall on a motorbike (`experiments.wallrider`): how fast one must ride so that the tyres carry the weight, how the
 * bike leans, what weighs on the rider, and the slide when he is too slow, from the browser port (`simulate/wallrider.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WallriderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wallrider as WallriderRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wallrider"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wallrider.at.fair")}</p>
          <p>{t("experiments.wallrider.at.here")}</p>
        </>
      }
      whatHappens={<WallriderModel />}
      computed={<WallriderComputed />}
      sweetSpot={<WallriderTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WallriderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The rider on his laps, for the overview. */
export function WallriderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wallrider as WallriderRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [ride, setRide] = useState(AT_REST);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setRide((was) => further(was, dt, shown)));
  return <BarrelView setup={start} shown={shown} turns={ride.turns} drop={0} />;
}

/** Which of the page's sentences holds. */
function verdict(setup: Setup, shown: WallFigures): string {
  if (shown.down_s > 0) return "slides";
  if (setup.speed_kmh <= tenthUp(shown.least_kmh)) return "just";
  return shown.felt_g >= FAINT_G ? "faint" : "holds";
}

function Status({ setup, shown }: { setup: Setup; shown: WallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const values: Record<string, string> = {
    least: n(tenthUp(shown.least_kmh)),
    down: n(shown.down_s),
    way: n(WAY_M),
    push: n(shown.load_g),
    lean: n(shown.lean_deg),
    limit: n((Math.atan(setup.grip) * 180) / Math.PI),
    felt: n(shown.felt_g),
    faint: n(FAINT_G, 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.wallrider.play.status.${verdict(setup, shown)}`, values)}
    </p>
  );
}

function WallSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wallrider.play.${key}`);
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
        marks={[40]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_kmh: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
      <SliderField
        label={p("across")}
        unit="m"
        value={setup.diameter_m}
        min={ACROSS.lowest}
        max={ACROSS.highest}
        step={0.5}
        digits={1}
        marks={[10, RECORD.diameter_m]}
        hint={p("across_hint")}
        onChange={(v) => onChange({ diameter_m: clamp(v, ACROSS.lowest, ACROSS.highest) })}
      />
      <SliderField
        label={p("grip")}
        unit=""
        value={setup.grip}
        min={GRIP.lowest}
        max={GRIP.highest}
        step={0.05}
        digits={2}
        marks={[0.7]}
        hint={p("grip_hint")}
        onChange={(v) => onChange({ grip: clamp(v, GRIP.lowest, GRIP.highest) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        min={HEIGHT.lowest}
        max={HEIGHT.highest}
        step={0.05}
        digits={2}
        marks={[0.6]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT.lowest, HEIGHT.highest) })}
      />
    </>
  );
}

function WallTiles({ shown }: { shown: WallFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wallrider.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "least", label: p("least"), value: tenthUp(shown.least_kmh), digits: 1, unit: "km/h" },
        { key: "push", label: p("push"), value: shown.load_g, digits: 1, unit: "g", note: p("push_note") },
        { key: "felt", label: p("felt"), value: shown.felt_g, digits: 1, unit: "g" },
        { key: "needs", label: p("needs"), value: shown.grip_needed, digits: 2 },
        { key: "lean", label: p("lean"), value: shown.lean_deg, digits: 1, unit: "°" },
        { key: "lap", label: p("lap"), value: shown.lap_s, digits: 1, unit: "s" },
      ]}
    />
  );
}

function WallriderPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wallrider.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [ride, setRide] = useState(AT_REST);
  const shown = useMemo(() => figures(setup), [setup]);

  // A frame moves the rider only, never the setup, so a number being typed stays as it is.
  useFrameLoop(running, (dt) => setRide((was) => further(was, dt, shown)));

  /** With every change he is up on the wall again, and slides anew if it does not hold him. */
  const change = (some: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...some }));
    setRide((was) => ({ ...was, seconds: 0 }));
  };

  // A check case's "Set it up": its wall and speed.
  useCheckSetting("wallrider", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const drop = dropped(shown, ride.seconds);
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
          <Button size="sm" onClick={() => change({ speed_kmh: tenthUp(shown.least_kmh) })}>
            {p("just")}
          </Button>
          <Button size="sm" onClick={() => change({ ...start, ...RECORD })}>
            {p("record")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <BarrelView setup={setup} shown={shown} turns={ride.turns} drop={drop} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <WallView setup={setup} shown={shown} drop={drop} />
            <figcaption className="text-center text-caption text-muted">{p("wall_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LoadChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wallrider.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          <WallSliders setup={setup} onChange={change} />
          <WallTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
