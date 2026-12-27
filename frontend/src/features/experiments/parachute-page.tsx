import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ParachuteRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/parachute";
import { ExhibitFrame } from "./exhibit-frame";
import { ParachuteComputed, ParachuteModel, ParachuteTrick } from "./parachute-sections";
import { JumpView, LoadChart, SpeedChart } from "./parachute-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AREA_M2,
  CANOPY_M,
  fall,
  HEIGHT_M,
  INFLATE_S,
  steadyMS,
  STRATOS,
  type Fall,
  type Jump,
  type Moment,
  type ParachuteFigures,
} from "./simulate/parachute";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.parachute.play.status",
  widest: {
    faster: { v: "000" },
    opening: { v: "000" },
  },
};

const KMH = 3.6;
/** The sliders' ends where the engine takes more: the jumper with his gear, kg, and where the canopy opens, m. */
const MASSES = [50, 150] as const;
const OPENINGS = [300, 3000] as const;
/** How long the three parts of a jump are shown, seconds: the fall, the opening with its settling, the rest. */
const SHOWN_S = { free: 9, opening: 6, canopy: 6 } as const;
/** So long after the canopy is open its braking still belongs to the slow middle part, seconds. */
const SETTLES_S = 2;
/** How long the landed jumper stands before the same jump starts again. */
const REST_S = 2;
/** The air's push counts as his weight within 3 %. */
const EVEN = 0.03;
/** A landing this much over the canopy's steady speed: it opened too low. */
const TOO_FAST = 1.1;
/** The preview starts just before the canopy opens. */
const PREVIEW_AHEAD_S = 8;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Falling twice, braking twice (`experiments.parachute`): a jump from the start to the ground, the speed and the air's
 * push beside it, from the browser port (`simulate/parachute.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ParachutePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.parachute as ParachuteRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="parachute"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.parachute.at.jump")}</p>
          <p>{t("experiments.parachute.at.you")}</p>
        </>
      }
      whatHappens={<ParachuteModel />}
      computed={<ParachuteComputed />}
      sweetSpot={<ParachuteTrick jump={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ParachutePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's jump from just before the opening, again and again, for the overview. */
export function ParachutePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.parachute as ParachuteRequest | undefined;
  return start ? <ParachutePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The jump `t` seconds after the start, between two kept moments; past the landing he stands. */
function momentAt({ moments }: Fall, t: number): Moment {
  let low = 0;
  let high = moments.length - 1;
  if (t >= moments[high].t_s) return moments[high];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (moments[middle].t_s <= t) low = middle;
    else high = middle;
  }
  const [a, b] = [moments[low], moments[high]];
  const share = b.t_s > a.t_s ? (t - a.t_s) / (b.t_s - a.t_s) : 0;
  const mix = (from: number, to: number) => from + share * (to - from);
  return {
    t_s: t,
    height_m: mix(a.height_m, b.height_m),
    speed_m_s: mix(a.speed_m_s, b.speed_m_s),
    open: mix(a.open, b.open),
    load: mix(a.load, b.load),
  };
}

/** How many seconds of the jump pass in one: the long ways hurried, the opening nearly as it is. */
function paceAt(jump: Jump, { free_s, total_s }: ParachuteFigures, t: number): number {
  const settled = free_s + jump.inflate_s + SETTLES_S;
  if (t < free_s) return Math.max(1, free_s / SHOWN_S.free);
  if (t < settled) return (jump.inflate_s + SETTLES_S) / SHOWN_S.opening;
  return Math.max(1, (total_s - settled) / SHOWN_S.canopy);
}

/** Which sentence holds now. */
function statusKind(jump: Jump, { figures }: Fall, at: Moment) {
  if (at.t_s >= figures.total_s) {
    return figures.landing_m_s > TOO_FAST * steadyMS(jump, 0, 1) ? "too_low" : "landed";
  }
  if (at.t_s >= figures.free_s && at.t_s < figures.free_s + jump.inflate_s) return "opening";
  const canopy = at.t_s >= figures.free_s;
  if (at.load < 1 - EVEN) return canopy ? "canopy_faster" : "faster";
  if (at.load > 1 + EVEN) return canopy ? "canopy_braked" : "braked";
  return canopy ? "canopy_steady" : "steady";
}

function ParachuteSliders({ jump, onChange }: { jump: Jump; onChange: (next: Partial<Jump>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.parachute.play.${key}`);
  const highest = Math.min(OPENINGS[1], jump.height_m);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={jump.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={100}
        digits={0}
        marks={[4000, STRATOS.height_m]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("opening")}
        unit="m"
        value={jump.opening_m}
        min={OPENINGS[0]}
        max={highest}
        step={50}
        digits={0}
        hint={p("opening_hint")}
        onChange={(v) => onChange({ opening_m: clamp(v, [OPENINGS[0], highest]) })}
      />
      <SliderField
        label={p("inflate")}
        unit="s"
        value={jump.inflate_s}
        min={INFLATE_S[0]}
        max={INFLATE_S[1]}
        step={0.1}
        digits={1}
        hint={p("inflate_hint")}
        onChange={(v) => onChange({ inflate_s: clamp(v, INFLATE_S) })}
      />
      <SliderField
        label={p("area")}
        unit="m²"
        value={jump.area_m2}
        min={AREA_M2[0]}
        max={AREA_M2[1]}
        step={0.01}
        digits={2}
        hint={p("area_hint")}
        onChange={(v) => onChange({ area_m2: clamp(v, AREA_M2) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={jump.mass_kg}
        min={MASSES[0]}
        max={MASSES[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: clamp(v, MASSES) })}
      />
      <SliderField
        label={p("canopy")}
        unit="m"
        value={jump.canopy_m}
        min={CANOPY_M[0]}
        max={CANOPY_M[1]}
        step={0.1}
        digits={1}
        hint={p("canopy_hint")}
        onChange={(v) => onChange({ canopy_m: clamp(v, CANOPY_M) })}
      />
    </>
  );
}

function ParachuteTiles({ figures }: { figures: ParachuteFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.parachute.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "top",
          label: p("top"),
          value: figures.top_m_s * KMH,
          digits: 0,
          unit: "km/h",
          note: p("top_note", {
            t: formatNumber(figures.top_s, 0, locale),
            m: formatNumber(figures.top_height_m, 0, locale),
          }),
        },
        { key: "mach", label: p("mach"), value: figures.top_mach, digits: 2, note: p("mach_note") },
        { key: "free", label: p("free"), value: figures.free_s, digits: 0, unit: "s" },
        { key: "before", label: p("before"), value: figures.opening_m_s * KMH, digits: 0, unit: "km/h" },
        { key: "peak", label: p("peak"), value: figures.peak_load, digits: 1, unit: "×", note: p("peak_note") },
        { key: "landing", label: p("landing"), value: figures.landing_m_s * KMH, digits: 1, unit: "km/h" },
        { key: "total", label: p("total"), value: figures.total_s, digits: 0, unit: "s" },
      ]}
    />
  );
}

