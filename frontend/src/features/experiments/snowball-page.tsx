import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SnowballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/snowball";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, figures, GAS_W_M2, SUN_PCT, type SnowballFigures, type World } from "./simulate/snowball";
import { SnowballComputed, SnowballModel, SnowballTrick } from "./snowball-sections";
import { GlobeView, LoopChart } from "./snowball-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many years a second of the film is; how long the preview shows the frozen Earth, in the film's years. */
const YEARS_A_SECOND = 4000;
const PREVIEW_REST_Y = 8000;
/** The longest frame that counts, in seconds: a tab left in the background does not jump by thousands of years. */
const FRAME_S = 0.1;
/** The Sun of the snowball glaciations, in percent of today's. */
const YOUNG_SUN_PCT = 94;
/** From here the page looks for the resting place of today's ice, degrees. */
const FROM_DEG = 70;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The edge at a latitude, as the sine the model reckons in; the pole is the pole however the sine is rounded. */
const lineAt = (degrees: number) => (degrees >= 90 ? 1 : Math.sin((Math.max(0, degrees) * Math.PI) / 180));

/** Where the ice rests as the page opens. */
const capOf = (world: World) => figures(world, lineAt(FROM_DEG)).rest_line;

/**
 * The Earth as a snowball (`experiments.snowball`): the reader dims the Sun or thickens the greenhouse, and the ice's edge runs to
 * where it holds, from the browser port (`simulate/snowball.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function SnowballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.snowball as SnowballRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="snowball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.snowball.at.globe")}</p>
          <p>{t("experiments.snowball.at.you")}</p>
        </>
      }
      whatHappens={<SnowballModel />}
      computed={<SnowballComputed />}
      sweetSpot={<SnowballTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SnowballPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ice running down to the equator under a Sun at 94 percent, again and again, for the overview. */
export function SnowballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.snowball as SnowballRequest | undefined;
  return start ? <SnowballPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the ice holds where it is, and if not, where it goes. */
function useStatus(shown: SnowballFigures, line: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.snowball.play.status.${key}`, values);
  const n = (value: number) => formatNumber(value, 1, locale);
  const end = shown.rest_line;
  const mean = n(shown.mean_c);
  if (line === end && end === 0) return s("frozen", { mean, thaw: n(shown.thaw_pct) });
  if (line === end && end === 1) return s("bare", { mean });
  const lat = n(shown.latitude_deg);
  const goal = n((Math.asin(end) * 180) / Math.PI);
  // Short of its rest by less than the page can tell, the ice rests: "from 71.6° to 71.6°" says nothing.
  if (line === end || (lat === goal && end > 0 && end < 1)) return s("rests", { lat, mean });
  if (end < line) return s(end === 0 ? "grows_all" : "grows_to", { lat, goal });
  return s(end === 1 ? "melts_all" : "melts_to", { lat, goal });
}

function SnowballSliders({ world, onWorld }: { world: World; onWorld: (next: World) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.snowball.play.${key}`);
  return (
    <>
      <SliderField
        label={p("sun")}
        unit="%"
        value={world.sun_pct}
        min={SUN_PCT[0]}
        max={SUN_PCT[1]}
        step={0.1}
        digits={1}
        marks={[YOUNG_SUN_PCT, 100]}
        hint={p("sun_hint")}
        onChange={(v) => onWorld({ ...world, sun_pct: clamp(v, SUN_PCT) })}
      />
      <SliderField
        label={p("gas")}
        unit="W/m²"
        value={world.gas_w_m2}
        min={GAS_W_M2[0]}
        max={GAS_W_M2[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("gas_hint")}
        onChange={(v) => onWorld({ ...world, gas_w_m2: clamp(v, GAS_W_M2) })}
      />
    </>
  );
}

