import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HighjumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/highjump";
import { ExhibitFrame } from "./exhibit-frame";
import { HighjumpComputed, HighjumpModel, HighjumpTrick } from "./highjump-sections";
import { PassChart, SceneView } from "./highjump-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, pose, type HighjumpFigures, type Jump } from "./simulate/highjump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the bend and the knees, degrees; the folding, s after the peak; upwards, m/s; the peak's place, cm; the bar, m. */
const BEND_DEG = [0, 100] as const;
const KNEE_DEG = [0, 100] as const;
const UNBEND_S = [-0.2, 0.3] as const;
const SPEED_M_S = [3.4, 4.8] as const;
const PEAK_CM = [-20, 20] as const;
const BAR_M = [1.5, 2.6] as const;
const SPEEDS = [1, 0.25] as const;
const PREVIEW_SPEED = 0.5;
/** The eight points of the back, from the crown to the toes, by the words the status has for them. */
const PARTS = ["head", "neck", "back", "loin", "seat", "knees", "heels", "toes"] as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** Metres in whole centimetres, rounded down: the highest bar that still stays up. */
const barOf = (metres: number) => Math.floor(100 * metres + 1e-9) / 100;

/** The jump a check case asks for, over the reader's. */
function jumpFrom(current: Jump, setting: CheckSetting): Jump {
  const n = (key: keyof Jump) => settingNumber(setting, key, current[key]);
  return {
    bend_deg: n("bend_deg"),
    knee_deg: n("knee_deg"),
    unbend_s: n("unbend_s"),
    speed_m_s: n("speed_m_s"),
    peak_cm: n("peak_cm"),
    bar_cm: n("bar_cm"),
  };
}

/**
 * Backwards over the bar (`experiments.highjump`): a jumper who bends round the bar, and how high the centre of mass has to go for
 * it, from the browser port (`simulate/highjump.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function HighjumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.highjump as HighjumpRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="highjump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.highjump.at.bar")}</p>
          <p>{t("experiments.highjump.at.you")}</p>
          <p>{t("experiments.highjump.at.real")}</p>
        </>
      }
      whatHappens={<HighjumpModel />}
      computed={<HighjumpComputed />}
      sweetSpot={<HighjumpTrick jump={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HighjumpPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The jump, over and over, for the overview. */
export function HighjumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.highjump as HighjumpRequest | undefined;
  return start ? <HighjumpPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the bar stays, what is in its way, and where the centre of mass passes. */
function useStatus(jump: Jump, shown: HighjumpFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.highjump.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const over = 100 * shown.over_m;
  const side = Math.abs(over) < 0.5 ? "level" : over < 0 ? "above" : "below";
  const centre = p(side, { peak: n(shown.peak_m, 2), cm: n(Math.abs(over), 0) });
  const clear = n(barOf(shown.clear_m), 2);
  if (shown.cleared) return `${p("stays", { clear })} ${centre}`;
  const short = Math.max(0.1, jump.bar_cm - 100 * shown.clear_m);
  const falls = p("falls", { part: p(`part.${PARTS[shown.part]}`), cm: n(short, short < 1 ? 1 : 0), clear });
  return `${falls} ${centre}`;
}

