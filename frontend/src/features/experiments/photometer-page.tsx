import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PhotometerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/photometer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PhotometerComputed, PhotometerModel, PhotometerTrick } from "./photometer-sections";
import { ContrastChart, SceneView } from "./photometer-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LAB_THRESHOLD,
  LAMP_NAMES,
  NEAREST_M,
  WEBER_HIGH,
  WEBER_LOW,
  figures,
  type Bench,
  type Lamp,
  type PhotometerFigures,
} from "./simulate/photometer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The disc before the left lamp: none, half open, a quarter open. */
const DISCS = { none: 1, half: 0.5, quarter: 0.25 } as const;
type Disc = keyof typeof DISCS;
/** The sliders' ends: the spot's scattering left and the eye's threshold, in per cent. */
const GREASE_PCT = { lowest: 5, highest: 90 } as const;
const THRESHOLD_PCT = { lowest: 0.2, highest: 5 } as const;
/** The preview: the paper slides from 40 to 80 cm and back in this many seconds. */
const PREVIEW_PERIOD_S = 8;
/** Closer to the balance than this the paper counts as balanced, m: "Balance" is off there. */
const BALANCED_M = 5e-5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isLamp = (v: unknown): v is Lamp => LAMP_NAMES.includes(v as Lamp);
const discOf = (share: number): Disc | undefined =>
  (Object.keys(DISCS) as Disc[]).find((d) => Math.abs(DISCS[d] - share) < 1e-9);

function startOf(start: PhotometerRequest): Bench {
  const { left, right, length_m, position_m, open_share, grease, threshold } = start;
  return { left, right, length_m, position_m, open_share, grease, threshold };
}

/** The bench a check case asks for, over the reader's. */
function benchFrom(current: Bench, setting: CheckSetting): Bench {
  const n = (key: keyof Bench) => settingNumber(setting, key, current[key] as number);
  return {
    left: isLamp(setting.left) ? setting.left : current.left,
    right: isLamp(setting.right) ? setting.right : current.right,
    length_m: n("length_m"),
    position_m: n("position_m"),
    open_share: n("open_share"),
    grease: n("grease"),
    threshold: n("threshold"),
  };
}

