import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GongRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gong";
import { ExhibitFrame } from "./exhibit-frame";
import { GongComputed, GongModel, GongTrick } from "./gong-sections";
import { BrightnessChart, ShareView, SheetView } from "./gong-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  CONTACT_S,
  figures,
  FORCE_N,
  RUN_S,
  STEPS_PER_S,
  THICKNESS_M,
  type GongFigures,
  type Motion,
  type Stroke,
} from "./simulate/gong";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sheet is shown ten times slower than it swings; a frame that came late makes up a tenth of a second at most. */
const SLOWED = 10;
const FRAME_S = 0.1;
const END = RUN_S * STEPS_PER_S;
/** The two buttons' strokes (N). */
const SOFT_N = 10;
const HARD_N = 80;
/** From how many times the first reading on the status line speaks of blooming, and of a little brighter. */
const BLOOMS = 2;
const LITTLE = 1.2;
/** The preview begins on the way, where the fine waves are there already (steps). */
const PREVIEW_FROM = 3000;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The motion a frame of `dt` seconds later, never past the run's end. */
function framed(stroke: Stroke, motion: Motion, dt: number): Motion {
  const steps = Math.max(1, Math.round((Math.min(dt, FRAME_S) * STEPS_PER_S) / SLOWED));
  return advance(stroke, motion, Math.min(steps, END - motion.steps));
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.gong.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The gong that blooms (`experiments.gong`): a flat steel sheet struck in the middle, its energy spreading from the lowest
 * note to the high ones after a hard stroke and staying put after a soft one, from the browser port (`simulate/gong.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GongPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gong as GongRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gong"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gong.at.stand")}</p>
          <p>{t("experiments.gong.at.hear")}</p>
          <p>{t("experiments.gong.at.twin")}</p>
        </>
      }
      whatHappens={<GongModel />}
      computed={<GongComputed />}
      sweetSpot={<GongTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GongPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hard stroke, again and again, for the overview. */
export function GongPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gong as GongRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Stroke } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [motion, setMotion] = useState(() => advance(start, begin(), PREVIEW_FROM));
  useFrameLoop(running, (dt) => setMotion(motion.steps >= END ? begin() : framed(start, motion, dt)));
  return <SheetView stroke={start} motion={motion} />;
}

/** The push, how long the beater touches the sheet, and the sheet's thickness. */
function GongSliders({ stroke, onChange }: { stroke: Stroke; onChange: (change: Partial<Stroke>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("force")}
        unit="N"
        value={stroke.force_n}
        min={FORCE_N[0]}
        max={FORCE_N[1]}
        step={1}
        digits={0}
        hint={p("force_hint")}
        onChange={(v) => onChange({ force_n: clamp(v, FORCE_N) })}
      />
      <SliderField
        label={p("contact")}
        unit="ms"
        value={stroke.contact_s * 1000}
        min={CONTACT_S[0] * 1000}
        max={CONTACT_S[1] * 1000}
        step={1}
        digits={0}
        hint={p("contact_hint")}
        onChange={(v) => onChange({ contact_s: clamp(v / 1000, CONTACT_S) })}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={stroke.thickness_m * 1000}
        min={THICKNESS_M[0] * 1000}
        max={THICKNESS_M[1] * 1000}
        step={0.1}
        digits={1}
        hint={p("thickness_hint")}
        onChange={(v) => onChange({ thickness_m: clamp(v / 1000, THICKNESS_M) })}
      />
    </>
  );
}

/** The mean frequency then and now, the high modes' share, the swing and the energy left. */
function GongTiles({ shown }: { shown: GongFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "first", label: p("first"), value: shown.first_hz, digits: 0, unit: "Hz" },
        { key: "now", label: p("now"), value: shown.now_hz, digits: 0, unit: "Hz" },
        {
          key: "high",
          label: p("high"),
          value: shown.high_share === null ? null : shown.high_share * 100,
          digits: 0,
          unit: "%",
        },
        { key: "energy", label: p("energy"), value: shown.energy_j * 1000, digits: 1, unit: "mJ" },
        { key: "swing", label: p("swing"), value: shown.swing_thicknesses, digits: 1 },
        { key: "lowest", label: p("lowest"), value: shown.lowest_hz, digits: 0, unit: "Hz" },
      ]}
    />
  );
}

/** What the line above the sliders says of a stroke that is not moving. */
function statusOf(shown: GongFigures): "wait" | "early" | "bloom" | "little" | "plain" {
  if (shown.seconds === 0) return "wait";
  if (shown.first_hz === null || shown.now_hz === null) return "early";
  const times = shown.now_hz / shown.first_hz;
  return times >= BLOOMS ? "bloom" : times >= LITTLE ? "little" : "plain";
}

function GongPlay({ start }: { start: Stroke }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The sheet waits for the first stroke.
  const { running, setRunning } = useRunning({ initially: false });
  const [stroke, setStroke] = useState<Stroke>(start);
  const [motion, setMotion] = useState<Motion>(begin);
  const done = motion.steps >= END;
  const shown = useMemo(() => figures(stroke, motion), [stroke, motion]);

  useFrameLoop(running, (dt) => {
    const next = framed(stroke, motion, dt);
    setMotion(next);
    if (next.steps >= END) setRunning(false);
  });

  /** Another stroke or sheet waits at rest until it is struck. */
  const change = (next: Partial<Stroke>) => {
    setStroke((was) => ({ ...was, ...next }));
    setMotion(begin());
    setRunning(false);
  };

  /** Strikes; for a reader who asked for reduced motion the two seconds are over at once. */
  const strike = (next: Stroke) => {
    const moves = startsRunning();
    setStroke(next);
    setMotion(moves ? begin() : advance(next, begin(), END));
    setRunning(moves);
  };

  // A check case's "Set it up": its stroke and sheet, struck.
  useCheckSetting("gong", (setting) => {
    strike({
      force_n: settingNumber(setting, "force_n", stroke.force_n),
      contact_s: settingNumber(setting, "contact_s", stroke.contact_s),
      thickness_m: settingNumber(setting, "thickness_m", stroke.thickness_m),
    });
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) strike(stroke);
    else setRunning(on);
  };
  const says = running
    ? p("status.running")
    : p(`status.${statusOf(shown)}`, { first: n(shown.first_hz ?? 0, 0), now: n(shown.now_hz ?? 0, 0) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={motion.steps > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setMotion(begin())} onRunningChange={setRunning} />
          <Button size="sm" onClick={() => strike({ ...stroke, force_n: SOFT_N })}>
            {p("soft")}
          </Button>
          <Button size="sm" onClick={() => strike({ ...stroke, force_n: HARD_N })}>
            {p("hard")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SheetView stroke={stroke} motion={motion} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              <ShareView stroke={stroke} motion={motion} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.gong.shares.caption")}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <BrightnessChart strokes={[{ stroke, motion }]} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.gong.brightness.caption")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <GongSliders stroke={stroke} onChange={change} />
          <GongTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
