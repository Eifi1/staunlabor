import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DyecolourRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DyecolourComputed, DyecolourModel, DyecolourTrick } from "./dyecolour-sections";
import { BoxView, SceneView } from "./dyecolour-views";
import { CHECKS } from "./checks/dyecolour";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { AMOUNTS, BONDS, figures, MOST_RINGS, type DyecolourFigures, type Setup } from "./simulate/dyecolour";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The next double bond joins the chain after so long, s: the picture's pace, no chemistry's. */
const LINK_S = 0.9;
/** A preview's chain, once grown, waits so many links' time before it starts again. */
const REST_LINKS = 3;
/** Light of a shorter wave than this is called ultraviolet, nm. */
const UNSEEN_NM = 400;

/** The carotenes to choose: the five of a tomato's making, and the carrot's. */
const SUBSTANCES = [
  { key: "phytoene", bonds: 3, rings: 0 },
  { key: "phytofluene", bonds: 5, rings: 0 },
  { key: "zeta", bonds: 7, rings: 0 },
  { key: "neurosporene", bonds: 9, rings: 0 },
  { key: "lycopene", bonds: 11, rings: 0 },
  { key: "beta", bonds: 11, rings: 2 },
] as const;

const RINGS = Array.from({ length: MOST_RINGS + 1 }, (_, k) => k);

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Why carrots are orange (`experiments.dyecolour`): a chain of carbon atoms gets longer,
 * double bond by double bond, and the light it swallows moves out of the ultraviolet into
 * the blue, so that what comes through turns from clear to yellow, orange and red. From the
 * browser port (`simulate/dyecolour.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. Nothing is held back: the buttons set the answer.
 */
export function DyecolourPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dyecolour as DyecolourRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="dyecolour"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dyecolour.at.glass")}</p>
          <p>{t("experiments.dyecolour.at.play")}</p>
          <p>{t("experiments.dyecolour.at.real")}</p>
        </>
      }
      whatHappens={<DyecolourModel />}
      computed={<DyecolourComputed />}
      sweetSpot={<DyecolourTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DyecolourPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The chain growing from three double bonds to fifteen, over and over, for the overview. */
export function DyecolourPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dyecolour as DyecolourRequest | undefined;
  return start ? <DyecolourPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is seen in words, and the figures. */
function DyecolourReadings({ shown }: { shown: DyecolourFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dyecolour.play.${key}`, o);
  const light = shown.wavelength_nm < UNSEEN_NM ? "status.unseen" : "status.seen";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {`${p(light, { nm: formatNumber(shown.wavelength_nm, 0, locale) })} ${p(`status.${shown.name}`)}`}
      </p>
      <Figures
        tiles={[
          { key: "light", label: p("light_tile"), value: shown.wavelength_nm, digits: 0, unit: "nm" },
          { key: "jump", label: p("jump_tile"), value: shown.jump_ev, digits: 2, unit: "eV" },
          { key: "bare", label: p("bare_tile"), value: shown.box_nm, digits: 0, unit: "nm" },
          { key: "electrons", label: p("electrons_tile"), value: shown.electrons, digits: 0 },
        ]}
      />
    </>
  );
}

/** The chain's length, its rings and the amount of dye. */
function DyecolourSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dyecolour.play.${key}`);
  return (
    <>
      <SliderField
        label={p("bonds")}
        unit=""
        value={setup.bonds}
        min={BONDS[0]}
        max={BONDS[1]}
        step={1}
        digits={0}
        marks={[7, 11]}
        hint={p("bonds_hint")}
        onChange={(v) => onChange({ bonds: clamp(Math.round(v), BONDS) })}
      />
      <ToggleGroup<string>
        label={p("rings")}
        labelPlacement="above"
        size="sm"
        value={String(setup.rings)}
        onChange={(chosen) => chosen && onChange({ rings: Number(chosen) })}
        options={RINGS.map((rings) => ({ value: String(rings), label: String(rings) }))}
      />
      <SliderField
        label={p("amount")}
        unit="cm"
        value={setup.amount}
        min={AMOUNTS[0]}
        max={AMOUNTS[1]}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("amount_hint")}
        onChange={(v) => onChange({ amount: clamp(v, AMOUNTS) })}
      />
    </>
  );
}

/** The play: the chain and its glass, the box, the carotenes to choose, the sliders and the figures. */
function DyecolourPlay({ start, preview = false, paused = false }: { start: DyecolourRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** How long the chain has waited for its next double bond, s. */
  const [waited, setWaited] = useState(0);
  const [least, most] = BONDS;
  const grown = setup.bonds >= most;
  const shown = figures(setup);

  const lengthen = (bonds: number) => {
    setWaited(0);
    setSetup({ ...setup, bonds });
  };
  useFrameLoop(running, (dt) => {
    const next = waited + dt;
    if (!grown) {
      if (next < LINK_S) return setWaited(next);
      lengthen(setup.bonds + 1);
      if (!preview && setup.bonds + 1 >= most) setRunning(false);
    } else if (!preview) setRunning(false);
    else if (next < REST_LINKS * LINK_S) setWaited(next);
    else lengthen(least);
  });

  /** A chain of the reader's own: the growing stops there. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setWaited(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its chain, its rings, its dye.
  useCheckSetting("dyecolour", (setting) => {
    if (preview) return false;
    change({
      bonds: settingNumber(setting, "bonds", setup.bonds),
      rings: settingNumber(setting, "rings", setup.rings),
      amount: settingNumber(setting, "amount", setup.amount),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.dyecolour.play.${key}`);
  const chosen = SUBSTANCES.find(({ bonds, rings }) => bonds === setup.bonds && rings === setup.rings);
  /** Run: a grown chain starts short again. */
  const run = (on: boolean) => {
    if (on && grown) lengthen(least);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={!running && setup.bonds > least && !grown} />
          <RestartButton onClick={() => lengthen(least)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<string>
            label={p("substance")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={chosen?.key ?? ""}
            onChange={(key) => {
              const substance = SUBSTANCES.find((one) => one.key === key);
              if (substance) change({ bonds: substance.bonds, rings: substance.rings });
            }}
            options={SUBSTANCES.map(({ key }) => ({ value: key, label: p(`substances.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BoxView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dyecolour.box.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DyecolourSliders setup={setup} onChange={change} />
          <DyecolourReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
