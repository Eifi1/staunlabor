import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Guitar } from "lucide-react";
import { Button, RunPauseButton, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones, type Voice } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AT,
  DECAY_S,
  HARMONICS,
  HIGHEST_M,
  NEAREST_END,
  PLAYED,
  SHORTEST_STOP,
  STEEPEST,
  corners,
  figures,
  heard,
  ringDown,
  swingM,
  waveSpeedMS,
  type Pluck,
  type PluckedString,
} from "./simulate/pluck";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The page's start, as the defaults carry it: the string and its first pluck. */
type PluckStart = PluckedString & { at: number; height_m: number };

/** The drawing runs this many times slower than the string: at 110 Hz a period
 *  would last a sixth of a frame. */
const SLOW = 250;
/** The pluck point and the fret move on a grid of 1/120 of the length: it holds
 *  every simple share a halving, a third or a fifth names (2, 3, 4, 5, 6, 8 …). */
const GRID = 120;
/** The drawing, in its own units: the nut on the left, the bridge on the right,
 *  the string at rest along `MID`; a metre of string `ACROSS` units long, the
 *  swing drawn `TALLER` times as high as it is. Said in the caption. */
const VIEW = { width: 340, height: 132, nut: 20, bridge: 316, mid: 64 };
const TALLER = 15;
/** How far above and below the string the finger finds it, in the drawing's units. */
const REACH = 16;
/** The harmonics' drawing, in its own units. */
const BARS = { width: 320, height: 162, left: 28, right: 312, top: 10, base: 120 };
/** The trick's drawing: six modes stacked, each a row. */
const MODES = 6;
const TRICK = { width: 320, left: 26, right: 262, row: 34, top: 8, amp: 11 };
/** The held answer comes out once the string has been plucked near its middle
 *  and near an end: within this share of the middle, within this share of an end. */
const NEAR_MIDDLE = 0.05;
const NEAR_END = 0.15;
const STRING_HUE = 0;
const SWING_HUE = 0;
const PULL_HUE = 3;
const PLUCK_HUE = 4;

/** A share on the page's grid. */
const onGrid = (share: number) => Math.round(share * GRID) / GRID;

/** The highest a pluck at `at` may be under the fret `stop`, m: a centimetre,
 *  and a tenth of the way to the nearer end (the engine's bounds). */
function highest(string: PluckedString, at: number, stop: number): number {
  return Math.min(HIGHEST_M, STEEPEST * Math.min(at, 1 - at) * stop * string.length_m);
}

/** A pluck held to the engine's bounds as the reader moves one of its parts:
 *  its point and the fret on the grid, its height under the slope's bound and
 *  never nothing, its sign kept. */
function fitted(string: PluckedString, next: Pluck): Pluck {
  const at = Math.min(1 - NEAREST_END, Math.max(NEAREST_END, onGrid(next.at)));
  const stop = Math.min(1, Math.max(SHORTEST_STOP, onGrid(next.stop)));
  const most = highest(string, at, stop);
  const least = Math.min(most, 0.0001);
  // On a tenth of a millimetre, as the slider steps: a finger's pixel is a
  // hundredth of one.
  const size = Math.min(most, Math.max(least, Math.round(Math.abs(next.height_m) * 1e4) / 1e4));
  return { at, stop, height_m: next.height_m < 0 ? -size : size };
}

/** A share as the reader would say it: "1/5" where it is one of the simple
 *  ones, else in per cent. */
