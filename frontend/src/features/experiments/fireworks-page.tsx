import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FireworksRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fireworks";
import { ExhibitFrame } from "./exhibit-frame";
import { FireworksComputed, FireworksModel, FireworksTrick } from "./fireworks-sections";
import { BurstView, COLOURS, GrowthChart, type Metal } from "./fireworks-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DRIFT_M_S,
  figures,
  fittingSpeed,
  growth,
  rim,
  SCATTER,
  SHELLS,
  SPEED_M_S,
  stars,
  type Burst,
  type FireworksFigures,
  type ShellSize,
} from "./simulate/fireworks";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the burnt-out ball is shown before the next shell bursts, seconds. */
const REST_S = 1.5;
/** Where in its burning a burst stands that is not running: well open, its trails to be seen. */
const STANDS_AT = 0.75;
/** Real time, and a quarter of it: a burst is over in two seconds. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** Up to this difference between width and height the page still calls it a ball. */
const ROUND = 0.02;

/** By size: an object's own order would put the whole numbers first. */
const SIZES: readonly ShellSize[] = ["2.5", "4", "5", "6"];
const METALS = Object.keys(COLOURS) as Metal[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const fitting = (shell: ShellSize) => Math.round(fittingSpeed(shell));

/**
 * The ball of sparks (`experiments.fireworks`): a firework shell's stars thrown out equally fast, or not, with and
 * without air, from the browser port (`simulate/fireworks.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function FireworksPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fireworks as FireworksRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fireworks"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fireworks.at.shell")}</p>
          <p>{t("experiments.fireworks.at.you")}</p>
        </>
      }
      whatHappens={<FireworksModel />}
      computed={<FireworksComputed />}
      sweetSpot={<FireworksTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FireworksPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's burst again and again, for the overview. */
export function FireworksPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fireworks as FireworksRequest | undefined;
  return start ? <FireworksPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which shell, which colour, and how fast it is shown. A shell brings the speed that fits it. */
function FireworksChoices({
  burst,
  onChange,
  metal,
  onMetal,
  speed,
  onSpeed,
}: {
  burst: Burst;
  onChange: (next: Partial<Burst>) => void;
  metal: Metal;
  onMetal: (metal: Metal) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.fireworks.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("shell")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={burst.shell}
        onChange={(shell: ShellSize) => onChange({ shell, speed_m_s: fitting(shell) })}
        options={SIZES.map((value) => ({
          value,
          label: `${formatNumber(SHELLS[value].across_cm, 0, locale)}\u00a0cm`,
        }))}
      />
      <ToggleGroup
        label={p("colour")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={metal}
        onChange={(next: Metal) => onMetal(next)}
        options={METALS.map((value) => ({ value, label: p(`metals.${value}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function FireworksSliders({ burst, onChange }: { burst: Burst; onChange: (next: Partial<Burst>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.fireworks.play.${key}`, values);
  const fits = fitting(burst.shell);
  return (
    <>
      <Switch
        label={p("air")}
        description={p("air_hint")}
        checked={burst.air}
        onCheckedChange={(air) => onChange({ air })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={burst.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: Math.round(clamp(v, SPEED_M_S)) })}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={burst.speed_m_s === fits}
        onClick={() => onChange({ speed_m_s: fits })}
      >
        {p("take_fit", { v: formatNumber(fits, 0, locale) })}
      </Button>
      <SliderField
        label={p("scatter")}
        unit="%"
        value={Math.round(100 * burst.scatter)}
        min={100 * SCATTER[0]}
        max={100 * SCATTER[1]}
        step={5}
        digits={0}
        hint={p("scatter_hint")}
        onChange={(v) => onChange({ scatter: clamp(Math.round(v) / 100, SCATTER) })}
      />
      <SliderField
        label={p("drift")}
        unit="m/s"
        value={burst.drift_m_s}
        min={DRIFT_M_S[0]}
        max={DRIFT_M_S[1]}
        step={1}
        digits={0}
        hint={p("drift_hint")}
        onChange={(v) => onChange({ drift_m_s: Math.round(clamp(v, DRIFT_M_S)) })}
      />
    </>
  );
}

/** Which sentence holds for the ball as its stars burn out. */
function statusKind({ scatter, air }: Burst, { width_m, height_m }: FireworksFigures): string {
  if (scatter > 0) return air ? "scattered_air" : "scattered_free";
  if (!air) return "free";
  return Math.abs(width_m / height_m - 1) <= ROUND ? "round" : "dented";
}

/** The page's numbers for the reader's burst. */
function FireworksTiles({ burst, shown }: { burst: Burst; shown: FireworksFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fireworks.play.${key}`);
  const shell = SHELLS[burst.shell];
  return (
    <Figures
      tiles={[
        { key: "width", label: p("width"), value: shown.width_m, digits: 1, unit: "m", note: p("outline_note") },
        { key: "height", label: p("height"), value: shown.height_m, digits: 1, unit: "m", note: p("outline_note") },
        { key: "free", label: p("free"), value: shown.free_m, digits: 1, unit: "m" },
        { key: "table", label: p("table"), value: shell.ball_m, digits: 0, unit: "m", note: p("table_note") },
        { key: "near", label: p("near"), value: shown.near_m, digits: 1, unit: "m", note: p("centre_note") },
        { key: "far", label: p("far"), value: shown.far_m, digits: 1, unit: "m", note: p("centre_note") },
        { key: "fall", label: p("fall"), value: shown.fall_m, digits: 1, unit: "m" },
        { key: "aside", label: p("aside"), value: shown.drift_m, digits: 1, unit: "m" },
        { key: "end", label: p("end"), value: shown.end_m_s, digits: 0, unit: "m/s", note: p("end_note") },
        { key: "burn", label: p("burn"), value: shown.burn_s, digits: 1, unit: "s" },
        { key: "up", label: p("up"), value: shell.height_m, digits: 0, unit: "m", note: p("table_note") },
      ]}
    />
  );
}

function FireworksPlay({ start, preview = false, paused = false }: { start: FireworksRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [burst, setBurst] = useState<Burst>(start);
  const [metal, setMetal] = useState<Metal>("strontium");
  const [speed, setSpeed] = useState<Speed>(1);
  const ways = useMemo(() => stars(burst), [burst]);
  const outline = useMemo(() => rim(burst), [burst]);
  const shown = useMemo(() => figures(burst), [burst]);
  // Without air, for the sentence on unequal stars alone.
  const bare = useMemo(() => (burst.scatter > 0 ? figures({ ...burst, air: false }) : shown), [burst, shown]);
  const [own, other] = useMemo(() => [growth(outline), growth(rim({ ...burst, air: !burst.air }))], [burst, outline]);
  const burn = shown.burn_s;
  // Null while nothing has run: the ball then stands well open, as in a still preview and for a reader who asked for
  // reduced motion.
  const [clock, setClock] = useState<number | null>(() => ((preview ? paused : !startsRunning()) ? null : 0));
  const now = clock ?? STANDS_AT * burn;

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const from = was ?? STANDS_AT * burn;
      return from >= burn + REST_S * speed ? 0 : from + dt * speed;
    }),
  );

  /** A new burst is seen from its first moment on; while nothing runs, it stands open. */
  const change = (next: Partial<Burst>) => {
    setBurst({ ...burst, ...next });
    setClock(running ? 0 : null);
  };

  // A check case's "Set it up": its burst.
  useCheckSetting("fireworks", (setting) => {
    if (preview) return false;
    change({
      shell: SIZES.find((size) => size === setting.shell) ?? burst.shell,
      speed_m_s: settingNumber(setting, "speed_m_s", burst.speed_m_s),
      scatter: settingNumber(setting, "scatter", burst.scatter),
      drift_m_s: settingNumber(setting, "drift_m_s", burst.drift_m_s),
      air: settingNumber(setting, "air", burst.air ? 1 : 0) > 0,
    });
    return true;
  });

  const scene = <BurstView ways={ways} outline={outline} burn={burn} now={now} metal={metal} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.fireworks.${key}`);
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
          <FireworksChoices
            burst={burst}
            onChange={change}
            metal={metal}
            onMetal={setMetal}
            speed={speed}
            onSpeed={setSpeed}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GrowthChart
              held={burst.air ? own : other}
              free={burst.air ? other : own}
              air={burst.air}
              table={SHELLS[burst.shell].ball_m}
              burn={burn}
              now={now}
            />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FireworksSliders burst={burst} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.fireworks.play.status.${statusKind(burst, shown)}`, {
              wide: formatNumber(shown.width_m, 1, locale),
              high: formatNumber(shown.height_m, 1, locale),
              fall: formatNumber(shown.fall_m, 1, locale),
              near: formatNumber(shown.near_m, 0, locale),
              far: formatNumber(shown.far_m, 0, locale),
              free_near: formatNumber(bare.near_m, 0, locale),
              free_far: formatNumber(bare.far_m, 0, locale),
            })}
          </p>
          <FireworksTiles burst={burst} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
