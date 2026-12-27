import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GirderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/girder";
import { ExhibitFrame } from "./exhibit-frame";
import { GirderComputed, GirderModel, GirderTrick } from "./girder-sections";
import { SceneView, SectionView } from "./girder-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MATERIALS, SECTIONS, type GirderFigures, type Material, type Plank } from "./simulate/girder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.girder.play.status",
  widest: {
    holds_wood: { share: "00.0" },
  },
};

/** The sliders' ends: the load in kg (a log track with a stop at naught), the span in m, the plank in mm. */
const LOAD_KG = { lowest: 1, highest: 5000 } as const;
const SPAN_M = { lowest: 1, highest: 5 } as const;
const WIDTH_MM = { lowest: 100, highest: 300 } as const;
const THICK_MM = { lowest: 10, highest: 60 } as const;
/** How fast the load walks across, m/s. */
const WALK_M_S = 0.75;
const MATERIAL_NAMES = Object.keys(MATERIALS) as Material[];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The plank a check case asks for, over the reader's. */
function plankFrom(current: Plank, setting: CheckSetting): Plank {
  const n = (key: keyof Plank) => settingNumber(setting, key, current[key] as number);
  const section = SECTIONS.find((s) => s === setting.section) ?? current.section;
  const material = MATERIAL_NAMES.find((m) => m === setting.material) ?? current.material;
  const own = setting.own_weight === "on" ? true : setting.own_weight === "off" ? false : current.own_weight;
  return {
    span_m: n("span_m"),
    width_m: n("width_m"),
    thickness_m: n("thickness_m"),
    section,
    material,
    load_kg: n("load_kg"),
    at: n("at"),
    own_weight: own,
  };
}

/**
 * The plank, flat and on edge (`experiments.girder`): a plank across a gap
 * under a load, laid flat, stood on its edge or its wood made an I or a tube,
 * from the browser port (`simulate/girder.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GirderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.girder as GirderRequest | undefined) ?? null;
  const [chosen, setPlank] = useState<Plank | null>(null);
  const plank = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="girder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.girder.at.plank")}</p>
          <p>{t("experiments.girder.at.edge")}</p>
          <p>{t("experiments.girder.at.fibres")}</p>
        </>
      }
      whatHappens={<GirderModel />}
      computed={<GirderComputed />}
      sweetSpot={<GirderTrick plank={plank} />}
    >
      {defaults.isPending || !plank || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GirderPlay plank={plank} start={start} onPlank={setPlank} />
      )}
    </ExhibitFrame>
  );
}

/** The load walking across the plank, flat one way and on edge the other, for the overview. */
export function GirderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.girder as GirderRequest | undefined;
  return start ? <GirderPlay plank={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** A length in mm, from a metre on in m. */
function lengthText(m: number, locale: string): string {
  if (m >= 1) return `${formatNumber(m, 2, locale)} m`;
  return `${formatNumber(1000 * m, m < 0.01 ? 2 : 1, locale)} mm`;
}

/** What the reader is told: whether the plank holds, how far it sags and what would break it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  p: Plank,
  shown: GirderFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.girder.play.status.${key}`, o);
  const kind = p.material === "steel" ? "steel" : "wood";
  const kg = (v: number) => `${formatNumber(v, v < 10 ? 1 : 0, locale)} kg`;
  if (shown.break_kg === 0) return s(`own_${kind}`);
  if (shown.breaks) {
    const values = { stress: `${formatNumber(shown.stress_most_pa / 1e6, 1, locale)} MPa` };
    return s(`breaks_${kind}`, { ...values, strength: `${formatNumber(shown.strength_pa / 1e6, 0, locale)} MPa` });
  }
  if (shown.break_kg === null) return s("support", { sag: lengthText(shown.sag_most_m, locale) });
  return s(`holds_${kind}`, {
    sag: lengthText(shown.sag_most_m, locale),
    share: formatNumber(100 * shown.share, 1, locale),
    kg: kg(shown.break_kg),
  });
}

/** The section and the material, above the views. */
function GirderChoices({ plank, onPlank }: { plank: Plank; onPlank: (next: Plank) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.girder.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("section")}
        labelPlacement="above"
        size="sm"
        value={plank.section}
        onChange={(v: Plank["section"]) => onPlank({ ...plank, section: v })}
        options={SECTIONS.map((s) => ({ value: s, label: p(`sections.${s}`) }))}
      />
      <Select
        label={p("material")}
        value={plank.material}
        onChange={(e) => {
          const m = MATERIAL_NAMES.find((name) => name === e.target.value);
          if (m) onPlank({ ...plank, material: m });
        }}
      >
        {MATERIAL_NAMES.map((m) => (
          <option key={m} value={m}>
            {p(`materials.${m}`)}
          </option>
        ))}
      </Select>
    </div>
  );
}

