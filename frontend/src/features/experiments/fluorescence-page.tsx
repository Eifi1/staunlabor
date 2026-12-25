import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fluorescence";
import { ExhibitFrame } from "./exhibit-frame";
import { FluorescenceComputed, FluorescenceModel, FluorescenceTrick } from "./fluorescence-sections";
import { LevelView, SceneView, SpectrumView } from "./fluorescence-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  LAMP_FROM_NM,
  LAMP_TO_NM,
  THINGS,
  type FluorescenceFigures,
  type Setup,
  type Thing,
} from "./simulate/fluorescence";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the lamp runs through the colours, nm a second: the picture's. */
const RUNS_NM_PER_S = 35;
/** The preview's black light, held so long, s, before the lamp runs up to there, nm, and begins again. */
const PREVIEW = { holds: 6, to: 620 } as const;
/** The lamps to choose, nm: a black light, blue, green and red. */
const LAMPS = [365, 450, 532, 630] as const;
/** From so much less energy on, eV, the thing's light counts as poorer than the lamp's. */
const POORER_EV = 0.05;
/** From this share on the status speaks of the quanta bluer than the lamp. */
const BLUER_FROM = 0.01;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    thing: THINGS.find((thing) => thing === setting.thing) ?? current.thing,
    lamp_nm: clamp(settingNumber(setting, "lamp_nm", current.lamp_nm), LAMP_FROM_NM, LAMP_TO_NM),
  };
}

/**
 * The shirt that shines brighter than white (`experiments.fluorescence`): a dark room, a lamp of one wavelength
 * that the reader pulls through the spectrum, and four dyes that light up in their own colours or stay dark. From
 * the browser port (`simulate/fluorescence.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function FluorescencePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fluorescence as Setup | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fluorescence"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fluorescence.at.room")}</p>
          <p>{t("experiments.fluorescence.at.play")}</p>
          <p>{t("experiments.fluorescence.at.dyes")}</p>
        </>
      }
      whatHappens={<FluorescenceModel />}
      computed={<FluorescenceComputed />}
      sweetSpot={<FluorescenceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FluorescencePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The room under the black light, then the lamp running through the colours, for the overview. */
export function FluorescencePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const start = defaults.data?.fluorescence as Setup | undefined;
  if (!start) return <PreviewPending />;
  const round = PREVIEW.holds + (PREVIEW.to - start.lamp_nm) / RUNS_NM_PER_S;
  const ran = Math.max(0, (clock % round) - PREVIEW.holds) * RUNS_NM_PER_S;
  return <SceneView setup={{ ...start, lamp_nm: start.lamp_nm + ran }} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether the thing glows, how many quanta come back and how rich they are, and how many
 *  are bluer than the lamp. */
function statusOf(p: Say, setup: Setup, shown: FluorescenceFigures, locale: string): string {
  const percent = (part: number) => formatNumber(100 * part, 0, locale);
  const name = p(`things.${setup.thing}`);
  const nm = formatNumber(setup.lamp_nm, 0, locale);
  if (!shown.glows) return p("status.dark", { name, nm, taken: percent(shown.swallowed) });
  const poorer = shown.loss_ev >= POORER_EV;
  const lines = [
    p("status.glows", { name, colour: p(`colours.${setup.thing}`), back: percent(shown.returned) }),
    poorer ? p("status.poorer", { loss: formatNumber(shown.loss_ev, 2, locale) }) : p("status.even"),
  ];
  if (shown.bluer >= BLUER_FROM) lines.push(p("status.bluer", { share: percent(shown.bluer) }));
  return lines.join(" ");
}

/** What is seen in words, and the figures; those of the thing's own light only while it glows. */
function FluorescenceReadings({ setup, shown }: { setup: Setup; shown: FluorescenceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.fluorescence.play.${key}`, o);
  const own = (value: number) => (shown.glows ? value : null);
  const note = shown.glows ? undefined : p("dark_note");
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(p, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "taken", label: p("taken"), value: 100 * shown.swallowed, digits: 0, unit: "%" },
          { key: "back", label: p("back"), value: 100 * shown.returned, digits: 0 },
          { key: "lamp", label: p("lamp_quantum"), value: shown.lamp_ev, digits: 2, unit: "eV" },
          { key: "own", label: p("own_quantum"), value: own(shown.light_ev), digits: 2, unit: "eV", note },
          { key: "peak", label: p("peak"), value: own(shown.peak_nm), digits: 0, unit: "nm", note },
          { key: "heat", label: p("heat"), value: own(100 * shown.heat), digits: 0, unit: "%", note },
        ]}
      />
    </>
  );
}

/** The thing looked at and the four lamps, over the views. */
function FluorescenceChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fluorescence.play.${key}`);
  const lamp = LAMPS.find((nm) => nm === setup.lamp_nm);
  return (
    <>
      <ToggleGroup<Thing>
        label={p("thing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.thing}
        onChange={(thing) => onSetup({ ...setup, thing })}
        // The drawing's own short words: the longer names need two rows on a phone in four languages.
        options={THINGS.map((thing) => ({ value: thing, label: t(`experiments.fluorescence.scene.${thing}`) }))}
      />
      <ToggleGroup<string>
        label={p("lamp")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={lamp === undefined ? "" : String(lamp)}
        onChange={(nm) => nm && onSetup({ ...setup, lamp_nm: Number(nm) })}
        options={LAMPS.map((nm) => ({ value: String(nm), label: p(`lamps.nm${nm}`) }))}
      />
    </>
  );
}

function FluorescencePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview: false, paused: false, initially: false });
  const [setup, setSetup] = useState(start);
  const shown = figures(setup);
  const done = setup.lamp_nm >= LAMP_TO_NM;

  useFrameLoop(running, (dt) => {
    const next = Math.min(LAMP_TO_NM, setup.lamp_nm + dt * RUNS_NM_PER_S);
    setSetup({ ...setup, lamp_nm: next });
    if (next >= LAMP_TO_NM) setRunning(false);
  });

  /** A lamp or a thing of the reader's own: another lamp stops the running one. */
  const choose = (next: Setup) => {
    if (next.lamp_nm !== setup.lamp_nm) setRunning(false);
    setSetup(next);
  };
  /** Run: a lamp at the red end starts over. */
  const run = (on: boolean) => {
    if (on && done) setSetup({ ...setup, lamp_nm: LAMP_FROM_NM });
    setRunning(on);
  };

  // A check case's "Set it up": its thing and its lamp.
  useCheckSetting("fluorescence", (setting) => {
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.fluorescence.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={run}
            started={!running && setup.lamp_nm > LAMP_FROM_NM && !done}
          />
          <RestartButton onClick={() => setSetup({ ...setup, lamp_nm: LAMP_FROM_NM })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <FluorescenceChoices setup={setup} onSetup={choose} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure data-no-dock className="mx-auto w-full max-w-xl space-y-1">
            <SpectrumView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fluorescence.chart.caption")}
            </figcaption>
          </figure>
          <figure data-no-dock className="mx-auto w-full max-w-xl space-y-1">
            <LevelView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fluorescence.levels.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("wavelength")}
            unit="nm"
            value={setup.lamp_nm}
            min={LAMP_FROM_NM}
            max={LAMP_TO_NM}
            step={1}
            digits={0}
            marks={[...LAMPS]}
            hint={p("wavelength_hint")}
            onChange={(nm) => choose({ ...setup, lamp_nm: clamp(nm, LAMP_FROM_NM, LAMP_TO_NM) })}
          />
          <FluorescenceReadings setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
