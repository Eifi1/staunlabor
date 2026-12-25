import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Layers2, Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SharesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shares";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SharesComputed, SharesModel, SharesTrick } from "./shares-sections";
import { TestCard, type Probe } from "./shares-test-card";
import { BESIDE, DROP, SheetsView } from "./shares-views";
import { figures, PICTURES, SCHEMES, shares, type Picture, type Scheme, type SharesFigures } from "./simulate/shares";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the picture, sheet 1's patterns, the pair's seed,
 *  where sheet 2 lies (subpixels right and down), a subpixel's size and where the reader stands. */
interface Setup {
  picture: Picture;
  scheme: Scheme;
  seed: number;
  dx: number;
  dy: number;
  subpixel_mm: number;
  distance_m: number;
}

/** Sheet 2 sliding onto sheet 1 or off it: from where, to where, for how long already. */
interface Slide {
  from: number;
  to: number;
  t: number;
}

/** The sliders' ends: a subpixel's size, mm, and the reader's distance, m. */
const SUBPIXEL_MM = { lowest: 0.5, highest: 5 } as const;
const DISTANCE_M = { lowest: 0.3, highest: 10 } as const;
/** How fast sheet 2 slides, subpixels a second. */
const SLIDE_PER_S = 60;
/** The preview: beside, sliding on, on top, sliding off, beside again, seconds. */
const PREVIEW = { wait: 1, slide: BESIDE / SLIDE_PER_S, stay: 2.5, loop: 6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pick = <T extends string>(value: unknown, all: readonly T[], fallback: T): T =>
  all.includes(value as T) ? (value as T) : fallback;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    picture: pick(setting.picture, Object.keys(PICTURES) as Picture[], current.picture),
    scheme: pick(setting.scheme, Object.keys(SCHEMES) as Scheme[], current.scheme),
    seed: Math.round(n("seed", current.seed)) >>> 0,
    dx: Math.round(clamp(n("dx", current.dx), 0, BESIDE)),
    dy: Math.round(clamp(n("dy", current.dy), -DROP, DROP)),
    subpixel_mm: n("subpixel_mm", current.subpixel_mm),
    distance_m: n("distance_m", current.distance_m),
  };
}

/** Where sheet 2 lies while it slides: from `from` towards `to` at `SLIDE_PER_S`, to the subpixel. */
function slideDx(slide: Slide): number {
  const way = slide.to - slide.from;
  return Math.round(slide.from + way * Math.min(1, (slide.t * SLIDE_PER_S) / Math.abs(way)));
}

/** Where sheet 2 lies `t` seconds into the preview's loop. */
function previewDx(t: number): number {
  const s = t % PREVIEW.loop;
  const on = PREVIEW.wait;
  const off = on + PREVIEW.slide + PREVIEW.stay;
  if (s < on) return BESIDE;
  if (s < on + PREVIEW.slide) return Math.round(BESIDE * (1 - (s - on) / PREVIEW.slide));
  if (s < off) return 0;
  return Math.round(BESIDE * Math.min(1, (s - off) / PREVIEW.slide));
}

/**
 * The split picture (`experiments.shares`): Naor and Shamir's visual
 * cryptography, a picture in two sheets of random dots, from the browser port
 * (`simulate/shares.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function SharesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shares as SharesRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const [probe, setProbe] = useState<Probe>({ counted: false, sheet: "second" });
  const setup = chosen ?? start;
  // A check case's "Set it up": its picture, scheme, seed and shift; a run counts sheet 2.
  useCheckSetting("shares", (setting) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, setting));
    if (typeof setting.sheets === "number") setProbe({ counted: true, sheet: "second" });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="shares"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shares.at.sheets")}</p>
          <p>{t("experiments.shares.at.shift")}</p>
          <p>{t("experiments.shares.at.naor")}</p>
        </>
      }
      whatHappens={<SharesModel />}
      computed={<SharesComputed />}
      sweetSpot={<SharesTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SharesPlay setup={setup} onSetup={setSetup} />
          <TestCard made={setup} probe={probe} onProbe={setProbe} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Sheet 2 sliding onto sheet 1, the picture appearing, and off again, for the overview. */
