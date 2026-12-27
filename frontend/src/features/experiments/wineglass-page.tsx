import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WineglassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wineglass";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR,
  course,
  figures,
  FILM,
  SLOPE,
  STRENGTH,
  type Glass,
  type Moment,
  type WineFigures,
} from "./simulate/wineglass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WineglassComputed, WineglassModel, WineglassTrick } from "./wineglass-sections";
import { GlassView, StrengthChart } from "./wineglass-views";

const SPEEDS = [1, 5] as const;
type Speed = (typeof SPEEDS)[number];
/** Where a still picture and the preview begin, seconds: just after the first tears have gone. */
const WEEPING_S = 26;
/** The wines beside the page's own, per cent by volume. */
const DRINKS = [
  ["beer", 5],
  ["wine", 13],
  ["port", 18],
  ["spirit", 40],
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The wine that climbs its glass (`experiments.wineglass`): a film that rises, gathers and weeps, its speed from the glass
 * to the skin, and a lid that stops it, from the browser port (`simulate/wineglass.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WineglassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wineglass as WineglassRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wineglass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wineglass.at.glass")}</p>
          <p>{t("experiments.wineglass.at.you")}</p>
        </>
      }
      whatHappens={<WineglassModel />}
      computed={<WineglassComputed />}
      sweetSpot={<WineglassTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WineglassPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The film gathering and weeping, for the overview. */
export function WineglassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wineglass as WineglassRequest | undefined;
  return start ? <WineglassPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at this moment. */
function statusKind(glass: Glass, moment: Moment): string {
  if (glass.covered) return moment.height_mm > 0 ? "drains" : "dry";
  if (moment.gathered === 0 && moment.rows === 0) return "climbs";
  return moment.rows === 0 ? "gathers" : "weeps";
}

function Status({ glass, shown, now }: { glass: Glass; shown: WineFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.wineglass.play.status.${statusKind(glass, course(glass, now))}`, {
        v: n(Math.abs(shown.mean_mm_s), 2),
        every: n(shown.every_s ?? 0, 0),
      })}
    </p>
  );
}

/** The drinks to choose from and the lid. */
function Choices({
  glass,
  onDrink,
  onLid,
}: {
  glass: Glass;
  onDrink: (strength: number) => void;
  onLid: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wineglass.play.${key}`);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {DRINKS.map(([key, strength]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onDrink(strength)}>
            {p(key)}
          </Button>
        ))}
      </div>
      <Switch label={p("lid")} description={p("lid_hint")} checked={glass.covered} onCheckedChange={onLid} />
    </div>
  );
}

/** A slider's setting: its key, unit, ends, step, digits and marks. */
interface Setting {
  key: "strength_pct" | "air_mm" | "slope_deg" | "film_um";
  unit: string;
  ends: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
}

const SETTINGS: Setting[] = [
  { key: "strength_pct", unit: "%", ends: STRENGTH, step: 0.1, digits: 1, marks: [5, 13, 40] },
  { key: "air_mm", unit: "mm", ends: AIR, step: 0.1, digits: 1, marks: [10] },
  { key: "slope_deg", unit: "°", ends: SLOPE, step: 1, digits: 0, marks: [45] },
  { key: "film_um", unit: "μm", ends: FILM, step: 1, digits: 0, marks: [30] },
];

function Sliders({ glass, onChange }: { glass: Glass; onChange: (next: Partial<Glass>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, unit, ends, step, digits, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.wineglass.play.${key}`)}
          unit={unit}
          value={glass[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          marks={marks}
          hint={t(`experiments.wineglass.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function Tiles({ glass, shown }: { glass: Glass; shown: WineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wineglass.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const open = !glass.covered;
  return (
    <Figures
      tiles={[
        {
          key: "mean",
          label: p("mean"),
          value: shown.mean_mm_s,
          digits: 2,
          unit: "mm/s",
          note: p(open ? "mean_up" : "mean_down"),
        },
        {
          key: "stress",
          label: p("stress"),
          value: shown.stress_pa,
          digits: 2,
          unit: "Pa",
          note: p("stress_note", { need: n(shown.need_pa, 2) }),
        },
        {
          key: "leaves",
          label: p("leaves"),
          value: shown.evaporation_g_m2_s,
          digits: 3,
          unit: "g/(m²·s)",
        },
        { key: "tension", label: p("tension"), value: shown.tension_mn_m, digits: 1, unit: "mN/m" },
        {
          key: "back",
          label: p("back"),
          value: shown.back_um,
          digits: 0,
          unit: "μm",
        },
        {
          key: "cold",
          label: p("cold"),
          value: open ? 100 * shown.cooling_share : null,
          digits: 0,
          unit: "%",
        },
        { key: "every", label: p("every"), value: shown.every_s, digits: 0, unit: "s" },
      ]}
    />
  );
}

function WineglassPlay({ start, preview = false, paused = false }: { start: Glass } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [glass, setGlass] = useState<Glass>(start);
  // A reader who asked for reduced motion sees the still picture of a weeping glass, not an empty one.
  const [clock, setClock] = useState<number>(() => (preview || !startsRunning() ? WEEPING_S : 0));
  const [speed, setSpeed] = useState<Speed>(5);
  const shown = useMemo(() => figures(glass), [glass]);

  useFrameLoop(running, (dt) => setClock((was) => was + dt * speed));

  /** Another drink, or the lid on or off: from the beginning. */
  const pour = (next: Partial<Glass>) => {
    setGlass({ ...glass, ...next });
    setClock(0);
  };

  // A check case's "Set it up": its glass, from the beginning.
  useCheckSetting("wineglass", (setting) => {
    if (preview) return false;
    const n = (key: Setting["key"], ends: readonly [number, number]) =>
      clamp(settingNumber(setting, key, glass[key]), ends);
    pour({
      strength_pct: n("strength_pct", STRENGTH),
      slope_deg: n("slope_deg", SLOPE),
      film_um: n("film_um", FILM),
      air_mm: n("air_mm", AIR),
      covered: setting.covered === "yes",
    });
    return true;
  });

  const scene = <GlassView glass={glass} shown={shown} t={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.wineglass.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices glass={glass} onDrink={(v) => pour({ strength_pct: v })} onLid={(on) => pour({ covered: on })} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <StrengthChart glass={glass} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status glass={glass} shown={shown} now={clock} />
          <Sliders glass={glass} onChange={(next) => setGlass({ ...glass, ...next })} />
          <Tiles glass={glass} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
