import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BilliardsBuildCard, BilliardsComputed, BilliardsModel, BilliardsTrick } from "./billiards-sections";
import { CUE_HUE, CUT_MAX, CueView, RUN_UP_M, TABLE, TARGET_HUE, TableView } from "./billiards-views";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/billiards";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ROLLING_TIP,
  figures,
  hit as hitOf,
  makeShot,
  position,
  type BilliardsFigures,
  type Hit,
  type Run,
  type Shot,
} from "./simulate/billiards";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A tenth and a quarter of real time, where the bend is seen, and real time. */
const SPEEDS = [0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview shoots the page's shot at a quarter of real time, again this long after the balls left. */
const PREVIEW_SPEED = 0.25;
const PREVIEW_HOLD_S = 1;
/** The longest a run is drawn after the hit, s: a slow ball the cue barely followed is left there. */
const LONGEST_S = 8;
/** The chart: a point every half degree of cut. */
const CHART_STEP_DEG = 0.5;
/** The cue's height: draw, stun and follow, over the radius. */
const PRESETS = { draw: -ROLLING_TIP, stun: 0, follow: ROLLING_TIP } as const;
type Preset = keyof typeof PRESETS;
const STUN_HUE = 6;

const shotOf = (s: Shot) => makeShot(s.cut_deg, s.tip, s.speed_m_s, s.friction);

/** The shot a check case's setting asks for, its fields over the reader's. */
function shotFrom(current: Shot, setting: CheckSetting): Shot {
  const pick = (key: keyof Shot) => settingNumber(setting, key, current[key]);
  return makeShot(pick("cut_deg"), pick("tip"), pick("speed_m_s"), pick("friction"));
}

/** When a ball has left the drawn cloth on its straight line, or lies still, s after the hit. */
function leftS(r: Run): number {
  const [x, y] = position(r, r.slide_s);
  const out = (p: number, v: number, lo: number, hi: number) =>
    v === 0 ? Infinity : Math.max(0, ((v > 0 ? hi : lo) - p) / v);
  const exit = Math.min(
    out(x, r.fx_m_s, -TABLE.oy_m, TABLE.height_m - TABLE.oy_m),
    out(y, r.fy_m_s, -TABLE.ox_m, TABLE.width_m - TABLE.ox_m),
  );
  return Math.min(LONGEST_S, r.slide_s + (Number.isFinite(exit) ? exit + 0.1 : 0));
}

const endS = (h: Hit) => Math.max(leftS(h.cue), leftS(h.target));

/**
 * Coriolis at the billiard table (`experiments.billiards`): the cue ball
 * strikes the object ball off centre, slides on a parabola and rolls on
 * straight, from the browser port (`simulate/billiards.ts`, held to the
 * engine by `simulate.test.ts`). No route: the shot comes with the defaults.
 */
export function BilliardsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.billiards;
  const [built, setBuild] = useState<Shot | null>(null);
  const shot: Shot | null = built ?? (start ? shotOf(start) : null);
  // A check case's "Set it up": the shot here; the play, which sees it, shoots it.
  useTakeCheckRequest("billiards", shot, (setting, current) => {
    const next = shotFrom(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="billiards"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.billiards.at.table")}</p>
          <p>{t("experiments.billiards.at.rules")}</p>
          <p>{t("experiments.billiards.at.coriolis")}</p>
        </>
      }
      whatHappens={<BilliardsModel />}
      computed={<BilliardsComputed />}
      sweetSpot={shot ? <BilliardsTrick shot={shot} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !shot ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BilliardsPlay shot={shot} onShot={setBuild} held={held} />
          <BilliardsBuildCard shot={shot} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's shot, again and again, for the overview. */
export function BilliardsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.billiards;
  return start ? <BilliardsPlay shot={shotOf(start)} preview paused={paused} /> : <PreviewPending />;
}

function presetOf(tip: number): Preset | null {
  return (Object.keys(PRESETS) as Preset[]).find((p) => PRESETS[p] === tip) ?? null;
}

/** The cue's height: the ball from behind, its dot dragged, and the three strokes. */
function CueStrokes({ shot, onShot }: { shot: Shot; onShot: (next: Shot) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.billiards.play.${key}`);
  return (
    <div className="flex items-center gap-3">
      <CueView tip={shot.tip} onTip={(tip) => onShot({ ...shot, tip })} />
      <ToggleGroup
        label={p("stroke")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        allowEmpty
        value={presetOf(shot.tip)}
        onChange={(v: Preset | null) => {
          if (v !== null) onShot({ ...shot, tip: PRESETS[v] });
        }}
        options={(Object.keys(PRESETS) as Preset[]).map((key) => ({ value: key, label: p(`strokes.${key}`) }))}
      />
    </div>
  );
}

/** The cue's height in steps between the strokes, and the cut, for a keyboard and a finger alike. */
function ShotSliders({ shot, onShot }: { shot: Shot; onShot: (next: Shot) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.billiards.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tip")}
        unit="R"
        value={shot.tip}
        min={-0.5}
        max={0.5}
        step={0.05}
        digits={2}
        hint={p("tip_hint")}
        onChange={(v) => onShot({ ...shot, tip: Math.round(Math.min(0.5, Math.max(-0.5, v)) * 20) / 20 })}
      />
      <SliderField
        label={p("cut")}
        unit="°"
        value={shot.cut_deg}
        min={0}
        max={CUT_MAX}
        step={0.5}
        digits={1}
        hint={p("cut_hint")}
        onChange={(v) => onShot({ ...shot, cut_deg: Math.min(CUT_MAX, Math.max(0, v)) })}
      />
    </>
  );
}

/** Where the cue ball goes for every cut: without spin, rolling, and with the cue where it is set. */
function angleRows(shot: Shot): Record<string, number>[] {
  const at = (cut: number, tip: number) => figures(makeShot(cut, tip, shot.speed_m_s, shot.friction)).cue_deg;
  return Array.from({ length: Math.round(CUT_MAX / CHART_STEP_DEG) + 1 }, (_, k) => {
    const cut = k * CHART_STEP_DEG;
    return { cut, stun: at(cut, 0), rolling: at(cut, ROLLING_TIP), yours: at(cut, shot.tip) };
  });
}

function AngleChart({ shot }: { shot: Shot }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => angleRows(shot), [shot]);
  const c = (key: string) => t(`experiments.billiards.chart.${key}`);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{c("hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "stun", label: c("stun"), color: hue(STUN_HUE), dashed: true, curve: "linear" },
          { key: "rolling", label: c("rolling"), color: hue(TARGET_HUE), curve: "linear" },
          { key: "yours", label: c("yours"), color: hue(CUE_HUE), curve: "linear" },
        ]}
        axes={[{ id: "y", title: `${c("angle")} (°)`, format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "cut", title: `${c("cut")} (°)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => `${formatNumber(v, 1, locale)}°`}
        references={[
          { axis: "x", value: shot.cut_deg, label: c("now") },
          { value: 30, label: "30°" },
        ]}
        animationMs={0}
      />
    </div>
  );
}

/** What the reader is told once the shot has run, by what the cue ball did. */
function verdictKey(shot: Shot, f: BilliardsFigures): string {
  if (f.stopped) return "stop";
  if (shot.cut_deg === 0) return "full";
  if (shot.tip === 0) return "stun";
  return f.bend_deg > 0 ? "follow" : "draw";
}

function playTiles(t: (key: string) => string, shot: Shot, f: BilliardsFigures, shown: boolean): Tile[] {
  const l = (key: string) => t(`experiments.billiards.figures.${key}`);
  return [
    { key: "cut", label: l("cut"), value: shot.cut_deg, digits: 1, unit: "°" },
    { key: "fraction", label: l("fraction"), value: f.fraction, digits: 2 },
    { key: "spin", label: l("spin"), value: f.spin, digits: 2 },
    {
      key: "cue",
      label: l("cue"),
      value: f.stopped ? null : f.cue_deg,
      digits: 1,
      unit: "°",
      note: f.stopped ? l("stopped") : undefined,
      held: !shown,
    },
    {
      key: "between",
      label: l("between"),
      value: f.stopped ? null : f.between_deg,
      digits: 1,
      unit: "°",
      held: !shown,
    },
    { key: "bend", label: l("bend"), value: f.bend_deg, digits: 1, unit: "°", held: !shown },
  ];
}

function BilliardsPlay({
  shot,
  onShot,
  held,
  preview = false,
  paused = false,
}: { shot: Shot; onShot?: (next: Shot) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(0.25);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const key = JSON.stringify(shot);
  const h = useMemo(() => hitOf(shot), [shot]);
  const shown = useMemo(() => figures(shot), [shot]);
  const end = endS(h);
  const ready = -RUN_UP_M / shot.speed_m_s;
  // The shot fired, by its build: a changed aim, cue or cloth sets the balls up again.
  const [fired, setFired] = useState<string | null>(preview ? key : null);
  const [clock, setClock] = useState(ready);
  const heldS = useRef(0);
  const live = fired === key;
  const now = live ? clock : ready;

  const shoot = () => {
    setFired(key);
    setClock(ready);
    heldS.current = 0;
    setRunning(true);
  };

  useFrameLoop(running, (dt) => {
    if (!live) return;
    if (clock >= end) {
      if (!preview) {
        setRunning(false);
        return;
      }
      heldS.current += dt;
      if (heldS.current > PREVIEW_HOLD_S) shoot();
      return;
    }
    const next = Math.min(end, clock + dt * speed);
    setClock(next);
    if (next >= end && !held?.shown) held?.show();
  });

  // The case's shot, fired.
  useCheckSetting("billiards", (setting) => {
    if (preview || !sameBuild(shotFrom(shot, setting), shot)) return false;
    shoot();
    return true;
  });

  const table = (
    <TableView shot={shot} hit={h} t={now} onCut={preview ? undefined : (cut) => onShot?.({ ...shot, cut_deg: cut })} />
  );
  if (preview || !onShot) return table;

  const phase = !live ? "ready" : now < 0 ? "coming" : now < h.cue.slide_s ? "sliding" : now < end ? "rolling" : "done";
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const verdict = t(`experiments.billiards.play.verdict.${verdictKey(shot, shown)}`, {
    cue: n(shown.cue_deg, 1),
    between: n(shown.between_deg, 1),
    bend: n(Math.abs(shown.bend_deg), 1),
    speed: n(shown.cue_speed_m_s, 2),
  });
  return (
    <WidgetCard
      title={t("experiments.billiards.play.title")}
      hint={t("experiments.billiards.play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={live && clock < end}
            onRunningChange={(on: boolean) => {
              // Before the first shot, or once the balls have left, Start shoots again.
              if (on && (!live || clock >= end)) shoot();
              else setRunning(on);
            }}
          />
          <RestartButton labels={{ restart: t("experiments.billiards.play.shoot") }} onClick={shoot} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
          <CueStrokes shot={shot} onShot={onShot} />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {table}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.billiards.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShotSliders shot={shot} onShot={onShot} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.billiards.play.phase.${phase}`, { cut: n(shot.cut_deg, 1) })}
          </p>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={playTiles(t, shot, shown, held?.shown ?? true)} />
        </div>
      </div>
      {held?.shown && <AngleChart shot={shot} />}
    </WidgetCard>
  );
}
