import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DropjetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dropjet";
import { DropjetComputed, DropjetModel, DropjetTrick } from "./dropjet-sections";
import { SceneView, SpeedChart } from "./dropjet-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, HEIGHT_CM, moment, NEEDLE_CM, type DropjetFigures, type Setup } from "./simulate/dropjet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** It is shown this many times slower than in truth. */
const SLOW = 100;
/** The drop comes into the picture at most this far above the level, mm. */
const FROM_MM = 19;
/** How long the preview stays at the end, in seconds shown, before it begins anew. */
const PREVIEW_REST_S = 1.5;
/** Jets faster than the drop by less than this are not told as faster: 1.0 is what the page would print. */
const FASTER = 1.05;
const NBSP = "\u00a0";

/**
 * The drop that jumps back (`experiments.dropjet`): the reader lets a drop fall into a pool from a height of his and sees crater, jet and the
 * drop off its tip, from the browser port (`simulate/dropjet.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function DropjetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dropjet as DropjetRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="dropjet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dropjet.at.drop")}</p>
          <p>{t("experiments.dropjet.at.page")}</p>
        </>
      }
      whatHappens={<DropjetModel />}
      computed={<DropjetComputed />}
      sweetSpot={<DropjetTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DropjetPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drop falls, digs its crater and jumps back, again and again, for the overview. */
export function DropjetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dropjet as DropjetRequest | undefined;
  if (!start) return <PreviewPending />;
  return <DropjetPlay start={start} preview paused={paused} />;
}

/** What comes of this fall: no jet, a slow one, a needle, either of the two, or the whole crater's. */
function useStatus(setup: Setup, shown: DropjetFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const speed = (v: number) => `${formatNumber(v, 1, locale)}${NBSP}m/s`;
  let key: string = shown.regime;
  if (key === "needle" && shown.times < FASTER) key = "mixed";
  // Without a jet each liquid has a bound of its own.
  if (key === "none" && setup.liquid === "ethanol") key = "none_ethanol";
  return t(`experiments.dropjet.play.status.${key}`, {
    height: `${formatNumber(setup.height_cm, 1, locale)}${NBSP}cm`,
    impact: speed(shown.impact_ms),
    jet: speed(shown.jet_ms),
    low: speed(shown.jet_low_ms),
    high: speed(shown.jet_high_ms),
    times: formatNumber(shown.times, 1, locale),
  });
}

/** The figures; those that a fall without a jet, a needle or ethanol does not have are left out. */
function DropjetTiles({ shown }: { shown: DropjetFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) =>
    value === null ? [] : [{ key, label: t(`experiments.dropjet.play.tiles.${key}`), value, digits, unit }];
  const jets = shown.regime === "none" ? null : shown;
  // A needle's droplet carries hundredths of a per cent.
  const fine = shown.drop_pct !== null && shown.drop_pct < 1 ? 2 : 0;
  return (
    <Figures
      tiles={[
        ...tile("impact", shown.impact_ms, 1, "m/s"),
        ...tile(shown.crater_pct === null ? "crater_rough" : "crater", shown.crater_mm, 1, "mm"),
        ...tile("opening", shown.opening_ms, 0, "ms"),
        ...tile("crater_pct", shown.crater_pct, 0, "%"),
        ...tile("jet", jets && jets.jet_ms, 1, "m/s"),
        ...tile("low", jets && jets.jet_low_ms, 1, "m/s"),
        ...tile("high", jets && jets.jet_high_ms, 1, "m/s"),
        ...tile("rule", shown.regime === "cavity" ? shown.rule_ms : null, 1, "m/s"),
        ...tile("rise", shown.rise_cm, 1, "cm"),
        ...tile("drop", shown.drop_mm, 1, "mm"),
        ...tile("drop_pct", shown.drop_pct, fine, "%"),
      ]}
    />
  );
}

function DropjetPlay({ start, preview = false, paused = false }: { start: DropjetRequest } & PreviewMode) {
  const { t } = useTranslation();
  // It waits for the reader: letting the drop go is his.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  /** Milliseconds of the scene since the drop came into the picture. */
  const [elapsed, setElapsed] = useState(0);
  const shown = figures(setup);
  const lead = Math.min(FROM_MM, 10 * setup.height_cm) / shown.impact_ms;
  const whole = lead + shown.end_ms;
  const ended = elapsed >= whole;
  const tMs = Math.min(elapsed, whole) - lead;
  const status = useStatus(setup, shown);

  useFrameLoop(running && (preview || !ended), (dt) =>
    setElapsed((before) => {
      const next = before + (1000 * dt) / SLOW;
      return preview && next > whole + (1000 * PREVIEW_REST_S) / SLOW ? 0 : next;
    }),
  );

  /** Another fall or liquid: the drop is held up again. */
  const change = (next: Setup) => {
    setRunning(false);
    setElapsed(0);
    setSetup(next);
  };

  // A check case's "Set it up".
  useCheckSetting("dropjet", (setting) => {
    if (preview) return false;
    change({
      height_cm: settingNumber(setting, "height_cm", setup.height_cm),
      liquid: setting.liquid === "ethanol" ? "ethanol" : "water",
    });
    return true;
  });

  const scene = <SceneView shown={shown} now={moment(shown, tMs)} tMs={tMs} slow={SLOW} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.dropjet.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            started={elapsed > 0}
            disabled={ended}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => setElapsed(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...setup, height_cm: NEEDLE_CM[setup.liquid] })}
          >
            {p("needle")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("liquid")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.liquid}
            onChange={(chosen: string) => {
              if (chosen === "water" || chosen === "ethanol") change({ ...setup, liquid: chosen });
            }}
            options={(["water", "ethanol"] as const).map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dropjet.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("height")}
            unit="cm"
            value={setup.height_cm}
            min={HEIGHT_CM[0]}
            max={HEIGHT_CM[1]}
            step={0.5}
            digits={1}
            hint={p("height_hint")}
            onChange={(height_cm) => change({ ...setup, height_cm })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DropjetTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
