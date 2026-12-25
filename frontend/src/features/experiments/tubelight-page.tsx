import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TubelightRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tubelight";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEST_LAYERS,
  caught,
  COATS,
  figures,
  LAYERS,
  POWER_W,
  type Tube,
  type TubeFigures,
} from "./simulate/tubelight";
import { SIDE } from "./stage";
import { TubelightComputed, TubelightModel, TubelightTrick } from "./tubelight-sections";
import { EnergyBars, ThicknessChart, TubeView } from "./tubelight-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing starts here, s: some quanta on their way to the wall, some already light, also for a reader who lets it stand. */
const START_S = 1.4;
/** The preview: the bare tube gets its coat, and keeps it for a while, s. */
const PREVIEW = { grows: 7, round: 14 } as const;
/** Under and over so many layers the status speaks of a thin and of a thick coat. */
const THIN = 3;
const THICK = 6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.tubelight.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The tube that shines unseen (`experiments.tubelight`): mercury's ultraviolet and the coat that makes it light, from the
 * browser port (`simulate/tubelight.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TubelightPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tubelight as TubelightRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="tubelight"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tubelight.at.tube")}</p>
          <p>{t("experiments.tubelight.at.coat")}</p>
        </>
      }
      whatHappens={<TubelightModel />}
      computed={<TubelightComputed />}
      sweetSpot={<TubelightTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TubelightPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bare tube that gets its coat, again and again, for the overview. */
export function TubelightPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tubelight as TubelightRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Tube } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const layers = start.layers * Math.min(1, (clock % PREVIEW.round) / PREVIEW.grows);
  return <TubeView tube={{ ...start, layers }} seconds={START_S + clock} />;
}

/** The tube a check case asks for, over the reader's. */
function tubeFrom(was: Tube, setting: CheckSetting): Tube {
  return {
    coat: COATS.find((coat) => coat === setting.coat) ?? was.coat,
    layers: settingNumber(setting, "layers", was.layers),
    power_w: settingNumber(setting, "power_w", was.power_w),
  };
}

/** What the tube gives and where the energy of a quantum goes. */
function TubelightTiles({ shown }: { shown: TubeFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "lumens", label: p("lumens_tile"), value: shown.lumens, digits: 0, unit: "lm" },
        { key: "lumens_w", label: p("lumens_w_tile"), value: shown.lumens_w, digits: 0, unit: "lm/W" },
        { key: "quanta", label: p("quanta_tile"), value: 100 * shown.quanta_out, digits: 0 },
        { key: "uv", label: p("uv_tile"), value: shown.uv_ev, digits: 2, unit: "eV" },
        { key: "visible", label: p("visible_tile"), value: shown.visible_ev, digits: 2, unit: "eV" },
        { key: "bulb", label: p("bulb_tile"), value: shown.bulb_w, digits: 0, unit: "W" },
      ]}
    />
  );
}

/** What the coat does at this thickness, in a sentence. */
function useStatus(tube: Tube, shown: TubeFigures): string {
  const { p, n } = useWords();
  const values = {
    lumens: n(shown.lumens, 0),
    missed: n(100 * (1 - caught(tube.layers)), 0),
    out: n(100 * shown.quanta_out, 0),
  };
  if (tube.layers === 0) return p("status.bare", values);
  if (tube.layers < THIN) return p("status.thin", values);
  return p(tube.layers > THICK ? "status.thick" : "status.good", values);
}

function TubelightPlay({ start }: { start: Tube }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [tube, setTube] = useState<Tube>(start);
  const [seconds, setSeconds] = useState(START_S);
  const shown = useMemo(() => figures(tube), [tube]);
  const says = useStatus(tube, shown);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));

  const change = (next: Partial<Tube>) => setTube((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its coat, thickness and power.
  useCheckSetting("tubelight", (setting) => {
    setTube(tubeFrom(tube, setting));
    return true;
  });

  const restart = () => {
    setTube(start);
    setSeconds(START_S);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > START_S} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("coat")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={tube.coat as string}
            onChange={(v: string) => {
              const coat = COATS.find((name) => name === v);
              if (coat) change({ coat });
            }}
            options={COATS.map((name) => ({ value: name as string, label: p(`coats.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <TubeView tube={tube} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyBars shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tubelight.bars.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ThicknessChart tube={tube} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tubelight.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <SliderField
            label={p("layers")}
            unit=""
            value={tube.layers}
            min={LAYERS[0]}
            max={LAYERS[1]}
            step={0.1}
            digits={1}
            marks={[BEST_LAYERS]}
            hint={p("layers_hint")}
            onChange={(v) => change({ layers: clamp(v, LAYERS) })}
          />
          <SliderField
            label={p("power")}
            unit="W"
            value={tube.power_w}
            min={POWER_W[0]}
            max={POWER_W[1]}
            step={1}
            digits={0}
            onChange={(v) => change({ power_w: clamp(v, POWER_W) })}
          />
          <TubelightTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
