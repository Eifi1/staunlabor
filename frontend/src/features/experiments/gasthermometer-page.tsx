import { useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GasthermometerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gasthermometer";
import { ExhibitFrame } from "./exhibit-frame";
import { GasthermometerComputed, GasthermometerModel, GasthermometerTrick } from "./gasthermometer-sections";
import { FlaskView, LinesChart, ZeroChart } from "./gasthermometer-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOILS_C,
  ERROR_MBAR,
  FILL_BAR,
  fillOf,
  flasks,
  GASES,
  HOT_C,
  LOOK_C,
  moment,
  refilled,
  SEEDS,
  type Flask,
  type Gas,
  type Moment,
  type Setup,
} from "./simulate/gasthermometer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the film takes from the boiling water down to the end of the scale, s. */
const COOL_S = 11;
/** The preview stays this long at the bottom before it begins again, s. */
const HOLD_S = 2;
/** Where a still picture stands, °C. */
const STILL_C = -100;
/** The drawing's units a second for a real metre a second: nitrogen at 0 °C goes about 45. */
const PACE = 0.09;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** What the film stands at: the temperature, how far the molecules have come, whether the flask is still being cooled, and
 *  how long it has been at the bottom. */
interface Film {
  lookC: number;
  way: number;
  cooling: boolean;
  held: number;
}

const START: Film = { lookC: LOOK_C[1], way: 0, cooling: true, held: 0 };
const startFilm = (preview: boolean): Film => (preview || startsRunning() ? START : { ...START, lookC: STILL_C });

/** The film a frame later; a preview begins again when it has stood at the bottom. */
function onward(film: Film, dt: number, setup: Setup, again: boolean): Film {
  const lookC = film.cooling ? Math.max(LOOK_C[0], film.lookC - (dt * (LOOK_C[1] - LOOK_C[0])) / COOL_S) : film.lookC;
  const held = film.cooling && lookC === LOOK_C[0] ? film.held + dt : 0;
  if (again && held > HOLD_S) return START;
  const way = film.way + dt * PACE * moment(setup, lookC).speed_m_s;
  // On the page the cooling is over at the bottom; the preview goes on counting how long it stands there.
  return { lookC, way, held, cooling: film.cooling && (again || lookC > LOOK_C[0]) };
}

/**
 * How one knows how cold it can get (`experiments.gasthermometer`): three flasks of gas, the pressure read in them between ice
 * and boiling water, and the lines through the readings drawn on to where no pressure is left, from the browser port
 * (`simulate/gasthermometer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GasthermometerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.gasthermometer as GasthermometerRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="gasthermometer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gasthermometer.at.flasks")}</p>
          <p>{t("experiments.gasthermometer.at.lines")}</p>
          <p>{t("experiments.gasthermometer.at.you")}</p>
        </>
      }
      whatHappens={<GasthermometerModel />}
      computed={<GasthermometerComputed />}
      sweetSpot={<GasthermometerTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GasthermometerPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The flask as it cools, for the overview. */
export function GasthermometerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gasthermometer as GasthermometerRequest | undefined;
  return start ? <GasthermometerPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The flask looked at, its temperature and filling, the warmest bath and the reading's error. */
function GasthermometerControls({
  setup,
  lookC,
  onSetup,
  onLook,
}: {
  setup: Setup;
  lookC: number;
  onSetup: (next: Partial<Setup>) => void;
  onLook: (lookC: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gasthermometer.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("gas")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.gas}
        onChange={(gas: Gas) => onSetup({ gas })}
        options={GASES.map((value) => ({ value, label: p(`gases.${value}`) }))}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={() => onLook(lookC)}>
        <SliderField
          label={p("look")}
          unit="°C"
          value={lookC}
          min={LOOK_C[0]}
          max={LOOK_C[1]}
          step={1}
          digits={0}
          marks={[-200, -100, 0]}
          hint={p("look_hint")}
          onChange={(v) => onLook(clamp(v, LOOK_C))}
        />
      </div>
      <SliderField
        label={p("fill")}
        unit="bar"
        value={fillOf(setup, setup.gas)}
        min={FILL_BAR[0]}
        max={FILL_BAR[1]}
        step={0.1}
        digits={2}
        marks={[1]}
        hint={p("fill_hint")}
        onChange={(v) => onSetup(refilled(setup, clamp(v, FILL_BAR)))}
      />
      <SliderField
        label={p("hot")}
        unit="°C"
        value={setup.hot_c}
        min={HOT_C[0]}
        max={HOT_C[1]}
        step={1}
        digits={0}
        hint={p("hot_hint")}
        onChange={(v) => onSetup({ hot_c: clamp(v, HOT_C) })}
      />
      <SliderField
        label={p("error")}
        unit="mbar"
        value={setup.error_mbar}
        min={ERROR_MBAR[0]}
        max={ERROR_MBAR[1]}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("error_hint")}
        onChange={(v) => onSetup({ error_mbar: clamp(v, ERROR_MBAR) })}
      />
    </>
  );
}

