import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { RotateCw } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SparRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spar";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FAINTEST,
  figures,
  NEAREST_MM,
  PLATE_AXIS_DEG,
  SODIUM_NM,
  START_THICKNESS_MM,
  type Above,
  type Crystal,
  type Cut,
  type SparFigures,
} from "./simulate/spar";
import { SparComputed, SparModel, SparTrick } from "./spar-sections";
import { PageView, SectionView } from "./spar-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the crystal's thickness in mm, the light in nm. */
const THICKNESS_MM = { lowest: 5, highest: 60 } as const;
const WAVELENGTH_NM = { lowest: 400, highest: 700 } as const;
/** How fast "Run" turns the crystal, ° a second, on the page and in the preview. */
const TURN_DEG_S = 30;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** An angle within a turn, from 0 up: the sliders' range and the engine's bounds. */
const wrap = (deg: number, whole = 360) => ((deg % whole) + whole) % whole;

function startOf(start: SparRequest): Crystal {
  return { ...start };
}

/** The crystal a check case asks for, over the reader's. */
function crystalFrom(current: Crystal, setting: CheckSetting): Crystal {
  const n = (key: keyof Crystal, fallback: number) => settingNumber(setting, key, fallback);
  const cut: Cut = setting.cut === "plate" ? "plate" : setting.cut === "rhomb" ? "rhomb" : current.cut;
  const known: Above[] = ["none", "filter", "crystal"];
  const above = known.find((a) => a === setting.above) ?? current.above;
  return {
    thickness_mm: n("thickness_mm", current.thickness_mm),
    turn_deg: n("turn_deg", current.turn_deg),
    cut,
    plate_axis_deg: n("plate_axis_deg", current.plate_axis_deg),
    wavelength_nm: n("wavelength_nm", current.wavelength_nm),
    above,
    filter_deg: n("filter_deg", current.filter_deg),
    second_turn_deg: n("second_turn_deg", current.second_turn_deg),
  };
}

/**
 * The crystal that sees double (`experiments.spar`): a calcite rhomb on a
 * printed page, every letter seen twice, the second image circling the first
 * as the crystal turns, a filter or a second crystal on top; from the browser
 * port (`simulate/spar.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SparPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spar as SparRequest | undefined) ?? null;
  const [chosen, setCrystal] = useState<Crystal | null>(null);
  const crystal = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="spar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spar.at.crystal")}</p>
          <p>{t("experiments.spar.at.turn")}</p>
          <p>{t("experiments.spar.at.filter")}</p>
        </>
      }
      whatHappens={<SparModel />}
      computed={<SparComputed />}
      sweetSpot={<SparTrick crystal={start ? startOf(start) : null} />}
    >
      {defaults.isPending || !crystal ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SparPlay crystal={crystal} onCrystal={setCrystal} />
      )}
    </ExhibitFrame>
  );
}

/** The crystal turning on the page, every letter twice, for the overview. */
export function SparPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spar as SparRequest | undefined;
  return start ? <SparPlay crystal={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how many images, how far apart, and how much light each keeps. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, c: Crystal, f: SparFigures, locale: string) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.spar.play.status.${key}`, values);
  const pct = (share: number) => formatNumber(100 * share, 1, locale);
  if (Math.abs(f.separation_mm) <= NEAREST_MM) return s("one", { axis: formatNumber(f.axis_deg, 1, locale) });
  if (c.above === "none") return s("two", { s: formatNumber(f.separation_mm, 2, locale) });
  if (c.above === "filter") {
    const [steady, moving] = f.images;
    if (f.places === 1) {
      return steady.share > moving.share
        ? s("filter_steady", { o: pct(steady.share) })
        : s("filter_moving", { e: pct(moving.share) });
    }
    return s("filter", { o: pct(steady.share), e: pct(moving.share) });
  }
  if (f.places === 1) return s("pair_one");
  const lit = f.images.map((i) => i.share).filter((share) => share > FAINTEST);
  return s("pair", { n: String(f.places), most: pct(Math.max(...lit)), least: pct(Math.min(...lit)) });
}

/** What lies on the crystal, and whether it is a cleavage rhomb or a cut plate, above the views. */
function SparChoices({ crystal, onCrystal }: { crystal: Crystal; onCrystal: (next: Crystal) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spar.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("above")}
        labelPlacement="above"
        size="sm"
        value={crystal.above}
        onChange={(v: Above) => onCrystal({ ...crystal, above: v })}
        options={[
          { value: "none", label: p("above_none") },
          { value: "filter", label: p("above_filter") },
          { value: "crystal", label: p("above_crystal") },
        ]}
      />
      <ToggleGroup
        label={p("cut")}
        labelPlacement="above"
        size="sm"
        value={crystal.cut}
        onChange={(v: Cut) => onCrystal({ ...crystal, cut: v })}
        options={[
          { value: "rhomb", label: p("cut_rhomb") },
          { value: "plate", label: p("cut_plate") },
        ]}
      />
    </div>
  );
}

/** The turns of what lies on the crystal: the filter's, or the second crystal's. */
function TopSlider({ crystal, onCrystal }: { crystal: Crystal; onCrystal: (next: Crystal) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spar.play.${key}`);
  const turn = crystal.turn_deg;
  if (crystal.above === "filter") {
    return (
      <SliderField
        label={p("filter")}
        unit="°"
        value={wrap(crystal.filter_deg, 180)}
        min={0}
        max={180}
        step={1}
        digits={0}
        marks={[wrap(turn, 180), wrap(turn + 90, 180)]}
        hint={p("filter_hint")}
        onChange={(v) => onCrystal({ ...crystal, filter_deg: clamp(v, 0, 180) })}
      />
    );
  }
  if (crystal.above !== "crystal") return null;
  return (
    <SliderField
      label={p("second")}
      unit="°"
      value={wrap(crystal.second_turn_deg)}
      min={0}
      max={360}
      step={1}
      digits={0}
      marks={[wrap(turn), wrap(turn + 45), wrap(turn + 90), wrap(turn + 180)]}
      hint={p("second_hint")}
      onChange={(v) => onCrystal({ ...crystal, second_turn_deg: clamp(v, 0, 360) })}
    />
  );
}

