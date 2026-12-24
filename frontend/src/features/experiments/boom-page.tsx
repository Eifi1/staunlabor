import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BoomRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoomComputed, BoomModel, BoomTrick } from "./boom-sections";
import { CarpetView, PLACES, SideView } from "./boom-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/boom";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_HEIGHT_M,
  LEAST_MACH,
  MOST_HEIGHT_M,
  MOST_MACH,
  type Air,
  type BoomFigures,
  type Flight,
} from "./simulate/boom";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [1, 10, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The aeroplane comes in from so far before the visitor and is followed at least so far past, m. */
const FROM_M = -45_000;
const TO_M = 62_000;
/** Once the last place has heard it, the aeroplane flies on so far before it comes again, m. */
const REST_M = 8000;
/** The preview starts with the aeroplane so far past the visitor, m. */
const PREVIEW_M = 20_000;
/** The still for a reader who asked for reduced motion: so long after the visitor's bang, s. */
const STILL_S = 2;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** When the flight's drawing begins and ends, s; at 0 the aeroplane is over the visitor. */
function windowS(shown: BoomFigures): [number, number] {
  const last = PLACES[PLACES.length - 1].at_m;
  const end = shown.trail_m === null ? TO_M : Math.max(TO_M, last + shown.trail_m + REST_M);
  return [FROM_M / shown.speed_m_s, end / shown.speed_m_s];
}

/** A moment that shows what the flight does: just after the visitor's bang, or with the aeroplane well past. */
const tellingS = (shown: BoomFigures) =>
  shown.delay_s === null ? PREVIEW_M / shown.speed_m_s : shown.delay_s + STILL_S;

/** The flight a check case asks for, over the reader's. */
function flightFrom(current: Flight, setting: CheckSetting): Flight {
  return {
    mach: settingNumber(setting, "mach", current.mach),
    height_m: settingNumber(setting, "height_m", current.height_m),
    air: setting.air === "even" ? "even" : "standard",
  };
}

/**
 * The bang that flies along (`experiments.boom`): a supersonic aeroplane, the cone it drags over the ground and
 * three places that hear it one after the other, from the browser port (`simulate/boom.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BoomPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.boom as BoomRequest | undefined) ?? null;
  const [chosen, setFlight] = useState<Flight | null>(null);
  const flight = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="boom"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.boom.at.plane")}</p>
          <p>{t("experiments.boom.at.places")}</p>
          <p>{t("experiments.boom.at.you")}</p>
        </>
      }
      whatHappens={<BoomModel />}
      computed={<BoomComputed />}
      sweetSpot={<BoomTrick />}
    >
      {defaults.isPending || !flight ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BoomPlay flight={flight} onFlight={setFlight} />
      )}
    </ExhibitFrame>
  );
}

/** The cone passing over the visitor, again and again, for the overview. */
export function BoomPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boom as BoomRequest | undefined;
  return start ? <BoomPlay flight={start} preview paused={paused} /> : <PreviewPending />;
}

/** The status line's key: no cone, one that does not come down, or how far the bang is on its way to the visitor. */
function statusKey(shown: BoomFigures, t: number): string {
  if (shown.cone_deg === null) return "slow";
  if (shown.delay_s === null) return "turned";
  if (t < 0) return "coming";
  return t < shown.delay_s ? "over" : "heard";
}

