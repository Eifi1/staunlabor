import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CometRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CometComputed, CometModel, CometTrick } from "./comet-sections";
import { FlightChart, TailsView } from "./comet-views";
import { CHECKS } from "./checks/comet";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AU_KM,
  COMETS,
  DAYS,
  figures,
  GRAIN_UM,
  WIND_KM_S,
  type CometFigures,
  type CometName,
  type Setup,
} from "./simulate/comet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days of the comet's flight in a second on the screen, and the day the preview starts on. */
const DAYS_A_SECOND = 10;
const PREVIEW_DAY = 20;
/** A tail nearer the way ahead than this, degrees, flies ahead; as near the way back, behind; between them, aside. */
const AHEAD_DEG = 80;

const COMET_NAMES = Object.keys(COMETS) as CometName[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The tail that flies ahead (`experiments.comet`): a comet swings round the sun, its dust under a sun
 * the light has weakened, its gas in the solar wind, from the browser port (`simulate/comet.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CometPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.comet as CometRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="comet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.comet.at.sky")}</p>
          <p>{t("experiments.comet.at.page")}</p>
        </>
      }
      whatHappens={<CometModel />}
      computed={<CometComputed />}
      sweetSpot={<CometTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CometPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The comet swinging round, again and again, for the overview. */
export function CometPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.comet as CometRequest | undefined;
  return start ? <CometPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the ion tail points as the comet flies, and how far both hang back. */
function useStatus(shown: CometFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const angle = shown.ion_flight_deg;
  const key = angle < AHEAD_DEG ? "ahead" : angle > 180 - AHEAD_DEG ? "behind" : "aside";
  return t(`experiments.comet.play.status.${key}`, {
    angle: n(angle, 0),
    ion: n(shown.ion_lag_deg, 1),
    dust: n(shown.dust_lag_deg, 0),
  });
}

function CometSliders({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.comet.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("day")}
          unit=""
          value={setup.day}
          min={DAYS[0]}
          max={DAYS[1]}
          step={0.1}
          digits={1}
          marks={[0]}
          hint={p("day_hint")}
          onChange={(v) => {
            onHold();
            onChange({ day: clamp(v, DAYS) });
          }}
        />
      </div>
      <SliderField
        label={p("grain")}
        unit="µm"
        value={setup.grain_um}
        min={GRAIN_UM[0]}
        max={GRAIN_UM[1]}
        step={0.1}
        digits={1}
        log
        marks={[10]}
        hint={p("grain_hint")}
        onChange={(v) => onChange({ grain_um: clamp(v, GRAIN_UM) })}
      />
      <SliderField
        label={p("wind")}
        unit="km/s"
        value={setup.wind_km_s}
        min={WIND_KM_S[0]}
        max={WIND_KM_S[1]}
        step={0.1}
        digits={1}
        marks={[250, 750]}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_km_s: clamp(v, WIND_KM_S) })}
      />
    </>
  );
}

function CometTiles({ shown }: { shown: CometFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.comet.play.${key}`);
  const long = (shown.dust_au * AU_KM) / 1e6;
  return (
    <Figures
      tiles={[
        { key: "distance", label: p("distance"), value: shown.r_au, digits: 2, unit: "au" },
        { key: "speed", label: p("speed"), value: shown.speed_km_s, digits: 1, unit: "km/s" },
        { key: "light", label: p("light"), value: 100 * shown.beta, digits: 1, unit: "%" },
        { key: "ion_lag", label: p("ion_lag"), value: shown.ion_lag_deg, digits: 1, unit: "°" },
        { key: "dust_lag", label: p("dust_lag"), value: shown.dust_lag_deg, digits: 0, unit: "°" },
        { key: "long", label: p("long"), value: long, digits: long < 10 ? 1 : 0, unit: p("million_km") },
      ]}
    />
  );
}

function CometPlay({ start, preview = false, paused = false }: { start: CometRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(() => ({
    ...start,
    day: preview ? PREVIEW_DAY : startsRunning() ? DAYS[0] : start.day,
  }));
  const shown = figures(setup);
  const status = useStatus(shown);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  useFrameLoop(running, (dt) =>
    setSetup((was) => ({
      ...was,
      day: was.day >= DAYS[1] ? DAYS[0] : Math.min(DAYS[1], was.day + dt * DAYS_A_SECOND),
    })),
  );

  // A check case's "Set it up": its comet, its day, its grains and its wind, standing still.
  useCheckSetting("comet", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup((was) => ({
      comet: COMET_NAMES.find((name) => name === setting.comet) ?? was.comet,
      day: settingNumber(setting, "day", was.day),
      grain_um: settingNumber(setting, "grain_um", was.grain_um),
      wind_km_s: settingNumber(setting, "wind_km_s", was.wind_km_s),
    }));
    return true;
  });

  const scene = <TailsView setup={setup} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.comet.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => change({ day: DAYS[0] })} onRunningChange={setRunning} />
          {COMET_NAMES.map((name) => (
            <Button
              key={name}
              variant={setup.comet === name ? "default" : "secondary"}
              size="sm"
              aria-pressed={setup.comet === name}
              onClick={() => change({ comet: name })}
            >
              {p(name)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FlightChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.comet.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CometSliders setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <CometTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
