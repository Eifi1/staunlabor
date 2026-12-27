import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BowlinghookRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BowlinghookComputed, BowlinghookModel, BowlinghookTrick } from "./bowlinghook-sections";
import { LaneView, TurnChart } from "./bowlinghook-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bowlinghook";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIMS_DEG,
  LANE_M,
  OILS_M,
  REVS_RPM,
  ROTATIONS_DEG,
  SPEEDS_M_S,
  course as courseOf,
  figures,
  legAt,
  type BowlinghookFigures,
  type Leg,
  type Throw,
} from "./simulate/bowlinghook";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's clock runs at half of real time. */
const SLOW = 0.5;
/** The three lanes the buttons set, by how far the oil reaches, m. */
const LANES = { none: 0, two_thirds: 12.2, whole: LANE_M } as const;
type Lane = keyof typeof LANES;
/** The preview throws again this long after the ball has arrived. */
const REST_S = 1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The throw a check case asks for, over the reader's. */
function throwFrom(current: Throw, setting: CheckSetting): Throw {
  const n = (key: keyof Throw) => settingNumber(setting, key, current[key]);
  return {
    speed_m_s: n("speed_m_s"),
    revs_rpm: n("revs_rpm"),
    rotation_deg: n("rotation_deg"),
    oil_m: n("oil_m"),
    aim_deg: n("aim_deg"),
  };
}

/**
 * The ball that turns late (`experiments.bowlinghook`): a bowling ball with side spin on a lane oiled two thirds of the
 * way, from the browser port (`simulate/bowlinghook.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function BowlinghookPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bowlinghook as BowlinghookRequest | undefined) ?? null;
  const [chosen, setThrown] = useState<Throw | null>(null);
  const thrown = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bowlinghook"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bowlinghook.at.lane")}</p>
          <p>{t("experiments.bowlinghook.at.page")}</p>
        </>
      }
      whatHappens={<BowlinghookModel />}
      computed={<BowlinghookComputed />}
      sweetSpot={<BowlinghookTrick />}
    >
      {defaults.isPending || !thrown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BowlinghookPlay thrown={thrown} onThrown={setThrown} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw, again and again, for the overview. */
