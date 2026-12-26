import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DistantthunderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/distantthunder";
import { DistantthunderComputed, DistantthunderModel, DistantthunderTrick } from "./distantthunder-sections";
import { BandChart, LanesView, kmText } from "./distantthunder-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRoadNoise } from "./noisewall-sound";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BANDS_HZ,
  CELSIUS,
  DISTANCE_M,
  HUMIDITY,
  figures,
  type DistantthunderFigures,
  type Way,
} from "./simulate/distantthunder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The distances with a button of their own, m: beside the flash, far off, and where thunder is hardly heard any more. */
const PLACES_M = [100, 5000, 20_000] as const;
/** Eight octaves of 0 dB each together, dB: the noise as it leaves the flash. */
const WHOLE_DB = 10 * Math.log10(BANDS_HZ.length);

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Far thunder only rumbles (`experiments.distantthunder`): eight tones on their way from a flash to an ear, each losing
 * its own share to the air, from the browser port (`simulate/distantthunder.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DistantthunderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.distantthunder as DistantthunderRequest | undefined;
  const [chosen, setChosen] = useState<Way | null>(null);
  const way = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="distantthunder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.distantthunder.at.thunder")}</p>
          <p>{t("experiments.distantthunder.at.page")}</p>
        </>
      }
      whatHappens={<DistantthunderModel />}
      computed={<DistantthunderComputed />}
      sweetSpot={<DistantthunderTrick way={way} />}
    >
      {defaults.isPending || !way ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DistantthunderPlay way={way} onWay={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The eight tones on their way, for the overview. */
export function DistantthunderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.distantthunder as DistantthunderRequest | undefined;
  return start ? <DistantthunderPlay way={start} preview paused={paused} /> : <PreviewPending />;
}

/** When the thunder comes, and up to which pitch it still has a tenth of its pressure. */
function useStatus(shown: DistantthunderFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const delay = formatNumber(shown.delay_s, 1, locale);
  if (shown.tenth_hz === null) return t("experiments.distantthunder.play.status.all", { delay });
  return t("experiments.distantthunder.play.status.cut", {
    delay,
    hz: formatNumber(10 * Math.round(shown.tenth_hz / 10), 0, locale),
    bass: formatNumber(100 * shown.left[0], 0, locale),
  });
}

function DistantthunderSliders({ way, onChange }: { way: Way; onChange: (next: Partial<Way>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.distantthunder.play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="km"
        value={way.distance_m / 1000}
        min={DISTANCE_M[0] / 1000}
        max={DISTANCE_M[1] / 1000}
        step={0.1}
        digits={1}
        log
        hint={p("distance_hint")}
        onChange={(v) => onChange({ distance_m: clamp(1000 * v, DISTANCE_M) })}
      />
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={way.celsius}
        min={CELSIUS[0]}
        max={CELSIUS[1]}
        step={1}
        digits={0}
        hint={p("celsius_hint")}
        onChange={(v) => onChange({ celsius: clamp(v, CELSIUS) })}
      />
      <SliderField
        label={p("humidity")}
        unit="%"
        value={way.humidity}
        min={HUMIDITY[0]}
        max={HUMIDITY[1]}
        step={1}
        digits={0}
        hint={p("humidity_hint")}
        onChange={(v) => onChange({ humidity: clamp(v, HUMIDITY) })}
      />
    </>
  );
}

function DistantthunderTiles({ shown }: { shown: DistantthunderFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.distantthunder.play.${key}`);
  const reach = (hz: number, digits: number) => ({
    key: `reach_${hz}`,
    label: p(`reach_${hz}`),
    value: shown.reach_km[BANDS_HZ.indexOf(hz)],
    digits,
    unit: "km",
  });
  return (
    <Figures
      tiles={[
        { key: "delay", label: p("delay"), value: shown.delay_s, digits: 1, unit: "s" },
        { key: "spread", label: p("spread"), value: shown.spread_db, digits: 1, unit: "dB" },
        reach(125, 0),
        reach(1000, 1),
        reach(8000, 2),
      ]}
    />
  );
}

/** The switch for the noise that has lost what the air takes. */
function DistantthunderSound({ shown }: { shown: DistantthunderFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const levels = useMemo(() => shown.lost_db.map((db) => -db), [shown]);
  const { available } = useRoadNoise(on, levels, WHOLE_DB);
  return (
    <SoundSwitch
      checked={on}
      onChange={setOn}
      available={available}
      hint={t("experiments.distantthunder.play.sound_hint")}
    />
  );
}

function DistantthunderPlay({
  way,
  onWay,
  preview = false,
  paused = false,
}: { way: Way; onWay?: (next: Way) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(way), [way]);
  const status = useStatus(shown);
  const change = (next: Partial<Way>) => onWay?.({ ...way, ...next });

  useFrameLoop(running, (dt) => setSeconds((now) => now + dt));

  // A check case's "Set it up": the distance and the air.
  useCheckSetting("distantthunder", (setting) => {
    if (preview || !onWay) return false;
    change({
      distance_m: settingNumber(setting, "distance_m", way.distance_m),
      celsius: settingNumber(setting, "celsius", way.celsius),
      humidity: settingNumber(setting, "humidity", way.humidity),
    });
    return true;
  });

  const scene = <LanesView way={way} shown={shown} seconds={seconds} />;
  if (preview || !onWay) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.distantthunder.play.${key}`, values);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={seconds > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PLACES_M.map((metres) => (
            <Button key={metres} variant="secondary" size="sm" onClick={() => change({ distance_m: metres })}>
              {p("place", { distance: kmText(metres, locale, 0) })}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BandChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.distantthunder.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DistantthunderSliders way={way} onChange={change} />
          <DistantthunderTiles shown={shown} />
          <DistantthunderSound shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
