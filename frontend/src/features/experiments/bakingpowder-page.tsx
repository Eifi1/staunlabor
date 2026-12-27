import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BakingpowderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BakingpowderComputed, BakingpowderModel, BakingpowderTrick } from "./bakingpowder-sections";
import { CakeView, CourseView } from "./bakingpowder-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bakingpowder";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HOTTEST_C,
  KINDS,
  ROOM_C,
  type BakingpowderFigures,
  type Cake,
  type Kind,
} from "./simulate/bakingpowder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const KIND_KEYS: readonly Kind[] = ["tartar", "mcp", "sapp40", "sapp10"];
/** The sliders' ends: the powder in g, the air in mL, where the crumb sets in °C. */
const POWDER = { lowest: 0, highest: 9 } as const;
const AIR = { lowest: 0, highest: 150 } as const;
const SETS = { lowest: 80, highest: 90 } as const;
/** How fast the cake warms and cools here, °C a second; the preview starts at 60 °C. */
const WARMS = 8;
const COOLS = 16;
const PREVIEW_START_C = 60;

/** The bake: how hot the cake is and has been, °C, and whether it is out of the oven. */
interface Bake {
  peak_c: number;
  t_c: number;
  out: boolean;
}

const COLD: Bake = { peak_c: ROOM_C, t_c: ROOM_C, out: false };
const inOven = (t_c: number): Bake => ({ peak_c: t_c, t_c, out: false });

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The bake `dt` seconds on: warmer up to the hottest, then out by itself, and cooler down to the room's temperature. */
function after(bake: Bake, dt: number): Bake {
  if (bake.out) return { ...bake, t_c: Math.max(ROOM_C, bake.t_c - COOLS * dt) };
  const t_c = Math.min(HOTTEST_C, bake.t_c + WARMS * dt);
  return { peak_c: t_c, t_c, out: t_c >= HOTTEST_C };
}

const cakeOf = ({ powder_g, kind, air_ml, escaped, set_c }: BakingpowderRequest): Cake => ({
  powder_g,
  kind,
  air_ml,
  escaped,
  set_c,
});

/** The cake a check case asks for, over the reader's. */
function cakeFrom(current: Cake, setting: CheckSetting): Cake {
  return {
    powder_g: settingNumber(setting, "powder_g", current.powder_g),
    kind: KIND_KEYS.find((kind) => kind === setting.kind) ?? current.kind,
    air_ml: settingNumber(setting, "air_ml", current.air_ml),
    escaped: settingNumber(setting, "escaped", current.escaped),
    set_c: settingNumber(setting, "set_c", current.set_c),
  };
}

/**
 * Borrowed steam (`experiments.bakingpowder`): a cake in the oven, blown up by a powder's gas and by steam, from the browser
 * port (`simulate/bakingpowder.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BakingpowderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bakingpowder as BakingpowderRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="bakingpowder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bakingpowder.at.tin")}</p>
          <p>{t("experiments.bakingpowder.at.bubble")}</p>
          <p>{t("experiments.bakingpowder.at.play")}</p>
        </>
      }
      whatHappens={<BakingpowderModel />}
      computed={<BakingpowderComputed />}
      sweetSpot={<BakingpowderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BakingpowderPlay start={cakeOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The cake rising, setting and cooling, again and again, for the overview. */
