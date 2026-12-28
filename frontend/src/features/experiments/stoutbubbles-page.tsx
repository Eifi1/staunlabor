import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StoutbubblesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stoutbubbles";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ANGLE_DEG, BUBBLE_UM, figures, GAS_PERCENT, type BubbleFigures, type Setup } from "./simulate/stoutbubbles";
import { SIDE } from "./stage";
import { StoutbubblesComputed, StoutbubblesModel, StoutbubblesTrick } from "./stoutbubbles-sections";
import { SceneView, SpeedChart } from "./stoutbubbles-views";
import { useExperimentsDefaults } from "./use-experiments";

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The bubbles that sink (`experiments.stoutbubbles`): a glass of stout whose wall one leans, from the browser port
 * (`simulate/stoutbubbles.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StoutbubblesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stoutbubbles as StoutbubblesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stoutbubbles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stoutbubbles.at.glass")}</p>
          <p>{t("experiments.stoutbubbles.at.page")}</p>
        </>
      }
      whatHappens={<StoutbubblesModel />}
      computed={<StoutbubblesComputed />}
      sweetSpot={<StoutbubblesTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StoutbubblesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pint glass with its bubbles going down the wall, for the overview. */
export function StoutbubblesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stoutbubbles as StoutbubblesRequest | undefined;
  return start ? <StoutbubblesPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the bubbles at the wall do, in a sentence for each way the wall can stand. It changes with the reader's hand only. */
function Status({ setup, shown }: { setup: Setup; shown: BubbleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values = {
    stream: formatNumber(shown.stream_mm_s, 1, locale),
    own: formatNumber(shown.own_mm_s, 2, locale),
    net: formatNumber(shown.sinking_mm_s, 1, locale),
  };
  const key = setup.angle_deg > 0 ? "sink" : setup.angle_deg < 0 ? "over" : "upright";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.stoutbubbles.play.status.${key}`, values)}
    </p>
  );
}

/** The wall's lean, the bubbles' size and how much gas there is. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stoutbubbles.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        marks={[-15, 0, 15]}
        hint={p("angle_hint")}
        // `+ 0`: a rounded −0.4 is −0, which would be written with its minus.
        onChange={(v) => onChange({ angle_deg: Math.round(clamp(v, ANGLE_DEG)) + 0 })}
      />
      <SliderField
        label={p("bubble")}
        unit="µm"
        value={setup.bubble_um}
        min={BUBBLE_UM[0]}
        max={BUBBLE_UM[1]}
        step={1}
        digits={0}
        marks={[61, 122]}
        hint={p("bubble_hint")}
        onChange={(v) => onChange({ bubble_um: Math.round(clamp(v, BUBBLE_UM)) })}
      />
      <SliderField
        label={p("gas")}
        unit="%"
        value={setup.gas_percent}
        min={GAS_PERCENT[0]}
        max={GAS_PERCENT[1]}
        step={1}
        digits={0}
        marks={[2, 8]}
        hint={p("gas_hint")}
        onChange={(v) => onChange({ gas_percent: Math.round(clamp(v, GAS_PERCENT)) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: BubbleFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.stoutbubbles.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("own", shown.own_mm_s, 2, "mm/s"),
        tile("stream", shown.stream_mm_s, 1, "mm/s"),
        tile("film", shown.film_mm, 2, "mm"),
        tile("ready", shown.ready_s, 1, "s"),
        tile("settle", shown.settle_s, 0, "s"),
        tile("reynolds", shown.reynolds, 3, ""),
      ]}
    />
  );
}

function StoutbubblesPlay({ start, preview = false, paused = false }: { start: StoutbubblesRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = figures(setup);

  useFrameLoop(running, (dt) => setSeconds(seconds + dt));

  /** Another glass: its bubbles begin anew, or they would all jump to where they had been by now. */
  const change = (next: Partial<Setup>) => {
    setSeconds(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its glass and its beer.
  useCheckSetting("stoutbubbles", (setting) => {
    if (preview) return false;
    change({
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      bubble_um: settingNumber(setting, "bubble_um", setup.bubble_um),
      gas_percent: settingNumber(setting, "gas_percent", setup.gas_percent),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} seconds={seconds} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.stoutbubbles.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SpeedChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