export function SharesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shares as SharesRequest | undefined;
  return start ? <SharesPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The line under the drawing: beside, exactly on, or shifted, and whether the picture shows; from afar, grey. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: SharesFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.shares.play.status.${key}`, values);
  const pct = (v: number | null) => formatNumber(100 * (v ?? 0), 1, locale);
  const far = shown.merged
    ? ` ${s("far", { distance: formatNumber(setup.distance_m, 1, locale), merge: formatNumber(shown.merge_m, 1, locale) })}`
    : "";
  if (shown.covered === 0 || shown.expected_light === null || shown.expected_dark === null) return s("beside") + far;
  const contrast = shown.expected_dark - shown.expected_light;
  const seen = contrast >= 0.4 ? "clear" : contrast > 0.01 ? "faint" : contrast < -0.01 ? "negative" : "gone";
  const where =
    setup.dx === 0 && setup.dy === 0
      ? s("exact", { light: pct(shown.light), dark: pct(shown.dark) })
      : s("shifted", { dx: String(setup.dx), dy: String(setup.dy), light: pct(shown.light), dark: pct(shown.dark) });
  return `${where} ${s(`seen.${seen}`)}${far}`;
}

/** The picture and sheet 1's patterns, above the drawing. */
function SharesChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shares.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("picture")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.picture}
        onChange={(v: Picture) => onSetup({ ...setup, picture: v })}
        options={(Object.keys(PICTURES) as Picture[]).map((v) => ({ value: v, label: p(`pictures.${v}`) }))}
      />
      <ToggleGroup
        label={p("scheme")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.scheme}
        onChange={(v: Scheme) => onSetup({ ...setup, scheme: v })}
        options={(Object.keys(SCHEMES) as Scheme[]).map((v) => ({ value: v, label: p(`schemes.${v}`) }))}
      />
    </div>
  );
}

/** Where sheet 2 lies, a subpixel's size and the reader's distance; what is seen and the figures. */
function SharesControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SharesFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.shares.play.${key}`);
  const pct = (v: number | null) => (v === null ? null : 100 * v);
  return (
    <>
      <SliderField
        label={p("dx")}
        unit=""
        value={setup.dx}
        min={0}
        max={BESIDE}
        step={1}
        digits={0}
        marks={[0, 1, 2]}
        hint={p("dx_hint")}
        onChange={(v) => onSetup({ ...setup, dx: Math.round(clamp(v, 0, BESIDE)) })}
      />
      <SliderField
        label={p("dy")}
        unit=""
        value={setup.dy}
        min={-DROP}
        max={DROP}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("dy_hint")}
        onChange={(v) => onSetup({ ...setup, dy: Math.round(clamp(v, -DROP, DROP)) })}
      />
      <SliderField
        label={p("subpixel")}
        unit="mm"
        value={setup.subpixel_mm}
        min={SUBPIXEL_MM.lowest}
        max={SUBPIXEL_MM.highest}
        step={0.05}
        digits={2}
        marks={[1.75]}
        hint={p("subpixel_hint")}
        onChange={(v) => onSetup({ ...setup, subpixel_mm: clamp(v, SUBPIXEL_MM.lowest, SUBPIXEL_MM.highest) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={DISTANCE_M.lowest}
        max={DISTANCE_M.highest}
        step={0.1}
        digits={1}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ ...setup, distance_m: clamp(v, DISTANCE_M.lowest, DISTANCE_M.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "light", label: p("light"), value: pct(shown.light), digits: 1, unit: "%" },
          { key: "dark", label: p("dark"), value: pct(shown.dark), digits: 1, unit: "%" },
          { key: "expected_light", label: p("expected_light"), value: pct(shown.expected_light), digits: 1, unit: "%" },
          { key: "expected_dark", label: p("expected_dark"), value: pct(shown.expected_dark), digits: 1, unit: "%" },
          { key: "merge", label: p("merge"), value: shown.merge_m, digits: 1, unit: "m" },
        ]}
      />
    </>
  );
}

function SharesPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [slide, setSlide] = useState<Slide | null>(null);
  const dx = preview ? previewDx(clock) : slide ? slideDx(slide) : setup.dx;
  const { picture, scheme, seed, dy, subpixel_mm, distance_m } = setup;
  const sheets = useMemo(() => shares(picture, seed, scheme), [picture, seed, scheme]);
  const shown = useMemo(
    () => figures(picture, seed, scheme, dx, dy, subpixel_mm, distance_m),
    [picture, seed, scheme, dx, dy, subpixel_mm, distance_m],
  );

  useFrameLoop(preview ? running : slide !== null, (step) => {
    if (preview) {
      setClock((c) => c + step);
      return;
    }
    if (!slide) return;
    const next = { ...slide, t: slide.t + step };
    if (next.t * SLIDE_PER_S >= Math.abs(next.to - next.from)) {
      setSlide(null);
      onSetup?.({ ...setup, dx: next.to });
    } else setSlide(next);
  });

  /** Any change: a slide under way stops where the reader takes over. */
  const change = (next: Setup) => {
    setSlide(null);
    onSetup?.(next);
  };
  /** "Lay on": sheet 2 slides exactly onto sheet 1; "Beside": off it again. For a
   *  reader who asked for reduced motion it is put there at once. */
  const lay = (to: number) => {
    const from = { ...setup, dy: to === 0 ? 0 : setup.dy };
    change(startsRunning() ? from : { ...from, dx: to });
    if (startsRunning() && to !== from.dx) setSlide({ from: from.dx, to, t: 0 });
  };

  const view = (
    <SheetsView
      first={sheets.first}
      second={sheets.second}
      dx={dx}
      dy={dy}
      far={shown.merged}
      onMove={preview || !onSetup ? undefined : (x, y) => change({ ...setup, dx: x, dy: y })}
    />
  );
  if (preview || !onSetup) return view;

  const p = (key: string) => t(`experiments.shares.play.${key}`);
  const on = setup.dx === 0 && setup.dy === 0 && !slide;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={slide !== null} onClick={() => lay(on ? BESIDE : 0)}>
            <Layers2 className="size-4" aria-hidden />
            {on ? p("apart") : p("lay")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => change({ ...setup, seed: (setup.seed + 1) >>> 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SharesChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SharesControls setup={{ ...setup, dx }} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
