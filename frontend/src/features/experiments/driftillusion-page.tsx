import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DriftillusionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/driftillusion";
import { DriftillusionComputed, DriftillusionModel, DriftillusionTrick } from "./driftillusion-sections";
import { GreyMap, WheelsView } from "./driftillusion-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CURVES,
  figures,
  MEASURED_DEG_S,
  OPPOSITE,
  STEEPNESS,
  STRONGEST,
  type Curve,
  type DriftFigures,
  type Pattern,
} from "./simulate/driftillusion";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const GREY = [0, 100] as const;
/** How fast the wheels may be turned back, degrees a second either way. */
const TURN = [-3, 3] as const;
/** The picture gone for so long, and as long again before it may go once more, in seconds: far from any flicker. */
const GONE_S = 0.6;
const REST_S = 0.6;
/** The preview: there for so long before it goes for a moment. */
const PREVIEW_THERE_S = 5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * It stands still and yet it turns (`experiments.driftillusion`): two wheels of black, dark grey, white and light
 * grey that seem to turn, and what a row of simple motion detectors makes of the same greys, from the browser port
 * (`simulate/driftillusion.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults; what the reader sees and sets stays on the page.
 */
export function DriftillusionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.driftillusion as DriftillusionRequest | undefined) ?? null;
  const [chosen, setPattern] = useState<Pattern | null>(null);
  const pattern = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="driftillusion"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.driftillusion.at.wheels")}</p>
          <p>{t("experiments.driftillusion.at.look")}</p>
          <p>{t("experiments.driftillusion.at.history")}</p>
        </>
      }
      whatHappens={<DriftillusionModel />}
      computed={<DriftillusionComputed />}
      sweetSpot={<DriftillusionTrick pattern={pattern} />}
    >
      {defaults.isPending || !start || !pattern ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DriftillusionPlay pattern={pattern} onPattern={setPattern} startTurn={start.turn_deg_s} />
      )}
    </ExhibitFrame>
  );
}

/** The two wheels, gone for a moment now and then, for the overview. */
export function DriftillusionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.driftillusion as DriftillusionRequest | undefined;
  return start ? <PreviewRun pattern={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ pattern, paused }: { pattern: Pattern; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <WheelsView pattern={pattern} turnedDeg={0} gone={clock % (PREVIEW_THERE_S + GONE_S) > PREVIEW_THERE_S} />;
}

/** The greys and the curve a check case asks for, over the reader's. */
function patternFrom(was: Pattern, setting: CheckSetting): Pattern {
  const n = (key: "first_percent" | "second_percent" | "steepness") => settingNumber(setting, key, was[key]);
  return {
    first_percent: n("first_percent"),
    second_percent: n("second_percent"),
    curve: CURVES.find((curve) => curve === setting.curve) ?? was.curve,
    steepness: n("steepness"),
  };
}

/** What the model says of these greys: which way, or why neither. */
function saying(pattern: Pattern, shown: DriftFigures): string {
  if (shown.direction !== 0) return shown.direction > 0 ? "along" : "against";
  if (pattern.curve === "straight") return "straight";
  return pattern.first_percent === pattern.second_percent ? "equal" : "balanced";
}

function DriftillusionSliders({
  pattern,
  onChange,
  turn,
  onTurn,
}: {
  pattern: Pattern;
  onChange: (change: Partial<Pattern>) => void;
  turn: number;
  onTurn: (degS: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.driftillusion.play.${key}`);
  return (
    <>
      <SliderField
        label={p("first")}
        unit="%"
        value={pattern.first_percent}
        min={GREY[0]}
        max={GREY[1]}
        step={1}
        digits={0}
        marks={[STRONGEST[0], OPPOSITE[0]]}
        hint={p("grey_hint")}
        onChange={(v) => onChange({ first_percent: Math.round(clamp(v, GREY)) })}
      />
      <SliderField
        label={p("second")}
        unit="%"
        value={pattern.second_percent}
        min={GREY[0]}
        max={GREY[1]}
        step={1}
        digits={0}
        marks={[STRONGEST[1], OPPOSITE[1]]}
        onChange={(v) => onChange({ second_percent: Math.round(clamp(v, GREY)) })}
      />
      <SliderField
        label={p("turn")}
        unit="°/s"
        value={turn}
        min={TURN[0]}
        max={TURN[1]}
        step={0.1}
        digits={1}
        marks={[0, MEASURED_DEG_S]}
        hint={p("turn_hint")}
        onChange={(v) => onTurn(clamp(v, TURN))}
      />
      <SliderField
        label={p("steepness")}
        unit=""
        value={pattern.steepness}
        min={STEEPNESS[0]}
        max={STEEPNESS[1]}
        step={0.5}
        digits={1}
        hint={p("steepness_hint")}
        disabled={pattern.curve === "straight"}
        onChange={(v) => onChange({ steepness: clamp(v, STEEPNESS) })}
      />
    </>
  );
}