/** What the flask does now and where its line points, in words and in numbers. */
function GasthermometerReadout({ gas, flask, now }: { gas: Gas; flask: Flask; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.gasthermometer.play.${key}`, o);
  const values: Record<string, string> = {
    boils: formatNumber(BOILS_C[gas], 0, locale),
    zero: formatNumber(flask.read_zero_c, 1, locale),
    spread: formatNumber(flask.spread_c, 1, locale),
  };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${now.outcome}`, values)} {p(flask.spread_c > 0 ? "zero_errors" : "zero_exact", values)}
      </p>
      <Figures
        tiles={[
          { key: "pressure", label: p("pressure"), value: now.pressure_bar, digits: 2, unit: "bar" },
          { key: "kelvin", label: p("kelvin"), value: now.kelvin, digits: now.kelvin < 10 ? 2 : 0, unit: "K" },
          { key: "speed", label: p("speed"), value: now.speed_m_s, digits: 0, unit: "m/s" },
          { key: "read_zero", label: p("read_zero"), value: flask.read_zero_c, digits: 1, unit: "°C" },
          { key: "spread", label: p("spread"), value: flask.spread_c, digits: 1, unit: "°C" },
          { key: "line_zero", label: p("line_zero"), value: flask.line_zero_c, digits: 1, unit: "°C" },
        ]}
      />
    </>
  );
}

function GasthermometerPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [film, setFilm] = useState(() => startFilm(preview));
  const shown = useMemo(() => flasks(setup), [setup]);
  const now = moment(setup, film.lookC);
  const full = useMemo(() => moment(setup, LOOK_C[1]).pressure_bar, [setup]);

  useFrameLoop(running, (dt) => setFilm((film_) => onward(film_, Math.min(dt, MOST_FRAME_S), setup, preview)));

  const lookAt = (lookC: number) => setFilm((film_) => ({ ...film_, lookC, cooling: false, held: 0 }));

  // A check case's "Set it up": its flasks, at its temperature.
  useCheckSetting("gasthermometer", (setting) => {
    if (preview || !onSetup) return false;
    onSetup({
      ...setup,
      gas: GASES.find((name) => name === setting.gas) ?? setup.gas,
      hydrogen_bar: settingNumber(setting, "hydrogen_bar", setup.hydrogen_bar),
      nitrogen_bar: settingNumber(setting, "nitrogen_bar", setup.nitrogen_bar),
      dioxide_bar: settingNumber(setting, "dioxide_bar", setup.dioxide_bar),
      hot_c: settingNumber(setting, "hot_c", setup.hot_c),
      error_mbar: settingNumber(setting, "error_mbar", setup.error_mbar),
    });
    lookAt(settingNumber(setting, "look_c", film.lookC));
    return true;
  });

  const flaskView = (
    <FlaskView setup={setup} lookC={film.lookC} now={now} full={full} way={film.way} pace={PACE * now.speed_m_s} />
  );
  if (preview || !onSetup) return flaskView;

  const p = (key: string) => t(`experiments.gasthermometer.play.${key}`);
  const flask = shown[GASES.indexOf(setup.gas)];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={film.way > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setFilm(START)} />
          <IconAction
            icon={Dices}
            label={p("again")}
            disabled={setup.error_mbar === 0}
            onClick={() => onSetup({ ...setup, seed: setup.seed >= SEEDS[1] ? SEEDS[0] : setup.seed + 1 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {flaskView}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LinesChart setup={setup} shown={shown} lookC={film.lookC} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gasthermometer.chart.lines_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ZeroChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gasthermometer.chart.zeros_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GasthermometerControls
            setup={setup}
            lookC={film.lookC}
            onSetup={(next) => onSetup({ ...setup, ...next })}
            onLook={lookAt}
          />
          <GasthermometerReadout gas={setup.gas} flask={flask} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