/** The crystal's turn, thickness, light and cut, what is seen and the figures, beside the views. */
function SparControls({
  crystal,
  onCrystal,
  shown,
}: {
  crystal: Crystal;
  onCrystal: (next: Crystal) => void;
  shown: SparFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.spar.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("turn")}
        unit="°"
        value={wrap(crystal.turn_deg)}
        min={0}
        max={360}
        step={1}
        digits={0}
        marks={[0, 90, 180, 270]}
        hint={p("turn_hint")}
        onChange={(v) => onCrystal({ ...crystal, turn_deg: clamp(v, 0, 360) })}
      />
      <TopSlider crystal={crystal} onCrystal={onCrystal} />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={crystal.thickness_mm}
        min={THICKNESS_MM.lowest}
        max={THICKNESS_MM.highest}
        step={1}
        digits={0}
        marks={[START_THICKNESS_MM]}
        hint={p("thickness_hint")}
        onChange={(v) => onCrystal({ ...crystal, thickness_mm: clamp(v, THICKNESS_MM.lowest, THICKNESS_MM.highest) })}
      />
      <SliderField
        label={p("wavelength")}
        unit="nm"
        value={crystal.wavelength_nm}
        min={WAVELENGTH_NM.lowest}
        max={WAVELENGTH_NM.highest}
        step={1}
        digits={0}
        marks={[SODIUM_NM]}
        hint={p("wavelength_hint")}
        onChange={(v) =>
          onCrystal({ ...crystal, wavelength_nm: clamp(v, WAVELENGTH_NM.lowest, WAVELENGTH_NM.highest) })
        }
      />
      {crystal.cut === "plate" && (
        <SliderField
          label={p("plate_axis")}
          unit="°"
          value={crystal.plate_axis_deg}
          min={0}
          max={90}
          step={0.1}
          digits={1}
          marks={[shown.steepest_deg, PLATE_AXIS_DEG]}
          hint={p("plate_axis_hint")}
          onChange={(v) => onCrystal({ ...crystal, plate_axis_deg: clamp(v, 0, 90) })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, crystal, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "n_o", label: p("n_o"), value: shown.n_o, digits: 3 },
          { key: "n_e", label: p("n_e"), value: shown.n_e, digits: 3 },
          { key: "wave", label: p("wave_tile"), value: shown.wave_index, digits: 3 },
          { key: "axis", label: p("axis_tile"), value: shown.axis_deg, digits: 1, unit: "°" },
          { key: "rho", label: p("rho_tile"), value: shown.walk_off_deg, digits: 2, unit: "°" },
          { key: "s", label: p("s_tile"), value: shown.separation_mm, digits: 2, unit: "mm" },
          {
            key: "most",
            label: p("most_tile"),
            value: shown.steepest_walk_off_deg,
            digits: 2,
            unit: "°",
            note: p("most_note", { deg: formatNumber(shown.steepest_deg, 1, locale) }),
          },
          { key: "places", label: p("places_tile"), value: shown.places, digits: 0 },
        ]}
      />
    </>
  );
}

function SparPlay({
  crystal,
  onCrystal,
  preview = false,
  paused = false,
}: { crystal: Crystal; onCrystal?: (next: Crystal) => void } & PreviewMode) {
  const { t } = useTranslation();
  // The crystal lies still until the reader turns it: the page's start is the crystal as laid.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [turned, setTurned] = useState(0);
  const shown = figures(crystal);

  useFrameLoop(running, (dt) => {
    if (preview || !onCrystal) {
      setTurned((w) => wrap(w + dt * TURN_DEG_S));
      return;
    }
    onCrystal({ ...crystal, turn_deg: wrap(crystal.turn_deg + dt * TURN_DEG_S) });
  });

  // A check case's "Set it up": its crystal and what lies on it, the crystal standing still.
  useCheckSetting("spar", (setting) => {
    if (preview || !onCrystal) return false;
    setRunning(false);
    onCrystal(crystalFrom(crystal, setting));
    return true;
  });

  if (preview || !onCrystal) {
    const moved = { ...crystal, turn_deg: wrap(crystal.turn_deg + turned) };
    return <PageView crystal={moved} shown={figures(moved)} />;
  }

  const p = (key: string) => t(`experiments.spar.play.${key}`);
  /** The filter a quarter turn on; laid on first along the principal section, where only the moving image passes. */
  const turnFilter = () =>
    onCrystal(
      crystal.above === "filter"
        ? { ...crystal, filter_deg: wrap(crystal.filter_deg + 90, 180) }
        : { ...crystal, above: "filter", filter_deg: wrap(crystal.turn_deg, 180) },
    );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={running} />
          <IconAction icon={RotateCw} label={p("quarter")} variant="secondary" onClick={turnFilter} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SparChoices crystal={crystal} onCrystal={onCrystal} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PageView crystal={crystal} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SectionView crystal={crystal} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("section_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SparControls crystal={crystal} onCrystal={onCrystal} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
