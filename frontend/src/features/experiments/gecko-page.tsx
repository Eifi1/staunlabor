import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, splitPowerOfTen, superscriptNumber, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { GeckoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gecko";
import { ExhibitFrame } from "./exhibit-frame";
import { GeckoComputed, GeckoModel, GeckoTrick } from "./gecko-sections";
import { ForceChart, lengthUnit, PaneView, writeForce } from "./gecko-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, GECKO_TIPS, MOST_LOAD_KG, MOST_TIPS, type GeckoFigures, type Setup } from "./simulate/gecko";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Into how many parts the button divides every tip. */
const SPLIT = 100;
/** How long the drawn fall takes, s, and what the overview's gecko carries, kg. */
const FALL_S = 0.5;
const PREVIEW_LOAD_KG = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const setupOf = ({ tips, load_kg, touching_pct }: GeckoRequest): Setup => ({ tips, load_kg, touching_pct });

/** As many digits after the point as make three that count. */
const digitsOf = (value: number) => clamp(2 - Math.floor(Math.log10(value)), 0, 5);

/**
 * The gecko on the pane (`experiments.gecko`): one foot whose sole the reader divides into
 * ever more tips, from the browser port (`simulate/gecko.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GeckoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.gecko as GeckoRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gecko"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gecko.at.foot")}</p>
          <p>{t("experiments.gecko.at.play")}</p>
        </>
      }
      whatHappens={<GeckoModel />}
      computed={<GeckoComputed />}
      sweetSpot={<GeckoTrick />}
    >
      {defaults.isPending || !sent ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GeckoPlay start={setupOf(sent)} />
      )}
    </ExhibitFrame>
  );
}

/** The gecko by one foot from the glass with a kilogram on its tail, swaying a little, for the overview. */
export function GeckoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const setup: Setup = { tips: GECKO_TIPS, load_kg: PREVIEW_LOAD_KG, touching_pct: 100 };
  return <PaneView setup={setup} shown={figures(setup)} drop={0} sway={2.5 * Math.sin(1.6 * time)} />;
}

/** The tips, the load and how many of the tips touch. */
function GeckoSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gecko.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tips")}
        unit=""
        value={setup.tips}
        min={1}
        max={MOST_TIPS}
        step={1}
        digits={0}
        log
        marks={[GECKO_TIPS]}
        readoutClassName="w-44"
        hint={p("tips_hint")}
        onChange={(v) => onSetup({ ...setup, tips: clamp(Math.round(v), 1, MOST_TIPS) })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={setup.load_kg}
        min={0}
        max={MOST_LOAD_KG}
        step={0.05}
        digits={2}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ ...setup, load_kg: clamp(v, 0, MOST_LOAD_KG) })}
      />
      <SliderField
        label={p("touching")}
        unit="%"
        value={setup.touching_pct}
        min={1}
        max={100}
        step={1}
        digits={0}
        hint={p("touching_hint")}
        onChange={(v) => onSetup({ ...setup, touching_pct: clamp(v, 1, 100) })}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function GeckoReadout({ shown }: { shown: GeckoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.gecko.play.${key}`, o);
  const { unit, per } = lengthUnit(shown.tip_width_m);
  const width = shown.tip_width_m * per;
  const heavy = shown.carries_kg >= 1;
  const carries = shown.carries_kg * (heavy ? 1 : 1000);
  const needed = splitPowerOfTen(shown.needed_tips, { digits: 1 });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${shown.holds ? "holds" : "falls"}`, {
          foot: writeForce(shown.foot_n, locale),
          weight: writeForce(shown.weight_n, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "width", label: p("width_tile"), value: width, digits: digitsOf(width), unit },
          {
            key: "carries",
            label: p("carries_tile"),
            value: carries,
            digits: digitsOf(carries),
            unit: heavy ? "kg" : "g",
          },
          {
            key: "needed",
            label: p("needed_tile"),
            value: needed.mantissa,
            digits: 1,
            unit: `· 10${superscriptNumber(needed.exponent)}`,
          },
        ]}
      />
    </>
  );
}

/** How far the gecko has fallen, 0 to 1; a reader who asked for less motion sees it on the floor at once. */
function useFall(holds: boolean) {
  const [drop, setDrop] = useState(holds ? 0 : 1);
  useFrameLoop(!holds && drop < 1, (dt) => setDrop((d) => Math.min(1, d + (startsRunning() ? dt / FALL_S : 1))));
  return { drop: holds ? 0 : drop, backUp: () => setDrop(0) };
}

function GeckoPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const shown = figures(setup);
  const { drop, backUp } = useFall(shown.holds);

  const change = (next: Setup) => {
    // Back at the glass before it can fall from there again.
    if (figures(next).holds) backUp();
    setSetup(next);
  };

  // A check case's "Set it up": its tips, its load and the share that touches.
  useCheckSetting("gecko", (setting) => {
    change({
      tips: settingNumber(setting, "tips", setup.tips),
      load_kg: settingNumber(setting, "load_kg", setup.load_kg),
      touching_pct: settingNumber(setting, "touching_pct", setup.touching_pct),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.gecko.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={setup.tips >= MOST_TIPS}
          onClick={() => change({ ...setup, tips: Math.min(MOST_TIPS, setup.tips * SPLIT) })}
        >
          {p("split")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Button variant="secondary" size="sm" onClick={() => change({ ...setup, tips: GECKO_TIPS })}>
            {p("as_gecko")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PaneView setup={setup} shown={shown} drop={drop} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForceChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gecko.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GeckoSliders setup={setup} onSetup={change} />
          <GeckoReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
