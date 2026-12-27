import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MotionsilenceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/motionsilence";
import { ExhibitFrame } from "./exhibit-frame";
import { MotionsilenceMatch } from "./motionsilence-match";
import { MotionsilenceComputed, MotionsilenceModel, MotionsilenceTrick } from "./motionsilence-sections";
import { LOOKS, RingView, ThresholdView, type Look } from "./motionsilence-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DOTS,
  PERIOD_S,
  SPEED_DEG_S,
  TURN_S,
  figures,
  starts,
  type MotionsilenceFigures,
  type Ring,
} from "./simulate/motionsilence";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The draw the dots' first colours come from. */
const SEED = 2011;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Motion hides the change (`experiments.motionsilence`): a ring of dots, each always changing its colour; the reader turns the
 * ring and the change seems to stop, from a speed on that was measured. Then his own measurement. From the browser port
 * (`simulate/motionsilence.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults; the
 * result stays on the page.
 */
export function MotionsilencePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.motionsilence as MotionsilenceRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="motionsilence"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.motionsilence.at.ring")}</p>
          <p>{t("experiments.motionsilence.at.do")}</p>
          <p>{t("experiments.motionsilence.at.private")}</p>
        </>
      }
      whatHappens={<MotionsilenceModel />}
      computed={<MotionsilenceComputed />}
      sweetSpot={<MotionsilenceTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MotionsilencePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** How far the dots have gone in their round and the ring has turned, °. */
interface Moment {
  cycle: number;
  angle: number;
}
const FIRST: Moment = { cycle: 0, angle: 0 };

const moved = (at: Moment, dt: number, ring: Ring, turning: boolean): Moment => ({
  cycle: at.cycle + dt / ring.period_s,
  angle: (at.angle + (turning ? ring.speed_deg_s * dt : 0)) % 360,
});

/** The ring turning for three seconds and standing for three, for the overview. */
export function MotionsilencePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.motionsilence as MotionsilenceRequest | undefined;
  return start ? <PreviewRing start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRing({ start, paused }: { start: Ring; paused: boolean }) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview: true, paused });
  const begin = useMemo(() => starts(start.dots, SEED), [start.dots]);
  const [at, setAt] = useState({ ...FIRST, clock: 0 });
  useFrameLoop(running, (dt) =>
    setAt((now) => ({
      ...moved(now, dt, start, Math.floor(now.clock / TURN_S) % 2 === 0),
      clock: now.clock + dt,
    })),
  );
  return (
    <RingView
      begin={begin}
      cycle={at.cycle}
      angle={at.angle}
      look="colour"
      label={t("experiments.motionsilence.view")}
    />
  );
}

/** The turning, the time of a dot's round and the number of dots. */
function RingSliders({ ring, onRing }: { ring: Ring; onRing: (next: Partial<Ring>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.motionsilence.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="°/s"
        value={ring.speed_deg_s}
        min={SPEED_DEG_S[0]}
        max={SPEED_DEG_S[1]}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onRing({ speed_deg_s: clamp(v, SPEED_DEG_S) })}
      />
      <SliderField
        label={p("period")}
        unit="s"
        value={ring.period_s}
        min={PERIOD_S[0]}
        max={PERIOD_S[1]}
        step={0.1}
        digits={1}
        marks={[4]}
        hint={p("period_hint")}
        onChange={(v) => onRing({ period_s: clamp(v, PERIOD_S) })}
      />
      <SliderField
        label={p("dots")}
        unit=""
        value={ring.dots}
        min={DOTS[0]}
        max={DOTS[1]}
        step={1}
        digits={0}
        marks={[10, 12, 18, 24]}
        hint={p("dots_hint")}
        onChange={(v) => onRing({ dots: Math.round(clamp(v, DOTS)) })}
      />
    </>
  );
}

function RingTiles({ shown }: { shown: MotionsilenceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.motionsilence.play.${key}`, values);
  const ms = (s: number | null) => (s === null ? null : 1000 * s);
  return (
    <Figures
      tiles={[
        { key: "threshold", label: p("threshold_tile"), value: shown.threshold_deg_s, digits: 1, unit: "°/s" },
        { key: "turns", label: p("turns_tile"), value: shown.threshold_turns_s, digits: 2, unit: "1/s" },
        { key: "index", label: p("index_tile"), value: shown.index, digits: 2 },
        { key: "eye", label: p("eye_tile"), value: shown.eye_deg_s, digits: 1, unit: "°/s" },
        {
          key: "threshold_eye",
          label: p("threshold_eye_tile"),
          value: shown.threshold_eye_deg_s,
          digits: 1,
          unit: "°/s",
        },
        { key: "replace", label: p("replace_tile"), value: ms(shown.replace_s), digits: 0, unit: "ms" },
        {
          key: "stay",
          label: p("stay_tile"),
          value: ms(shown.stay_s),
          digits: 0,
          unit: "ms",
          note: p("stay_note", { share: formatNumber(100 * shown.stay_share, 1, locale) }),
        },
        { key: "distance", label: p("distance_tile"), value: shown.distance_widths, digits: 1 },
      ]}
    />
  );
}

