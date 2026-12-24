import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RingsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rings";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RingsComputed, RingsModel, RingsTrick } from "./rings-sections";
import { ContrastChart, ProfileView, RingsScale, RingsView } from "./rings-views";
import {
  figures,
  GAPS,
  GLASSES,
  HENE_NM,
  LIGHTS,
  PLATES,
  SIDES,
  type Rings,
  type RingsFigures,
} from "./simulate/rings";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: one colour's wavelength, nm; the lens's radius, m; the
 *  flat's wedge, µm a cm; the hollow, µm; the view's radius, mm. */
const MONO_NM = { lowest: 400, highest: 700 } as const;
const RADIUS_M = { lowest: 0.5, highest: 20 } as const;
const WEDGE = { lowest: 0, highest: 5 } as const;
const HOLLOW_UM = { lowest: 0, highest: 2 } as const;
const FIELD_MM = { lowest: 0.5, highest: 20 } as const;
/** The marks: Young's yellow and the He–Ne laser; Newton's glass, 182 inches across. */
const YELLOW_NM = 576.6;
const NEWTON_R_M = 2.31;
/** The preview's colour, swinging through the spectrum and back. */
const PREVIEW = { middle: 565, swing: 115, period: 6, step: 5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Rings, setting: CheckSetting): Rings {
  const n = (key: keyof Rings) => settingNumber(setting, key, current[key] as number);
  return {
    light: pick(setting.light, LIGHTS, current.light),
    mono_nm: n("mono_nm"),
    glass: pick(setting.glass, GLASSES, current.glass),
    radius_m: n("radius_m"),
    wedge_um_cm: n("wedge_um_cm"),
    gap: pick(setting.gap, GAPS, current.gap),
    plate: pick(setting.plate, PLATES, current.plate),
    hollow_um: n("hollow_um"),
    seen: pick(setting.seen, SIDES, current.seen),
    field_mm: n("field_mm"),
  };
}

/**
 * The rings under the lens (`experiments.rings`): a lens or a flat on a glass
 * plate, the light the thin gap between them sends back, from the browser port
 * (`simulate/rings.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function RingsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rings as RingsRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Rings | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rings"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rings.at.lens")}</p>
          <p>{t("experiments.rings.at.gap")}</p>
          <p>{t("experiments.rings.at.middle")}</p>
        </>
      }
      whatHappens={<RingsModel />}
      computed={<RingsComputed />}
      sweetSpot={<RingsTrick air={start} young={start && { ...start, gap: "oil", plate: "flint" }} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RingsPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The rings in one colour after another, swelling with the red and shrinking with the blue, for the overview. */
export function RingsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rings as RingsRequest | undefined;
  return start ? <RingsSwing setup={start} paused={paused} /> : <PreviewPending />;
}

/** The picture alone, its colour swinging from blue to red and back, in steps of 5 nm so it is
 *  drawn again only when its colour has moved. */
function RingsSwing({ setup, paused }: { setup: Rings; paused: boolean }) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview: true, paused });
  const clock = useRef(0);
  const [nm, setNm] = useState<number>(PREVIEW.middle);
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    const swing = PREVIEW.middle + PREVIEW.swing * Math.sin((2 * Math.PI * clock.current) / PREVIEW.period);
    setNm(Math.round(swing / PREVIEW.step) * PREVIEW.step);
  });
  const rings = useMemo<Rings>(() => ({ ...setup, light: "mono", mono_nm: nm }), [setup, nm]);
  return <RingsView rings={rings} label={t("experiments.rings.view_scene")} />;
}

/** What the reader is told: why the middle is dark or bright. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Rings,
  shown: RingsFigures,
  locale: string,
) {
  const side = setup.seen === "above" ? "above" : "below";
  return t(`experiments.rings.play.status.${side}_${shown.centre_dark ? "dark" : "bright"}`, {
    contrast: formatNumber(shown.contrast, 3, locale),
  });
}

/** The light and what lies on the plate, above the views. */
function RingsChoices({ setup, onSetup }: { setup: Rings; onSetup: (next: Rings) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rings.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={setup.light}
        onChange={(v: Rings["light"]) => onSetup({ ...setup, light: v })}
        options={LIGHTS.map((v) => ({ value: v, label: p(`light_${v}`) }))}
      />
      <ToggleGroup
        label={p("glass")}
        labelPlacement="above"
        size="sm"
        value={setup.glass}
        onChange={(v: Rings["glass"]) => onSetup({ ...setup, glass: v })}
        options={GLASSES.map((v) => ({ value: v, label: p(`glass_${v}`) }))}
      />
    </div>
  );
}

/** The filling, the plate and the side seen from. */
function RingsMaterials({ setup, onSetup }: { setup: Rings; onSetup: (next: Rings) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rings.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("gap")}
        labelPlacement="above"
        size="sm"
        value={setup.gap}
        onChange={(v: Rings["gap"]) => onSetup({ ...setup, gap: v })}
        options={GAPS.map((v) => ({ value: v, label: p(`gap_${v}`) }))}
      />
      <ToggleGroup
        label={p("plate")}
        labelPlacement="above"
        size="sm"
        value={setup.plate}
        onChange={(v: Rings["plate"]) => onSetup({ ...setup, plate: v })}
        options={PLATES.map((v) => ({ value: v, label: p(`plate_${v}`) }))}
      />
      <ToggleGroup
        label={p("seen")}
        labelPlacement="above"
        size="sm"
        value={setup.seen}
        onChange={(v: Rings["seen"]) => onSetup({ ...setup, seen: v })}
        options={SIDES.map((v) => ({ value: v, label: p(`seen_${v}`) }))}
      />
    </div>
  );
}

