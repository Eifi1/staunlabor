import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TopspinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/topspin";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  COURT_M,
  edgeMs,
  figures,
  fly,
  HEIGHT_M,
  NET_HIGH_M,
  NET_M,
  rebound,
  SPEED_M_S,
  SPIN_REV_S,
  struck,
  type Angles,
  type Court,
  type Moment,
  type Outcome,
  type Stroke,
  type TopspinFigures,
} from "./simulate/topspin";
import { SIDE } from "./stage";
import { TopspinComputed, TopspinModel, TopspinTrick } from "./topspin-sections";
import { CourtView, WindowChart, type Drawn } from "./topspin-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The film runs at half speed: seconds of the ball's flight in a second. */
const PACE = 0.5;
/** How long the ball is shown where it ended before the same shot starts again, seconds of its own time. */
const REST_S = 1;
/** The slider's speed is in km/h, the engine's in m/s. */
const KMH = 3.6;
/** The harder shot: 144 km/h, more topspin, flatter. */
const HARD = { speed_m_s: 40, spin_rev_s: 50, angle_deg: 7 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The ball that drops into the court (`experiments.topspin`): one shot from the side at half speed, beside the same shot
 * without spin, and the angles that land in for every spin, from the browser port (`simulate/topspin.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TopspinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.topspin as TopspinRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="topspin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.topspin.at.hit")}</p>
          <p>{t("experiments.topspin.at.spin")}</p>
          <p>{t("experiments.topspin.at.you")}</p>
        </>
      }
      whatHappens={<TopspinModel />}
      computed={<TopspinComputed />}
      sweetSpot={<TopspinTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TopspinPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's shot again and again, for the overview. */
export function TopspinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.topspin as TopspinRequest | undefined;
  return start ? <TopspinPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The three shots to compare: the page's, the one set now without its spin, and a harder one. */
function TopspinChoices({ start, onChange }: { start: Stroke; onChange: (next: Partial<Stroke>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.topspin.play.${key}`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => onChange(start)}>
        {p("topspin")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onChange({ spin_rev_s: 0 })}>
        {p("no_spin")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onChange({ ...start, ...HARD })}>
        {p("hard")}
      </Button>
    </div>
  );
}

