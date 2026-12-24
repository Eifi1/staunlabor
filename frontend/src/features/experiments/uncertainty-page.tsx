import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { UncertaintyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/uncertainty";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  isTraveller,
  LEAST_SCREEN_M,
  MOST_SCREEN_M,
  TRAVELLERS,
  type Setup,
  type SlitFigures,
  type Traveller,
} from "./simulate/uncertainty";
import { SIDE } from "./stage";
import { UncertaintyComputed, UncertaintyModel, UncertaintyTrick } from "./uncertainty-sections";
import { SceneView, widthText, widthUnit, WidthChart } from "./uncertainty-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The run closes the slit from its widest to its narrowest in this long, s, and opens it again as fast. */
const SWEEP_S = 7;
/** The slit counts as the one with the narrowest spot within this share of it. */
const NEAR_BEST = 0.05;
/** The preview's slit begins here, µm, on its way to closed. */
const PREVIEW_FROM_UM = 1000;
/** The screen stands here, m, when another traveller is chosen: the light's as the page begins, the
 *  electrons' as on their own page, the molecules' as in Vienna. */
const SCREEN_M: Record<Traveller, number> = { light: 2, electron: 1, c70: 1.33 };

const clamp = (v: number, least: number, most: number) => Math.min(most, Math.max(least, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const asked = String(setting.traveller);
  const traveller = isTraveller(asked) ? asked : current.traveller;
  const [, , least, most] = TRAVELLERS[traveller];
  return {
    traveller,
    slit_um: clamp(settingNumber(setting, "slit_um", current.slit_um), least, most),
    screen_m: settingNumber(setting, "screen_m", current.screen_m),
  };
}

/** The slit `dt` seconds on, each second the same share narrower or wider; at an end it turns round. */
function onward(setup: Setup, closing: boolean, dt: number): { slit_um: number; closing: boolean } {
  const [, , least, most] = TRAVELLERS[setup.traveller];
  const slit = setup.slit_um * (most / least) ** ((closing ? -dt : dt) / SWEEP_S);
  if (slit <= least) return { slit_um: least, closing: false };
  if (slit >= most) return { slit_um: most, closing: true };
  return { slit_um: slit, closing };
}

/**
 * The narrower, the wider (`experiments.uncertainty`): a slit is closed on light, electrons or
 * molecules, and the spot behind it shrinks and then grows, from the browser port
 * (`simulate/uncertainty.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function UncertaintyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.uncertainty as UncertaintyRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="uncertainty"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.uncertainty.at.slit")}</p>
          <p>{t("experiments.uncertainty.at.wider")}</p>
          <p>{t("experiments.uncertainty.at.you")}</p>
        </>
      }
      whatHappens={<UncertaintyModel />}
      computed={<UncertaintyComputed />}
      sweetSpot={<UncertaintyTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <UncertaintyPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The slit closing on red light and opening again, for the overview. */
export function UncertaintyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.uncertainty as UncertaintyRequest | undefined;
  if (!start) return <PreviewPending />;
  return <UncertaintyPlay setup={{ ...start, slit_um: PREVIEW_FROM_UM }} preview paused={paused} />;
}

/** What the reader is told: how wide slit and spot are, and what closing the slit does from here. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: SlitFigures,
  locale: string,
) {
  const wide = (um: number) => widthText(setup.traveller, um, locale);
  const s = (key: string) =>
    t(`experiments.uncertainty.play.status.${key}`, { slit: wide(setup.slit_um), half: wide(shown.half_um) });
  const off = setup.slit_um / shown.best_slit_um - 1;
  if (Math.abs(off) <= NEAR_BEST) return s("best");
  if (off < 0) return s("fan");
  return s("shadow");
}

/** What flies through, the slit's width and the screen's distance. */
function UncertaintySliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.uncertainty.play.${key}`);
  const [, , least, most] = TRAVELLERS[setup.traveller];
  const unit = widthUnit(setup.traveller);
  const inUnit = unit === "mm" ? 1000 : 1;
  return (
    <>
      <SliderField
        label={p("slit")}
        unit={unit}
        value={setup.slit_um / inUnit}
        min={least / inUnit}
        max={most / inUnit}
        step={0.01}
        digits={2}
        log
        hint={p("slit_hint")}
        onChange={(v) => onSetup({ slit_um: clamp(v * inUnit, least, most) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.screen_m}
        min={LEAST_SCREEN_M}
        max={MOST_SCREEN_M}
        step={0.01}
        digits={2}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ screen_m: clamp(v, LEAST_SCREEN_M, MOST_SCREEN_M) })}
      />
    </>
  );
}

/** What is seen in words, and the numbers of the setting. */
function UncertaintyReadout({ setup, shown }: { setup: Setup; shown: SlitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.uncertainty.play.${key}`);
  const unit = widthUnit(setup.traveller);
  const wide = (um: number) => {
    const value = unit === "mm" ? um / 1000 : um;
    return { value, digits: value < 9.995 ? 2 : 1, unit };
  };
  // Light has no mass, so no speed sideways: its direction says it.
  const slow = setup.traveller === "c70";
  const sideways =
    shown.sideways_m_s === null
      ? []
      : [
          {
            key: "sideways",
            label: p("sideways"),
            value: shown.sideways_m_s * (slow ? 1000 : 1),
            digits: slow ? 2 : 0,
            unit: slow ? "mm/s" : "m/s",
          },
        ];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "half", label: p("half"), ...wide(shown.half_um) },
          { key: "shadow", label: p("shadow"), ...wide(shown.shadow_um), note: p("shadow_note") },
          {
            key: "angle",
            label: p("angle"),
            value: shown.angle_rad * (unit === "mm" ? 1e3 : 1e6),
            digits: 2,
            unit: unit === "mm" ? "mrad" : "µrad",
          },
          ...sideways,
        ]}
      />
    </>
  );
}

function UncertaintyPlay({
  setup: given,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [closing, setClosing] = useState(true);
  // A preview has no page above it that holds its slit.
  const [own, setOwn] = useState(given);
  const setup = onSetup ? given : own;
  const put = onSetup ?? setOwn;
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = onward(setup, closing, dt);
    setClosing(next.closing);
    put({ ...setup, slit_um: next.slit_um });
  });

  /** The reader's own hand on slit, screen or traveller stops the run. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    put({ ...setup, ...next });
  };

  // A check case's "Set it up": its traveller, slit and screen, held still.
  useCheckSetting("uncertainty", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.uncertainty.play.${key}`);
  const widest = (traveller: Traveller) => TRAVELLERS[traveller][3];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => change({ slit_um: shown.best_slit_um })}>
            {p("best")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setClosing(true);
              put({ ...setup, slit_um: widest(setup.traveller) });
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Select
            label={p("traveller")}
            value={setup.traveller}
            onChange={(e) => {
              const traveller = e.target.value;
              if (!isTraveller(traveller)) return;
              change({ traveller, slit_um: widest(traveller), screen_m: SCREEN_M[traveller] });
            }}
          >
            {(Object.keys(TRAVELLERS) as Traveller[]).map((name) => (
              <option key={name} value={name}>
                {p(`travellers.${name}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WidthChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.uncertainty.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <UncertaintySliders setup={setup} onSetup={change} />
          <UncertaintyReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