/** How fast, how high, and through which air. */
function BoomSliders({ flight, onFlight }: { flight: Flight; onFlight: (next: Flight) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.boom.play.${key}`);
  return (
    <>
      <SliderField
        label={p("mach")}
        unit=""
        value={flight.mach}
        min={LEAST_MACH}
        max={MOST_MACH}
        step={0.01}
        digits={2}
        marks={[1, 2]}
        hint={p("mach_hint")}
        onChange={(v) => onFlight({ ...flight, mach: clamp(v, LEAST_MACH, MOST_MACH) })}
      />
      <SliderField
        label={p("height")}
        unit="km"
        value={flight.height_m / 1000}
        min={LEAST_HEIGHT_M / 1000}
        max={MOST_HEIGHT_M / 1000}
        step={0.1}
        digits={1}
        marks={[11, 18]}
        hint={p("height_hint")}
        onChange={(v) => onFlight({ ...flight, height_m: clamp(v * 1000, LEAST_HEIGHT_M, MOST_HEIGHT_M) })}
      />
      <ToggleGroup
        label={p("air")}
        labelPlacement="above"
        size="sm"
        value={flight.air}
        onChange={(air: Air) => onFlight({ ...flight, air })}
        options={[
          { value: "standard", label: p("air_standard") },
          { value: "even", label: p("air_even") },
        ]}
      />
    </>
  );
}

/** What the visitor hears now, in words, and what this flight does, in numbers. */
function BoomReadout({ flight, shown, time }: { flight: Flight; shown: BoomFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.boom.play.${key}`, o);
  const km = (m: number | null) => (m === null ? null : m / 1000);
  const none = shown.delay_s === null ? p("none") : undefined;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(shown, time)}`, {
          turn: formatNumber((shown.turn_m ?? 0) / 1000, 1, locale),
          s: formatNumber(shown.delay_s ?? 0, 0, locale),
          km: formatNumber((shown.trail_m ?? 0) / 1000, 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "delay", label: p("delay"), value: shown.delay_s, digits: 1, unit: "s", note: none },
          { key: "trail", label: p("trail"), value: km(shown.trail_m), digits: 1, unit: "km", note: none },
          {
            key: "carpet",
            label: p("carpet"),
            value: km(shown.carpet_m),
            digits: 0,
            unit: "km",
            note: none ?? (flight.air === "even" ? p("endless") : undefined),
          },
          { key: "sent", label: p("sent"), value: km(shown.sent_m), digits: 1, unit: "km", note: none },
          { key: "speed", label: p("speed"), value: shown.speed_m_s * 3.6, digits: 0, unit: "km/h" },
          {
            key: "cone",
            label: p("cone"),
            value: shown.cone_deg,
            digits: 1,
            unit: "°",
            note: shown.cone_deg === null ? p("no_cone") : undefined,
          },
          { key: "cutoff", label: p("cutoff"), value: shown.cutoff_mach, digits: 2 },
        ]}
      />
    </>
  );
}

function BoomPlay({
  flight,
  onFlight,
  preview = false,
  paused = false,
}: { flight: Flight; onFlight?: (next: Flight) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(10);
  const shown = figures(flight);
  const [start, end] = windowS(shown);
  const again = preview ? PREVIEW_M / shown.speed_m_s : start;
  const [time, setTime] = useState(() => (preview || startsRunning() ? again : tellingS(shown)));

  useFrameLoop(running, (dt) => {
    const next = time + Math.min(dt, MOST_FRAME_S) * speed;
    setTime(next > end ? again : next);
  });

  /** Another flight, the aeroplane where it is; for reduced motion straight to what becomes of it. */
  const change = (next: Flight) => {
    const then = figures(next);
    setTime(startsRunning() ? (time * shown.speed_m_s) / then.speed_m_s : tellingS(then));
    onFlight?.(next);
  };

  // A check case's "Set it up": its flight, just after the visitor's bang if there is one.
  useCheckSetting("boom", (setting) => {
    if (preview || !onFlight) return false;
    const next = flightFrom(flight, setting);
    setTime(tellingS(figures(next)));
    onFlight(next);
    return true;
  });

  const side = <SideView flight={flight} t={time} />;
  if (preview || !onFlight) return side;

  const p = (key: string) => t(`experiments.boom.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setTime(start)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {side}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CarpetView flight={flight} t={time} />
            <figcaption className="text-center text-caption text-muted">{p("carpet_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BoomSliders flight={flight} onFlight={change} />
          <BoomReadout flight={flight} shown={shown} time={time} />
        </div>
      </div>
    </WidgetCard>
  );
}
