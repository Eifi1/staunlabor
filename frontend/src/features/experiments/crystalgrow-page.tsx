import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, superscriptNumber, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CrystalgrowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CrystalgrowComputed, CrystalgrowModel, CrystalgrowTrick } from "./crystalgrow-sections";
import { GrainView, HillChart } from "./crystalgrow-views";
import { CHECKS } from "./checks/crystalgrow";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANCHOR_TIMES,
  HOUR_S,
  SEED_NM,
  TIMES,
  WATER_ML,
  criticalNm,
  figures,
  type CrystalFigures,
  type Setup,
} from "./simulate/crystalgrow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing takes, seconds: a large crystal to grow as far as the magnifier sees, the salt to
 *  come out, and how long the preview shows the end. */
const GROW_S = 3;
const SETTLE_S = 2.5;
const PREVIEW_REST_S = 3;
/** A tiny grain would be gone within a frame: it takes this long at least, seconds. */
const LEAST_S = 0.8;
/** The button's two grains, against the critical size. */
const TOO_SMALL = 0.8;
const LARGE_ENOUGH = 1.3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Clear until the first grain falls (`experiments.crystalgrow`): a grain of salt in brine that holds
 * too much, seen ion by ion, from the browser port (`simulate/crystalgrow.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CrystalgrowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crystalgrow as CrystalgrowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="crystalgrow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crystalgrow.at.brine")}</p>
          <p>{t("experiments.crystalgrow.at.page")}</p>
        </>
      }
      whatHappens={<CrystalgrowModel />}
      computed={<CrystalgrowComputed />}
      sweetSpot={<CrystalgrowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CrystalgrowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The grain growing until the salt lies in the jar, again and again, for the overview. */
export function CrystalgrowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crystalgrow as CrystalgrowRequest | undefined;
  return start ? <CrystalgrowPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The units a waiting time is told in, seconds, the largest first. */
const UNITS = [
  { key: "years", seconds: 31_557_600 },
  { key: "days", seconds: 86_400 },
  { key: "hours", seconds: 3600 },
  { key: "minutes", seconds: 60 },
  { key: "seconds", seconds: 1 },
] as const;

/** A waiting time as a tile's value and unit, from its power of ten: 23 seconds, 2.9 days, 1 · 10³⁰ years, 1 · 10⁻² s. */
function useWait(log10S: number): { value: number; digits: number; unit: string } {
  const { t } = useTranslation();
  const unit = UNITS.find(({ seconds }) => log10S >= Math.log10(seconds)) ?? UNITS[UNITS.length - 1];
  const power = log10S - Math.log10(unit.seconds);
  const name = t(`experiments.crystalgrow.play.units.${unit.key}`);
  if (power >= 0 && power < 4) {
    const value = 10 ** power;
    return { value, digits: value < 10 ? 1 : 0, unit: name };
  }
  // Rounded first, so that 9.7 becomes 1 · 10 and not 10.
  let exponent = Math.floor(power);
  let mantissa = Math.round(10 ** (power - exponent));
  if (mantissa === 10) {
    exponent += 1;
    mantissa = 1;
  }
  return { value: mantissa, digits: 0, unit: `· 10${superscriptNumber(exponent)} ${name}` };
}

/** Salt in grams, or in milligrams below a tenth of one. */
function salt(grams: number): { value: number; digits: number; unit: string } {
  const small = grams < 0.1;
  const value = small ? grams * 1000 : grams;
  const digits = value >= 100 ? 0 : value >= 1 ? 1 : 2;
  return { value, digits, unit: small ? "mg" : "g" };
}

/** What the reader is told: what is about to happen, what does, and how it ended. */
function useStatus(setup: Setup, shown: CrystalFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => {
    const amount = salt(shown.crystals_g);
    return t(`experiments.crystalgrow.play.status.${key}`, {
      times: formatNumber(setup.times, 2, locale),
      seed: formatNumber(setup.seed_nm, 2, locale),
      critical: formatNumber(shown.critical_nm, 2, locale),
      salt: `${formatNumber(amount.value, amount.digits, locale)} ${amount.unit}`,
    });
  };
  const moving = setup.grown_nm > 0;
  const over = setup.grown_nm >= shown.end_nm;
  const still = !shown.grows && shown.radius_nm === shown.critical_nm;
  // So salty that no grain is needed: then a vanished grain does not leave a clear brine for long.
  const soon = shown.wait_log10_s < Math.log10(HOUR_S) ? ` ${p("soon")}` : "";
  if (still) return p("still") + soon;
  if (shown.grows) return over ? p("grown") : p(moving ? "growing" : "start") + soon;
  return p(over ? "gone" : moving ? "shrinking" : "start") + soon;
}

function CrystalgrowSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crystalgrow.play.${key}`);
  return (
    <>
      <SliderField
        label={p("times")}
        unit="×"
        value={setup.times}
        min={TIMES[0]}
        max={TIMES[1]}
        step={0.01}
        digits={2}
        marks={[ANCHOR_TIMES]}
        hint={p("times_hint")}
        onChange={(v) => onChange({ times: clamp(v, TIMES[0], TIMES[1]) })}
      />
      <SliderField
        label={p("seed")}
        unit="nm"
        value={setup.seed_nm}
        min={SEED_NM[0]}
        max={SEED_NM[1]}
        step={0.01}
        digits={2}
        log
        marks={[criticalNm(setup.times)]}
        hint={p("seed_hint")}
        onChange={(v) => onChange({ seed_nm: clamp(v, SEED_NM[0], SEED_NM[1]) })}
      />
      <SliderField
        label={p("water")}
        unit="ml"
        value={setup.water_ml}
        min={WATER_ML[0]}
        max={WATER_ML[1]}
        step={0.001}
        digits={setup.water_ml < 1 ? 3 : 1}
        log
        marks={[1]}
        hint={p("water_hint")}
        onChange={(v) => onChange({ water_ml: clamp(v, WATER_ML[0], WATER_ML[1]) })}
      />
    </>
  );
}

