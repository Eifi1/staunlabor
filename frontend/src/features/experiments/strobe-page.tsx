import { useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/strobe";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LAMP_HIGHEST_HZ,
  LAMP_LOWEST_HZ,
  angleDeg,
  figures,
  nearest,
  seenHz,
  turnHz,
  type Motion,
  type Strobe,
  type StrobeFigures,
} from "./simulate/strobe";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";
import { Equation } from "@eifi1/ui-kit/math";

/** The wheel's drawing: a square, the wheel in its middle. */
const WHEEL = { size: 300, r: 118, hub: 11, rim: 5, spoke: 4 } as const;
/** The trick's strip: the wheel at five flashes in a row. */
const STRIP = { flashes: 5, cell: 100, r: 36, top: 8, label: 104, height: 124 } as const;
/** The room is dark in either appearance, as at the exhibit; the wheel lit by the flash. */
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const MARK = "#e0a030";
const SPOKES_HUE = 0;
const MARK_HUE = 3;
/** The wheel's dial on the page, turns a minute: a logarithmic slider. */
const RPM_LOWEST = 30;
const RPM_HIGHEST = 3600;
const MOST_SPOKES = 12;
/** The trick's chart: the turn seen at every flash rate on the lamp's dial, this far apart, Hz. */
const CHART_STEP_HZ = 0.05;

const fraction = (x: number) => x - Math.floor(x);

/**
 * The stroboscope (`experiments.strobe`): a wheel of spokes in the dark under a
 * flashing lamp, drawn as it stands at each flash, and the turn the eye makes
 * of it, from the browser port (`simulate/strobe.ts`, held to the engine by
 * `simulate.test.ts`). No route: the wheel comes with the defaults.
 */
export function StrobePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.strobe;
  const [built, setWheel] = useState<Strobe | null>(null);
  const wheel = built ?? data ?? null;
  return (
    <ExhibitFrame
      exhibit="strobe"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.strobe.at.wheel")}</p>
          <p>{t("experiments.strobe.at.still")}</p>
          <p>{t("experiments.strobe.at.film")}</p>
        </>
      }
      whatHappens={<StrobeModel />}
      computed={<StrobeComputed />}
      sweetSpot={wheel ? <StrobeTrick wheel={wheel} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !wheel ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <StrobePlay wheel={wheel} onWheel={setWheel} />
          <StrobeBuild wheel={wheel} onChange={setWheel} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's wheel under its lamp, creeping backwards. */
export function StrobePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.strobe;
  return data ? <StrobePlay wheel={data} preview paused={paused} /> : <PreviewPending />;
}

