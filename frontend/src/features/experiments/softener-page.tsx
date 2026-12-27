import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SoftenerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/softener";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FRESH,
  FULL,
  PARTS,
  THROUGH,
  brineRun,
  figures,
  heldBy,
  waterRun,
  type Course,
  type Softener,
} from "./simulate/softener";
import { SoftenerComputed, SoftenerModel, SoftenerTrick } from "./softener-sections";
import { ColumnView, RunChart, type Phase } from "./softener-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.softener.play.status",
  widest: {
    soft: { amount: "000", held: "00" },
  },
};

type Say = (key: string, o?: Record<string, string>) => string;

/** What flows, the beads it began with, and how far the run is, from 0 to `PARTS`. */
interface Play {
  phase: Phase;
  start: readonly number[];
  part: number;
}

const FROM_FRESH: Play = { phase: "water", start: FRESH, part: 0 };
/** How many of a run's parts pass in a second. */
const RATE = 10;
/** The preview begins 40 litres into the water, and turns to brine once the beads are spent. */
const PREVIEW_FROM = 19;
const PREVIEW_TURN = 90;

const SLIDERS = [
  {
    key: "hardness",
    of: "hardness_fh",
    unit: "°fH",
    lo: 5,
    hi: 60,
    step: 1,
    digits: 0,
    log: false,
    marks: [15, 25, 32],
  },
  { key: "resin", of: "resin_l", unit: "L", lo: 0.2, hi: 2, step: 0.1, digits: 1, log: false, marks: [] },
  { key: "salt", of: "salt_g", unit: "g", lo: 10, hi: 300, step: 5, digits: 0, log: false, marks: [] },
  { key: "brine", of: "brine_g_l", unit: "g/L", lo: 2, hi: 300, step: 1, digits: 0, log: true, marks: [100] },
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const startOf = ({ hardness_fh, resin_l, salt_g, brine_g_l }: SoftenerRequest): Softener => ({
  hardness_fh,
  resin_l,
  salt_g,
  brine_g_l,
});

/** The softener a check case asks for, over the reader's. */
function softenerFrom(current: Softener, setting: CheckSetting): Softener {
  const next = { ...current };
  for (const { of, lo, hi } of SLIDERS) next[of] = clamp(settingNumber(setting, of, current[of]), lo, hi);
  return next;
}

/** A check case's run: water through fresh beads or brine through full ones, as far as the case says. */
function playFrom(setting: CheckSetting): Play {
  const part = clamp(settingNumber(setting, "part", 0), 0, PARTS);
  return setting.phase === "brine" ? { phase: "brine", start: FULL, part } : { ...FROM_FRESH, part };
}

/**
 * Lime swapped for salt (`experiments.softener`): a column of beads that takes the lime out of tap water until it is full,
 * and brine that drives the lime off again, from the browser port (`simulate/softener.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SoftenerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const given = defaults.data?.softener as SoftenerRequest | undefined;
  const start = useMemo(() => (given ? startOf(given) : null), [given]);
  const [chosen, setSoftener] = useState<Softener | null>(null);
  const softener = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="softener"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.softener.at.dishwasher")}</p>
          <p>{t("experiments.softener.at.lime")}</p>
          <p>{t("experiments.softener.at.page")}</p>
        </>
      }
      whatHappens={<SoftenerModel />}
      computed={<SoftenerComputed />}
      sweetSpot={<SoftenerTrick softener={start} />}
    >
      {defaults.isPending || !softener ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SoftenerPlay softener={softener} onSoftener={setSoftener} />
      )}
    </ExhibitFrame>
  );
}

/** Water until the beads are spent, then brine, again and again, for the overview. */
export function SoftenerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const given = defaults.data?.softener as SoftenerRequest | undefined;
  const start = useMemo(() => (given ? startOf(given) : null), [given]);
  return start ? <SoftenerPlay softener={start} preview paused={paused} /> : <PreviewPending />;
}

/** The run the play is in, and its moment: the beads, the lime in the water that leaves, how much has passed. */
function useShown(softener: Softener, { phase, start, part }: Play) {
  const course = useMemo(
    () => (phase === "water" ? waterRun(softener, start) : brineRun(softener, start)),
    [softener, phase, start],
  );
  const at = Math.floor(part);
  return { course, at, beads: course.beads[at], out: course.out[at] };
}

type Shown = ReturnType<typeof useShown>;

/** How much has passed, and how much will have at the run's end: litres of water, or grams of salt. */
const measureOf = (softener: Softener, phase: Phase, course: Course) =>
  phase === "water" ? course.litres : softener.salt_g;

/** What the reader is told: what has passed, what leaves, and how much lime the beads hold. */
function statusOf(p: Say, n: (v: number, digits: number) => string, softener: Softener, phase: Phase, shown: Shown) {
  const { course, at, beads, out } = shown;
  const values = {
    amount: n((at / PARTS) * measureOf(softener, phase, course), 0),
    held: n(100 * heldBy(beads), 0),
    hard: n(softener.hardness_fh, 0),
    out: n(out * softener.hardness_fh, 1),
  };
  if (phase === "brine") {
    if (at === 0) return p("status.brine_start", values);
    return at === PARTS ? `${p("status.brine", values)} ${p("status.brine_done")}` : p("status.brine", values);
  }
  if (at === 0) return p(out < THROUGH ? "status.start" : "status.start_spent", values);
  if (out < THROUGH) return p("status.soft", values);
  return p(out < 0.9 || heldBy(beads) < 0.9 ? "status.passing" : "status.spent", values);
}

