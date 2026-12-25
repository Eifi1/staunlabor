import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BrowningRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BrowningComputed, BrowningModel, BrowningTrick } from "./browning-sections";
import { BowlsView, ShadeChart } from "./browning-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/browning";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APPLES,
  JUICE_ML,
  MINUTES,
  POWDER_MG,
  figures,
  type AppleName,
  type BrowningFigures,
  type Setup,
} from "./simulate/browning";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's clock, minutes a second. */
const MINUTES_A_SECOND = 4;
/** What the two buttons put into the bowl: lemon juice, ml, or vitamin C alone, mg. */
const LEMON = { juice_ml: 20, powder_mg: 0 } as const;
const VITAMIN = { juice_ml: 0, powder_mg: 50 } as const;

const NAMES = Object.keys(APPLES) as AppleName[];
const isApple = (name: unknown): name is AppleName => typeof name === "string" && Object.hasOwn(APPLES, name);
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Lemon on the apple (`experiments.browning`): grated apple browning in two bowls, one bare, one with
 * lemon juice or vitamin C, from the browser port (`simulate/browning.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BrowningPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.browning as BrowningRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="browning"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.browning.at.apple")}</p>
          <p>{t("experiments.browning.at.page")}</p>
        </>
      }
      whatHappens={<BrowningModel />}
      computed={<BrowningComputed />}
      sweetSpot={<BrowningTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BrowningPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two bowls through their two hours, again and again, for the overview. */
export function BrowningPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.browning as BrowningRequest | undefined;
  return start ? <BrowningPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Digits for a time in minutes: one under ten, none from there on. */
const digitsOf = (minutes: number) => (minutes < 9.95 ? 1 : 0);

/** What the reader is told: nothing added, just mixed, the vitamin at work, or used up. */
function useStatus(setup: Setup, shown: BrowningFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const state = () => {
    if (shown.vitamin_mmol === 0) return "bare";
    if (setup.minutes === 0) return "start";
    return setup.minutes < shown.hold_min ? "holding" : "brown";
  };
  const time = (minutes: number) => formatNumber(minutes, digitsOf(minutes), locale);
  return t(`experiments.browning.play.status.${state()}`, {
    half: time(shown.half_bare_min),
    hold: time(shown.hold_min),
    speed: formatNumber(shown.speed, 2, locale),
    left: formatNumber(100 * shown.vitamin_left, 0, locale),
  });
}

function BrowningControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.browning.play.${key}`);
  return (
    <>
      <Select
        label={p("apple")}
        value={setup.apple}
        onChange={(e) => isApple(e.target.value) && onChange({ apple: e.target.value, minutes: 0 })}
      >
        {NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.browning.apples.${name}`)}
          </option>
        ))}
      </Select>
      <SliderField
        label={p("juice")}
        unit="ml"
        value={setup.juice_ml}
        min={JUICE_ML[0]}
        max={JUICE_ML[1]}
        step={1}
        digits={0}
        marks={[LEMON.juice_ml]}
        hint={p("juice_hint")}
        onChange={(v) => onChange({ juice_ml: clamp(v, JUICE_ML), minutes: 0 })}
      />
      <SliderField
        label={p("powder")}
        unit="mg"
        value={setup.powder_mg}
        min={POWDER_MG[0]}
        max={POWDER_MG[1]}
        step={5}
        digits={0}
        marks={[VITAMIN.powder_mg]}
        hint={p("powder_hint")}
        onChange={(v) => onChange({ powder_mg: clamp(v, POWDER_MG), minutes: 0 })}
      />
      <SliderField
        label={p("minutes")}
        unit="min"
        value={setup.minutes}
        min={MINUTES[0]}
        max={MINUTES[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ minutes: clamp(v, MINUTES) })}
      />
    </>
  );
}

function BrowningTiles({ shown }: { shown: BrowningFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.browning.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "ph", label: p("ph"), value: shown.ph, digits: 2 },
        { key: "speed", label: p("speed"), value: shown.speed, digits: 2, unit: "×" },
        { key: "vitamin", label: p("vitamin"), value: shown.vitamin_mmol, digits: 3, unit: "mmol" },
        { key: "phenol", label: p("phenol"), value: shown.phenol_mmol, digits: 3, unit: "mmol" },
        { key: "hold", label: p("hold"), value: shown.hold_min, digits: digitsOf(shown.hold_min), unit: "min" },
        { key: "half", label: p("half"), value: shown.half_min, digits: digitsOf(shown.half_min), unit: "min" },
      ]}
    />
  );
}

function BrowningPlay({ start, preview = false, paused = false }: { start: BrowningRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const over = setup.minutes >= MINUTES[1];
  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  useFrameLoop(running, (dt) => {
    if (!over) change({ minutes: Math.min(MINUTES[1], setup.minutes + dt * MINUTES_A_SECOND) });
    else if (preview) change({ minutes: 0 });
    else setRunning(false);
  });

  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && over) change({ minutes: 0 });
    setRunning(on);
  };
  /** Freshly grated apple with this mixed in, and off it goes. */
  const mix = (added: Partial<Setup>) => {
    change({ ...added, minutes: 0 });
    setRunning(true);
  };

  // A check case's "Set it up": its apple, what is in it, and the clock at its moment.
  useCheckSetting("browning", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      apple: isApple(setting.apple) ? setting.apple : setup.apple,
      juice_ml: settingNumber(setting, "juice_ml", setup.juice_ml),
      powder_mg: settingNumber(setting, "powder_mg", setup.powder_mg),
      minutes: settingNumber(setting, "minutes", setup.minutes),
    });
    return true;
  });

  const scene = <BowlsView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.browning.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => change({ minutes: 0 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => mix(LEMON)}>
            {p("lemon")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => mix(VITAMIN)}>
            {p("only_vitamin")}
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
            <ShadeChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.browning.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BrowningControls setup={setup} onChange={change} />
          <BrowningTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