function HighjumpSliders({ jump, onJump }: { jump: Jump; onJump: (next: Jump) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.highjump.play.${key}`);
  return (
    <>
      <SliderField
        label={p("bend")}
        unit="°"
        value={jump.bend_deg}
        min={BEND_DEG[0]}
        max={BEND_DEG[1]}
        step={1}
        digits={0}
        hint={p("bend_hint")}
        onChange={(v) => onJump({ ...jump, bend_deg: clamp(v, BEND_DEG) })}
      />
      <SliderField
        label={p("knee")}
        unit="°"
        value={jump.knee_deg}
        min={KNEE_DEG[0]}
        max={KNEE_DEG[1]}
        step={1}
        digits={0}
        hint={p("knee_hint")}
        onChange={(v) => onJump({ ...jump, knee_deg: clamp(v, KNEE_DEG) })}
      />
      <SliderField
        label={p("unbend")}
        unit="s"
        value={jump.unbend_s}
        min={UNBEND_S[0]}
        max={UNBEND_S[1]}
        step={0.01}
        digits={2}
        hint={p("unbend_hint")}
        onChange={(v) => onJump({ ...jump, unbend_s: clamp(v, UNBEND_S) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={jump.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.01}
        digits={2}
        hint={p("speed_hint")}
        onChange={(v) => onJump({ ...jump, speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("peak")}
        unit="cm"
        value={jump.peak_cm}
        min={PEAK_CM[0]}
        max={PEAK_CM[1]}
        step={1}
        digits={0}
        hint={p("peak_hint")}
        onChange={(v) => onJump({ ...jump, peak_cm: clamp(v, PEAK_CM) })}
      />
      <SliderField
        label={p("bar")}
        unit="m"
        value={jump.bar_cm / 100}
        min={BAR_M[0]}
        max={BAR_M[1]}
        step={0.01}
        digits={2}
        hint={p("bar_hint")}
        onChange={(v) => onJump({ ...jump, bar_cm: Math.round(100 * clamp(v, BAR_M)) })}
      />
    </>
  );
}

function HighjumpTiles({ shown, below }: { shown: HighjumpFigures; below: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.highjump.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "peak", label: p("peak_tile"), value: shown.peak_m, digits: 2, unit: "m" },
        { key: "clear", label: p("clear_tile"), value: barOf(shown.clear_m), digits: 2, unit: "m" },
        {
          key: "board",
          label: p("board_tile"),
          value: barOf(shown.board_m),
          digits: 2,
          unit: "m",
          note: p("board_note"),
        },
        {
          key: "upright",
          label: p("upright_tile"),
          value: barOf(shown.upright_m),
          digits: 2,
          unit: "m",
          note: p("upright_note"),
        },
        { key: "hips", label: p("hips_tile"), value: 100 * shown.hips_m, digits: 0, unit: "cm", note: p("hips_note") },
        { key: "turn", label: p("turn_tile"), value: shown.turn_deg_s, digits: 0, unit: "°/s", note: p("turn_note") },
        { key: "below", label: p("below_tile"), value: 100 * below, digits: 0, unit: "%", note: p("below_note") },
      ]}
    />
  );
}

function HighjumpPlay({ start, preview = false, paused = false }: { start: HighjumpRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [jump, setJump] = useState<Jump>(start);
  const shown = useMemo(() => figures(jump), [jump]);
  // The page opens with the jumper over the bar; Run starts at take-off, unless the reader has chosen a moment.
  const [at, setAt] = useState(() => (preview ? shown.start_s : 0));
  const [chosen, setChosen] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.25);
  const now = clamp(at, [shown.start_s, shown.end_s]);
  const done = now >= shown.end_s;
  const status = useStatus(jump, shown);

  useFrameLoop(running, (dt) => {
    const next = now + dt * (preview ? PREVIEW_SPEED : speed);
    if (next < shown.end_s) setAt(next);
    else if (preview) setAt(shown.start_s);
    else {
      setAt(shown.end_s);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && (done || !chosen)) setAt(shown.start_s);
    setChosen(true);
    setRunning(on);
  };

  // A check case's "Set it up": its jump, at the peak.
  useCheckSetting("highjump", (setting) => {
    if (preview) return false;
    setJump(jumpFrom(jump, setting));
    setAt(0);
    setChosen(false);
    setRunning(false);
    return true;
  });

  const scene = <SceneView jump={jump} shown={shown} at={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.highjump.${key}`);
  const posture = (bend_deg: number, knee_deg: number) =>
    setJump({ ...jump, bend_deg, knee_deg, unbend_s: start.unbend_s });
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={chosen && !done} onRunningChange={go} />
          <RestartButton
            onClick={() => {
              setAt(shown.start_s);
              setChosen(true);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-center gap-3`}>
          <Button size="sm" onClick={() => posture(0, 0)}>
            {p("play.flat")}
          </Button>
          <Button size="sm" onClick={() => posture(start.bend_deg, start.knee_deg)}>
            {p("play.bent")}
          </Button>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PassChart jump={jump} shown={shown} at={now} />
            <figcaption className="text-center text-caption text-muted">{p("pass.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("play.at")}
            unit="s"
            value={now}
            min={shown.start_s}
            max={shown.end_s}
            step={0.005}
            digits={2}
            hint={p("play.at_hint")}
            onChange={(v) => {
              setRunning(false);
              setChosen(true);
              // The track's last step counts as the end, however the browser rounds it.
              setAt(v > shown.end_s - 0.005 ? shown.end_s : Math.max(shown.start_s, v));
            }}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HighjumpSliders jump={jump} onJump={setJump} />
          <HighjumpTiles shown={shown} below={pose(jump, shown.turns, now).below} />
        </div>
      </div>
    </WidgetCard>
  );
}
