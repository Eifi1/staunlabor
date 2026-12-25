import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EyeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eye";
import { ExhibitFrame } from "./exhibit-frame";
import { ReachView } from "./eye-charts";
import { EyeComputed, EyeModel, EyeTrick } from "./eye-sections";
import { EyeView, SeenView } from "./eye-views";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COMPANY,
  LENGTH_MM,
  MOON_ARCMIN,
  MOST_GLASS_D,
  SHARP_D,
  figures,
  type Eye,
  type EyeFigures,
  type Seen,
} from "./simulate/eye";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const EXTRA = { lowest: -2, highest: 4 } as const;
const AGE = { lowest: 10, highest: 80 } as const;
const BOOK = { lowest: 7, highest: 200 } as const;
const PUPIL = { lowest: 1, highest: 8 } as const;
/** The lengths a button sets; the pinhole's width, and the pupil's when it is taken away, mm. */
const EYES = ["fits", "short", "long"] as const;
const PINHOLE_MM = 1;
const PUPIL_MM = 4;
/** How long the drawn lens takes for most of its way, s: an eye's own fraction of a second, slowed to be seen. */
const LENS_S = 0.35;
/** The preview looks at each of the two so long, s. */
const GAZE_S = 2.5;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The eye a check case asks for, over the reader's. */
function setupFrom(current: Eye, setting: CheckSetting): Eye {
  const n = (key: "extra_mm" | "age" | "glass_d" | "book_m" | "pupil_mm") => settingNumber(setting, key, current[key]);
  return {
    extra_mm: n("extra_mm"),
    age: n("age"),
    glass_d: n("glass_d"),
    book_m: n("book_m"),
    pupil_mm: n("pupil_mm"),
    looks_at: setting.looks_at === "book" ? "book" : "mountain",
  };
}

/**
 * When an eye sees sharply (`experiments.eye`): an eye in section before a
 * book and a mountain; the reader makes the eyeball longer or shorter, ages it,
 * moves the book and sets a glass before it, and sees what it sees. From the
 * browser port (`simulate/eye.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. Nothing is held back: the buttons set
 * every answer.
 */
export function EyePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.eye as EyeRequest | undefined) ?? null;
  const [chosen, setEye] = useState<Eye | null>(null);
  const eye = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="eye"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eye.at.section")}</p>
          <p>{t("experiments.eye.at.play")}</p>
          <p>{t("experiments.eye.at.end")}</p>
        </>
      }
      whatHappens={<EyeModel />}
      computed={<EyeComputed />}
      sweetSpot={<EyeTrick eye={eye} />}
    >
      {defaults.isPending || !start || !eye ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EyePlay eye={eye} start={start} onEye={setEye} />
      )}
    </ExhibitFrame>
  );
}

/** An eye that fits, looking from the book to the mountain and back, for the overview: its lens is the one that
 *  bulges most (the short-sighted one hardly needs its lens for the book). */
export function EyePreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eye as EyeRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((s) => (s + dt) % (2 * GAZE_S)));
  if (!start) return <PreviewPending />;
  return (
    <EyePlay eye={{ ...start, extra_mm: 0, looks_at: clock < GAZE_S ? "book" : "mountain" }} preview paused={paused} />
  );
}