export function BakingpowderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bakingpowder as BakingpowderRequest | undefined;
  return start ? <BakingpowderPlay start={cakeOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What is going on, in words, under the sliders. */
function Status({ cake, bake, shown }: { cake: Cake; bake: Bake; shown: BakingpowderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const litres = (ml: number) => formatNumber(ml / 1000, 2, locale);
  const values: Record<string, string> = {
    now: litres(shown.cake_ml),
    top: litres(figures(cake, bake.peak_c, bake.peak_c).cake_ml),
    peak: formatNumber(bake.peak_c, 0, locale),
    sets: formatNumber(cake.set_c, 0, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.bakingpowder.play.status.${shown.phase}`, values)}
    </p>
  );
}

/** The sliders of the batter and of the oven, beside the views. */
function BakingpowderSliders({
  cake,
  onCake,
  bake,
  onBake,
}: {
  cake: Cake;
  onCake: (c: Cake) => void;
  bake: Bake;
  onBake: (b: Bake) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bakingpowder.play.${key}`);
  return (
    <>
      <SliderField
        label={p("heat")}
        unit="°C"
        value={bake.t_c}
        min={ROOM_C}
        max={HOTTEST_C}
        step={1}
        digits={0}
        marks={[60, cake.set_c]}
        hint={p("heat_hint")}
        onChange={(v) => onBake(inOven(clamp(v, ROOM_C, HOTTEST_C)))}
      />
      <SliderField
        label={p("powder")}
        unit="g"
        value={cake.powder_g}
        min={POWDER.lowest}
        max={POWDER.highest}
        step={0.1}
        digits={1}
        marks={[4.6]}
        hint={p("powder_hint")}
        onChange={(v) => onCake({ ...cake, powder_g: clamp(v, POWDER.lowest, POWDER.highest) })}
      />
      <SliderField
        label={p("escaped")}
        unit="%"
        value={cake.escaped * 100}
        min={0}
        max={100}
        step={5}
        digits={0}
        hint={p("escaped_hint")}
        onChange={(v) => onCake({ ...cake, escaped: clamp(v, 0, 100) / 100 })}
      />
      <SliderField
        label={p("air")}
        unit="mL"
        value={cake.air_ml}
        min={AIR.lowest}
        max={AIR.highest}
        step={5}
        digits={0}
        hint={p("air_hint")}
        onChange={(v) => onCake({ ...cake, air_ml: clamp(v, AIR.lowest, AIR.highest) })}
      />
      <SliderField
        label={p("sets")}
        unit="°C"
        value={cake.set_c}
        min={SETS.lowest}
        max={SETS.highest}
        step={1}
        digits={0}
        hint={p("sets_hint")}
        onChange={(v) => onCake({ ...cake, set_c: clamp(v, SETS.lowest, SETS.highest) })}
      />
    </>
  );
}

function BakingpowderTiles({ shown }: { shown: BakingpowderFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bakingpowder.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "cake", label: p("cake_tile"), value: shown.cake_ml, digits: 0, unit: "mL" },
        { key: "rise", label: p("rise_tile"), value: shown.rise, digits: 2, unit: "×", note: p("rise_note") },
        { key: "cooled", label: p("cooled_tile"), value: shown.cooled_ml, digits: 0, unit: "mL" },
        { key: "gas", label: p("gas_tile"), value: shown.gas_ml, digits: 0, unit: "mL" },
        { key: "dry", label: p("dry_tile"), value: shown.dry_ml, digits: 0, unit: "mL", note: p("dry_note") },
        { key: "steam", label: p("steam_tile"), value: shown.steam_kpa, digits: 1, unit: "kPa", note: p("steam_note") },
        { key: "made", label: p("made_tile"), value: shown.co2_mg, digits: 0, unit: "mg" },
        { key: "kept", label: p("kept_tile"), value: shown.co2_mmol, digits: 1, unit: "mmol" },
      ]}
    />
  );
}

function BakingpowderPlay({ start, preview = false, paused = false }: { start: Cake } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [cake, setCake] = useState(start);
  const [bake, setBake] = useState<Bake>(preview ? inOven(PREVIEW_START_C) : COLD);
  const shown = figures(cake, bake.peak_c, bake.t_c);
  const over = bake.out && bake.t_c <= ROOM_C;

  useFrameLoop(running, (dt) => {
    // The preview begins anew with a cold batter; the page stops with the cold cake.
    const next = preview && over ? COLD : after(bake, dt);
    setBake(next);
    if (!preview && next.out && next.t_c <= ROOM_C) setRunning(false);
  });

  // A check case's "Set it up": its cake, stopped at the case's temperature.
  useCheckSetting("bakingpowder", (setting) => {
    if (preview) return false;
    const peak_c = clamp(settingNumber(setting, "peak_c", ROOM_C), ROOM_C, HOTTEST_C);
    const t_c = clamp(settingNumber(setting, "t_c", peak_c), ROOM_C, peak_c);
    setCake(cakeFrom(cake, setting));
    setBake({ peak_c, t_c, out: t_c < peak_c });
    setRunning(false);
    return true;
  });

  const scene = <CakeView shown={shown} tC={bake.t_c} out={bake.out} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.bakingpowder.play.${key}`);
  /** Out of the oven: it cools as one watches, or at once for a reader who asked for reduced motion. */
  const takeOut = () => {
    const moves = startsRunning();
    setBake({ ...bake, out: true, t_c: moves ? bake.t_c : ROOM_C });
    setRunning(moves);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The cake is cold again: a new batter goes in.
              if (on && over) setBake(COLD);
              setRunning(on);
            }}
            started={bake.peak_c > ROOM_C}
          />
          <Button variant="secondary" size="sm" disabled={bake.out || bake.t_c <= ROOM_C} onClick={takeOut}>
            {p("take_out")}
          </Button>
          <RestartButton onClick={() => setBake(COLD)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={cake.kind}
            onChange={(v: string) => setCake({ ...cake, kind: KIND_KEYS.find((k) => k === v) ?? cake.kind })}
            options={KIND_KEYS.map((k) => ({ value: k, label: `${Math.round(100 * KINDS[k])} %` }))}
          />
          <p className="text-caption text-muted">{p(`kinds.${cake.kind}`)}</p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CourseView cake={cake} peakC={bake.peak_c} tC={bake.t_c} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bakingpowder.course.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BakingpowderSliders
            cake={cake}
            onCake={setCake}
            bake={bake}
            onBake={(next) => {
              setRunning(false);
              setBake(next);
            }}
          />
          <Status cake={cake} bake={bake} shown={shown} />
          <BakingpowderTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