/** What pulls each way, what is left, and how much of the curve's most that is. */
function DriftillusionTiles({ shown }: { shown: DriftFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.driftillusion.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "along", label: p("along_tile"), value: shown.along, digits: 2, note: p("along_note") },
        { key: "against", label: p("against_tile"), value: shown.against, digits: 2, note: p("against_note") },
        { key: "net", label: p("net_tile"), value: shown.net, digits: 3, note: p("net_note") },
        {
          key: "share",
          label: p("share_tile"),
          value: shown.share === null ? null : 100 * shown.share,
          digits: 0,
          unit: "%",
          note: p("share_note"),
        },
      ]}
    />
  );
}

function DriftillusionPlay({
  pattern,
  onPattern,
  startTurn,
}: {
  pattern: Pattern;
  onPattern: (next: Pattern) => void;
  startTurn: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.driftillusion.play.${key}`, o);
  // The wheels really stand still until the reader turns them.
  const { running, setRunning } = useRunning({ initially: false });
  const [turn, setTurn] = useState(startTurn);
  const [turnedDeg, setTurnedDeg] = useState(0);
  // Seconds until the picture may go again: gone for the first of them, then back.
  const [wait, setWait] = useState(0);
  const shown = figures(pattern);

  useFrameLoop(running, (dt) => setTurnedDeg((was) => (was + turn * dt) % 360));
  useFrameLoop(wait > 0, (dt) => setWait((was) => Math.max(0, was - dt)));

  // A check case's "Set it up": its greys and curve, the wheels at rest.
  useCheckSetting("driftillusion", (setting) => {
    setRunning(false);
    setTurnedDeg(0);
    onPattern(patternFrom(pattern, setting));
    return true;
  });

  const change = (next: Partial<Pattern>) => onPattern({ ...pattern, ...next });
  const swap = () => change({ first_percent: pattern.second_percent, second_percent: pattern.first_percent });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={wait > 0} onClick={() => setWait(GONE_S + REST_S)}>
            {p("blink")}
          </Button>
          <RunPauseButton running={running} started={turnedDeg !== 0} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={swap}>
            {p("swap")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("curve")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pattern.curve}
            onChange={(curve: Curve) => change({ curve })}
            options={CURVES.map((curve) => ({ value: curve, label: p(`curves.${curve}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WheelsView pattern={pattern} turnedDeg={turnedDeg} gone={wait > REST_S} />
            <figcaption className="text-center text-caption text-muted">
              {p(running && turn !== 0 ? "caption_turning" : "caption_still")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <GreyMap pattern={pattern} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.driftillusion.map.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${saying(pattern, shown)}`, {
              first: formatNumber(pattern.first_percent, 0, locale),
              second: formatNumber(pattern.second_percent, 0, locale),
            })}
          </p>
          <DriftillusionSliders pattern={pattern} onChange={change} turn={turn} onTurn={setTurn} />
          <DriftillusionTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