/** The brine's own figures, whatever the grain. */
function CrystalgrowTiles({ shown }: { shown: CrystalFigures }) {
  const { t } = useTranslation();
  const wait = useWait(shown.wait_log10_s);
  const p = (key: string) => t(`experiments.crystalgrow.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "critical", label: p("critical"), value: shown.critical_nm, digits: 2, unit: "nm" },
        { key: "pairs", label: p("pairs"), value: shown.critical_pairs, digits: 0 },
        { key: "barrier", label: p("barrier"), value: shown.barrier_kt, digits: 0, unit: "kT" },
        { key: "wait", label: p("wait"), ...wait },
        { key: "clear", label: p("clear"), value: shown.clear_hour, digits: 2, unit: "×" },
        { key: "salt", label: p("salt"), ...salt(shown.crystals_g) },
      ]}
    />
  );
}

function CrystalgrowPlay({ start, preview = false, paused = false }: { start: CrystalgrowRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [settled, setSettled] = useState(0);
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const fallen = setup.grown_nm >= shown.end_nm;
  const over = fallen && (!shown.grows || settled >= 1);

  /** A new grain, or another brine: the grain has just fallen in, all the salt is dissolved. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, grown_nm: 0, ...next });
    setSettled(0);
    setRested(0);
  };

  useFrameLoop(running, (dt) => {
    if (!fallen) {
      const grown = setup.grown_nm + dt * Math.min(shown.view_nm / GROW_S, shown.end_nm / LEAST_S);
      setSetup({ ...setup, grown_nm: Math.min(shown.end_nm, grown) });
    } else if (!over) setSettled(Math.min(1, settled + dt / SETTLE_S));
    else if (!preview) setRunning(false);
    else if (rested < PREVIEW_REST_S) setRested(rested + dt);
    else change({});
  });

  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && over) change({});
    setRunning(on);
  };
  /** The other kind of grain, thrown in at once. */
  const other = () => {
    const share = shown.grows ? TOO_SMALL : LARGE_ENOUGH;
    change({ seed_nm: clamp(share * shown.critical_nm, SEED_NM[0], SEED_NM[1]) });
    setRunning(true);
  };

  // A check case's "Set it up": its brine, its grain and its water, the grain just fallen in.
  useCheckSetting("crystalgrow", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      times: settingNumber(setting, "times", setup.times),
      seed_nm: settingNumber(setting, "seed_nm", setup.seed_nm),
      water_ml: settingNumber(setting, "water_ml", setup.water_ml),
    });
    return true;
  });

  const scene = <GrainView setup={setup} shown={shown} settled={settled} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.crystalgrow.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => change({})} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={other}>
            {p(shown.grows ? "smaller" : "larger")}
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
            <HillChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.crystalgrow.hill.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CrystalgrowSliders setup={setup} onChange={change} />
          <CrystalgrowTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
