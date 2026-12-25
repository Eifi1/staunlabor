import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShipwakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shipwake";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShipwakeComputed, ShipwakeModel, ShipwakeTrick } from "./shipwake-sections";
import { lengthOf, StrengthChart, WakeView } from "./shipwake-views";
import {
  CRAFTS,
  edgeWaveDeg,
  fan,
  figures,
  FIRST_DEG,
  type Craft,
  type Setup,
  type ShipwakeFigures,
} from "./simulate/shipwake";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = ["duck", "tanker", "speedboat"] as const;
/** How long all the waves take to come in, s; the preview then rests on the finished water. */
const SCREEN_S = 8;
const PREVIEW = { build: 5, rest: 4 } as const;
/** From this ray on the strongest waves run close to the V's edge, degrees; from this share on the middle is as strong. */
const CLOSE_DEG = 15;
const EVEN = 0.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The strength on every ray and the figures: both of the whole sum, so stopping the sum leaves them as they are. */
function useShown({ craft, speed_kmh }: Setup): { strengths: number[]; shown: ShipwakeFigures } {
  return useMemo(() => {
    const whole: Setup = { craft, speed_kmh, upto_deg: 90 };
    const strengths = fan(whole);
    return { strengths, shown: figures(whole, strengths) };
  }, [craft, speed_kmh]);
}

/** The craft, its speed and the directions a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    craft: NAMES.find((name) => name === setting.craft) ?? now.craft,
    speed_kmh: settingNumber(setting, "speed_kmh", now.speed_kmh),
    upto_deg: settingNumber(setting, "upto_deg", now.upto_deg),
  };
}

/**
 * The V behind the ship (`experiments.shipwake`): a duck, a tanker's bow or a speedboat on deep water, its waves added up
 * direction by direction until the V stands there, from the browser port (`simulate/shipwake.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ShipwakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shipwake as ShipwakeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="shipwake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shipwake.at.pond")}</p>
          <p>{t("experiments.shipwake.at.here")}</p>
        </>
      }
      whatHappens={<ShipwakeModel />}
      computed={<ShipwakeComputed />}
      sweetSpot={<ShipwakeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShipwakePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The duck's waves coming in until the V stands there, again and again, for the overview. */
export function ShipwakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shipwake as ShipwakeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  // It begins with the finished water.
  const [clock, setClock] = useState<number>(PREVIEW.build);
  const { shown } = useShown(start);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (PREVIEW.build + PREVIEW.rest)));
  const whole = clock >= PREVIEW.build;
  const upto = whole ? 90 : Math.max(FIRST_DEG, (shown.last_deg * clock) / PREVIEW.build);
  const setup = useMemo(() => ({ ...start, upto_deg: upto }), [start, upto]);
  return <WakeView setup={setup} shown={shown} whole={whole} />;
}

/** What the reader is told: that waves are missing, or where the strongest run. */
function useStatus(setup: Setup, shown: ShipwakeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.shipwake.play.status.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (setup.upto_deg < shown.last_deg) {
    return s(setup.upto_deg < edgeWaveDeg() ? "few" : "most");
  }
  const values = { deg: n(shown.strongest_deg, 1), wide: n(2 * shown.strongest_deg, 0) };
  if (shown.strongest_deg >= CLOSE_DEG) return s("close", values);
  return s(shown.middle >= EVEN ? "even" : "narrow", values);
}

function ShipwakeTiles({ shown }: { shown: ShipwakeFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.shipwake.play.${key}`, o);
  const locale = useLocale();
  const back = lengthOf(shown.back_m);
  const far = `${formatNumber(back.value, back.digits, locale)}\u00a0${back.unit}`;
  return (
    <Figures
      tiles={[
        { key: "opening", label: p("opening"), value: 2 * shown.edge_deg, digits: 0, unit: "°" },
        { key: "strongest", label: p("strongest"), value: shown.strongest_deg, digits: 1, unit: "°" },
        { key: "behind", label: p("behind"), ...lengthOf(shown.behind_m) },
        { key: "at_edge", label: p("at_edge"), ...lengthOf(shown.edge_wave_m) },
        { key: "width", label: p("width"), ...lengthOf(shown.width_m), note: p("width_note", { far }) },
        { key: "ratio", label: p("ratio"), value: shown.froude, digits: 2 },
        { key: "deep", label: p("deep"), ...lengthOf(shown.deep_m) },
      ]}
    />
  );
}

/** The speed, within what the craft does, and the directions whose waves are in. */
function ShipwakeSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shipwake.play.${key}`);
  const { slowest_kmh: slowest, fastest_kmh: fastest, usual_kmh: usual } = CRAFTS[setup.craft];
  const fine = setup.craft === "duck";
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={slowest}
        max={fastest}
        step={fine ? 0.1 : 1}
        digits={fine ? 1 : 0}
        marks={[usual]}
        hint={p("speed_hint")}
        onChange={(v) =>
          onChange({ speed_kmh: clamp(fine ? Math.round(10 * v) / 10 : Math.round(v), slowest, fastest) })
        }
      />
      <SliderField
        label={p("upto")}
        unit="°"
        value={setup.upto_deg}
        min={FIRST_DEG}
        max={90}
        step={1}
        digits={0}
        marks={[35]}
        hint={p("upto_hint")}
        onChange={(v) => onChange({ upto_deg: clamp(Math.round(v), FIRST_DEG, 90) })}
      />
    </>
  );
}

function ShipwakePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shipwake.play.${key}`);
  // The page opens on the finished water; Start takes it apart and lets the waves come in.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // The direction reached, as the frames add to it: several can come before React draws again.
  const upto = useRef(start.upto_deg);
  const { strengths, shown } = useShown(setup);
  const status = useStatus(setup, shown);
  const whole = setup.upto_deg >= shown.last_deg;

  const moveTo = (deg: number) => {
    upto.current = deg;
    setSetup((was) => ({ ...was, upto_deg: deg }));
  };
  useFrameLoop(running, (dt) => {
    const next = upto.current + (shown.last_deg * dt) / SCREEN_S;
    const done = next >= shown.last_deg;
    moveTo(done ? 90 : next);
    if (done) setRunning(false);
  });

  /** A setting of the reader's or a check's: the run stops there. */
  const change = (some: Partial<Setup>) => {
    const next = { ...setup, ...some };
    setRunning(false);
    upto.current = next.upto_deg;
    setSetup(next);
  };
  const choose = (craft: Craft) => change({ craft, speed_kmh: CRAFTS[craft].usual_kmh, upto_deg: 90 });
  const play = (on: boolean) => {
    if (on && whole) moveTo(FIRST_DEG);
    setRunning(on);
  };

  // A check case's "Set it up": its craft, its speed, all its waves.
  useCheckSetting("shipwake", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play} started={!whole} />
          <RestartButton onClick={() => moveTo(FIRST_DEG)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("craft")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.craft}
            onChange={choose}
            options={NAMES.map((name) => ({ value: name, label: p(`crafts.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <WakeView setup={setup} shown={shown} whole={whole} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <StrengthChart strengths={strengths} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shipwake.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ShipwakeSliders setup={setup} onChange={change} />
          <ShipwakeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
