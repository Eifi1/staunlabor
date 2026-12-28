import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ClingballoonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/clingballoon";
import { ClingballoonComputed, ClingballoonModel, ClingballoonTrick } from "./clingballoon-sections";
import { AngleChart, WallView, forceText } from "./clingballoon-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AHEAD,
  DENSITY_UC,
  FRICTION,
  HALF_LIFE_MIN,
  MASS_G,
  SPOT_CM,
  WALLS,
  figures,
  type Balloon,
  type ClingFigures,
  type Wall,
} from "./simulate/clingballoon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.clingballoon",
  widest: {
    "play.status.hangs": { time: "00.0", angle: "00.0" },
    "scene.time": { minutes: "00.0" },
  },
};

/** However long the balloon hangs, the run takes this many seconds up to its fall. */
const RUN_S = 8;
/** The preview: seconds up to the fall, and on the floor before it hangs again. */
const PREVIEW = { hang_s: 6, lie_s: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isWall = (value: unknown): value is Wall => WALLS.some((wall) => wall === value);

/** The play's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, values?: Record<string, string>) => t(`experiments.clingballoon.play.${key}`, values),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    force: (millinewtons: number) => forceText(millinewtons, locale),
  };
}

/**
 * The balloon on the wall (`experiments.clingballoon`): a rubbed balloon that hangs, rolls down as its charge leaks and falls, from
 * the browser port (`simulate/clingballoon.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function ClingballoonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.clingballoon as ClingballoonRequest | undefined;
  const [chosen, setChosen] = useState<Balloon | null>(null);
  const balloon = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="clingballoon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.clingballoon.at.rub")}</p>
          <p>{t("experiments.clingballoon.at.play")}</p>
        </>
      }
      whatHappens={<ClingballoonModel />}
      computed={<ClingballoonComputed />}
      sweetSpot={<ClingballoonTrick balloon={balloon} />}
    >
      {defaults.isPending || !balloon ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ClingballoonPlay balloon={balloon} onBalloon={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The balloon hanging, rolling down and falling, over and over, for the overview. */
export function ClingballoonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.clingballoon as ClingballoonRequest | undefined;
  return start ? <ClingballoonLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ClingballoonLoop({ start, paused = false }: { start: Balloon } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const share = Math.min(1, (clock % (PREVIEW.hang_s + PREVIEW.lie_s)) / PREVIEW.hang_s);
  const balloon = { ...start, time_min: share * figures(start).lasts_min };
  return <WallView balloon={balloon} shown={figures(balloon)} />;
}

/** Never held, hanging fresh, rolling, about to fall (both times read the same), fallen; sliding or rolling off. */
function useStatus(balloon: Balloon, shown: ClingFigures): string {
  const { p, n } = useWords();
  const end = shown.slides ? "slides" : "rolls";
  if (shown.lasts_min === 0) return p(`status.never_${end}`);
  const lasts = n(shown.lasts_min, 1);
  if (!shown.holds) {
    const left = n(100 * 0.5 ** (shown.lasts_min / balloon.half_life_min), 0);
    return p(`status.fell_${end}`, { lasts, left });
  }
  const time = n(balloon.time_min, 1);
  const angle = n(shown.angle_deg, 1);
  if (time === lasts) return p("status.brink", { lasts });
  if (balloon.time_min === 0) return p("status.fresh", { angle, lasts });
  return p("status.hangs", { time, angle, lasts });
}

interface Controls {
  balloon: Balloon;
  onChange: (change: Partial<Balloon>) => void;
}

/** The time since rubbing. Whoever is in its field stops the clock, or the next frame would write over what he types. */
function TimeSlider({ balloon, onChange, onHold }: Controls & { onHold: () => void }) {
  const { p } = useWords();
  const most = AHEAD * balloon.half_life_min;
  return (
    <div onFocusCapture={onHold}>
      <SliderField
        label={p("time")}
        unit="min"
        value={balloon.time_min}
        min={0}
        max={most}
        step={0.1}
        digits={1}
        hint={p("time_hint")}
        onChange={(v) => onChange({ time_min: clamp(v, [0, most]) })}
      />
    </div>
  );
}

function BalloonSliders({ balloon, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("density")}
        unit="µC/m²"
        value={balloon.density_uc}
        min={DENSITY_UC[0]}
        max={DENSITY_UC[1]}
        step={0.5}
        digits={1}
        hint={p("density_hint")}
        onChange={(v) => onChange({ density_uc: clamp(v, DENSITY_UC) })}
      />
      <SliderField
        label={p("spot")}
        unit="cm"
        value={balloon.spot_cm}
        min={SPOT_CM[0]}
        max={SPOT_CM[1]}
        step={0.1}
        digits={1}
        hint={p("spot_hint")}
        onChange={(v) => onChange({ spot_cm: clamp(v, SPOT_CM) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={balloon.mass_g}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={0.1}
        digits={1}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_g: clamp(v, MASS_G) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={balloon.friction}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.05}
        digits={2}
        hint={p("friction_hint")}
        onChange={(v) => onChange({ friction: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("half_life")}
        unit="min"
        value={balloon.half_life_min}
        min={HALF_LIFE_MIN[0]}
        max={HALF_LIFE_MIN[1]}
        step={1}
        digits={0}
        hint={p("half_life_hint")}
        onChange={(v) => onChange({ half_life_min: clamp(v, HALF_LIFE_MIN) })}
      />
    </>
  );
}

function ClingballoonTiles({ shown }: { shown: ClingFigures }) {
  const { p, n, force } = useWords();
  // At the moment of the fall both forces read the same: no "too little" beside equal figures.
  const short = !shown.holds && force(shown.pull_mn) !== force(shown.least_mn);
  const millinewtons = (value: number) => ({ value, digits: value < 99.95 ? 1 : 0, unit: "mN" });
  return (
    <Figures
      tiles={[
        {
          key: "pull",
          label: p("pull"),
          ...millinewtons(shown.pull_mn),
          note: short ? p("too_little") : undefined,
        },
        { key: "least", label: p("least"), ...millinewtons(shown.least_mn) },
        { key: "weight", label: p("weight"), ...millinewtons(shown.weight_mn) },
        { key: "lasts", label: p("lasts"), value: shown.lasts_min, digits: 1, unit: "min" },
        { key: "charge", label: p("charge"), value: shown.charge_nc, digits: 0, unit: "nC" },
        {
          key: "now",
          label: p("now"),
          value: shown.density_uc,
          digits: 1,
          unit: "µC/m²",
          note: p("spark_note", { most: n(shown.spark_uc, 0) }),
        },
      ]}
    />
  );
}

function ClingballoonPlay({ balloon, onBalloon }: { balloon: Balloon; onBalloon: (next: Balloon) => void }) {
  const { p } = useWords();
  // It hangs still until the reader lets the time run.
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(balloon);
  const says = useStatus(balloon, shown);
  const never = shown.lasts_min === 0;

  useFrameLoop(running && shown.holds, (dt) => {
    const next = Math.min(shown.lasts_min, balloon.time_min + (dt / RUN_S) * shown.lasts_min);
    onBalloon({ ...balloon, time_min: next });
    if (next >= shown.lasts_min) setRunning(false);
  });

  /** Another balloon: the clock stops, and stays inside what the page looks ahead. */
  const change = (next: Partial<Balloon>) => {
    const changed = { ...balloon, ...next };
    onBalloon({ ...changed, time_min: Math.min(changed.time_min, AHEAD * changed.half_life_min) });
    setRunning(false);
  };

  /** Freshly rubbed; the clock runs unless the reader asked for reduced motion. */
  const again = () => {
    onBalloon({ ...balloon, time_min: 0 });
    setRunning(!never && startsRunning());
  };
  const run = (on: boolean) => {
    if (on && !shown.holds) onBalloon({ ...balloon, time_min: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its balloon, the clock stopped.
  useCheckSetting("clingballoon", (setting) => {
    const number = (key: Exclude<keyof Balloon, "wall">) => settingNumber(setting, key, balloon[key]);
    change({
      density_uc: number("density_uc"),
      spot_cm: number("spot_cm"),
      mass_g: number("mass_g"),
      friction: number("friction"),
      half_life_min: number("half_life_min"),
      time_min: number("time_min"),
      wall: isWall(setting.wall) ? setting.wall : balloon.wall,
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={balloon.time_min > 0 && shown.holds}
            disabled={never}
            onRunningChange={run}
          />
          <RestartButton onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <WallView balloon={balloon} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <AngleChart balloon={balloon} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{says}</StatusLine>
          <TimeSlider balloon={balloon} onChange={change} onHold={() => setRunning(false)} />
          <ToggleGroup
            label={p("wall")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={balloon.wall}
            onChange={(v: string) => {
              if (isWall(v)) change({ wall: v });
            }}
            options={WALLS.map((wall) => ({ value: wall, label: p(`walls.${wall}`) }))}
          />
          <BalloonSliders balloon={balloon} onChange={change} />
          <ClingballoonTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
