import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LavalampRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lavalamp";
import { ExhibitFrame } from "./exhibit-frame";
import { LavalampComputed, LavalampModel, LavalampTrick } from "./lavalamp-sections";
import { DensityChart, LampView } from "./lavalamp-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DROP_K,
  DT_S,
  figures,
  FOOT_C,
  HEAVY_PCT,
  RADII_M,
  step,
  WAY_M,
  type Ball,
  type LampFigures,
  type Setup,
} from "./simulate/lavalamp";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 1 | 20 | 60;
const SPEEDS: readonly Speed[] = [1, 20, 60];
/** The preview: how fast its clock runs, and how much of the lamp's time has passed as it opens, s. */
const PREVIEW = { speed: 20, after: 600 } as const;
/** The buttons: a lamp that works, one still too cool, one too hot from foot to top. */
const LAMPS = [
  ["right", { foot_c: 56, drop_k: 15 }],
  ["cool", { foot_c: 48, drop_k: 15 }],
  ["hot", { foot_c: 66, drop_k: 15 }],
] as const;
/** The middle ball is the one the sentence, the chart and the last tiles follow. */
const MIDDLE = 1;
const SIZES = ["small", "middle", "large"] as const;
const WIDEST = { t: "00.0", go: "00.0" };
const ROOM: Room = {
  at: "experiments.lavalamp.play.status",
  widest: { warms: WIDEST, rises: WIDEST, cools: WIDEST, sinks: WIDEST },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The balls, and what of the lamp's time is left over from whole steps, s. */
interface Play {
  balls: readonly Ball[];
  left_s: number;
}

/** Three balls at the foot, as cool as the water at the top. */
const atFoot = (s: Setup): Play => ({
  balls: RADII_M.map(() => ({ z_m: 0, v_m_s: 0, wax_c: s.foot_c - s.drop_k })),
  left_s: 0,
});

/** The play some seconds of the lamp's time later. */
function later(s: Setup, play: Play, seconds: number): Play {
  const steps = Math.floor((play.left_s + seconds) / DT_S);
  const balls = play.balls.map((from, i) => {
    let ball = from;
    for (let k = 0; k < steps; k += 1) ball = step(s, RADII_M[i], ball);
    return ball;
  });
  return { balls, left_s: play.left_s + seconds - steps * DT_S };
}

/** The lamp a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { foot_c: n("foot_c"), drop_k: n("drop_k"), heavy_pct: n("heavy_pct") };
}

/**
 * The lamp in which wax rises and sinks (`experiments.lavalamp`): three balls of heavy wax in water, hot below and cooler above, from the
 * browser port (`simulate/lavalamp.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LavalampPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lavalamp as LavalampRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lavalamp"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lavalamp.at.lamp")}</p>
          <p>{t("experiments.lavalamp.at.page")}</p>
        </>
      }
      whatHappens={<LavalampModel />}
      computed={<LavalampComputed />}
      sweetSpot={<LavalampTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LavalampPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lamp at work, for the overview. */
export function LavalampPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lavalamp as LavalampRequest | undefined;
  return start ? <LavalampPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the middle ball does just now, and at which temperature it will turn. */
function phaseOf(ball: Ball, shown: LampFigures): { key: string; go?: number } {
  if (shown.state !== "goes") return { key: shown.state };
  const cycle = shown.cycles[MIDDLE];
  if (!cycle) return { key: "turns" };
  if (ball.z_m === 0 && ball.wax_c < cycle.leaves_foot_c) return { key: "warms", go: cycle.leaves_foot_c };
  if (ball.z_m === WAY_M && ball.wax_c > cycle.leaves_top_c) return { key: "cools", go: cycle.leaves_top_c };
  return { key: ball.z_m === 0 || ball.v_m_s > 0 ? "rises" : "sinks" };
}

function useStatus(ball: Ball, shown: LampFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { key, go } = phaseOf(ball, shown);
  const values: Record<string, string> = { t: formatNumber(ball.wax_c, 1, locale) };
  if (go !== undefined) values.go = formatNumber(go, 1, locale);
  return t(`experiments.lavalamp.play.status.${key}`, values);
}

/** The water's two temperatures and what the wax is mixed from. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lavalamp.play.${key}`);
  return (
    <>
      <SliderField
        label={p("foot_c")}
        unit="°C"
        value={setup.foot_c}
        min={FOOT_C[0]}
        max={FOOT_C[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ foot_c: clamp(v, FOOT_C) })}
      />
      <SliderField
        label={p("drop_k")}
        unit="°C"
        value={setup.drop_k}
        min={DROP_K[0]}
        max={DROP_K[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ drop_k: clamp(v, DROP_K) })}
      />
      <SliderField
        label={p("heavy_pct")}
        unit="%"
        value={setup.heavy_pct}
        min={HEAVY_PCT[0]}
        max={HEAVY_PCT[1]}
        step={0.1}
        digits={1}
        hint={p("heavy_hint")}
        onChange={(v) => onChange({ heavy_pct: clamp(v, HEAVY_PCT) })}
      />
    </>
  );
}

/** Where wax and water weigh the same, what a litre of wax weighs more or less at the two ends, and the three balls' rounds. */
function LampTiles({ shown }: { shown: LampFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.lavalamp.play.${key}`);
  const rounds = shown.cycles.map((c, i): Tile => {
    const size = SIZES[i];
    const label = w(`tiles.${size}`);
    if (!c) return { key: size, label, value: null, digits: 1, note: w(`no_round.${shown.state}`) };
    return { key: size, label, value: (c.warm_s + c.rise_s + c.cool_s + c.sink_s) / 60, digits: 1, unit: "min" };
  });
  return (
    <Figures
      tiles={[
        { key: "even", label: w("tiles.even"), value: shown.even_c, digits: 1, unit: "°C" },
        { key: "at_foot", label: w("tiles.at_foot"), value: shown.foot_excess, digits: 1, unit: "g/L" },
        { key: "at_top", label: w("tiles.at_top"), value: shown.top_excess, digits: 1, unit: "g/L" },
        ...rounds,
      ]}
    />
  );
}

function LavalampPlay({ start, preview = false, paused = false }: { start: LavalampRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [play, setPlay] = useState<Play>(() => later(start, atFoot(start), preview ? PREVIEW.after : 0));
  const [speed, setSpeed] = useState<Speed>(20);
  // The rounds do not depend on the clock: worked out anew only when a slider moves.
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(play.balls[MIDDLE], shown);

  useFrameLoop(running, (dt) => {
    setPlay((now) => later(setup, now, dt * (preview ? PREVIEW.speed : speed)));
  });

  // A check case's "Set it up": its lamp, the balls at the foot.
  useCheckSetting("lavalamp", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setSetup(next);
    setPlay(atFoot(next));
    return true;
  });

  // Between two steps the balls go on at their speed, so that real time runs smoothly.
  const drawn = play.balls.map((ball) => ({ ...ball, z_m: clamp(ball.z_m + ball.v_m_s * play.left_s, [0, WAY_M]) }));
  const scene = <LampView setup={setup} shown={shown} balls={drawn} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.lavalamp.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setPlay(atFoot(setup))} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.x${s}`)} />
          <div className="flex flex-wrap gap-2">
            {LAMPS.map(([key, lamp]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => setSetup({ ...setup, ...lamp })}>
                {p(`lamps.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <DensityChart setup={setup} ball={drawn[MIDDLE]} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <LampTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