/** How far the run is, as a slider in litres or grams, and the softener's own sliders. */
function SoftenerSliders({
  softener,
  play,
  course,
  onSoftener,
  onPart,
}: {
  softener: Softener;
  play: Play;
  course: Course;
  onSoftener: (next: Softener) => void;
  onPart: (part: number) => void;
}) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.softener.play.${key}`);
  const water = play.phase === "water";
  const whole = measureOf(softener, play.phase, course);
  return (
    <>
      <SliderField
        label={p(water ? "passed_water" : "passed_salt")}
        unit={water ? "L" : "g"}
        value={(play.part / PARTS) * whole}
        min={0}
        max={whole}
        step={whole / PARTS}
        digits={0}
        hint={p("passed_hint")}
        onChange={(v) => onPart(Math.round(clamp(v / whole, 0, 1) * PARTS))}
      />
      {SLIDERS.map(({ key, of, unit, lo, hi, step, digits, log, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={softener[of]}
          min={lo}
          max={hi}
          step={step}
          digits={digits}
          log={log}
          marks={marks}
          hint={p(`${key}_hint`)}
          onChange={(v) => onSoftener({ ...softener, [of]: clamp(v, lo, hi) })}
        />
      ))}
    </>
  );
}

/** What this softener comes to, whatever flows now. */
function SoftenerTiles({ softener }: { softener: Softener }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.softener.play.${key}`);
  const f = useMemo(() => figures(softener), [softener]);
  return (
    <Figures
      tiles={[
        { key: "soft", label: p("soft_tile"), value: f.soft_l, digits: 0, unit: "L" },
        { key: "freed", label: p("freed_tile"), value: 100 * f.freed, digits: 0, unit: "%" },
        { key: "next", label: p("next_tile"), value: f.next_l, digits: 0, unit: "L" },
        { key: "least", label: p("least_tile"), value: f.least_salt_g, digits: 0, unit: "g" },
        { key: "litres", label: p("brine_tile"), value: f.brine_l, digits: 1, unit: "L" },
        { key: "sodium", label: p("sodium_tile"), value: f.sodium_mg_l, digits: 0, unit: "mg/L" },
        { key: "tap", label: p("tap_tile"), value: 100 * f.tap_liking, digits: 0, unit: "%" },
        { key: "strong", label: p("strong_tile"), value: 100 * f.brine_liking, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The preview's play after a frame: on, and at a run's end over to the other liquid. */
function previewAfter(play: Play, dt: number, beads: readonly number[]): Play {
  const part = play.part + RATE * dt;
  if (part < (play.phase === "water" ? PREVIEW_TURN : PARTS)) return { ...play, part };
  return { phase: play.phase === "water" ? "brine" : "water", start: beads, part: 0 };
}

function SoftenerPlay({
  softener,
  onSoftener,
  preview = false,
  paused = false,
}: { softener: Softener; onSoftener?: (next: Softener) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [play, setPlay] = useState<Play>(preview ? { ...FROM_FRESH, part: PREVIEW_FROM } : FROM_FRESH);
  const shown = useShown(softener, play);
  const over = play.part >= PARTS;

  useFrameLoop(running && !over, (dt) => {
    if (preview) setPlay(previewAfter(play, dt, shown.beads));
    else setPlay({ ...play, part: Math.min(PARTS, play.part + RATE * dt) });
  });

  // A check case's "Set it up": its softener and its run, standing where the case looks.
  useCheckSetting("softener", (setting) => {
    if (preview || !onSoftener) return false;
    onSoftener(softenerFrom(softener, setting));
    setPlay(playFrom(setting));
    setRunning(false);
    return true;
  });

  const scene = (
    <ColumnView softener={softener} phase={play.phase} beads={shown.beads} out={shown.out} part={play.part} />
  );
  if (preview || !onSoftener) return scene;

  const p: Say = (key, o) => t(`experiments.softener.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const water = play.phase === "water";
  /** The other liquid through the beads as they are; for a reader who asked for reduced motion it is through at once. */
  const turn = () => {
    const plays = startsRunning();
    setPlay({ phase: water ? "brine" : "water", start: shown.beads, part: plays ? 0 : PARTS });
    setRunning(plays);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setPlay({ ...play, part: 0 });
              setRunning(on);
            }}
            started={play.part > 0 && !over}
          />
          <RestartButton onClick={() => setPlay(FROM_FRESH)} onRunningChange={setRunning} />
          <Button size="sm" onClick={turn}>
            {p(water ? "to_brine" : "to_water")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <RunChart softener={softener} phase={play.phase} course={shown.course} part={shown.at} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.softener.chart.${water ? "water" : "brine"}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{statusOf(p, n, softener, play.phase, shown)}</StatusLine>
          <SoftenerSliders
            softener={softener}
            play={play}
            course={shown.course}
            onSoftener={onSoftener}
            onPart={(part) => {
              setPlay({ ...play, part });
              setRunning(false);
            }}
          />
          <SoftenerTiles softener={softener} />
        </div>
      </div>
    </WidgetCard>
  );
}