function TopspinSliders({ stroke, onChange }: { stroke: Stroke; onChange: (next: Partial<Stroke>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.topspin.play.${key}`);
  return (
    <>
      <SliderField
        label={p("spin")}
        unit="1/s"
        value={stroke.spin_rev_s}
        min={SPIN_REV_S[0]}
        max={SPIN_REV_S[1]}
        step={1}
        digits={0}
        hint={p("spin_hint")}
        onChange={(v) => onChange({ spin_rev_s: clamp(v, SPIN_REV_S) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={stroke.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={0.1}
        digits={1}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={stroke.speed_m_s * KMH}
        min={SPEED_M_S[0] * KMH}
        max={SPEED_M_S[1] * KMH}
        step={1}
        digits={0}
        onChange={(v) => onChange({ speed_m_s: clamp(v / KMH, SPEED_M_S) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={stroke.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.05}
        digits={2}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT_M) })}
      />
      <ToggleGroup
        label={p("court")}
        labelPlacement="above"
        size="sm"
        value={stroke.court}
        onChange={(court: Court) => onChange({ court })}
        options={[
          { value: "clay", label: p("clay") },
          { value: "grass", label: p("grass") },
        ]}
      />
    </>
  );
}

/** What the reader is told: where the ball lands, and where it would have without its spin. */
function useStatus(stroke: Stroke, shown: TopspinFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, lands: number) =>
    t(`experiments.topspin.play.status.${key}`, { m: formatNumber(Math.abs(COURT_M - lands), 1, locale) });
  const ends = s(shown.outcome, shown.lands_m);
  if (stroke.spin_rev_s === 0) return `${ends} ${s("still", 0)}`;
  return `${ends} ${s(`plain_${shown.plain_outcome}`, shown.plain_lands_m)}`;
}

const widthOf = (found: Angles | null) => (found ? found[1] - found[0] : 0);

function TopspinTiles({ stroke, shown }: { stroke: Stroke; shown: TopspinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.topspin.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { window: found, over_net_m: over } = shown;
  const plain = n(widthOf(shown.plain_window), 1);
  const isIn = shown.outcome === "in";
  const force = stroke.spin_rev_s === 0 ? "force_none" : stroke.spin_rev_s > 0 ? "force_down" : "force_up";
  const speeds = { before: n(shown.before_m_s * KMH, 0), plain: n(shown.after_plain_m_s * KMH, 0) };
  return (
    <Figures
      tiles={[
        {
          key: "window",
          label: p("window_tile"),
          value: widthOf(found),
          digits: 1,
          unit: "°",
          note: found
            ? p("window_note", { low: n(found[0], 1), high: n(found[1], 1), plain })
            : p("window_none", { plain }),
        },
        {
          key: "force",
          label: p("force_tile"),
          value: Math.abs(shown.lift_n),
          digits: 2,
          unit: "N",
          note: p(force),
        },
        {
          key: "land",
          label: p("land_tile"),
          value: shown.lands_m,
          digits: 1,
          unit: "m",
          note: shown.outcome === "net" ? p("land_net") : p("land_note"),
        },
        {
          key: "net",
          label: p("net_tile"),
          value: over === null ? null : 100 * (over - NET_HIGH_M),
          digits: 0,
          unit: "cm",
          note: over === null ? p("net_none") : p("net_note"),
        },
        {
          key: "after",
          label: p("after_tile"),
          value: isIn ? shown.after_m_s * KMH : null,
          digits: 0,
          unit: "km/h",
          note: isIn ? p("after_note", speeds) : p("out_note"),
        },
        {
          key: "kick",
          label: p("kick_tile"),
          value: isIn ? shown.kick_m : null,
          digits: 1,
          unit: "m",
          note: isIn ? p("kick_note") : p("out_note"),
        },
      ]}
    />
  );
}

/** A way as far as it is seen: to the net, if the ball does not clear it. */
function seenOf(way: readonly Moment[], outcome: Outcome): readonly Moment[] {
  const over = way.findIndex((m) => m.x_m > NET_M);
  if (outcome !== "net" || over < 1) return way;
  const [a, b] = [way[over - 1], way[over]];
  const share = (NET_M - a.x_m) / (b.x_m - a.x_m);
  const between = (key: keyof Moment) => a[key] + share * (b[key] - a[key]);
  const stopped = { t_s: between("t_s"), x_m: NET_M, y_m: between("y_m"), vx_m_s: a.vx_m_s, vy_m_s: a.vy_m_s };
  return [...way.slice(0, over), stopped];
}

/** The shot and its numbers: the way over the net, with the bounce where the ball lands in, and the way without spin. */
function drawnOf(stroke: Stroke): Drawn {
  const shown = figures(stroke);
  const start = struck(stroke.speed_m_s, stroke.angle_deg, stroke.height_m);
  const way = fly(start, edgeMs(stroke.spin_rev_s));
  const kicked = shown.outcome === "in" ? rebound(stroke, way[way.length - 1]).slice(1) : [];
  return {
    stroke,
    shown,
    way: [...seenOf(way, shown.outcome), ...kicked],
    plain: seenOf(fly(start, 0), shown.plain_outcome),
  };
}

function TopspinPlay({ start, preview = false, paused = false }: { start: Stroke } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [stroke, setStroke] = useState<Stroke>(start);
  const drawn = useMemo(() => drawnOf(stroke), [stroke]);
  const { shown, way } = drawn;
  const status = useStatus(stroke, shown);
  // Past the end the shot stands complete: so it starts as a still preview, and for a reader who asked for reduced motion.
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? Infinity : 0));

  const end = way[way.length - 1].t_s + REST_S;
  useFrameLoop(running, (dt) => setClock((was) => (was >= end ? 0 : was + PACE * dt)));

  /** A new shot is seen from the racket on; while nothing runs, it stands complete. */
  const change = (next: Partial<Stroke>) => {
    setStroke({ ...stroke, ...next });
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its shot.
  useCheckSetting("topspin", (setting) => {
    if (preview) return false;
    const n = (key: "speed_m_s" | "spin_rev_s" | "angle_deg" | "height_m") => settingNumber(setting, key, stroke[key]);
    change({
      speed_m_s: n("speed_m_s"),
      spin_rev_s: n("spin_rev_s"),
      angle_deg: n("angle_deg"),
      height_m: n("height_m"),
      court: setting.court === "grass" ? "grass" : "clay",
    });
    return true;
  });

  const scene = <CourtView drawn={drawn} now={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.topspin.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <TopspinChoices start={start} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WindowChart stroke={stroke} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.topspin.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TopspinSliders stroke={stroke} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <TopspinTiles stroke={stroke} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
