import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CabbageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CabbageComputed, CabbageModel, CabbageTrick } from "./cabbage-sections";
import { GlassView, LightChart, ShareChart } from "./cabbage-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cabbage";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FORM_NAMES,
  LIQUIDS,
  PHS,
  STRENGTHS,
  VISIBLE_NM,
  figures,
  type CabbageFigures,
  type Setup,
} from "./simulate/cabbage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the pH climbs on the run, a second. */
const PACE = 1;
/** The preview goes up and down between these, and starts where it is green after its first seconds. */
const PREVIEW = { from: 1, to: 13, start: 8.5 } as const;
const LIQUID_NAMES = Object.keys(LIQUIDS) as (keyof typeof LIQUIDS)[];

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The preview's pH: up and down again, without a jump. */
function swinging(clock: number): number {
  const span = PREVIEW.to - PREVIEW.from;
  const way = (PREVIEW.start - PREVIEW.from + clock * PACE) % (2 * span);
  return PREVIEW.from + (way < span ? way : 2 * span - way);
}

/**
 * Red cabbage, blue cabbage (`experiments.cabbage`): a glass of juice that changes its colour with the pH,
 * from the browser port (`simulate/cabbage.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function CabbagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cabbage as CabbageRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cabbage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cabbage.at.juice")}</p>
          <p>{t("experiments.cabbage.at.ph")}</p>
          <p>{t("experiments.cabbage.at.kitchen")}</p>
        </>
      }
      whatHappens={<CabbageModel />}
      computed={<CabbageComputed />}
      sweetSpot={<CabbageTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CabbagePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The juice through all its colours and back, for the overview. */
export function CabbagePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cabbage as CabbageRequest | undefined;
  return start ? <CabbagePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is poured in: each button sets the glass to its liquid's pH. */
function Liquids({ ph, onPour }: { ph: number; onPour: (ph: number) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("experiments.cabbage.play.pour")} className="flex flex-wrap gap-2">
      {LIQUID_NAMES.map((name) => (
        <Button
          key={name}
          variant="secondary"
          size="sm"
          aria-pressed={ph === LIQUIDS[name]}
          onClick={() => onPour(LIQUIDS[name])}
        >
          {t(`experiments.cabbage.liquids.${name}`)}
        </Button>
      ))}
    </div>
  );
}

/** What the glass looks like, and which form of the dye makes it so. */
function Status({ setup, shown }: { setup: Setup; shown: CabbageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [red, purple, blue, yellow] = shown.shares.map((share) => formatNumber(100 * share, 0, locale));
  return (
    <StatusLine>
      {t(`experiments.cabbage.play.status.${shown.word}`, {
        ph: formatNumber(setup.ph, 2, locale),
        red,
        purple,
        blue,
        yellow,
      })}
    </StatusLine>
  );
}

function CabbageTiles({ shown }: { shown: CabbageFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cabbage.play.${key}`);
  return (
    <Figures
      tiles={[
        ...FORM_NAMES.map((name, i) => ({
          key: name,
          label: p(`form_${name}`),
          value: 100 * shown.shares[i],
          digits: 1,
          unit: "%",
        })),
        ...(["violet", "green", "red"] as const).map((light, i) => ({
          key: `light_${light}`,
          label: p(`light_${light}`),
          value: 100 * shown.passes[i],
          digits: 1,
          unit: "%",
        })),
        {
          key: "most",
          label: p("most"),
          value: shown.most_nm,
          digits: 0,
          unit: "nm",
          note: shown.most_nm === VISIBLE_NM[0] ? p("most_edge") : undefined,
        },
      ]}
    />
  );
}

/** The play: the glass and its two charts, what is poured in, the sliders and the figures. */
function CabbagePlay({ start, preview = false, paused = false }: { start: CabbageRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [chosen, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const setup = preview ? { ...chosen, ph: swinging(clock) } : chosen;
  const shown = figures(setup);
  const over = setup.ph >= PHS[1];

  useFrameLoop(running, (dt) => {
    if (preview) setClock(clock + dt);
    else if (over) setRunning(false);
    else setSetup({ ...setup, ph: Math.min(PHS[1], setup.ph + PACE * dt) });
  });

  /** Sets the pH by hand, which stops the run. */
  const pour = (ph: number) => {
    setRunning(false);
    setSetup({ ...setup, ph: clamp(ph, PHS) });
  };
  /** Run at the end starts from the sour side again. */
  const go = (on: boolean) => {
    if (on && over) setSetup({ ...setup, ph: PHS[0] });
    setRunning(on);
  };

  // A check case's "Set it up": its pH and its strength.
  useCheckSetting("cabbage", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup({
      ph: settingNumber(setting, "ph", setup.ph),
      strength_umol_l: settingNumber(setting, "strength_umol_l", setup.strength_umol_l),
    });
    return true;
  });

  const scene = <GlassView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.cabbage.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} />
          <RestartButton onClick={() => setSetup({ ...setup, ph: PHS[0] })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Liquids ph={setup.ph} onPour={pour} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LightChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cabbage.light.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ShareChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cabbage.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("ph")}
              unit=""
              value={setup.ph}
              min={PHS[0]}
              max={PHS[1]}
              step={0.05}
              digits={2}
              marks={[7]}
              hint={p("ph_hint")}
              onChange={pour}
            />
          </div>
          <SliderField
            label={p("strength")}
            unit="µmol/L"
            value={setup.strength_umol_l}
            min={STRENGTHS[0]}
            max={STRENGTHS[1]}
            step={1}
            digits={0}
            hint={p("strength_hint")}
            onChange={(v) => setSetup({ ...setup, strength_umol_l: clamp(v, STRENGTHS) })}
          />
          <CabbageTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