/** What the reader is told: the ring stands, turns too slowly, or fast enough to hide the change. */
function useStatus(ring: Ring, shown: MotionsilenceFigures, turning: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const kind = !turning ? "stands" : shown.silenced ? "hidden" : "seen";
  return t(`experiments.motionsilence.play.status.${kind}`, {
    period: formatNumber(ring.period_s, 1, locale),
    speed: formatNumber(ring.speed_deg_s, 0, locale),
    threshold: formatNumber(shown.threshold_deg_s, 1, locale),
  });
}

function MotionsilencePlay({ start }: { start: Ring }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.motionsilence.play.${key}`);
  const [ring, setRing] = useState<Ring>(start);
  const [look, setLook] = useState<Look>("colour");
  const [asked, setAsked] = useState(false);
  const [at, setAt] = useState(FIRST);
  const { running, setRunning } = useRunning({});
  const turning = asked && ring.speed_deg_s > 0;
  const shown = useMemo(() => figures(ring), [ring]);
  const begin = useMemo(() => starts(ring.dots, SEED), [ring.dots]);
  const status = useStatus(ring, shown, turning);
  useFrameLoop(running, (dt) => setAt((now) => moved(now, dt, ring, turning)));

  // A check case's "Set it up": its ring, turning or standing as the reader left it.
  useCheckSetting("motionsilence", (setting) => {
    const n = (key: "dots" | "period_s" | "speed_deg_s") => settingNumber(setting, key, ring[key]);
    setRing({ dots: Math.round(n("dots")), period_s: n("period_s"), speed_deg_s: n("speed_deg_s") });
    return true;
  });

  return (
    <>
      <WidgetCard
        title={p("title")}
        hint={p("hint")}
        actions={
          <>
            <Button
              size="sm"
              disabled={ring.speed_deg_s === 0}
              onClick={() => {
                setAsked(!turning);
                setRunning(true);
              }}
            >
              {p(turning ? "halt" : "turn")}
            </Button>
            <RunPauseButton running={running} onRunningChange={setRunning} started={at.cycle > 0} />
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
          <div className={SIDE.top}>
            <ToggleGroup
              label={p("look")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={look}
              onChange={(next: Look) => setLook(next)}
              options={LOOKS.map((key) => ({ value: key, label: p(`looks.${key}`) }))}
            />
          </div>
          <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
            <figure className="space-y-1">
              <RingView
                begin={begin}
                cycle={at.cycle}
                angle={at.angle}
                look={look}
                label={t("experiments.motionsilence.view")}
              />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <ThresholdView ring={ring} turning={turning} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.motionsilence.chart.caption")}
              </figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <p className="text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <RingSliders ring={ring} onRing={(next) => setRing((now) => ({ ...now, ...next }))} />
            <RingTiles shown={shown} />
          </div>
        </div>
      </WidgetCard>
      <MotionsilenceMatch
        // Another ring ends the match that is on: it would change under the visitor's eyes.
        key={`${ring.dots}-${ring.period_s}-${ring.speed_deg_s}`}
        ring={ring}
        begin={begin}
        look={look}
      />
    </>
  );
}