export function BowlinghookPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bowlinghook as BowlinghookRequest | undefined;
  return start ? <BowlinghookPlay thrown={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: that the ball waits, what it runs on, and at its end where and which way it came in. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: BowlinghookFigures,
  legs: readonly Leg[],
  clock: number | null,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.bowlinghook.play.status.${key}`, values);
  const number = (v: number) => formatNumber(Math.abs(v), 1, locale);
  if (clock === null) return s("ready");
  if (clock < shown.end_s) return s(legAt(legs, clock).surface);
  const side = shown.side_m > 0 ? "left" : "right";
  if (shown.outcome === "gutter") return s(`gutter_${side}`, { m: number(shown.end_m) });
  // Which way it still heads: a ball without spin comes into the pocket from the left.
  const heading = shown.entry_deg === 0 ? "ahead" : shown.entry_deg > 0 ? "left" : "right";
  const values = { cm: number(100 * shown.side_m), way: s(`way_${heading}`, { deg: number(shown.entry_deg) }) };
  return s(shown.outcome === "pocket" ? "pocket" : `beside_${side}`, values);
}

/** The five sliders of a throw. */
function ThrowSliders({ thrown, onThrown }: { thrown: Throw; onThrown: (next: Throw) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bowlinghook.play.${key}`);
  return (
    <>
      <SliderField
        label={p("oil")}
        unit="m"
        value={thrown.oil_m}
        min={OILS_M[0]}
        max={OILS_M[1]}
        step={0.1}
        digits={1}
        marks={[12.2]}
        hint={p("oil_hint")}
        onChange={(v) => onThrown({ ...thrown, oil_m: clamp(v, OILS_M) })}
      />
      <SliderField
        label={p("revs")}
        unit={p("revs_unit")}
        value={thrown.revs_rpm}
        min={REVS_RPM[0]}
        max={REVS_RPM[1]}
        step={10}
        digits={0}
        marks={[300, 400]}
        hint={p("revs_hint")}
        onChange={(v) => onThrown({ ...thrown, revs_rpm: clamp(v, REVS_RPM) })}
      />
      <SliderField
        label={p("rotation")}
        unit="°"
        value={thrown.rotation_deg}
        min={ROTATIONS_DEG[0]}
        max={ROTATIONS_DEG[1]}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("rotation_hint")}
        onChange={(v) => onThrown({ ...thrown, rotation_deg: clamp(v, ROTATIONS_DEG) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={thrown.speed_m_s}
        min={SPEEDS_M_S[0]}
        max={SPEEDS_M_S[1]}
        step={0.1}
        digits={1}
        marks={[8]}
        hint={p("speed_hint")}
        onChange={(v) => onThrown({ ...thrown, speed_m_s: clamp(v, SPEEDS_M_S) })}
      />
      <SliderField
        label={p("aim")}
        unit="°"
        value={thrown.aim_deg}
        min={AIMS_DEG[0]}
        max={AIMS_DEG[1]}
        step={0.05}
        digits={2}
        marks={[2.75]}
        hint={p("aim_hint")}
        onChange={(v) => onThrown({ ...thrown, aim_deg: clamp(v, AIMS_DEG) })}
      />
    </>
  );
}

/** The throw's figures; where and how the ball comes in only once it has. */
function ThrowFigures({ shown, over }: { shown: BowlinghookFigures; over: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bowlinghook.play.${key}`);
  const later = over ? undefined : p("not_yet");
  return (
    <Figures
      tiles={[
        { key: "slip", label: p("slip"), value: shown.slip_m_s, digits: 1, unit: "m/s" },
        { key: "turn", label: p("turn"), value: shown.turn_deg, digits: 1, unit: "°" },
        {
          key: "oil_turned",
          label: p("oil_turned"),
          value: shown.oil_turned_deg,
          digits: 1,
          unit: "°",
          note: shown.oil_turned_deg === null ? p("no_edge") : undefined,
        },
        {
          key: "roll",
          label: p("roll"),
          value: shown.roll_m,
          digits: 1,
          unit: "m",
          note: shown.roll_m === null ? p("never") : undefined,
        },
        { key: "turned", label: p("turned"), value: over ? shown.turned_deg : null, digits: 1, unit: "°", note: later },
        { key: "entry", label: p("entry"), value: over ? shown.entry_deg : null, digits: 1, unit: "°", note: later },
        {
          key: "end_speed",
          label: p("end_speed"),
          value: over ? shown.end_speed_m_s : null,
          digits: 1,
          unit: "m/s",
          note: later,
        },
      ]}
    />
  );
}

function BowlinghookPlay({
  thrown,
  onThrown,
  preview = false,
  paused = false,
}: { thrown: Throw; onThrown?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The seconds since the throw, none before it; and how long a preview's ball has been in.
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [rested, setRested] = useState(0);
  const legs = useMemo(() => courseOf(thrown), [thrown]);
  const shown = useMemo(() => figures(thrown), [thrown]);
  const over = clock !== null && clock >= shown.end_s;

  useFrameLoop(running && clock !== null && (preview || !over), (dt) => {
    if (clock === null) return;
    if (!over) return setClock(Math.min(shown.end_s, clock + SLOW * dt));
    setRested(rested + dt < REST_S ? rested + dt : 0);
    if (rested + dt >= REST_S) setClock(0);
  });

  /** Any change brings the ball back to the foul line. */
  const change = (next: Throw) => {
    setRunning(false);
    setClock(null);
    onThrown?.(next);
  };
  /** The throw; for a reader who asked for reduced motion straight to its end. */
  const letGo = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : shown.end_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its throw, the ball back at the foul line.
  useCheckSetting("bowlinghook", (setting) => {
    if (preview || !onThrown) return false;
    change(throwFrom(thrown, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.bowlinghook.play.${key}`);
  const now = clock ?? 0;
  const lane = <LaneView thrown={thrown} legs={legs} t={now} />;
  if (preview || !onThrown) return lane;

  const chosen = (Object.keys(LANES) as Lane[]).find((key) => Math.abs(LANES[key] - thrown.oil_m) < 1e-9);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={letGo}>
            {p("throw")}
          </Button>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={now > 0}
            disabled={clock === null || over}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("lane")}
            labelPlacement="above"
            size="sm"
            value={chosen ?? ""}
            onChange={(v: string) => change({ ...thrown, oil_m: LANES[v as Lane] })}
            options={[
              { value: "none", label: p("lane_none") },
              { value: "two_thirds", label: p("lane_two_thirds") },
              { value: "whole", label: p("lane_whole") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {lane}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TurnChart thrown={thrown} legs={legs} t={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bowlinghook.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ThrowSliders thrown={thrown} onThrown={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, legs, clock, locale)}
          </p>
          <ThrowFigures shown={shown} over={over} />
        </div>
      </div>
    </WidgetCard>
  );
}
