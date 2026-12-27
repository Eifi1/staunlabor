import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ZeemanRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/zeeman";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACROSS,
  ANGLE_DEG,
  FIELD_T,
  figures,
  KELVIN,
  LINE_G,
  MOTION_KM_S,
  rulerT,
  WINDOW_PM,
  type Filter,
  type Line,
  type Spot,
  type ZeemanFigures,
} from "./simulate/zeeman";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { ZeemanComputed, ZeemanModel, ZeemanTrick } from "./zeeman-sections";
import { ProfileChart, SpectrumView } from "./zeeman-views";

const LINES: readonly Line[] = ["fe6302", "fe5250", "fe15648", "fe5434"];
const FILTERS: readonly Filter[] = ["none", "one", "other"];

/** The ruler before the reader has touched it, pm: on none of the start's lines. */
const RULER_PM = 10;
/** An unknown spot's field is drawn between these, T, in steps of 0.005: with the page's start its lines stand apart. */
const UNKNOWN_T = { from: 0.2, steps: 56, step: 0.005 } as const;
/** The preview: the field grows from naught to this and back, T, once in so many seconds, in steps of a hundredth. */
const PREVIEW = { most: 0.5, period: 8 } as const;

/** Whether the spot's field is the reader's own, drawn and not told, or drawn and told. */
type Riddle = "own" | "hidden" | "told";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** How long the ruler can be: well inside the chart's edges. */
const longest = (line: Line) => 1.8 * WINDOW_PM[line];

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.zeeman.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * The magnet on the sun (`experiments.zeeman`): a dark line of iron that a sunspot's field pulls apart, and a ruler that reads
 * the field from it, from the browser port (`simulate/zeeman.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function ZeemanPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.zeeman as ZeemanRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="zeeman"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.zeeman.at.slit")}</p>
          <p>{t("experiments.zeeman.at.line")}</p>
          <p>{t("experiments.zeeman.at.guess")}</p>
        </>
      }
      whatHappens={<ZeemanModel />}
      computed={<ZeemanComputed />}
      sweetSpot={<ZeemanTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ZeemanPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The spot's field growing and fading, and the line parting with it, for the overview. */
export function ZeemanPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.zeeman as ZeemanRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Spot } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const grown = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.period)) / 2;
  const field = Math.round(100 * PREVIEW.most * grown) / 100;
  const spot = useMemo(() => ({ ...start, field_t: field }), [start, field]);
  return <SpectrumView spot={spot} />;
}

/** The spot a check case asks for, over the reader's. */
function spotFrom(was: Spot, setting: CheckSetting): Spot {
  const n = (key: "field_t" | "angle_deg" | "kelvin" | "motion_km_s" | "across") =>
    settingNumber(setting, key, was[key]);
  return {
    line: LINES.find((name) => name === setting.line) ?? was.line,
    filter: FILTERS.find((name) => name === setting.filter) ?? was.filter,
    field_t: n("field_t"),
    angle_deg: n("angle_deg"),
    kelvin: n("kelvin"),
    motion_km_s: n("motion_km_s"),
    across: n("across"),
  };
}

/** The line of iron and the filter, above the drawings. */
function ZeemanChoices({ spot, onChange }: { spot: Spot; onChange: (change: Partial<Spot>) => void }) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("line")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={spot.line}
        onChange={(v: Line) => onChange({ line: v })}
        options={LINES.map((name) => ({ value: name, label: p(`lines.${name}`) }))}
      />
      <ToggleGroup
        label={p("filter")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={spot.filter}
        onChange={(v: Filter) => onChange({ filter: v })}
        options={FILTERS.map((name) => ({ value: name, label: p(`filters.${name}`) }))}
      />
    </div>
  );
}

/** The ruler and the place first, as they are what is measured with; then the spot, then what blurs. */
function ZeemanSliders({
  spot,
  rulerPm,
  hidden,
  onChange,
  onRuler,
}: {
  spot: Spot;
  rulerPm: number;
  hidden: boolean;
  onChange: (change: Partial<Spot>) => void;
  onRuler: (pm: number) => void;
}) {
  const { p } = useWords();
  const wide = longest(spot.line) > 100;
  return (
    <>
      <SliderField
        label={p("ruler")}
        unit="pm"
        value={rulerPm}
        min={0}
        max={longest(spot.line)}
        step={wide ? 1 : 0.1}
        digits={1}
        hint={p("ruler_hint")}
        onChange={(v) => onRuler(clamp(v, [0, longest(spot.line)]))}
      />
      <SliderField
        label={p("across")}
        unit=""
        value={spot.across}
        min={ACROSS[0]}
        max={ACROSS[1]}
        step={0.05}
        digits={2}
        marks={[-1, 0, 1]}
        hint={p("across_hint")}
        onChange={(v) => onChange({ across: clamp(v, ACROSS) })}
      />
      {hidden ? (
        <p className="text-sm text-secondary">{p("field_hidden")}</p>
      ) : (
        <SliderField
          label={p("field")}
          unit="T"
          value={spot.field_t}
          min={FIELD_T[0]}
          max={FIELD_T[1]}
          step={0.005}
          digits={3}
          marks={[0.29, 0.625]}
          hint={p("field_hint")}
          onChange={(v) => onChange({ field_t: clamp(v, FIELD_T) })}
        />
      )}
      <SliderField
        label={p("angle")}
        unit="°"
        value={spot.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        marks={[0, 90, 180]}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("kelvin")}
        unit="K"
        value={spot.kelvin}
        min={KELVIN[0]}
        max={KELVIN[1]}
        step={50}
        digits={0}
        marks={[4000]}
        hint={p("kelvin_hint")}
        onChange={(v) => onChange({ kelvin: clamp(v, KELVIN) })}
      />
      <SliderField
        label={p("motion")}
        unit="km/s"
        value={spot.motion_km_s}
        min={MOTION_KM_S[0]}
        max={MOTION_KM_S[1]}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("motion_hint")}
        onChange={(v) => onChange({ motion_km_s: clamp(v, MOTION_KM_S) })}
      />
    </>
  );
}

/** What the ruler says, and the figures behind it; those that would give an unknown field away stay out. */
function ZeemanTiles({ shown, reads, hidden }: { shown: ZeemanFigures; reads: number | null; hidden: boolean }) {
  const { p } = useWords();
  // Rounded here, so that a jump of −0.02 pm does not stand as "−0.0".
  const jump = Math.round(10 * shown.jump_pm) / 10 + 0;
  return (
    <Figures
      tiles={[
        {
          key: "reads",
          label: p("reads_tile"),
          value: reads,
          digits: 3,
          unit: "T",
          note: reads === null ? p("deaf_note") : undefined,
        },
        { key: "here", label: p("here_tile"), value: shown.here_t, digits: 3, unit: "T", held: hidden },
        { key: "apart", label: p("apart_tile"), value: shown.apart_pm, digits: 1, unit: "pm", held: hidden },
        { key: "wide", label: p("wide_tile"), value: shown.wide_pm, digits: 1, unit: "pm" },
        {
          key: "parts",
          label: p("parts_tile"),
          value: shown.parts_from_t,
          digits: 3,
          unit: "T",
          note: shown.parts_from_t === null ? p("deaf_note") : undefined,
        },
        { key: "jump", label: p("jump_tile"), value: jump, digits: 1, unit: "pm", held: hidden },
      ]}
    />
  );
}

/** What stands to be seen, in one or two sentences; for an unknown spot what to do, and how well it went. */
function statusOf(
  p: (key: string, o?: Record<string, string>) => string,
  locale: string,
  { spot, shown, reads, riddle }: { spot: Spot; shown: ZeemanFigures; reads: number | null; riddle: Riddle },
): string {
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (LINE_G[spot.line] === 0) return p("status.deaf");
  if (riddle === "hidden") return p("status.hidden");
  if (shown.here_t === 0) return p("status.free");
  if (riddle === "told" && reads !== null) {
    const off = Math.round((100 * Math.abs(reads - shown.here_t)) / shown.here_t);
    return p("status.told", { field: n(shown.here_t, 3), reads: n(reads, 3), off: n(off, 0) });
  }
  const values = { field: n(shown.here_t, 3), apart: n(shown.apart_pm, 1) };
  return `${p(`status.seen_${shown.seen}`)} ${p("status.apart", values)}`;
}

function ZeemanPlay({ start }: { start: Spot }) {
  const { t } = useTranslation();
  const { p, locale } = useWords();
  const [spot, setSpot] = useState<Spot>(start);
  const [rulerPm, setRulerPm] = useState<number>(RULER_PM);
  const [riddle, setRiddle] = useState<Riddle>("own");
  const shown = useMemo(() => figures(spot), [spot]);
  const reads = rulerT(spot.line, rulerPm);
  const hidden = riddle === "hidden";

  const change = (part: Partial<Spot>) => {
    setSpot({ ...spot, ...part });
    if (part.line) setRulerPm(Math.min(rulerPm, longest(part.line)));
    // A field the reader sets is no riddle any more; everything else may be tried on the unknown spot too.
    if (part.field_t !== undefined) setRiddle("own");
  };
  /** Draws a field and keeps it to itself; the slit's mark goes to the spot's middle, a line that is deaf to it goes. */
  const draw = () => {
    const field = UNKNOWN_T.from + UNKNOWN_T.step * Math.floor(Math.random() * (UNKNOWN_T.steps + 1));
    setSpot({
      ...start,
      line: LINE_G[spot.line] === 0 ? start.line : spot.line,
      field_t: Math.round(1000 * field) / 1000,
    });
    setRulerPm(0);
    setRiddle("hidden");
  };

  // A check case's "Set it up": its spot, and for Hale's pair the ruler too.
  useCheckSetting("zeeman", (setting) => {
    const next = spotFrom(spot, setting);
    setSpot(next);
    setRulerPm(clamp(settingNumber(setting, "ruler_pm", rulerPm), [0, longest(next.line)]));
    setRiddle("own");
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction icon={Dices} label={p("unknown")} onClick={draw} />
          <Button variant="secondary" size="sm" disabled={!hidden} onClick={() => setRiddle("told")}>
            {p("tell")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ZeemanChoices spot={spot} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SpectrumView spot={spot} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.zeeman.scene.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ProfileChart spot={spot} rulerPm={rulerPm} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.zeeman.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, locale, { spot, shown, reads, riddle })}
          </p>
          <ZeemanSliders spot={spot} rulerPm={rulerPm} hidden={hidden} onChange={change} onRuler={setRulerPm} />
          <ZeemanTiles shown={shown} reads={reads} hidden={hidden} />
        </div>
      </div>
    </WidgetCard>
  );
}