/**
 * The grease spot between two lamps (`experiments.photometer`): Bunsen's
 * photometer, a paper with a grease spot slid between two lamps until the spot
 * vanishes, from the browser port (`simulate/photometer.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PhotometerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.photometer as PhotometerRequest | undefined) ?? null;
  const [chosen, setBench] = useState<Bench | null>(null);
  const bench = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="photometer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.photometer.at.bench")}</p>
          <p>{t("experiments.photometer.at.spot")}</p>
          <p>{t("experiments.photometer.at.disc")}</p>
        </>
      }
      whatHappens={<PhotometerModel />}
      computed={<PhotometerComputed />}
      sweetSpot={<PhotometerTrick grease={start ? start.grease : null} />}
    >
      {defaults.isPending || !bench ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PhotometerPlay bench={bench} onBench={setBench} />
      )}
    </ExhibitFrame>
  );
}

/** The paper sliding back and forth through the balance, the spot coming and going, for the overview. */
export function PhotometerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.photometer as PhotometerRequest | undefined;
  return start ? <PhotometerPlay bench={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the light is more and how the spot looks from each side,
 *  or, once it is gone, what the distances say. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  bench: Bench,
  shown: PhotometerFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.photometer.play.status.${key}`, values);
  if (!shown.seen_left && !shown.seen_right) {
    const key = bench.open_share < 1 ? "gone_disc" : "gone";
    return s(key, { found: n(shown.found_ratio, 2), true: n(shown.true_ratio, 2) });
  }
  const more =
    shown.ratio >= 1 ? s("more_left", { n: n(shown.ratio, 2) }) : s("more_right", { n: n(1 / shown.ratio, 2) });
  const side = (name: "left" | "right", c: number, seen: boolean) =>
    seen ? s(`${name}_${c < 0 ? "darker" : "brighter"}`, { n: n(100 * Math.abs(c), 1) }) : s(`${name}_gone`);
  return `${more} ${side("left", shown.contrast_left, shown.seen_left)} ${side("right", shown.contrast_right, shown.seen_right)}`;
}

/** The lamps, the paper's place, the spot and the eye, the status and the figures, beside the views. */
function PhotometerControls({
  bench,
  onBench,
  shown,
}: {
  bench: Bench;
  onBench: (next: Bench) => void;
  shown: PhotometerFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.photometer.play.${key}`);
  const lampSelect = (side: "left" | "right") => (
    <Select
      label={p(side)}
      value={bench[side]}
      onChange={(e) => isLamp(e.target.value) && onBench({ ...bench, [side]: e.target.value })}
    >
      {LAMP_NAMES.map((name) => (
        <option key={name} value={name}>
          {p(`lamps.${name}`)}
        </option>
      ))}
    </Select>
  );
  const widest = Math.max(
    shown.error_low === null ? 0 : -shown.error_low,
    shown.error_high === null ? 0 : shown.error_high,
  );
  const lengthCm = 100 * bench.length_m;
  return (
    <>
      {lampSelect("left")}
      {lampSelect("right")}
      <SliderField
        label={p("position")}
        unit="cm"
        value={100 * bench.position_m}
        min={100 * NEAREST_M}
        max={lengthCm - 100 * NEAREST_M}
        step={0.1}
        digits={1}
        marks={[lengthCm / 2]}
        hint={p("position_hint")}
        onChange={(v) => onBench({ ...bench, position_m: clamp(v, 100 * NEAREST_M, lengthCm - 100 * NEAREST_M) / 100 })}
      />
      <SliderField
        label={p("grease")}
        unit="%"
        value={100 * bench.grease}
        min={GREASE_PCT.lowest}
        max={GREASE_PCT.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("grease_hint")}
        onChange={(v) => onBench({ ...bench, grease: clamp(v, GREASE_PCT.lowest, GREASE_PCT.highest) / 100 })}
      />
      <SliderField
        label={p("threshold")}
        unit="%"
        value={100 * bench.threshold}
        min={THRESHOLD_PCT.lowest}
        max={THRESHOLD_PCT.highest}
        step={0.01}
        log
        digits={2}
        marks={[100 * LAB_THRESHOLD, 100 * WEBER_LOW, 100 * WEBER_HIGH]}
        hint={p("threshold_hint")}
        onChange={(v) => onBench({ ...bench, threshold: clamp(v, THRESHOLD_PCT.lowest, THRESHOLD_PCT.highest) / 100 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, bench, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "left_lx", label: p("left_lx_tile"), value: shown.left_lx, digits: 1, unit: "lx" },
          { key: "right_lx", label: p("right_lx_tile"), value: shown.right_lx, digits: 1, unit: "lx" },
          { key: "c_left", label: p("c_left_tile"), value: 100 * shown.contrast_left, digits: 1, unit: "%" },
          { key: "c_right", label: p("c_right_tile"), value: 100 * shown.contrast_right, digits: 1, unit: "%" },
          {
            key: "stretch",
            label: p("stretch_tile"),
            value: 1000 * (shown.band_to_m - shown.band_from_m),
            digits: 1,
            unit: "mm",
          },
          {
            key: "error",
            label: p("error_tile"),
            value: widest > 0 ? 100 * widest : null,
            digits: 1,
            unit: "%",
            note: widest > 0 ? undefined : p("never"),
          },
          { key: "found", label: p("found_tile"), value: shown.found_ratio, digits: 2, unit: "×" },
          { key: "true", label: p("true_tile"), value: shown.true_ratio, digits: 2, unit: "×" },
        ]}
      />
    </>
  );
}

function PhotometerPlay({
  bench,
  onBench,
  preview = false,
  paused = false,
}: { bench: Bench; onBench?: (next: Bench) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const shownBench: Bench = preview
    ? { ...bench, position_m: 0.6 - 0.2 * Math.cos((2 * Math.PI * clock) / PREVIEW_PERIOD_S) }
    : bench;
  const shown = figures(shownBench);

  // A check case's "Set it up": its lamps, its paper's place, its disc, its spot and its eye.
  useCheckSetting("photometer", (setting) => {
    if (preview || !onBench) return false;
    onBench(benchFrom(bench, setting));
    return true;
  });

  const scene = <SceneView bench={shownBench} shown={shown} />;
  if (preview || !onBench) return scene;

  const p = (key: string) => t(`experiments.photometer.play.${key}`);
  const disc = discOf(bench.open_share);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={Math.abs(bench.position_m - shown.balance_m) < BALANCED_M}
          onClick={() => onBench({ ...bench, position_m: shown.balance_m })}
        >
          {p("balance")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("disc")}
            labelPlacement="above"
            size="sm"
            value={disc ?? "none"}
            onChange={(v: Disc) => onBench({ ...bench, open_share: DISCS[v] })}
            options={(Object.keys(DISCS) as Disc[]).map((name) => ({ value: name, label: p(`discs.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ContrastChart bench={bench} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.photometer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PhotometerControls bench={bench} onBench={onBench} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
