import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HoneycombRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/honeycomb";
import { ExhibitFrame } from "./exhibit-frame";
import { HoneycombComputed, HoneycombModel, HoneycombTrick } from "./honeycomb-sections";
import { BottomView, CombView, WallBars } from "./honeycomb-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEST_RISE_MM,
  BEST_WIDTH_MM,
  CELL_MM2,
  figures,
  KINDS,
  RAISE_MOST,
  relax,
  SIDE_MM,
  STEP_S,
  WIDTH_LEAST,
  WIDTH_MOST,
  type Comb,
  type HoneycombFigures,
} from "./simulate/honeycomb";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader picks: the engine's kinds, its family told apart into the regular hexagon and any other. */
type Choice = "triangle" | "square" | "round" | "hexagon" | "own";
const CHOICES: readonly Choice[] = ["triangle", "square", "round", "hexagon", "own"];

/** Over the hexagon by less than this share, a cell of the family is the hexagon. */
const THERE = 1e-6;
/** How long the rows of squares take to slide by half a cell, and the preview's round: rest, slide, give way, rest. */
const SLIDE_S = 0.8;
const PREVIEW = { rest: 0.8, loop: 7 } as const;
/** The best raised bottom, a tick under its slider. */
const BEST_RAISE_MM = SIDE_MM / Math.sqrt(8);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const HEXAGON = { kind: "walls", width_mm: BEST_WIDTH_MM, rise_mm: BEST_RISE_MM } as const;
const BRICKS = { kind: "walls", width_mm: 5, rise_mm: 0 } as const;

function choiceOf(comb: Comb, shown: HoneycombFigures): Choice {
  if (comb.kind !== "walls") return comb.kind;
  return shown.more < THERE ? "hexagon" : "own";
}

/** The comb a check case asks for, over the reader's. */
function combFrom(current: Comb, setting: CheckSetting): Comb {
  const n = (key: keyof Comb, fallback: number) => settingNumber(setting, key, fallback);
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    width_mm: n("width_mm", current.width_mm),
    rise_mm: n("rise_mm", current.rise_mm),
    raise_mm: n("raise_mm", current.raise_mm),
  };
}

/** `seconds` of giving way: the comb after them, the hexagon itself once it is there. */
function givenWay(comb: Comb, seconds: number): Comb {
  const [width_mm, rise_mm] = relax(comb.width_mm, comb.rise_mm, Math.round(seconds / STEP_S));
  const next = { ...comb, width_mm, rise_mm };
  return figures(next).more < THERE ? { ...next, ...HEXAGON } : next;
}

/** The preview's comb and slide at a moment of its round, from the page's squares. */
function previewAt(start: Comb, clock: number): { comb: Comb; slide: number } {
  const at = (clock % PREVIEW.loop) - PREVIEW.rest;
  if (at < SLIDE_S) return { comb: start, slide: 0.5 * clamp(at / SLIDE_S, 0, 1) };
  return { comb: givenWay({ ...start, ...BRICKS }, at - SLIDE_S), slide: 0.5 };
}