/** The two jumps to start from, and the time by hand. */
function ParachuteChoices({
  start,
  onJump,
  now,
  total,
  onTime,
}: {
  start: Jump;
  onJump: (jump: Jump) => void;
  now: number;
  total: number;
  onTime: (t: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.parachute.play.${key}`);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onJump(start)}>
          {p("sport")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onJump(STRATOS)}>
          {p("stratos")}
        </Button>
      </div>
      <SliderField
        label={p("time")}
        unit="s"
        value={now}
        min={0}
        max={total}
        step={0.1}
        digits={1}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, [0, total]))}
      />
    </div>
  );
}

function ParachutePlay({ start, preview = false, paused = false }: { start: ParachuteRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [jump, setJump] = useState<Jump>(start);
  const fallen = useMemo(() => fall(jump), [jump]);
  const { figures } = fallen;
  const again = preview ? figures.free_s - PREVIEW_AHEAD_S : 0;
  // Past the end he stands on the ground: so the jump stands for a reader who asked for reduced motion.
  const [clock, setClock] = useState(() => (preview ? again : startsRunning() ? 0 : Infinity));
  const now = Math.min(clock, figures.total_s);
  const at = momentAt(fallen, now);
  const pace = paceAt(jump, figures, now);

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const speed = paceAt(jump, figures, Math.min(was, figures.total_s));
      return was >= figures.total_s + REST_S * speed
        ? again
        : Math.min(was, figures.total_s + REST_S * speed) + dt * speed;
    }),
  );

  /** A new jump is seen from the start on; while nothing runs, it stands complete. */
  const change = (next: Partial<Jump>) => {
    const wanted = { ...jump, ...next };
    setJump({ ...wanted, opening_m: Math.min(wanted.opening_m, wanted.height_m) });
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its jump.
  useCheckSetting("parachute", (setting) => {
    if (preview) return false;
    change({
      height_m: settingNumber(setting, "height_m", jump.height_m),
      mass_kg: settingNumber(setting, "mass_kg", jump.mass_kg),
      area_m2: settingNumber(setting, "area_m2", jump.area_m2),
      opening_m: settingNumber(setting, "opening_m", jump.opening_m),
      inflate_s: settingNumber(setting, "inflate_s", jump.inflate_s),
      canopy_m: settingNumber(setting, "canopy_m", jump.canopy_m),
    });
    return true;
  });

  const scene = <JumpView jump={jump} at={at} pace={pace} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.parachute.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ParachuteChoices
            start={start}
            onJump={change}
            now={now}
            total={figures.total_s}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              <SpeedChart jump={jump} fall={fallen} at={at} />
              <figcaption className="text-center text-caption text-muted">{p("chart.speed_caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <LoadChart fall={fallen} at={at} />
              <figcaption className="text-center text-caption text-muted">{p("chart.load_caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>
            {p(`play.status.${statusKind(jump, fallen, at)}`, {
              v: formatNumber(at.speed_m_s * KMH, 0, locale),
              load: formatNumber(at.load, 1, locale),
              peak: formatNumber(figures.peak_load, 1, locale),
            })}
          </StatusLine>
          <ParachuteSliders jump={jump} onChange={change} />
          <ParachuteTiles figures={figures} />
        </div>
      </div>
    </WidgetCard>
  );
}
