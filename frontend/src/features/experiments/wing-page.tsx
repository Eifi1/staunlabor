import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wing";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  CAMBER_PCT,
  CHORD_M,
  SPEED_M_S,
  THICKNESS_PCT,
  figures,
  type Wing,
  type WingFigures,
} from "./simulate/wing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WingComputed, WingModel, WingTrick } from "./wing-sections";
import { LiftChart, SceneView } from "./wing-views";

/** The dust is drawn so many times slower than it flies. */
const SLOWER = 60;
/** The three wings of the page's comparison: only the shape and the angle, the wind stays. */
const PLATE = { angle_deg: 5, camber_pct: 0, thickness_pct: 0 } as const;
const TURNED = { angle_deg: 8, camber_pct: -4, thickness_pct: 12 } as const;
/** Under these the status speaks of nothing carried, and of both arriving together. */
const NOTHING_KG = 0.5;
const TOGETHER_CM = 1;

/** The wing a check case asks for, over the reader's. */
function wingFrom(current: Wing, setting: CheckSetting): Wing {
  return {
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
    camber_pct: settingNumber(setting, "camber_pct", current.camber_pct),
    thickness_pct: settingNumber(setting, "thickness_pct", current.thickness_pct),
    speed_m_s: settingNumber(setting, "speed_m_s", current.speed_m_s),
  };
}

/**
 * What carries a wing (`experiments.wing`): a wing to tilt and bend in a steady wind, rows of
 * dust that part at it and do not meet again, and what it carries. From the browser port
 * (`simulate/wing.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function WingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.wing as WingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="wing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wing.at.dust")}</p>
          <p>{t("experiments.wing.at.story")}</p>
          <p>{t("experiments.wing.at.try")}</p>
        </>
      }
      whatHappens={<WingModel />}
      computed={<WingComputed />}
      sweetSpot={<WingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The dust passing the page's wing, for the overview. */
export function WingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wing as WingRequest | undefined;
  return start ? <WingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what the wing carries, who is first at the rear edge, and whether
 *  a real wing would still do it. */
function statusOf(s: Say, shown: WingFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(Math.abs(v), digits, locale);
  const kg = shown.carries_kg;
  const load = Math.abs(kg) < NOTHING_KG ? s("nothing") : s(kg > 0 ? "carries" : "presses", { kg: n(kg, 0) });
  const cm = shown.lead_cm;
  const race =
    Math.abs(cm) < TOGETHER_CM
      ? s("together")
      : s(cm > 0 ? "above" : "below", { ms: n(shown.lead_ms, 1), cm: n(cm, 0) });
  return [load, race, ...(shown.strained ? [s("strained")] : [])].join(" ");
}

/** The angle, the bend, the thickness and the wind. */
function WingSliders({ wing, onWing }: { wing: Wing; onWing: (next: Wing) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wing.play.${key}`);
  const slider = (
    key: keyof Wing,
    word: string,
    unit: string,
    [min, max]: readonly [number, number],
    step: number,
    marks: number[],
  ) => (
    <SliderField
      label={p(word)}
      unit={unit}
      value={wing[key]}
      min={min}
      max={max}
      step={step}
      digits={step < 1 ? 1 : 0}
      marks={marks}
      hint={p(`${word}_hint`)}
      onChange={(v) => onWing({ ...wing, [key]: Math.min(max, Math.max(min, v)) })}
    />
  );
  return (
    <>
      {slider("angle_deg", "angle", "°", ANGLE_DEG, 0.5, [0, 10])}
      {slider("camber_pct", "bend", "%", CAMBER_PCT, 0.5, [0])}
      {slider("thickness_pct", "thickness", "%", THICKNESS_PCT, 1, [12])}
      {slider("speed_m_s", "speed", "m/s", SPEED_M_S, 1, [30])}
    </>
  );
}

/** What it carries and what the story would, the lead, the ways and the air sent down. */
function WingTiles({ shown }: { shown: WingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wing.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "carries", label: p("carries_tile"), value: shown.carries_kg, digits: 0, unit: "kg/m²" },
        { key: "story", label: p("story_tile"), value: shown.story_kg, digits: 0, unit: "kg/m²" },
        { key: "lead", label: p("lead_tile"), value: shown.lead_ms, digits: 1, unit: "ms" },
        { key: "way", label: p("way_tile"), value: 100 * (shown.upper / shown.lower - 1), digits: 1, unit: "%" },
        { key: "cl", label: p("cl_tile"), value: shown.cl, digits: 2 },
        { key: "down", label: p("down_tile"), value: shown.down_deg, digits: 1, unit: "°" },
      ]}
    />
  );
}

function WingPlay({ start, preview = false, paused = false }: { start: Wing } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [wing, setWing] = useState<Wing>(start);
  const [clock, setClock] = useState(0);
  // Two grains carried past the wing: once a wing, not once a frame.
  const shown = useMemo(() => figures(wing), [wing]);

  // The clock runs in the wind's times for a chord, so a change of wind lets no row jump.
  useFrameLoop(running, (dt) => setClock((at) => at + (dt * wing.speed_m_s) / (SLOWER * CHORD_M)));

  // A check case's "Set it up": its wing and its wind.
  useCheckSetting("wing", (setting) => {
    if (preview) return false;
    setWing(wingFrom(wing, setting));
    return true;
  });

  const scene = <SceneView wing={wing} shown={shown} clock={clock} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.wing.play.${key}`, o);
  const { angle_deg, camber_pct, thickness_pct } = start;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setWing({ ...wing, angle_deg, camber_pct, thickness_pct })}
          >
            {p("bent")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setWing({ ...wing, ...PLATE })}>
            {p("plate")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setWing({ ...wing, ...TURNED })}>
            {p("turned")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slower: formatNumber(SLOWER, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LiftChart wing={wing} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wing.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WingSliders wing={wing} onWing={setWing} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), shown, locale)}
          </p>
          <WingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
