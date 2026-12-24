import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeliumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/helium";
import { ExhibitFrame } from "./exhibit-frame";
import { HeliumComputed, HeliumModel, HeliumTrick } from "./helium-sections";
import { CupView, LevelChart, hourDigits, shareDigits } from "./helium-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEPTHS_MM,
  FULL_UNDER_MM,
  HOUR_S,
  INSIDES_MM,
  LAMBDA_K,
  TEMPS_K,
  figures,
  levelAfter,
  type Cup,
  type HeliumFigures,
} from "./simulate/helium";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Hours that pass in a drawn second, and how long the preview shows the empty cup, seconds. */
const HOURS_PER_S = 0.5;
const PREVIEW_REST_S = 2;
/** Where the button takes the helium: well above the lambda point, and back to the page's start. */
const WARM_K = 2.5;
const COLD_K = 1.6;
const YEAR_H = 365.25 * 24;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The cup as it stands and the hours since it was full or set up. */
interface State {
  cup: Cup;
  hours: number;
}

const filled = (cup: Cup): State => ({ cup: { ...cup, level_mm: cup.depth_mm - FULL_UNDER_MM }, hours: 0 });

/** The cup `hours` on: the clock stands still once it is empty. */
function onward({ cup, hours }: State, by: number): State {
  const left = figures(cup).left_h;
  if (left !== null && by >= left) return { cup: { ...cup, level_mm: 0 }, hours: hours + left };
  return { cup: { ...cup, level_mm: levelAfter(cup, by * HOUR_S) }, hours: hours + by };
}

/**
 * The cup that empties itself (`experiments.helium`): liquid helium creeps over the rim of its cup
 * as long as it is colder than 2.18 K, from the browser port (`simulate/helium.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HeliumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.helium as HeliumRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="helium"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.helium.at.cup")}</p>
          <p>{t("experiments.helium.at.page")}</p>
        </>
      }
      whatHappens={<HeliumModel />}
      computed={<HeliumComputed />}
      sweetSpot={<HeliumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeliumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cup emptying itself, again and again, for the overview. */
export function HeliumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.helium as HeliumRequest | undefined;
  return start ? <HeliumPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: at the start, on the way, too warm to creep, and once the cup is empty. */
function useStatus({ cup, hours }: State, shown: HeliumFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const left = shown.left_h ?? 0;
  const key = cup.level_mm <= 0 ? "empty" : shown.left_h === null ? "warm" : hours === 0 ? "start" : "creeping";
  return t(`experiments.helium.play.status.${key}`, {
    temp: n(cup.temp_k, 2),
    share: n(100 * shown.share, shareDigits(shown.share)),
    level: n(cup.level_mm, 1),
    hours: n(hours, hourDigits(hours)),
    left: n(left, hourDigits(left)),
  });
}

function HeliumSliders({ cup, onTemp, onCup }: { cup: Cup; onTemp: (k: number) => void; onCup: (next: Cup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.helium.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temp")}
        unit="K"
        value={cup.temp_k}
        min={TEMPS_K[0]}
        max={TEMPS_K[1]}
        step={0.01}
        digits={2}
        marks={[LAMBDA_K]}
        hint={p("temp_hint")}
        onChange={(v) => onTemp(clamp(v, TEMPS_K))}
      />
      <SliderField
        label={p("inside")}
        unit="mm"
        value={cup.inside_mm}
        min={INSIDES_MM[0]}
        max={INSIDES_MM[1]}
        step={1}
        digits={0}
        hint={p("inside_hint")}
        onChange={(v) => onCup({ ...cup, inside_mm: clamp(v, INSIDES_MM) })}
      />
      <SliderField
        label={p("depth")}
        unit="mm"
        value={cup.depth_mm}
        min={DEPTHS_MM[0]}
        max={DEPTHS_MM[1]}
        step={1}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onCup({ ...cup, depth_mm: clamp(v, DEPTHS_MM) })}
      />
    </>
  );
}

function HeliumTiles({ shown }: { shown: HeliumFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.helium.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share"), value: 100 * shown.share, digits: shareDigits(shown.share), unit: "%" },
        { key: "film", label: p("film"), value: shown.film_nm, digits: 0, unit: "nm" },
        { key: "speed", label: p("speed"), value: shown.speed_cm_s, digits: 0, unit: "cm/s" },
        { key: "rate", label: p("rate"), value: shown.rate_cm2_h, digits: 2, unit: "cm³" },
        { key: "sinks", label: p("sinks"), value: shown.sinks_mm, digits: 1, unit: "mm" },
        {
          key: "whole",
          label: p("whole"),
          value: shown.whole_h,
          digits: hourDigits(shown.whole_h ?? 0),
          unit: "h",
          note: shown.whole_h === null ? p("only_friction") : undefined,
        },
        {
          key: "sticky",
          label: p("sticky"),
          // Two digits: a lower bound for a film nobody has seen creep.
          value: Number((shown.sticky_h / YEAR_H).toPrecision(2)),
          digits: 0,
          unit: p("years"),
        },
      ]}
    />
  );
}

function HeliumPlay({ start, preview = false, paused = false }: { start: HeliumRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [state, setState] = useState<State>({ cup: start, hours: 0 });
  const [rested, setRested] = useState(0);
  const { cup, hours } = state;
  const shown = figures(cup);
  const status = useStatus(state, shown);
  const empty = cup.level_mm <= 0;
  const warm = shown.share === 0;

  useFrameLoop(running, (dt) => {
    if (!empty) setState(onward(state, dt * HOURS_PER_S));
    else if (!preview) setRunning(false);
    else if (rested < PREVIEW_REST_S) setRested(rested + dt);
    else {
      setRested(0);
      setState(filled(cup));
    }
  });

  /** Run on an empty cup fills it again. */
  const run = (on: boolean) => {
    if (on && empty) setState(filled(cup));
    setRunning(on);
  };
  const setTemp = (temp_k: number) => setState({ ...state, cup: { ...cup, temp_k } });
  const anHour = () => {
    setRunning(false);
    setState(onward(state, 1));
  };

  // A check case's "Set it up": its helium and cup, the level where the case has it, nothing running.
  useCheckSetting("helium", (setting) => {
    if (preview) return false;
    setRunning(false);
    setState({
      cup: {
        temp_k: settingNumber(setting, "temp_k", cup.temp_k),
        inside_mm: settingNumber(setting, "inside_mm", cup.inside_mm),
        depth_mm: settingNumber(setting, "depth_mm", cup.depth_mm),
        level_mm: settingNumber(setting, "level_mm", cup.level_mm),
      },
      hours: 0,
    });
    return true;
  });

  const scene = <CupView cup={cup} shown={shown} hours={hours} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.helium.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setState(filled(cup))} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" aria-label={p("hour")} disabled={empty} onClick={anHour}>
            {`+${formatNumber(1, 0, locale)} h`}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setTemp(warm ? COLD_K : WARM_K)}>
            {warm ? p("cool") : p("warm")}
          </Button>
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
            <LevelChart cup={cup} shown={shown} hours={hours} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.helium.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HeliumSliders cup={cup} onTemp={setTemp} onCup={(next) => setState(filled(next))} />
          <HeliumTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