/**
 * The honeycomb (`experiments.honeycomb`): cells that all hold the same, cut as
 * triangles, squares, circles, hexagons or as the reader bends them, and the
 * wall they take, from the browser port (`simulate/honeycomb.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HoneycombPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.honeycomb as HoneycombRequest | undefined) ?? null;
  const [chosen, setComb] = useState<Comb | null>(null);
  const comb = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="honeycomb"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.honeycomb.at.comb")}</p>
          <p>{t("experiments.honeycomb.at.build")}</p>
        </>
      }
      whatHappens={<HoneycombModel />}
      computed={<HoneycombComputed />}
      sweetSpot={<HoneycombTrick />}
    >
      {defaults.isPending || !comb ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HoneycombPlay comb={comb} onComb={setComb} />
      )}
    </ExhibitFrame>
  );
}

/** Squares that slide and give way to hexagons, again and again, for the overview. */
export function HoneycombPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.honeycomb as HoneycombRequest | undefined;
  return start ? <HoneycombPlay comb={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told of the comb: how much wall, how much more than the hexagons, and why. */
function useStatus(comb: Comb, shown: HoneycombFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = 100 * shown.more;
  const values = { m: formatNumber(shown.total_m, 3, locale), more: formatNumber(percent, 1, locale) };
  const s = (key: string) => t(`experiments.honeycomb.play.status.${key}`, values);
  const choice = choiceOf(comb, shown);
  if (choice !== "own") return s(choice);
  if (comb.rise_mm === 0) return s("bricks");
  if (percent < 0.05) return s("close");
  return shown.upright_mm! < 0.005 ? s("point") : s("own");
}

/** The width and the bend of the family, the bottom's middle, what is seen and the figures. */
function HoneycombControls({
  comb,
  onComb,
  shown,
}: {
  comb: Comb;
  onComb: (next: Comb) => void;
  shown: HoneycombFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const status = useStatus(comb, shown);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.honeycomb.play.${key}`, o);
  // Squares are the family's straight bricks: the sliders lead on from them.
  const family = comb.kind === "square" ? { ...comb, ...BRICKS } : comb;
  const most = CELL_MM2 / family.width_mm;
  return (
    <>
      {family.kind === "walls" && (
        <>
          <SliderField
            label={p("rise")}
            unit="mm"
            value={family.rise_mm}
            min={0}
            max={most}
            step={0.01}
            digits={2}
            marks={[family.width_mm / Math.sqrt(12)]}
            hint={p("rise_hint")}
            onChange={(v) => onComb({ ...family, rise_mm: clamp(v, 0, most) })}
          />
          <SliderField
            label={p("width")}
            unit="mm"
            value={family.width_mm}
            min={WIDTH_LEAST}
            max={WIDTH_MOST}
            step={0.01}
            digits={2}
            marks={[BEST_WIDTH_MM]}
            hint={p("width_hint")}
            onChange={(v) => {
              const width_mm = clamp(v, WIDTH_LEAST, WIDTH_MOST);
              onComb({ ...family, width_mm, rise_mm: Math.min(family.rise_mm, CELL_MM2 / width_mm) });
            }}
          />
        </>
      )}
      <SliderField
        label={p("raise")}
        unit="mm"
        value={comb.raise_mm}
        min={0}
        max={RAISE_MOST}
        step={0.01}
        digits={2}
        marks={[BEST_RAISE_MM]}
        hint={p("raise_hint")}
        onChange={(v) => onComb({ ...comb, raise_mm: clamp(v, 0, RAISE_MOST) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "wall", label: p("wall"), value: shown.wall_mm, digits: 2, unit: "mm" },
          { key: "more", label: p("more"), value: 100 * shown.more, digits: 1, unit: "%" },
          {
            key: "honey",
            label: p("honey"),
            value: shown.honey_high_kg,
            digits: 2,
            unit: "kg",
            note: p("honey_note", { low: formatNumber(shown.honey_low_kg, 2, locale) }),
          },
          { key: "peak", label: p("peak"), value: shown.peak_deg, digits: 1, unit: "°" },
          { key: "side", label: p("side"), value: shown.side_deg, digits: 1, unit: "°" },
          {
            key: "bottom",
            label: p("bottom"),
            value: shown.bottom_mm2,
            digits: 1,
            unit: "mm²",
            note: p("bottom_note"),
          },
          { key: "saved", label: p("saved"), value: 100 * shown.bottom_saved, digits: 1, unit: "%" },
          { key: "tip", label: p("tip"), value: shown.tip_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

function HoneycombPlay({
  comb: set,
  onComb,
  preview = false,
  paused = false,
}: { comb: Comb; onComb?: (next: Comb) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  // Giving way: first the rows of squares slide (to a half), then the corners move; null at rest.
  const [giving, setGiving] = useState<number | null>(null);
  const { comb, slide } = preview ? previewAt(set, clock) : { comb: set, slide: giving ?? 0 };
  const shown = figures(comb);

  useFrameLoop(preview ? running : giving !== null, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    if (set.kind === "square") {
      const next = (giving ?? 0) + (0.5 * dt) / SLIDE_S;
      setGiving(Math.min(0.5, next));
      if (next >= 0.5) onComb?.({ ...set, ...BRICKS });
      return;
    }
    const next = givenWay(set, dt);
    onComb?.(next);
    if (next.width_mm === BEST_WIDTH_MM) setGiving(null);
  });

  /** Any setting by hand stops the corners where they are. */
  const change = (next: Comb) => {
    setGiving(null);
    onComb?.(next);
  };
  const giveWay = () => {
    if (startsRunning()) setGiving(0);
    else change({ ...set, ...HEXAGON });
  };
  const choose = (choice: Choice) => {
    const cells = choice === "hexagon" ? HEXAGON : choice === "own" ? BRICKS : { kind: choice };
    change({ ...set, ...cells });
  };

  // A check case's "Set it up": its cells and its bottom.
  useCheckSetting("honeycomb", (setting) => {
    if (preview || !onComb) return false;
    change(combFrom(set, setting));
    return true;
  });

  if (preview || !onComb) return <CombView comb={comb} slide={slide} shown={shown} />;

  const p = (key: string) => t(`experiments.honeycomb.play.${key}`);
  const choice = choiceOf(comb, shown);
  const bend = (rise_mm: number) =>
    change({ ...set, ...(set.kind === "square" ? BRICKS : { kind: "walls" as const }), rise_mm });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          size="sm"
          disabled={giving !== null || choice === "triangle" || choice === "round" || choice === "hexagon"}
          onClick={giveWay}
        >
          {p("give")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={choice}
            onChange={choose}
            options={CHOICES.map((value) => ({ value, label: p(`kind_${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CombView comb={comb} slide={slide} shown={shown} onRise={bend} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              <BottomView raise={comb.raise_mm} shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("caption_bottom")}</figcaption>
            </figure>
            <figure className="space-y-1" data-no-dock>
              <WallBars shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("caption_bars")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <HoneycombControls comb={comb} onComb={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