/** One wheel: its rim, its spokes from the hub, the first one marked if asked, turned by `turns` clockwise. */
function WheelShape({
  cx,
  cy,
  r,
  turns,
  spokes,
  mark,
  width,
}: {
  cx: number;
  cy: number;
  r: number;
  turns: number;
  spokes: number;
  mark: boolean;
  width: number;
}) {
  const end = (i: number) => {
    const a = (2 * Math.PI * i) / spokes;
    return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
  };
  const tip = end(0);
  return (
    <g transform={`rotate(${360 * turns} ${cx} ${cy})`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={width * 1.25} />
      {Array.from({ length: spokes }, (_, i) => i)
        .filter((i) => !(mark && i === 0))
        .map((i) => {
          const p = end(i);
          return (
            <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={INK} strokeWidth={width} strokeLinecap="round" />
          );
        })}
      {mark && (
        <>
          <line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke={MARK} strokeWidth={width * 1.6} strokeLinecap="round" />
          <circle cx={cx + 0.8 * (tip.x - cx)} cy={cy + 0.8 * (tip.y - cy)} r={width * 2} fill={MARK} />
        </>
      )}
      <circle cx={cx} cy={cy} r={Math.max(3, r / 10)} fill={INK} />
    </g>
  );
}

/**
 * The wheel in the dark as it stood at the last flash. It does not blink: the
 * picture stays until the next flash moves it, so the drawing never flashes
 * (a screen flashing a dozen times a second can bring on a seizure), and only
 * where the wheel stands changes.
 */
function WheelView({ wheel, turns, mark }: { wheel: Strobe; turns: number; mark: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = WHEEL.size / 2;
  return (
    <svg
      viewBox={`0 0 ${WHEEL.size} ${WHEEL.size}`}
      role="img"
      aria-label={t("experiments.strobe.view")}
      className="aspect-square w-full rounded-lg border border-subtle"
      style={{ background: ROOM }}
    >
      <WheelShape cx={c} cy={c} r={WHEEL.r} turns={turns} spokes={wheel.spokes} mark={mark} width={WHEEL.spoke} />
      <text x={10} y={WHEEL.size - 10} fontSize={12} fill={INK}>
        {t("experiments.strobe.play.view_label", {
          flash: formatNumber(wheel.flash_hz, 1, locale),
          rpm: formatNumber(wheel.rpm, 0, locale),
        })}
      </text>
    </svg>
  );
}

/** What the eye makes of a picture's motion, in words: the spokes' or the mark's. */
function MotionLine({ who, moves, rpm }: { who: "spokes" | "mark"; moves: Motion; rpm: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = `experiments.strobe.status.${who}_${moves}`;
  return <p>{t(key, { rpm: formatNumber(Math.abs(rpm ?? 0), 1, locale) })}</p>;
}

function StrobePlay({
  wheel,
  onWheel,
  preview = false,
  paused = false,
}: { wheel: Strobe; onWheel?: (next: Strobe) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [mark, setMark] = useState(false);
  // The wheel turns steadily all the time; the picture is where it stood at
  // the last flash. `phase` is the wheel's turn now, `since` the time since
  // the last flash, both within the frame loop; `shown` the picture drawn.
  const [shown, setShown] = useState(0);
  const phase = useRef(0);
  const since = useRef(0);
  useFrameLoop(running, (dt) => {
    const f = turnHz(wheel.rpm);
    const period = 1 / wheel.flash_hz;
    phase.current = fraction(phase.current + f * dt);
    since.current += dt;
    if (since.current >= period) {
      // The last flash fell `back` seconds before now; the wheel stood a
      // little behind where it is now.
      const back = since.current % period;
      since.current = back;
      setShown(fraction(phase.current - f * back));
    }
  });
  // A check case's "Set it up": the wheel, the lamp and the mark; the wheel set turning.
  useCheckSetting("strobe", (setting) => {
    if (preview) return false;
    onWheel?.({
      rpm: settingNumber(setting, "rpm", wheel.rpm),
      flash_hz: settingNumber(setting, "flash_hz", wheel.flash_hz),
      spokes: settingNumber(setting, "spokes", wheel.spokes),
    });
    setMark(setting.mark === "on");
    setRunning(true);
    return true;
  });

  const view = <WheelView wheel={wheel} turns={shown} mark={mark && !preview} />;
  if (preview) return view;

  const shownFigures = figures(wheel);
  const setFlash = (hz: number) => {
    onWheel?.({ ...wheel, flash_hz: hz });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.strobe.play.title")}
      hint={t("experiments.strobe.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.strobe.play.flash")}
            unit="Hz"
            value={wheel.flash_hz}
            min={LAMP_LOWEST_HZ}
            max={LAMP_HIGHEST_HZ}
            step={0.1}
            digits={1}
            marks={shownFigures.still_hz}
            hint={t("experiments.strobe.play.flash_hint")}
            onChange={(v) => setFlash(Math.min(1000, Math.max(0.5, v)))}
          />
          <Switch
            label={t("experiments.strobe.play.mark")}
            description={t("experiments.strobe.play.mark_hint")}
            checked={mark}
            onCheckedChange={setMark}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.strobe.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <div className="space-y-1 text-sm font-medium text-primary" role="status">
            <MotionLine who="spokes" moves={shownFigures.motion} rpm={shownFigures.seen_rpm} />
            {mark && <MotionLine who="mark" moves={shownFigures.mark_motion} rpm={shownFigures.mark_rpm} />}
          </div>
          <StillRates label={t("experiments.strobe.play.still_at")} rates={shownFigures.still_hz} onPick={setFlash} />
          {mark && (
            <StillRates
              label={t("experiments.strobe.play.mark_still_at")}
              rates={shownFigures.mark_still_hz}
              onPick={setFlash}
            />
          )}
          <StrobeFigureTiles shown={shownFigures} mark={mark} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The flash rates a picture stands still at, each a button that sets the lamp to it. */
function StillRates({ label, rates, onPick }: { label: string; rates: number[]; onPick: (hz: number) => void }) {
  const locale = useLocale();
  const id = useId();
  if (rates.length === 0) return null;
  return (
    <div className="space-y-1">
      <p id={id} className="text-sm text-secondary">
        {label}
      </p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {rates.map((hz) => (
          <Button key={hz} variant="secondary" size="sm" onClick={() => onPick(hz)}>
            {`${formatSig(hz, locale)} Hz`}
          </Button>
        ))}
      </div>
    </div>
  );
}

function StrobeFigureTiles({ shown, mark }: { shown: StrobeFigures; mark: boolean }) {
  const { t } = useTranslation();
  const rpm = t("experiments.strobe.units.rpm");
  const tiles: Tile[] = [
    { key: "step", label: t("experiments.strobe.figures.step"), value: shown.step_deg, digits: 1, unit: "°" },
    {
      key: "seen_step",
      label: t("experiments.strobe.figures.seen_step"),
      value: shown.seen_step_deg,
      digits: 2,
      unit: "°",
    },
    { key: "seen", label: t("experiments.strobe.figures.seen"), value: shown.seen_rpm, digits: 1, unit: rpm },
    {
      key: "seen_turn",
      label: t("experiments.strobe.figures.seen_turn"),
      value: shown.seen_turn_s,
      digits: 1,
      unit: "s",
    },
  ];
  if (mark) {
    tiles.push({
      key: "mark",
      label: t("experiments.strobe.figures.mark"),
      value: shown.mark_rpm,
      digits: 1,
      unit: rpm,
    });
  }
  return <Figures tiles={tiles} />;
}

function StrobeBuild({ wheel, onChange }: { wheel: Strobe; onChange: (next: Strobe) => void }) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.strobe.change.title")} hint={t("experiments.strobe.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.strobe.change.rpm")}
          unit={t("experiments.strobe.units.rpm")}
          value={wheel.rpm}
          min={RPM_LOWEST}
          max={RPM_HIGHEST}
          step={1}
          digits={0}
          log
          hint={t("experiments.strobe.change.rpm_hint")}
          onChange={(v) => onChange({ ...wheel, rpm: Math.min(6000, Math.max(0, v)) })}
        />
        <SliderField
          label={t("experiments.strobe.change.spokes")}
          unit=""
          value={wheel.spokes}
          min={1}
          max={MOST_SPOKES}
          step={1}
          digits={0}
          hint={t("experiments.strobe.change.spokes_hint")}
          onChange={(v) => onChange({ ...wheel, spokes: Math.round(Math.min(24, Math.max(1, v))) })}
        />
      </div>
    </WidgetCard>
  );
}

function StrobeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.strobe.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.strobe.model.intro")}</p>
      <Equation
        tex={String.raw`\Delta\varphi = 360^\circ\,\frac{f}{f_s}`}
        reads={t("experiments.strobe.model.step")}
        symbols={[
          { tex: String.raw`\Delta\varphi`, meaning: s("dphi"), unit: "°" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`f' = \frac{k f - n f_s}{k}, \qquad n = \operatorname{round}\!\left(\frac{k f}{f_s}\right)`}
        reads={t("experiments.strobe.model.seen")}
        symbols={[
          { tex: "f'", meaning: s("fseen"), unit: "1/s" },
          { tex: "k", meaning: s("k") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`f_s = \frac{k f}{n}, \qquad n = 1, 2, 3, \dots`}
        reads={t("experiments.strobe.model.still")}
        symbols={[
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
          { tex: "k f", meaning: s("kf"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`f'_M = f - m f_s, \qquad m = \operatorname{round}\!\left(\frac{f}{f_s}\right)`}
        reads={t("experiments.strobe.model.mark")}
        symbols={[
          { tex: "f'_M", meaning: s("fmark"), unit: "1/s" },
          { tex: "m", meaning: s("m") },
        ]}
      />
    </>
  );
}

/** The wheel at five flashes in a row, the first spoke marked, each turned as far as the wheel really turned. */
function FlashStrip({ wheel }: { wheel: Strobe }) {
  const { t } = useTranslation();
  const f = turnHz(wheel.rpm);
  const width = STRIP.flashes * STRIP.cell;
  return (
    <svg
      viewBox={`0 0 ${width} ${STRIP.height}`}
      role="img"
      aria-label={t("experiments.strobe.sweet.strip")}
      className="w-full rounded-lg border border-subtle"
      style={{ background: ROOM }}
    >
      {Array.from({ length: STRIP.flashes }, (_, j) => {
        const cx = STRIP.cell * (j + 0.5);
        const cy = STRIP.top + STRIP.r + 8;
        return (
          <g key={j}>
            <WheelShape
              cx={cx}
              cy={cy}
              r={STRIP.r}
              turns={angleDeg(f, wheel.flash_hz, j) / 360}
              spokes={wheel.spokes}
              mark
              width={2}
            />
            <text x={cx} y={STRIP.label} fontSize={12} fill={INK} textAnchor="middle">
              {t("experiments.strobe.sweet.flash", { n: j + 1 })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The turn seen against the flash rate across the lamp's dial, the spokes' and the mark's, with a gap where the nearest spoke changes. */
function seenRows(wheel: Strobe): Record<string, number>[] {
  const f = turnHz(wheel.rpm);
  const rows: Record<string, number>[] = [];
  const count = Math.round((LAMP_HIGHEST_HZ - LAMP_LOWEST_HZ) / CHART_STEP_HZ);
  let before: { spokes: number; mark: number } | null = null;
  for (let i = 0; i <= count; i++) {
    const hz = LAMP_LOWEST_HZ + i * CHART_STEP_HZ;
    const now = { spokes: nearest((wheel.spokes * f) / hz), mark: nearest(f / hz) };
    if (before && (before.spokes !== now.spokes || before.mark !== now.mark)) {
      // A gap where a picture's nearest spoke changes, so the jump from half a
      // spoke forwards to half a spoke backwards is not drawn as a line.
      const gap: Record<string, number> = { hz: hz - CHART_STEP_HZ / 2 };
      if (before.spokes === now.spokes) gap.spokes = 60 * seenHz(f, gap.hz, wheel.spokes);
      if (before.mark === now.mark) gap.mark = 60 * seenHz(f, gap.hz, 1);
      rows.push(gap);
    }
    rows.push({ hz, spokes: 60 * seenHz(f, hz, wheel.spokes), mark: 60 * seenHz(f, hz, 1) });
    before = now;
  }
  return rows;
}

function StrobeTrick({ wheel }: { wheel: Strobe }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => seenRows(wheel), [wheel]);
  const shown = figures(wheel);
  const rpm = t("experiments.strobe.units.rpm");
  return (
    <>
      <p>{t("experiments.strobe.sweet.behind")}</p>
      <p>{t("experiments.strobe.sweet.still")}</p>
      <p>{t("experiments.strobe.sweet.fast")}</p>
      <figure className="space-y-2">
        <FlashStrip wheel={wheel} />
        <figcaption className="text-center text-caption text-muted">
          {t(
            shown.motion === "undecided"
              ? "experiments.strobe.sweet.strip_undecided"
              : "experiments.strobe.sweet.strip_caption",
            {
              step: formatNumber(shown.step_deg, 1, locale),
              seen: formatNumber(shown.seen_step_deg, 2, locale),
            },
          )}
        </figcaption>
      </figure>
      <p className="text-sm text-secondary">{t("experiments.strobe.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "spokes", label: t("experiments.strobe.chart.spokes"), color: hue(SPOKES_HUE) },
          { key: "mark", label: t("experiments.strobe.chart.mark"), color: hue(MARK_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.strobe.chart.seen")} (${rpm})`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "hz",
          title: `${t("experiments.strobe.chart.flash")} (Hz)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ axis: "x", value: wheel.flash_hz, label: t("experiments.strobe.chart.now") }]}
      />
    </>
  );
}

function StrobeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.strobe.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