function shareText(share: number, locale: string): string {
  for (let d = 2; d <= 12; d++) {
    const k = Math.round(share * d);
    if (Math.abs(share * d - k) < 1e-9) {
      const g = gcd(k, d);
      return `${k / g}/${d / g}`;
    }
  }
  return `${formatNumber(share * 100, 1, locale)} %`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * The plucked string (`experiments.pluck`): a steel string under a fret,
 * plucked where the reader pulls it. From the browser port (`simulate/pluck.ts`,
 * held to the engine by `simulate.test.ts`): the tone, the harmonics and the
 * string's exact shape, closed forms. No route.
 */
export function PluckPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pluck as PluckStart | undefined) ?? null;
  const [built, setBuilt] = useState<PluckedString | null>(null);
  const [chosen, setChosen] = useState<Pluck | null>(null);
  const string = built ?? start;
  const pluck = chosen ?? (start ? { at: start.at, height_m: start.height_m, stop: 1 } : null);
  return (
    <ExhibitFrame
      exhibit="pluck"
      atTheExhibit={
        <>
          <p>{t("experiments.pluck.at.string")}</p>
          <p>{t("experiments.pluck.at.pluck")}</p>
        </>
      }
      whatHappens={<PluckModel />}
      computed={<PluckComputed />}
      sweetSpot={<PluckTrick at={pluck?.at ?? AT} />}
    >
      {defaults.isPending || !string || !start || !pluck ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PluckPlay string={string} start={start} pluck={pluck} onPluck={(next) => setChosen(fitted(string, next))} />
          <PluckBuild
            string={string}
            pluck={pluck}
            onChange={(next) => {
              setBuilt(next);
              setChosen(fitted(next, pluck));
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The string plucked as the page starts, swinging slowed down, for the overview. */
export function PluckPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pluck as PluckStart | undefined;
  if (!start) return <PreviewPending />;
  return (
    <PluckPlay
      string={start}
      start={start}
      pluck={{ at: start.at, height_m: start.height_m, stop: 1 }}
      preview
      paused={paused}
    />
  );
}

/** The string between the nut and the bridge, the fret pressing it down, the
 *  sounding part as it stands `cycles` periods after the pluck (or held in its
 *  triangle), the parallelogram its kinks run round dashed; given `onHold`, a
 *  finger takes it anywhere along the sounding part. */
function StringView({
  string,
  pluck,
  cycles,
  holding,
  onHold,
  onLetGo,
}: {
  string: PluckedString;
  pluck: Pluck;
  cycles: number;
  holding: boolean;
  onHold?: (at: number, height_m: number) => void;
  onLetGo?: () => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const across = (VIEW.bridge - VIEW.nut) / string.length_m;
  const up = TALLER * across;
  const length = pluck.stop * string.length_m;
  const fret = VIEW.bridge - length * across;
  // ξ from the bridge, to the left.
  const x = (xi: number) => VIEW.bridge - xi * length * across;
  const y = (m: number) => VIEW.mid - m * up;
  const shape = holding ? corners(pluck, 0) : corners(pluck, cycles);
  const line = shape.map(([xi, m]) => `${x(xi).toFixed(2)},${y(m).toFixed(2)}`).join(" ");
  const h = pluck.height_m;
  const frame = [
    [0, 0],
    [pluck.at, h],
    [1, 0],
    [1 - pluck.at, -h],
  ]
    .map(([xi, m]) => `${x(xi).toFixed(2)},${y(m).toFixed(2)}`)
    .join(" ");
  const take = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onHold) return;
    onHold((VIEW.bridge - p[0]) / (length * across), (VIEW.mid - p[1]) / up);
  };
  const letGo = () => {
    if (!held.current) return;
    held.current = false;
    onLetGo?.();
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onHold ? "group" : "img"}
      aria-label={t("experiments.pluck.view_string")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onHold ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) take(e);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      {/* The box under the string, the nut, the bridge and the fret. */}
      <rect
        x={VIEW.nut - 6}
        y={VIEW.mid + 50}
        width={VIEW.bridge - VIEW.nut + 12}
        height={8}
        rx={2}
        className="fill-current"
        fillOpacity={0.2}
      />
      <rect x={VIEW.nut - 4} y={VIEW.mid - 2} width={4} height={54} className="fill-current" fillOpacity={0.5} />
      <rect x={VIEW.bridge} y={VIEW.mid - 2} width={4} height={54} className="fill-current" fillOpacity={0.5} />
      <rect x={fret - 1.5} y={VIEW.mid} width={3} height={50} className="fill-current" fillOpacity={0.7} />
      <text x={VIEW.nut - 4} y={VIEW.height - 4} fontSize={9} className="fill-current">
        {t("experiments.pluck.play.nut")}
      </text>
      <text x={VIEW.bridge + 4} y={VIEW.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.pluck.play.bridge")}
      </text>
      {pluck.stop < 1 && (
        <text x={fret} y={VIEW.height - 4} fontSize={9} textAnchor="middle" className="fill-current">
          {t("experiments.pluck.play.fret_label")}
        </text>
      )}
      {/* The part the fret silences, pressed straight. */}
      <line
        x1={VIEW.nut}
        y1={VIEW.mid}
        x2={fret}
        y2={VIEW.mid}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeOpacity={0.6}
      />
      <polygon points={frame} fill="none" stroke="currentColor" strokeWidth={0.8} strokeDasharray="3 3" />
      <polyline
        points={line}
        fill="none"
        stroke={hue(STRING_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {!holding &&
        shape.slice(1, -1).map(([xi, m], i) => <circle key={i} cx={x(xi)} cy={y(m)} r={2.2} fill={hue(STRING_HUE)} />)}
      {/* Where the string is plucked: a mark on the box, and while held, the finger. */}
      <line
        x1={x(pluck.at)}
        y1={VIEW.mid + 44}
        x2={x(pluck.at)}
        y2={VIEW.mid + 50}
        stroke={hue(PLUCK_HUE)}
        strokeWidth={2}
      />
      {holding && <circle cx={x(pluck.at)} cy={y(h)} r={5} fill={hue(PLUCK_HUE)} fillOpacity={0.8} />}
      {onHold && (
        <g
          ref={holdTouch}
          data-testid="pluck-grip"
          className="cursor-grab"
          onPointerDown={(e) => {
            svg.current?.setPointerCapture?.(e.pointerId);
            held.current = true;
            take(e);
          }}
        >
          {/* A band along the sounding part, as the finger's target; above and
              below it a swipe still scrolls the page. */}
          <rect
            x={fret}
            y={VIEW.mid - HIGHEST_M * up - REACH}
            width={VIEW.bridge - fret}
            height={2 * (HIGHEST_M * up + REACH)}
            fill="transparent"
          />
        </g>
      )}
    </svg>
  );
}

/** The first twelve harmonics: filled, each one's swing; outlined, its pull on
 *  the bridge; both as a share of the first's. A cross under one with a node at
 *  the pluck point. */
function HarmonicsView({ string, pluck }: { string: PluckedString; pluck: Pluck }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(string, pluck);
  const step = (BARS.right - BARS.left) / HARMONICS;
  const yOf = (share: number) => BARS.base - (BARS.base - BARS.top) * share;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.pluck.view_harmonics", { missing: shown.missing.join(", ") || "–" })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={BARS.left}
            y1={yOf(share)}
            x2={BARS.right}
            y2={yOf(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.25}
          />
          <text x={BARS.left - 4} y={yOf(share) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {formatNumber(share, share === 0.5 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {shown.swings_m.map((swing, i) => {
        const n = i + 1;
        const centre = BARS.left + step * (i + 0.5);
        const gone = shown.missing.includes(n);
        const swingShare = Math.abs(swing / shown.swings_m[0]);
        const pullShare = Math.abs(shown.pulls_n[i] / shown.pulls_n[0]);
        return (
          <g key={n}>
            <rect
              x={centre - step * 0.38}
              y={yOf(pullShare)}
              width={step * 0.76}
              height={BARS.base - yOf(pullShare)}
              fill="none"
              stroke={hue(PULL_HUE)}
              strokeWidth={1.2}
            />
            <rect
              x={centre - step * 0.2}
              y={yOf(swingShare)}
              width={step * 0.4}
              height={BARS.base - yOf(swingShare)}
              fill={hue(SWING_HUE)}
            />
            <text
              x={centre}
              y={BARS.base + 11}
              fontSize={8}
              textAnchor="middle"
              className="fill-current"
              fillOpacity={gone ? 0.5 : 1}
            >
              {n}
            </text>
            {gone && (
              <text x={centre} y={BARS.base + 23} fontSize={10} textAnchor="middle" fill={hue(PLUCK_HUE)}>
                ×
              </text>
            )}
          </g>
        );
      })}
      <text x={BARS.right} y={BARS.height - 2} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.pluck.harmonics.axis")}
      </text>
    </svg>
  );
}

/** The speaker's voices: each harmonic as strong as its pull on the bridge,
 *  over the strongest, as loud as the pluck is high, rung down since the pluck;
 *  silent while the string is held or the clock stands. */
function voicesOf(string: PluckedString, pluck: Pluck, since: number, sounding: boolean): Voice[] {
  const f1 = waveSpeedMS(string) / (2 * pluck.stop * string.length_m);
  const loud = Math.abs(pluck.height_m) / HIGHEST_M;
  return heard(string, pluck).map((share, i) => ({
    hz: (i + 1) * f1,
    level: sounding ? share * loud * ringDown(i + 1, since) : 0,
  }));
}

function PluckPlay({
  string,
  start,
  pluck,
  onPluck,
  preview = false,
  paused = false,
}: { string: PluckedString; start: PluckStart; pluck: Pluck; onPluck?: (next: Pluck) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [cycles, setCycles] = useState(0);
  const [since, setSince] = useState(0);
  const [holding, setHolding] = useState(false);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const plucked = useRef({ middle: false, end: false });
  const held = useHeld();
  const { running, setRunning } = useRunning({ preview, paused });
  const shown = figures(string, pluck);
  const f1 = shown.fundamental_hz;

  useFrameLoop(running && !holding, (dt) => {
    setCycles((c) => (c + (f1 * dt) / SLOW) % 1);
    setSince((s) => s + dt);
  });

  /** Lets go of the string where it is held: it swings from its triangle, the
   *  sound from the start of its ring-down. */
  const letGo = (at: number) => {
    setHolding(false);
    setCycles(0);
    setSince(0);
    setRunning(true);
    if (Math.abs(at - 0.5) <= NEAR_MIDDLE) plucked.current.middle = true;
    if (Math.min(at, 1 - at) <= NEAR_END) plucked.current.end = true;
    if (plucked.current.middle && plucked.current.end) held.show();
  };

  // A check case's "Set it up": the case's pluck point, height and fret, and
  // the string let go; given `cycles`, stopped that many periods after.
  useCheckSetting("pluck", (setting) => {
    if (preview) return false;
    const next = {
      at: settingNumber(setting, "at", pluck.at),
      height_m: settingNumber(setting, "height_m", pluck.height_m),
      stop: settingNumber(setting, "stop", 1),
    };
    onPluck?.(next);
    setHolding(false);
    if (typeof setting.cycles === "number") {
      setCycles(setting.cycles);
      setSince(DECAY_S * 10);
      setRunning(false);
    } else {
      letGo(next.at);
    }
    return true;
  });

  const voices = useMemo(
    () => voicesOf(string, pluck, since, running && !holding && !preview),
    [string, pluck, since, running, holding, preview],
  );
  const tones = useGlidingTones(soundOn && !preview, voices, volume / 100, PLAYED);

  const view = (
    <StringView
      string={string}
      pluck={pluck}
      cycles={cycles}
      holding={holding}
      onHold={
        preview
          ? undefined
          : (at, height) => {
              setHolding(true);
              onPluck?.({ ...pluck, at, height_m: height });
            }
      }
      onLetGo={preview ? undefined : () => letGo(pluck.at)}
    />
  );
  if (preview) return view;

  const status = holding
    ? t("experiments.pluck.play.status.held", {
        at: shareText(pluck.at, locale),
        h: formatNumber(Math.abs(pluck.height_m) * 1000, 1, locale),
      })
    : shown.missing.length > 0
      ? t("experiments.pluck.play.status.missing", {
          hz: formatNumber(f1, 1, locale),
          at: shareText(pluck.at, locale),
          list: shown.missing.join(", "),
        })
      : t("experiments.pluck.play.status.none", {
          hz: formatNumber(f1, 1, locale),
          at: shareText(pluck.at, locale),
        });
  const pulls = heard(string, pluck, 3);

  return (
    <WidgetCard
      title={t("experiments.pluck.play.title")}
      hint={t("experiments.pluck.play.hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => letGo(pluck.at)}>
            <Guitar className="size-4" aria-hidden />
            {t("experiments.pluck.play.pluck")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        {/* The string's figure and the harmonics' stand straight in the views,
            so on a phone the string is the view that sticks and the bars the
            picture that docks beside it (`app.css`, `phone-stage.ts`). */}
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pluck.play.caption", {
                slow: formatNumber(SLOW, 0, locale),
                taller: formatNumber(TALLER, 0, locale),
              })}
            </figcaption>
          </figure>
          {/* No wider than a chart is read: across the views' full width on a
              wide screen its labels stood twice the page's text. */}
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HarmonicsView string={string} pluck={pluck} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pluck.harmonics.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.pluck.play.at")}
            unit="%"
            value={pluck.at * 100}
            min={NEAREST_END * 100}
            max={(1 - NEAREST_END) * 100}
            step={100 / GRID}
            digits={1}
            marks={[100 / 5, 100 / 3, 50]}
            hint={t("experiments.pluck.play.at_hint")}
            onChange={(v) => onPluck?.({ ...pluck, at: v / 100 })}
          />
          <SliderField
            label={t("experiments.pluck.play.height")}
            unit="mm"
            value={Math.abs(pluck.height_m) * 1000}
            min={0.1}
            max={HIGHEST_M * 1000}
            step={0.1}
            digits={1}
            marks={[start.height_m * 1000]}
            hint={t("experiments.pluck.play.height_hint")}
            onChange={(v) => onPluck?.({ ...pluck, height_m: Math.sign(pluck.height_m || 1) * (v / 1000) })}
          />
          <SliderField
            label={t("experiments.pluck.play.fret")}
            unit="%"
            value={pluck.stop * 100}
            min={SHORTEST_STOP * 100}
            max={100}
            step={100 / GRID}
            digits={1}
            marks={[50, 200 / 3, 75, 100]}
            hint={t("experiments.pluck.play.fret_hint")}
            onChange={(v) => onPluck?.({ ...pluck, stop: v / 100 })}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.pluck.play.sound_hint", { count: PLAYED })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.pluck.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              { key: "tone", label: t("experiments.pluck.play.tone"), value: f1, digits: 1, unit: "Hz" },
              { key: "ratio", label: t("experiments.pluck.play.ratio"), value: shown.ratio, digits: 3 },
              {
                key: "cents",
                label: t("experiments.pluck.play.interval"),
                value: shown.cents,
                digits: 1,
                unit: "Cent",
              },
              {
                key: "swing",
                label: t("experiments.pluck.play.swing"),
                value: Math.abs(shown.swings_m[0]) * 1000,
                digits: 2,
                unit: "mm",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">{t("experiments.pluck.play.verdict")}</p>
        <Figures
          tiles={[
            { key: "second", label: t("experiments.pluck.play.second"), value: pulls[1] * 100, digits: 0, unit: "%" },
            { key: "third", label: t("experiments.pluck.play.third"), value: pulls[2] * 100, digits: 0, unit: "%" },
          ]}
        />
      </HeldAnswer>
    </WidgetCard>
  );
}

function PluckBuild({
  string,
  pluck,
  onChange,
}: {
  string: PluckedString;
  pluck: Pluck;
  onChange: (next: PluckedString) => void;
}) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pluck.change.${key}`);
  // The open string: the fret's pluck fits it too, its slope only gentler.
  const open = figures(string, { ...pluck, stop: 1 });
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("tension")}
          unit="N"
          value={string.tension_n}
          min={30}
          max={490}
          step={0.5}
          digits={1}
          log
          marks={[121 / 4, 121, 484]}
          hint={c("tension_hint")}
          onChange={(v) => onChange({ ...string, tension_n: Math.min(490, Math.max(30, v)) })}
        />
        <SliderField
          label={c("density")}
          unit="g/m"
          value={string.density_kg_m * 1000}
          min={0.6}
          max={10}
          step={0.01}
          digits={2}
          log
          marks={[0.625, 2.5, 10]}
          hint={c("density_hint")}
          onChange={(v) => onChange({ ...string, density_kg_m: Math.min(10, Math.max(0.6, v)) / 1000 })}
        />
      </div>
      <Figures
        tiles={[
          { key: "speed", label: c("speed"), value: open.wave_speed_m_s, digits: 1, unit: "m/s" },
          { key: "open", label: c("open"), value: open.fundamental_hz, digits: 1, unit: "Hz" },
          { key: "period", label: c("period"), value: 1000 / open.fundamental_hz, digits: 2, unit: "ms" },
        ]}
      />
    </WidgetCard>
  );
}

function PluckModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.pluck.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.pluck.model.intro")}</p>
      <Equation
        tex={String.raw`f_1 = \frac{1}{2L}\sqrt{\frac{T}{\mu}}, \qquad f_n = n\,f_1`}
        reads={t("experiments.pluck.model.tone")}
        symbols={[
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
        ]}
      />
      <p>{t("experiments.pluck.model.fret")}</p>
      <Equation
        tex={String.raw`L = s\,L_0, \qquad \frac{f_1}{f_{1,0}} = \frac{1}{s}, \qquad \Delta = 1200\,\log_2\frac{1}{s}`}
        reads={t("experiments.pluck.model.interval")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "L_0", meaning: s("L0"), unit: "m" },
          { tex: "f_{1,0}", meaning: s("f10"), unit: "Hz" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "Cent" },
        ]}
      />
      <p>{t("experiments.pluck.model.pluck")}</p>
      <Equation
        tex={String.raw`y(x, t) = \sum_{n=1}^{\infty} a_n \sin\frac{n\pi x}{L}\,\cos(2\pi f_n t), \qquad a_n = \frac{2h}{n^2\pi^2\,\beta(1 - \beta)}\,\sin(n\pi\beta)`}
        reads={t("experiments.pluck.model.series")}
        symbols={[
          { tex: "y(x, t)", meaning: s("y"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a_n", meaning: s("an"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\beta = p/L`, meaning: s("beta") },
        ]}
      />
      <p>{t("experiments.pluck.model.young")}</p>
      <p>{t("experiments.pluck.model.motion")}</p>
      <Equation
        tex={String.raw`y(x, t) = \tfrac{1}{2}\big[y_0^*(x - vt) + y_0^*(x + vt)\big], \qquad v = \sqrt{T/\mu}`}
        reads={t("experiments.pluck.model.dalembert")}
        symbols={[
          { tex: String.raw`y_0^*`, meaning: s("y0s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`y\!\left(x, \frac{1}{2f_1}\right) = -\,y_0(L - x)`}
        reads={t("experiments.pluck.model.mirrored")}
        symbols={[{ tex: "y_0(x)", meaning: s("y0"), unit: "m" }]}
      />
    </>
  );
}

function PluckComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pluck.computed.${key}`);
  const s = (key: string) => t(`experiments.pluck.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`F_n = T\,\frac{n\pi}{L}\,a_n`}
        reads={c("pull")}
        symbols={[
          { tex: "F_n", meaning: s("Fn"), unit: "N" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "a_n", meaning: s("an"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`A_n(t) = \frac{|F_n|}{\max_k |F_k|}\cdot\frac{|h|}{h_{\max}}\cdot e^{-n t/\tau}, \qquad \tau = 2\ \text{s}`}
        reads={c("decay")}
        symbols={[
          { tex: "A_n", meaning: s("An") },
          { tex: String.raw`h_{\max}`, meaning: s("hmax"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The first six modes, the bridge on the right as in the string's drawing,
 *  the pluck point across them: each mode's dot as high as it swings there,
 *  and beside it its swing after the pluck, as a share of the first's. */
function ModesView({ at }: { at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const width = TRICK.right - TRICK.left;
  const height = TRICK.top * 2 + TRICK.row * MODES;
  const x = (xi: number) => TRICK.right - xi * width;
  const pluck: Pluck = { at, height_m: 0.001, stop: 1 };
  const first = swingM(pluck, 1);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${height}`}
      role="img"
      aria-label={t("experiments.pluck.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={TRICK.left} y={0} width={width} height={height} />
        </clipPath>
      </defs>
      {Array.from({ length: MODES }, (_, i) => {
        const n = i + 1;
        const mid = TRICK.top + TRICK.row * (i + 0.5);
        const share = swingM(pluck, n) / first;
        const gone = Math.abs(share) < 1e-12;
        const points = Array.from({ length: 121 }, (_, k) => {
          const xi = k / 120;
          return `${x(xi).toFixed(2)},${(mid - TRICK.amp * Math.sin(n * Math.PI * xi)).toFixed(2)}`;
        }).join(" ");
        const there = Math.sin(n * Math.PI * at);
        return (
          <g key={n} opacity={gone ? 0.45 : 1}>
            <text x={TRICK.left - 8} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
              {n}
            </text>
            <line x1={TRICK.left} y1={mid} x2={TRICK.right} y2={mid} stroke="currentColor" strokeOpacity={0.25} />
            <polyline points={points} fill="none" stroke={hue(SWING_HUE)} strokeWidth={1.5} />
            <circle cx={x(at)} cy={mid - TRICK.amp * there} r={3} fill={hue(PLUCK_HUE)} />
            <text x={TRICK.width - 6} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
              {gone ? "0" : formatNumber(Math.abs(share), 2, locale)}
            </text>
          </g>
        );
      })}
      <line
        x1={x(at)}
        y1={TRICK.top / 2}
        x2={x(at)}
        y2={height - TRICK.top / 2}
        stroke={hue(PLUCK_HUE)}
        strokeDasharray="3 3"
        clipPath={`url(#${clip})`}
      />
    </svg>
  );
}

function PluckTrick({ at }: { at: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pluck.sweet.trick")}</p>
      <p>{t("experiments.pluck.sweet.numbers")}</p>
      <p>{t("experiments.pluck.sweet.sources")}</p>
      <figure className="space-y-1">
        <ModesView at={at} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.pluck.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
