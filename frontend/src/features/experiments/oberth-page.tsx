import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { OberthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oberth";
import { ExhibitFrame } from "./exhibit-frame";
import { OberthComputed, OberthModel, OberthTrick } from "./oberth-sections";
import { DEEP_HUE, FlightView, LATE_HUE, spanS, WaitChart } from "./oberth-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  at,
  figures,
  MOST_WAIT_MIN,
  PUSHES_KM_S,
  type Moment,
  type OberthFigures,
  type Planet,
  type Setup,
} from "./simulate/oberth";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The whole flight, hours long, takes so long on the screen, s; the preview then shows its end for a while. */
const SHOW_S = 14;
const HOLD_S = 3;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
const WAIT_STEP = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The probe's speed at a moment, km/s. */
const speedOf = (m: Moment) => Math.hypot(m.vx_km_s, m.vy_km_s);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    planet: setting.planet === "earth" || setting.planet === "jupiter" ? setting.planet : current.planet,
    wait_min: settingNumber(setting, "wait_min", current.wait_min),
    push_km_s: settingNumber(setting, "push_km_s", current.push_km_s),
  };
}

/**
 * The push deep down (`experiments.oberth`): two probes fall round a planet on one path and fire the same push, one at the
 * closest point, one later, from the browser port (`simulate/oberth.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function OberthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.oberth as OberthRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="oberth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oberth.at.fall")}</p>
          <p>{t("experiments.oberth.at.you")}</p>
        </>
      }
      whatHappens={<OberthModel />}
      computed={<OberthComputed />}
      sweetSpot={<OberthTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OberthPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The two probes on their way, over and over, for the overview. */
export function OberthPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oberth as OberthRequest | undefined;
  return start ? <OberthPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The planet, how long the later probe waits, and how strong the push of both is. */
function OberthControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oberth.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("planet")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.planet}
        onChange={(v: string) => onSetup({ planet: v as Planet })}
        options={(["earth", "jupiter"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <SliderField
        label={p("wait")}
        unit="min"
        value={setup.wait_min}
        min={0}
        max={MOST_WAIT_MIN}
        step={WAIT_STEP}
        digits={0}
        marks={[60, 120, 180]}
        hint={p("wait_hint")}
        onChange={(v) => onSetup({ wait_min: clamp(Math.round(v), 0, MOST_WAIT_MIN) })}
      />
      <SliderField
        label={p("push")}
        unit="km/s"
        value={setup.push_km_s}
        min={PUSHES_KM_S[0]}
        max={PUSHES_KM_S[1]}
        step={0.1}
        digits={1}
        marks={[2.7, 5]}
        hint={p("push_hint")}
        onChange={(v) => onSetup({ push_km_s: clamp(Math.round(v * 10) / 10, ...PUSHES_KM_S) })}
      />
    </>
  );
}

/** Which probe is which, and how fast each is at the moment shown. */
function Speeds({ setup, moment }: { setup: Setup; moment: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const probes = [
    { key: "deep", colour: hue(DEEP_HUE), speed: speedOf(at({ ...setup, wait_min: 0 }, moment)) },
    { key: "late", colour: hue(LATE_HUE), speed: speedOf(at(setup, moment)) },
  ];
  return (
    <ul className="mx-auto w-full max-w-md space-y-1 text-sm">
      {probes.map(({ key, colour, speed }) => (
        <li key={key} className="flex items-center gap-2">
          <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: colour }} />
          <span className="min-w-0 flex-1">{t(`experiments.oberth.play.now_${key}`)}</span>
          <span className="shrink-0 tabular-nums">{`${formatNumber(speed, 1, locale)}\u00a0km/s`}</span>
        </li>
      ))}
    </ul>
  );
}

/** How the two compare far away, in words, and the flight in numbers. */
function OberthReadout({ setup, shown }: { setup: Setup; shown: OberthFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.oberth.play.${key}`, o);
  const two = (v: number) => formatNumber(v, 2, locale);
  const tile = (key: string, value: number, unit: string, digits: number, note?: string) => ({
    key,
    label: p(`tile_${key}`),
    value,
    digits,
    unit,
    note,
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(setup.wait_min === 0 ? "status.together" : "status.late", {
          minutes: formatNumber(setup.wait_min, 0, locale),
          deep: two(shown.deep.far_km_s),
          late: two(shown.late.far_km_s),
          push: formatNumber(setup.push_km_s, 1, locale),
          times: formatNumber(shown.deep.times, 1, locale),
        })}
      </p>
      <Figures
        tiles={[
          tile("deep", shown.deep.far_km_s, "km/s", 2),
          tile("late", shown.late.far_km_s, "km/s", 2),
          tile("burn_speed", shown.late.speed_km_s, "km/s", 1),
          tile("burn_radii", shown.burn_radii, p("radii"), 1),
          tile("ahead", shown.ahead_radii, p("radii"), 1),
          tile("fuel", shown.fuel_kg, "kg", 2, p("fuel_note")),
        ]}
      />
    </>
  );
}

function OberthPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** How long the flight has been shown, s; `null` stands for its end, the whole flight drawn. */
  const [played, setPlayed] = useState<number | null>(() => (preview || startsRunning() ? 0 : null));
  const shown = useMemo(() => figures(setup), [setup]);
  const [from, to] = spanS(setup);
  const moment = played === null ? to : Math.min(to, from + ((to - from) * played) / SHOW_S);

  useFrameLoop(running && played !== null, (dt) => {
    const next = (played ?? 0) + Math.min(dt, MOST_FRAME_S);
    if (preview) setPlayed(next >= SHOW_S + HOLD_S ? 0 : next);
    else setPlayed(next >= SHOW_S ? null : next);
  });

  /** Another planet, wait or push: the whole flight at once, so that a slider shows what it does. */
  const change = (part: Partial<Setup>) => {
    setPlayed(null);
    onSetup?.({ ...setup, ...part });
  };
  const fly = () => {
    setPlayed(0);
    setRunning(true);
  };

  useCheckSetting("oberth", (setting) => {
    if (preview || !onSetup) return false;
    setPlayed(null);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <FlightView setup={setup} t={moment} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.oberth.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={fly}>
            {p("fly")}
          </Button>
          <RunPauseButton
            running={running && played !== null}
            disabled={played === null}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <Speeds setup={setup} moment={moment} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WaitChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oberth.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OberthControls setup={setup} onSetup={change} />
          <OberthReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
