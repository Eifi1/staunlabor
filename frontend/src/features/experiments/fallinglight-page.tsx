import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { FallinglightRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fallinglight";
import { ExhibitFrame } from "./exhibit-frame";
import { FallinglightComputed, FallinglightModel, FallinglightTrick } from "./fallinglight-sections";
import { CountChart, TowerView, reachOf, shortNumber, threeDigits } from "./fallinglight-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HEIGHT_M,
  RAYS_M,
  SPEED_UM_S,
  WAYS,
  figures,
  type FallinglightFigures,
  type Setup,
} from "./simulate/fallinglight";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the preview's drawing begins, s: the lower hand is a good part of a turn behind by then. */
const PREVIEW_FROM_S = 8;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Falling light (`experiments.fallinglight`): gamma rays between two iron nuclei at the top and the foot of a tower, the absorber's
 * movement that undoes the shift and the rays it takes to see it, from the browser port (`simulate/fallinglight.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FallinglightPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fallinglight as FallinglightRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fallinglight"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fallinglight.at.tower")}</p>
          <p>{t("experiments.fallinglight.at.page")}</p>
        </>
      }
      whatHappens={<FallinglightModel />}
      computed={<FallinglightComputed />}
      sweetSpot={<FallinglightTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FallinglightPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The light falling between the two hands, for the overview. */
export function FallinglightPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fallinglight as FallinglightRequest | undefined;
  return start ? <FallinglightPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the light fits the nucleus, and whether the counters can tell. */
function useStatus(shown: FallinglightFigures, light: Setup["light"]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = shown.state === "matched" ? `matched_${light}` : shown.state;
  const values: Record<string, string> = {
    net: shortNumber(1e15 * Math.abs(shown.net), locale),
    more: shortNumber(Math.abs(shown.more_ppm), locale),
    chance: shortNumber(shown.chance_ppm, locale),
  };
  return t(`experiments.fallinglight.play.status.${key}`, values);
}

/** The speed's slider: its track grows with the speed that undoes the shift, as the chart's axis does. */
function SpeedSlider({ now, reach, onChange }: { now: Setup; reach: number; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fallinglight.play.${key}`);
  // A hundredth of the track or finer, a power of ten, so that the number beside it shows every step.
  const digits = Math.max(0, -Math.floor(Math.log10(reach / 100) + 1e-9));
  return (
    <SliderField
      label={p("speed")}
      unit="µm/s"
      value={now.speed_um_s}
      min={-reach}
      max={reach}
      step={10 ** -digits}
      digits={digits}
      marks={[0]}
      hint={p("speed_hint")}
      onChange={(v) => onChange({ ...now, speed_um_s: clamp(v, [-reach, reach]) })}
    />
  );
}

function FallinglightSliders({ now, reach, onChange }: { now: Setup; reach: number; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fallinglight.play.${key}`);
  /** Another height: the speed stays, as far as the new track goes. */
  const setHeight = (height_m: number) => {
    const next = { ...now, height_m: clamp(height_m, HEIGHT_M) };
    const far = reachOf(figures(next).undo_um_s);
    onChange({ ...next, speed_um_s: clamp(now.speed_um_s, [-far, far]) });
  };
  return (
    <>
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={now.light}
        onChange={(v: string) => onChange({ ...now, light: WAYS.find((w) => w === v) ?? now.light })}
        options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={now.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.1}
        digits={now.height_m < 1 ? 2 : 1}
        log
        marks={[0.33, 22.5, 450]}
        hint={p("height_hint")}
        onChange={setHeight}
      />
      <SpeedSlider now={now} reach={reach} onChange={onChange} />
      <SliderField
        label={p("rays")}
        unit={p("million")}
        value={now.rays_m}
        min={RAYS_M[0]}
        max={RAYS_M[1]}
        step={1}
        digits={0}
        log
        marks={[100, 10_000]}
        hint={p("rays_hint")}
        onChange={(v) => onChange({ ...now, rays_m: clamp(v, RAYS_M) })}
      />
    </>
  );
}

function FallinglightTiles({ shown }: { shown: FallinglightFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fallinglight.play.${key}`);
  const tile = (key: string, value: number, unit: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: threeDigits(value),
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("shift", 1e15 * shown.shift, "× 10⁻¹⁵"),
        tile("undo", shown.undo_um_s, "µm/s"),
        tile("ahead", shown.ahead_ns_a, "ns"),
        tile("gain", 1e12 * shown.gain_ev, "× 10⁻¹² eV"),
      ]}
    />
  );
}

/** A case's setting taken over. */
function setupOf(setting: CheckSetting, now: Setup): Setup {
  return {
    light: WAYS.find((w) => w === setting.light) ?? now.light,
    height_m: settingNumber(setting, "height_m", now.height_m),
    speed_um_s: settingNumber(setting, "speed_um_s", now.speed_um_s),
    rays_m: settingNumber(setting, "rays_m", now.rays_m),
  };
}

function FallinglightPlay({ start, preview = false, paused = false }: { start: FallinglightRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  const [clock, setClock] = useState(preview ? PREVIEW_FROM_S : 0);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown, setup.light);

  useFrameLoop(running, (dt) => setClock(clock + dt));

  // A check case's "Set it up".
  useCheckSetting("fallinglight", (setting) => {
    if (preview) return false;
    setSetup(setupOf(setting, setup));
    return true;
  });

  const tower = <TowerView setup={setup} shown={shown} clock={clock} />;
  if (preview) return tower;

  const p = (key: string) => t(`experiments.fallinglight.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setSetup({ ...start });
              setClock(0);
            }}
            onRunningChange={setRunning}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSetup({ ...setup, speed_um_s: clamp(shown.undo_um_s, SPEED_UM_S) })}
          >
            {p("undo")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {tower}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CountChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fallinglight.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FallinglightSliders now={setup} reach={reachOf(shown.undo_um_s)} onChange={setSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FallinglightTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
