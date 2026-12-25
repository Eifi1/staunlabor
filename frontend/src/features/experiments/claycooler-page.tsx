import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ClaycoolerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/claycooler";
import { ClaycoolerComputed, ClaycoolerModel, ClaycoolerTrick } from "./claycooler-sections";
import { PotView, TimeChart } from "./claycooler-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_C,
  figures,
  HOURS,
  HUMIDITY_PCT,
  phase,
  track,
  WATER_L,
  WIND_M_S,
  type ClaycoolerFigures,
  type Sample,
  type Setup,
  type Track,
} from "./simulate/claycooler";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Damp heat, as in a rainy season: the same pot hardly cools. */
const DAMP = { air_c: 30, humidity_pct: 85 } as const;
/** A warm day in between. */
const MILD = { air_c: 30, humidity_pct: 40 } as const;
/** Hours of the film a second. */
const HOURS_A_SECOND = 2;
/** The preview opens on an hour with the food cold and the sand still wet, and starts over once the film is out. */
const PREVIEW_FROM_H = 10;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

const setupOf = ({ air_c, humidity_pct, wind_m_s, water_l }: ClaycoolerRequest): Setup => ({
  air_c,
  humidity_pct,
  wind_m_s,
  water_l,
});

/** The air and the water a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { air_c: n("air_c"), humidity_pct: n("humidity_pct"), wind_m_s: n("wind_m_s"), water_l: n("water_l") };
}

/** The film at `hour`, between its two nearest samples. */
function momentAt(samples: Sample[], hour: number): Sample {
  const place = (hour / HOURS) * (samples.length - 1);
  const i = Math.min(samples.length - 2, Math.floor(place));
  const [a, b] = [samples[i], samples[i + 1]];
  const mix = (from: number, to: number) => from + (place - i) * (to - from);
  return {
    t_h: hour,
    pot_c: mix(a.pot_c, b.pot_c),
    food_c: mix(a.food_c, b.food_c),
    water_l: mix(a.water_l, b.water_l),
  };
}

/**
 * Cooling without power (`experiments.claycooler`): two clay pots with wet sand between them, which the evaporating water
 * keeps cool until it is gone, from the browser port (`simulate/claycooler.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function ClaycoolerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.claycooler as ClaycoolerRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="claycooler"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.claycooler.at.pots")}</p>
          <p>{t("experiments.claycooler.at.play")}</p>
        </>
      }
      whatHappens={<ClaycoolerModel />}
      computed={<ClaycoolerComputed />}
      sweetSpot={<ClaycoolerTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ClaycoolerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pot in the desert, its water going down, for the overview. */
export function ClaycoolerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.claycooler as ClaycoolerRequest | undefined;
  return sent ? <ClaycoolerPlay start={setupOf(sent)} preview paused={paused} /> : <PreviewPending />;
}

/** The hour of the film, then the air, the wind and the water. */
function ClaycoolerSliders({
  setup,
  hour,
  onSetup,
  onHour,
}: {
  setup: Setup;
  hour: number;
  onSetup: (next: Setup) => void;
  onHour: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.claycooler.play.${key}`);
  const sliders = [
    { key: "air", of: "air_c", unit: "°C", ends: AIR_C, step: 0.5, digits: 1 },
    { key: "humidity", of: "humidity_pct", unit: "%", ends: HUMIDITY_PCT, step: 1, digits: 0 },
    { key: "wind", of: "wind_m_s", unit: "m/s", ends: WIND_M_S, step: 0.1, digits: 1 },
    { key: "water", of: "water_l", unit: "L", ends: WATER_L, step: 0.1, digits: 1 },
  ] as const;
  return (
    <>
      <SliderField
        label={p("hour")}
        unit="h"
        value={hour}
        min={0}
        max={HOURS}
        step={0.5}
        digits={1}
        hint={p("hour_hint")}
        onChange={(v) => onHour(clamp(v, [0, HOURS]))}
      />
      {sliders.map(({ key, of, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[of]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onSetup({ ...setup, [of]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

/** What this hour is like in words, and the figures of the wet pot, whatever the hour. */
function ClaycoolerReadout({
  setup,
  shown,
  film,
  now,
}: {
  setup: Setup;
  shown: ClaycoolerFigures;
  film: Track;
  now: Sample;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.claycooler.play.${key}`, o);
  const n = (v: number) => formatNumber(v, 1, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${phase(shown, now)}`, {
          food: n(now.food_c),
          pot: n(shown.pot_c),
          less: n(setup.air_c - now.food_c),
          drop: n(shown.drop_k),
          dry: film.dry_h === null ? "" : n(film.dry_h),
        })}
      </p>
      <Figures
        tiles={[
          { key: "pot", label: p("pot_tile"), value: shown.pot_c, digits: 1, unit: "°C" },
          { key: "drop", label: p("drop_tile"), value: shown.drop_k, digits: 1, unit: "°C" },
          { key: "wet", label: p("wet_tile"), value: shown.wet_c, digits: 1, unit: "°C" },
          { key: "litres", label: p("litres_tile"), value: shown.litres_a_day, digits: 1, unit: "L" },
          {
            key: "dry",
            label: p("dry_tile"),
            value: film.dry_h,
            digits: 1,
            unit: "h",
            note: film.dry_h === null ? p("lasts") : undefined,
          },
          { key: "coldest", label: p("coldest_tile"), value: film.coldest_c, digits: 1, unit: "°C" },
          { key: "from_air", label: p("from_air_tile"), value: shown.air_w, digits: 0, unit: "W" },
          { key: "from_walls", label: p("from_walls_tile"), value: shown.walls_w, digits: 0, unit: "W" },
        ]}
      />
    </>
  );
}

/** Three airs to compare: the desert the page opens with, damp heat and a mild day. */
function ClaycoolerChoices({ start, onAir }: { start: Setup; onAir: (air: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const airs = [
    { key: "desert", air: { air_c: start.air_c, humidity_pct: start.humidity_pct } },
    { key: "damp", air: DAMP },
    { key: "mild", air: MILD },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {airs.map(({ key, air }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onAir(air)}>
          {t(`experiments.claycooler.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function ClaycoolerPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const [hour, setHour] = useState(preview ? PREVIEW_FROM_H : 0);
  const { running, setRunning } = useRunning({ preview, paused });
  const shown = useMemo(() => figures(setup), [setup]);
  const film = useMemo(() => track(setup), [setup]);
  const over = hour >= HOURS;
  const now = momentAt(film.samples, hour);

  useFrameLoop(running && (preview || !over), (dt) =>
    setHour((h) => (preview && h >= HOURS ? 0 : Math.min(HOURS, h + dt * HOURS_A_SECOND))),
  );

  // A check case's "Set it up": its air and water, the pot air-warm again.
  useCheckSetting("claycooler", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setHour(0);
    return true;
  });

  const scene = <PotView setup={setup} shown={shown} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.claycooler.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setHour(0);
              setRunning(on);
            }}
            started={hour > 0 && !over}
          />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ClaycoolerChoices start={start} onAir={(air) => setSetup({ ...setup, ...air })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimeChart setup={setup} shown={shown} samples={film.samples} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.claycooler.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ClaycoolerSliders
            setup={setup}
            hour={hour}
            onSetup={setSetup}
            onHour={(next) => {
              setRunning(false);
              setHour(next);
            }}
          />
          <ClaycoolerReadout setup={setup} shown={shown} film={film} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