/** What the drawn lens adds on its way to `target`: at once for a reader who asked for reduced motion. */
function useLens(target: number, paused: boolean): number {
  const [used, setUsed] = useState(target);
  const still = prefersReducedMotion(false);
  const near = Math.abs(target - used) < 0.004;
  useFrameLoop(!still && !near && !paused, (dt) => setUsed((a) => target + (a - target) * Math.exp(-dt / LENS_S)));
  return still || near ? target : used;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** One thing in a sentence: sharp, or how far off its light meets and how wide a point becomes. */
function sentence(say: Say, what: "book" | "mountain", seen: Seen, length: number, locale: string): string {
  if (Math.abs(seen.missing_d) <= SHARP_D) return say(`${what}_sharp`);
  const moons = seen.blur_arcmin / MOON_ARCMIN;
  return say(`${what}_${seen.missing_d < 0 ? "before" : "behind"}`, {
    mm: formatNumber(Math.abs(seen.focus_mm - length), 1, locale),
    moons: formatNumber(moons, moons < 0.95 ? 2 : 1, locale),
  });
}

type Change = (change: Partial<Eye>) => void;

/** The eye's own two sliders: its length and its age. */
function EyeSliders({ eye, change }: { eye: Eye; change: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eye.play.${key}`);
  return (
    <>
      <SliderField
        label={p("extra")}
        unit="mm"
        value={eye.extra_mm}
        min={EXTRA.lowest}
        max={EXTRA.highest}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("extra_hint")}
        onChange={(v) => change({ extra_mm: clamp(v, EXTRA.lowest, EXTRA.highest) })}
      />
      <SliderField
        label={p("age")}
        unit={p("years")}
        value={eye.age}
        min={AGE.lowest}
        max={AGE.highest}
        step={1}
        digits={0}
        hint={p("age_hint")}
        onChange={(v) => change({ age: clamp(v, AGE.lowest, AGE.highest) })}
      />
    </>
  );
}

/** The glass before it, the book's distance and the pupil. */
function LightSliders({ eye, change }: { eye: Eye; change: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eye.play.${key}`);
  return (
    <>
      <SliderField
        label={p("glass")}
        unit="dpt"
        value={eye.glass_d}
        min={-MOST_GLASS_D}
        max={MOST_GLASS_D}
        step={0.25}
        digits={2}
        marks={[0]}
        hint={p("glass_hint")}
        onChange={(v) => change({ glass_d: clamp(v, -MOST_GLASS_D, MOST_GLASS_D) })}
      />
      <SliderField
        label={p("book_at")}
        unit="cm"
        value={100 * eye.book_m}
        min={BOOK.lowest}
        max={BOOK.highest}
        step={1}
        digits={0}
        log
        hint={p("book_at_hint")}
        onChange={(v) => change({ book_m: clamp(v, BOOK.lowest, BOOK.highest) / 100 })}
      />
      <SliderField
        label={p("pupil")}
        unit="mm"
        value={eye.pupil_mm}
        min={PUPIL.lowest}
        max={PUPIL.highest}
        step={0.1}
        digits={1}
        hint={p("pupil_hint")}
        onChange={(v) => change({ pupil_mm: clamp(v, PUPIL.lowest, PUPIL.highest) })}
      />
    </>
  );
}

/** The figures under the sliders: how far it sees, what the lens does, how wide the blur is. */
function EyeTiles({ shown }: { shown: EyeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const g: Say = (key, o) => t(`experiments.eye.figures.${key}`, o);
  const metres = (key: string, value: number | null, none?: string): Tile => ({
    key,
    label: g(key),
    value: value === null ? null : value < 0.995 ? 100 * value : value,
    // To the millimetre where a glance could tell: under 20 cm, and metres to a tenth.
    digits: value !== null && (value < 0.2 || value >= 0.995) ? 1 : 0,
    unit: value !== null && value >= 0.995 ? "m" : "cm",
    note: value === null ? none : undefined,
  });
  const acuity = shown.mountain.acuity;
  return (
    <Figures
      tiles={[
        metres("near", shown.near_m, g("nowhere")),
        metres("far", shown.far_m, g(shown.near_m === null ? "nowhere" : "any_distance")),
        {
          key: "used",
          label: g("used"),
          value: shown.used_d,
          digits: 1,
          unit: "dpt",
          tone: shown.used_d > 0 && shown.used_d === shown.amplitude_d ? "warning" : "neutral",
          note: g("used_note", { most: formatNumber(shown.amplitude_d, 1, locale) }),
        },
        { key: "front", label: g("front"), value: shown.front_mm, digits: 1, unit: "mm" },
        { key: "fitted", label: g("fitted"), value: shown.fitted_d, digits: 2, unit: "dpt" },
        { key: "blur_book", label: g("blur_book"), value: shown.book.blur_arcmin, digits: 0, unit: "′" },
        {
          key: "blur_mountain",
          label: g("blur_mountain"),
          value: shown.mountain.blur_arcmin,
          digits: 0,
          unit: "′",
          note: g("moon_note", { moon: formatNumber(MOON_ARCMIN, 0, locale) }),
        },
        {
          key: "acuity",
          label: g("acuity"),
          value: acuity === null ? null : 100 * acuity,
          digits: 0,
          unit: "%",
          note: acuity === null ? g("acuity_none") : undefined,
        },
      ]}
    />
  );
}

/** What the eye looks at, and three eyes to begin from. */
function EyeChoices({ eye, change }: { eye: Eye; change: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eye.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("looks_at")}
        labelPlacement="above"
        size="sm"
        value={eye.looks_at}
        onChange={(looks_at: "book" | "mountain") => change({ looks_at })}
        options={(["book", "mountain"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <ToggleGroup
        label={p("eyes")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={EYES.find((name) => COMPANY[name].extra_mm === eye.extra_mm) ?? ""}
        onChange={(name: string) => change({ extra_mm: COMPANY[name as (typeof EYES)[number]].extra_mm, glass_d: 0 })}
        options={EYES.map((name) => ({ value: name as string, label: t(`experiments.eye.company.${name}`) }))}
      />
    </div>
  );
}

/** The sliders, the two things in words and the figures, beside the views. */
function EyeControls({ eye, change, shown }: { eye: Eye; change: Change; shown: EyeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const say: Say = (key, o) => t(`experiments.eye.status.${key}`, o);
  const length = LENGTH_MM + eye.extra_mm;
  const words = (["book", "mountain"] as const).map((what) => sentence(say, what, shown[what], length, locale));
  return (
    <>
      <EyeSliders eye={eye} change={change} />
      <LightSliders eye={eye} change={change} />
      <p className="text-sm font-medium text-primary" role="status">
        {[...words, ...(shown.near_m === null ? [say("nothing")] : [])].join(" ")}
      </p>
      <EyeTiles shown={shown} />
    </>
  );
}

function EyePlay({
  eye,
  start,
  onEye,
  preview = false,
  paused = false,
}: { eye: Eye; start?: Eye; onEye?: (next: Eye) => void } & PreviewMode) {
  const { t } = useTranslation();
  const shown = figures(eye);
  const used = useLens(shown.used_d, paused);

  // A check case's "Set it up": the whole eye, what it looks at included.
  useCheckSetting("eye", (setting) => {
    if (preview || !onEye) return false;
    onEye(setupFrom(eye, setting));
    return true;
  });

  const section = <EyeView eye={eye} used={used} />;
  if (preview || !onEye) return section;

  const p = (key: string) => t(`experiments.eye.play.${key}`);
  const change: Change = (next) => onEye({ ...eye, ...next });
  const pinhole = eye.pupil_mm === PINHOLE_MM;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton onClick={() => start && onEye(start)} />
          <Button
            variant="secondary"
            size="sm"
            disabled={eye.glass_d === shown.fitted_d}
            onClick={() => change({ glass_d: shown.fitted_d })}
          >
            {p("fit")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={pinhole}
            onClick={() => change({ pupil_mm: pinhole ? PUPIL_MM : PINHOLE_MM })}
          >
            {p("pinhole")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <EyeChoices eye={eye} change={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {section}
            <figcaption className="text-center text-caption text-muted">{p("caption_eye")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SeenView eye={eye} used={used} />
            <figcaption className="text-center text-caption text-muted">{p("caption_seen")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ReachView eye={eye} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.eye.reach.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EyeControls eye={eye} change={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
