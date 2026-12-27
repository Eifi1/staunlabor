import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CrustRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/crust";
import { CrustComputed, CrustModel, CrustTrick } from "./crust-sections";
import { LoafView } from "./crust-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bake,
  DEPTH_MM,
  MINUTES,
  momentAt,
  OVEN_C,
  timesFaster,
  WATER,
  WAYS,
  type Moment,
  type Setup,
  type Way,
} from "./simulate/crust";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The whole time in the oven passes in so many seconds, however long it is. */
const RUN_S = 10;
/** The preview begins well into the baking and rests at the end before the next round. */
const PREVIEW_START = 0.7;
const PREVIEW_ROUND = 1.4;
/** Below this, mm, nothing of the loaf counts as dry: the drawing says 0.0. */
const SEEN_MM = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "oven_c" | "water" | "minutes") => settingNumber(setting, key, current[key]);
  return {
    way: WAYS.find((name) => name === setting.way) ?? current.way,
    oven_c: n("oven_c"),
    water: n("water"),
    minutes: n("minutes"),
  };
}

/**
 * The brown crust (`experiments.crust`): the same dough in the oven and in boiling water, how hot, how dry and how brown it gets from its
 * face to its middle, from the browser port (`simulate/crust.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function CrustPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crust as CrustRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="crust"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crust.at.dough")}</p>
          <p>{t("experiments.crust.at.page")}</p>
        </>
      }
      whatHappens={<CrustModel />}
      computed={<CrustComputed />}
      sweetSpot={<CrustTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CrustPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The loaf browns, again and again, for the overview. */
export function CrustPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crust as CrustRequest | undefined;
  return start ? <CrustPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits the loaf just now. */
function phaseOf(way: Way, now: Moment, passed: number): string {
  if (passed <= 0) return "ready";
  if (passed >= 1) return "done";
  if (way === "pot") return "running";
  if (now.dry_mm < SEEN_MM) return "wet";
  return now.dry_mm > DEPTH_MM - SEEN_MM ? "through" : "crust";
}

/** What is about to happen, is happening or has happened. */
function useStatus(setup: Setup, now: Moment, passed: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const words: Record<string, string> = {
    minutes: n(setup.minutes),
    oven: n(setup.oven_c),
    surface: n(now.surface_c),
    dry: n(now.dry_mm, 1),
    brown: n(100 * now.surface_brown),
    middle: n(now.layers_c[DEPTH_MM - 1]),
  };
  return t(`experiments.crust.play.status.${setup.way}_${phaseOf(setup.way, now, passed)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The time, the oven's temperature (not in the pot: water boils at 100 °C) and the dough's water. */
function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crust.play.${key}`);
  return (
    <>
      {setup.way === "oven" && (
        <SliderField
          label={p("oven_c")}
          unit="°C"
          value={setup.oven_c}
          min={OVEN_C[0]}
          max={OVEN_C[1]}
          step={5}
          digits={0}
          onChange={(v) => onChange({ oven_c: clamp(Math.round(v), OVEN_C) })}
        />
      )}
      <SliderField
        label={p("minutes")}
        unit="min"
        value={setup.minutes}
        min={MINUTES[0]}
        max={MINUTES[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ minutes: clamp(Math.round(v), MINUTES) })}
      />
      <SliderField
        label={p("water")}
        unit="g"
        value={100 * setup.water}
        min={100 * WATER[0]}
        max={100 * WATER[1]}
        step={1}
        digits={0}
        hint={p("water_hint")}
        onChange={(v) => onChange({ water: clamp(Math.round(v) / 100, WATER) })}
      />
    </>
  );
}

/** The loaf's face and its middle just now. */
function CrustTiles({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.crust.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("surface", now.surface_c, 0, "°C"),
        tile("brown", 100 * now.surface_brown, 0, "%"),
        tile("dry", now.dry_mm, 1, "mm"),
        tile("times", timesFaster(now.surface_c), 1, "×"),
        tile("middle", now.layers_c[DEPTH_MM - 1], 0, "°C"),
      ]}
    />
  );
}

function CrustPlay({ start, preview = false, paused = false }: { start: CrustRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The dough waits until the reader starts it: which of the two browns is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The share of the time that has passed, 0 to 1 (more in the preview, which rests at its end). */
  const [passed, setPassed] = useState(preview ? PREVIEW_START : 0);
  const loaf = useMemo(() => bake(setup), [setup]);
  const share = Math.min(1, passed);
  const now = momentAt(loaf, share * setup.minutes);
  const status = useStatus(setup, now, share);

  useFrameLoop(running, (dt) => {
    const next = passed + dt / RUN_S;
    if (preview) {
      setPassed(next % PREVIEW_ROUND);
      return;
    }
    // A hair short of the end is the end.
    setPassed(next > 1 - 1e-9 ? 1 : next);
    if (next > 1 - 1e-9) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && passed >= 1) setPassed(0);
    setRunning(on);
  };

  // A check case's "Set it up": its loaf, already done.
  useCheckSetting("crust", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    setPassed(1);
    return true;
  });

  const scene = <LoafView setup={setup} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.crust.play.${key}`);
  /** The other way begins with fresh dough. */
  const choose = (way: Way) => {
    setRunning(false);
    setPassed(0);
    setSetup({ ...setup, way });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={passed > 0} onRunningChange={run} />
          <RestartButton onClick={() => setPassed(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.way}
            onChange={choose}
            options={WAYS.map((name) => ({ value: name, label: p(`ways.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <CrustTiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
