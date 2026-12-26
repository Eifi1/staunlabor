import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SteamburnRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/steamburn";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DRY,
  END_C,
  figures,
  GOAL_C,
  MILK_G,
  moment,
  SCENES,
  START_C,
  type Moment,
  type Scene,
  type Setup,
  type SteamFigures,
} from "./simulate/steamburn";
import { SIDE } from "./stage";
import { SteamburnComputed, SteamburnModel, SteamburnTrick } from "./steamburn-sections";
import { GramView, MilkView } from "./steamburn-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawn run takes so many seconds, whatever the setting. */
const RUN_S = 9;
/** The preview begins near the end of the condensing and rests at the end before the next round. */
const PREVIEW_START = 0.8;
const PREVIEW_ROUND = 1.4;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "end_c" | "milk_g" | "start_c" | "goal_c" | "dry") => settingNumber(setting, key, current[key]);
  return {
    scene: SCENES.find((name) => name === setting.scene) ?? current.scene,
    end_c: n("end_c"),
    milk_g: n("milk_g"),
    start_c: n("start_c"),
    goal_c: n("goal_c"),
    dry: n("dry"),
  };
}

/**
 * The heat hidden in steam (`experiments.steamburn`): a gram of steam against a gram of boiling water, and a jug of milk heated by either,
 * from the browser port (`simulate/steamburn.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SteamburnPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.steamburn as SteamburnRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="steamburn"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.steamburn.at.steam")}</p>
          <p>{t("experiments.steamburn.at.page")}</p>
        </>
      }
      whatHappens={<SteamburnModel />}
      computed={<SteamburnComputed />}
      sweetSpot={<SteamburnTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SteamburnPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two grams give off their heat, again and again, for the overview. */
export function SteamburnPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.steamburn as SteamburnRequest | undefined;
  return start ? <SteamburnPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is about to happen, is happening or has happened. */
function useStatus(setup: Setup, shown: SteamFigures, now: Moment): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const words: Record<string, string> =
    setup.scene === "gram"
      ? {
          end: n(setup.end_c),
          steam: n(shown.gram.steam_j),
          water: n(shown.gram.water_j),
          times: n(shown.gram.times, 1),
        }
      : {
          milk: n(setup.milk_g),
          start: n(setup.start_c),
          goal: n(setup.goal_c),
          cold: n(shown.cold_c, 1),
          steam: n(shown.steam_g, 1),
          water: n(shown.water_g),
        };
  return t(`experiments.steamburn.play.status.${setup.scene}_${now.phase}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** How far the gram cools; or the milk, its two temperatures and the steam's droplets. */
function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steamburn.play.${key}`);
  if (setup.scene === "gram") {
    return (
      <SliderField
        label={p("end_c")}
        unit="°C"
        value={setup.end_c}
        min={END_C[0]}
        max={END_C[1]}
        step={1}
        digits={0}
        hint={p("end_hint")}
        onChange={(v) => onChange({ end_c: clamp(Math.round(v), END_C) })}
      />
    );
  }
  return (
    <>
      <SliderField
        label={p("milk_g")}
        unit="g"
        value={setup.milk_g}
        min={MILK_G[0]}
        max={MILK_G[1]}
        step={10}
        digits={0}
        onChange={(v) => onChange({ milk_g: clamp(Math.round(v), MILK_G) })}
      />
      <SliderField
        label={p("start_c")}
        unit="°C"
        value={setup.start_c}
        min={START_C[0]}
        max={START_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ start_c: clamp(Math.round(v), START_C) })}
      />
      <SliderField
        label={p("goal_c")}
        unit="°C"
        value={setup.goal_c}
        min={GOAL_C[0]}
        max={GOAL_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ goal_c: clamp(Math.round(v), GOAL_C) })}
      />
      <SliderField
        label={p("dry")}
        unit="%"
        value={100 * setup.dry}
        min={100 * DRY[0]}
        max={100 * DRY[1]}
        step={1}
        digits={0}
        hint={p("dry_hint")}
        onChange={(v) => onChange({ dry: clamp(Math.round(v) / 100, DRY) })}
      />
    </>
  );
}

/** What the run comes to: the two heats and their ratio, or the two masses and how much they are beside the milk. */
function SteamTiles({ scene, shown }: { scene: Scene; shown: SteamFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.steamburn.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  const { gram } = shown;
  return (
    <Figures
      tiles={
        scene === "gram"
          ? [
              tile("steam_j", gram.steam_j, 0, "J"),
              tile("water_j", gram.water_j, 0, "J"),
              tile("times", gram.times, 1, "×"),
              tile("latent_share", (100 * gram.latent_j) / gram.steam_j, 0, "%"),
            ]
          : [
              tile("steam_g", shown.steam_g, 1, "g"),
              tile("water_g", shown.water_g, 0, "g"),
              tile("steam_share", 100 * shown.steam_share, 1, "%"),
              tile("water_share", 100 * shown.water_share, 0, "%"),
              tile("heat_kj", shown.heat_kj, 1, "kJ"),
            ]
      }
    />
  );
}

function SteamburnPlay({ start, preview = false, paused = false }: { start: SteamburnRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Both wait at 100 °C until the reader starts them: how much more the steam gives is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [passed, setPassed] = useState(preview ? PREVIEW_START : 0);
  const shown = figures(setup);
  const now = moment(setup, Math.min(1, passed));
  const status = useStatus(setup, shown, now);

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

  // A check case's "Set it up": its run, already done.
  useCheckSetting("steamburn", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    setPassed(1);
    return true;
  });

  const scene =
    setup.scene === "gram" ? <GramView shown={shown} now={now} /> : <MilkView setup={setup} shown={shown} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.steamburn.play.${key}`);
  /** The other comparison begins at its beginning. */
  const choose = (next: Scene) => {
    setRunning(false);
    setPassed(0);
    setSetup({ ...setup, scene: next });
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
            label={p("scene")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.scene}
            onChange={choose}
            options={SCENES.map((name) => ({ value: name, label: p(`scenes.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.scene}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <SteamTiles scene={setup.scene} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