/** The load and its place, the span, the plank's size and its own weight. */
function GirderSliders({ plank, onPlank }: { plank: Plank; onPlank: (next: Plank) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.girder.play.${key}`);
  const set = (next: Partial<Plank>) => onPlank({ ...plank, ...next });
  const thickMost = Math.min(THICK_MM.highest, (1000 * plank.width_m) / 2);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="kg"
        value={plank.load_kg}
        min={LOAD_KG.lowest}
        max={LOAD_KG.highest}
        step={1}
        digits={0}
        log
        zeroStop
        marks={[30, 80]}
        hint={p("load_hint")}
        onChange={(v) => set({ load_kg: v <= 0 ? 0 : clamp(v, LOAD_KG.lowest, LOAD_KG.highest) })}
      />
      <SliderField
        label={p("place")}
        unit="m"
        value={plank.at * plank.span_m}
        min={0}
        max={plank.span_m}
        step={0.01}
        digits={2}
        marks={[plank.span_m / 2]}
        hint={p("place_hint")}
        onChange={(v) => set({ at: clamp(v / plank.span_m, 0, 1) })}
      />
      <SliderField
        label={p("span")}
        unit="m"
        value={plank.span_m}
        min={SPAN_M.lowest}
        max={SPAN_M.highest}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("span_hint")}
        onChange={(v) => set({ span_m: clamp(v, SPAN_M.lowest, SPAN_M.highest) })}
      />
      <SliderField
        label={p("width")}
        unit="mm"
        value={1000 * plank.width_m}
        min={WIDTH_MM.lowest}
        max={WIDTH_MM.highest}
        step={5}
        digits={0}
        marks={[200]}
        hint={p("width_hint")}
        onChange={(v) => {
          const width = clamp(v, WIDTH_MM.lowest, WIDTH_MM.highest) / 1000;
          set({ width_m: width, thickness_m: Math.min(plank.thickness_m, width / 2) });
        }}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={1000 * plank.thickness_m}
        min={THICK_MM.lowest}
        max={thickMost}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("thickness_hint")}
        onChange={(v) => set({ thickness_m: clamp(v, THICK_MM.lowest, thickMost) / 1000 })}
      />
      <Switch
        label={p("own_weight")}
        description={p("own_weight_hint")}
        checked={plank.own_weight}
        onCheckedChange={(own: boolean) => set({ own_weight: own })}
      />
    </>
  );
}

/** The status, the notes and the figures, under the sliders. */
function GirderReadout({ plank, shown }: { plank: Plank; shown: GirderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.girder.play.${key}`, o);
  const tiles: Tile[] = [
    {
      key: "sag",
      label: p("sag"),
      value: 1000 * shown.sag_most_m,
      digits: shown.sag_most_m < 0.01 ? 2 : 1,
      unit: "mm",
    },
    { key: "stiffer", label: p("stiffer"), value: shown.stiffer, digits: 1, unit: "×" },
    { key: "stronger", label: p("stronger"), value: shown.stronger, digits: 2, unit: "×" },
    { key: "stress", label: p("stress"), value: shown.stress_most_pa / 1e6, digits: 2, unit: "MPa" },
    { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
    {
      key: "bears",
      label: p("bears"),
      value: shown.break_kg,
      digits: 0,
      unit: "kg",
      note: shown.break_kg === null ? p("on_support") : undefined,
    },
    { key: "mass", label: p("mass"), value: shown.mass_kg, digits: 1, unit: "kg" },
    { key: "inertia", label: p("inertia"), value: 1e8 * shown.i_m4, digits: 1, unit: "cm⁴" },
  ];
  return (
    <>
      <StatusLine room={ROOM}>{statusOf(t, plank, shown, locale)}</StatusLine>
      {plank.section !== "flat" && (
        <p className="text-sm text-muted">
          {p("compare", {
            mid: lengthText(shown.sag_mid_m, locale),
            flat: lengthText(shown.flat_sag_mid_m, locale),
          })}
        </p>
      )}
      {!shown.within && <p className="text-sm text-muted">{p("outside")}</p>}
      <Figures tiles={tiles} />
    </>
  );
}

/** Where the preview's load stands after `clock` seconds: across flat, back on edge. */
function previewAt(clock: number, span: number): { at: number; back: boolean } {
  const crossings = (clock * WALK_M_S) / span;
  const k = Math.floor(crossings);
  const share = crossings - k;
  return k % 2 === 0 ? { at: share, back: false } : { at: 1 - share, back: true };
}

function GirderPlay({
  plank,
  start,
  onPlank,
  preview = false,
  paused = false,
}: { plank: Plank; start: Plank; onPlank?: (next: Plank) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [heading, setHeading] = useState<1 | -1>(1);
  const [walked, setWalked] = useState(false);
  const moving = previewAt(clock, plank.span_m);
  const shownPlank: Plank = preview ? { ...plank, at: moving.at, section: moving.back ? "edge" : "flat" } : plank;
  const shown = figures(shownPlank);

  useFrameLoop(running, (dt) => {
    if (preview || !onPlank) return setClock((c) => c + dt);
    // The load walks on from where it stands, turning at each support.
    setWalked(true);
    const next = plank.at + (heading * dt * WALK_M_S) / plank.span_m;
    if (next >= 1) setHeading(-1);
    if (next <= 0) setHeading(1);
    onPlank({ ...plank, at: clamp(next, 0, 1) });
  });

  // A check case's "Set it up": its plank and load, the walk stopped.
  useCheckSetting("girder", (setting) => {
    if (preview || !onPlank) return false;
    setRunning(false);
    onPlank(plankFrom(plank, setting));
    return true;
  });

  const scene = <SceneView plank={shownPlank} shown={shown} />;
  if (preview || !onPlank) return scene;

  const p = (key: string) => t(`experiments.girder.play.${key}`);
  const breakAt = shown.break_kg === null ? null : Math.floor(shown.break_kg) + 1;
  const canBreak = breakAt !== null && shown.break_kg !== 0 && breakAt <= LOAD_KG.highest && !shown.breaks;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={walked} />
          <RestartButton
            onClick={() => {
              setRunning(false);
              setWalked(false);
              setHeading(1);
              onPlank(start);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={!canBreak}
            onClick={() => breakAt !== null && onPlank({ ...plank, load_kg: breakAt })}
          >
            {p("to_break")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <GirderChoices plank={plank} onPlank={onPlank} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <SectionView plank={plank} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.girder.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GirderSliders plank={plank} onPlank={onPlank} />
          <GirderReadout plank={plank} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