/** The sliders: one colour's wavelength, the lens or the flat, the hollow, the view. */
function RingsSliders({ setup, onSetup }: { setup: Rings; onSetup: (next: Rings) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rings.play.${key}`);
  const set = (key: keyof Rings, lo: number, hi: number) => (v: number) =>
    onSetup({ ...setup, [key]: clamp(v, lo, hi) });
  return (
    <>
      {setup.light === "mono" && (
        <SliderField
          label={p("mono")}
          unit="nm"
          value={setup.mono_nm}
          min={MONO_NM.lowest}
          max={MONO_NM.highest}
          step={0.1}
          digits={1}
          marks={[YELLOW_NM, HENE_NM]}
          hint={p("mono_hint")}
          onChange={set("mono_nm", MONO_NM.lowest, MONO_NM.highest)}
        />
      )}
      {setup.glass === "lens" ? (
        <SliderField
          label={p("radius")}
          unit="m"
          value={setup.radius_m}
          min={RADIUS_M.lowest}
          max={RADIUS_M.highest}
          step={0.01}
          digits={2}
          log
          marks={[1, NEWTON_R_M]}
          hint={p("radius_hint")}
          onChange={set("radius_m", RADIUS_M.lowest, RADIUS_M.highest)}
        />
      ) : (
        <SliderField
          label={p("wedge")}
          unit="µm/cm"
          value={setup.wedge_um_cm}
          min={WEDGE.lowest}
          max={WEDGE.highest}
          step={0.05}
          digits={2}
          marks={[2]}
          hint={p("wedge_hint")}
          onChange={set("wedge_um_cm", WEDGE.lowest, WEDGE.highest)}
        />
      )}
      <SliderField
        label={p("hollow")}
        unit="µm"
        value={setup.hollow_um}
        min={HOLLOW_UM.lowest}
        max={HOLLOW_UM.highest}
        step={0.01}
        digits={2}
        marks={[1.05]}
        hint={p("hollow_hint")}
        onChange={set("hollow_um", HOLLOW_UM.lowest, HOLLOW_UM.highest)}
      />
      <SliderField
        label={p("field")}
        unit="mm"
        value={setup.field_mm}
        min={FIELD_MM.lowest}
        max={FIELD_MM.highest}
        step={0.1}
        digits={1}
        log
        marks={[3]}
        hint={p("field_hint")}
        onChange={set("field_mm", FIELD_MM.lowest, FIELD_MM.highest)}
      />
    </>
  );
}

/** The figures that hold for the light and the glass chosen. */
function tilesOf(p: (key: string) => string, setup: Rings, shown: RingsFigures): Tile[] {
  const tiles: Tile[] = [];
  const add = (key: string, value: number | null, digits: number, unit?: string) => {
    if (value !== null) tiles.push({ key, label: p(`${key}_tile`), value, digits, unit });
  };
  add("first", shown.first_mm, 2, "mm");
  add("tenth", shown.tenth_mm, 2, "mm");
  add("spacing", shown.spacing_mm, 2, "mm");
  add("step", shown.step_nm, 1, "nm");
  add("count", shown.rings_in_view, 0);
  add("hollow", setup.hollow_um > 0 ? shown.hollow_rings : null, 1);
  add("edge", shown.edge_gap_um, 2, "µm");
  add("centre", shown.centre_pct, 3, "%");
  add("high", shown.high_pct, 3, "%");
  add("contrast", shown.contrast, 2);
  add("edge_contrast", shown.edge_contrast, 2);
  add("washout", shown.washout_rings, 1);
  add("washout_at", shown.washout_mm, 1, "mm");
  return tiles;
}

function RingsPlay({ setup, start, onSetup }: { setup: Rings; start: Rings; onSetup: (next: Rings) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();

  // A check case's "Set it up": its light, glasses, filling and view.
  useCheckSetting("rings", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.rings.play.${key}`);
  const shown = figures(setup);
  const young = setup.gap === "oil" && setup.plate === "flint";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={young}
            onClick={() => onSetup({ ...setup, gap: "oil", plate: "flint", seen: "above" })}
          >
            {p("young")}
          </Button>
          <RestartButton labels={{ restart: p("restart") }} onClick={() => onSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <RingsChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RingsView rings={setup} label={t("experiments.rings.view_scene")} />
            <RingsScale rings={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ProfileView rings={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("profile_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ContrastChart rings={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rings.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RingsMaterials setup={setup} onSetup={onSetup} />
          <RingsSliders setup={setup} onSetup={onSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, shown, locale)}
          </p>
          <Figures tiles={tilesOf(p, setup, shown)} />
        </div>
      </div>
    </WidgetCard>
  );
}