function SnowballTiles({ shown, years }: { shown: SnowballFigures; years: number | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.snowball.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "mean", label: p("mean_tile"), value: shown.mean_c, digits: 1, unit: "°C" },
        { key: "equator", label: p("equator_tile"), value: shown.equator_c, digits: 1, unit: "°C" },
        { key: "pole", label: p("pole_tile"), value: shown.pole_c, digits: 1, unit: "°C" },
        { key: "ice", label: p("ice_tile"), value: 100 * shown.ice, digits: 0, unit: "%" },
        { key: "back", label: p("back_tile"), value: 100 * shown.thrown_back, digits: 0, unit: "%" },
        { key: "freeze", label: p("freeze_tile"), value: shown.freeze_pct, digits: 1, unit: "%", note: p("sun_note") },
        { key: "thaw", label: p("thaw_tile"), value: shown.thaw_pct, digits: 1, unit: "%", note: p("sun_note") },
        {
          key: "years",
          label: p("years_tile"),
          value: years === null ? null : years / 1000,
          digits: 1,
          unit: p("years_unit"),
          note: p("years_note"),
        },
      ]}
    />
  );
}

/** The world the reader set, where the ice stands in it, and the years since the last change (none when the reader skipped them). */
interface Now {
  world: World;
  line: number;
  years: number | null;
}

function SnowballPlay({ start, preview = false, paused = false }: { start: SnowballRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Now>(() => ({
    world: preview ? { ...start, sun_pct: YOUNG_SUN_PCT } : start,
    line: capOf(start),
    years: 0,
  }));
  const { world, line } = now;
  const shown = useMemo(() => figures(world, line), [world, line]);
  const status = useStatus(shown, line);
  const rests = line === shown.rest_line;
  const frozen = rests && line === 0;

  useFrameLoop(running, (dt) => {
    const step = Math.min(dt, FRAME_S) * YEARS_A_SECOND;
    const years = (now.years ?? 0) + step;
    if (!rests) {
      const next = advance(world, line, step);
      // The preview counts its rest from the moment the Earth is frozen.
      setNow({ world, line: next, years: preview && next === shown.rest_line ? 0 : years });
    } else if (!preview) setRunning(false);
    else if (years < PREVIEW_REST_Y) setNow({ ...now, years });
    else setNow({ world, line: capOf(start), years: 0 });
  });

  /** Another Sun or greenhouse: the ice sets out at once, or for a reader who asked for reduced motion it is there at once. */
  const change = (next: World) => {
    if (startsRunning()) {
      setNow({ world: next, line, years: 0 });
      setRunning(true);
    } else {
      setNow({ world: next, line: figures(next, line).rest_line, years: null });
    }
  };
  /** An edge or a whole world set down: it stands still until the reader lets it go. */
  const setDown = (next: World, at: number) => {
    setRunning(false);
    setNow({ world: next, line: at, years: 0 });
  };

  useCheckSetting("snowball", (setting) => {
    if (preview) return false;
    const next = {
      sun_pct: settingNumber(setting, "sun_pct", world.sun_pct),
      gas_w_m2: settingNumber(setting, "gas_w_m2", world.gas_w_m2),
    };
    setDown(next, lineAt(settingNumber(setting, "latitude_deg", shown.latitude_deg)));
    return true;
  });

  const globe = <GlobeView world={world} line={line} shown={shown} />;
  if (preview) return globe;

  const p = (key: string) => t(`experiments.snowball.${key}`);
  const other = world.sun_pct === YOUNG_SUN_PCT ? 100 : YOUNG_SUN_PCT;
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={(now.years ?? 0) > 0 && !rests}
            disabled={rests && !running}
            onRunningChange={setRunning}
          />
          {/* Back to today, and still: the ice rests there, so there is nothing to run. */}
          <RestartButton labels={{ restart: p("play.today") }} onClick={() => setDown(start, capOf(start))} />
          <Button size="sm" onClick={() => change({ ...world, sun_pct: other })}>
            {t("experiments.snowball.play.sun_button", { pct: formatNumber(other, 0, locale) })}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!frozen}
            onClick={() => change({ ...world, gas_w_m2: clamp(Math.floor(shown.thaw_gas_w_m2) + 1, GAS_W_M2) })}
          >
            {p("play.gas_button")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {globe}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LoopChart world={world} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("loop.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SnowballSliders world={world} onWorld={change} />
          {/* A reader who types a latitude is not overtaken by the running ice. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.edge")}
              unit="°"
              value={shown.latitude_deg}
              min={0}
              max={90}
              step={0.1}
              digits={1}
              hint={p("play.edge_hint")}
              onChange={(v) => setDown(world, lineAt(v))}
            />
          </div>
          <SnowballTiles shown={shown} years={now.years} />
        </div>
      </div>
    </WidgetCard>
  );
}
