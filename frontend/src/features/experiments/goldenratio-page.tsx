import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GoldenratioRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/goldenratio";
import { ExhibitFrame } from "./exhibit-frame";
import { GoldenRatioComputed, GoldenRatioModel, GoldenRatioTrick } from "./goldenratio-sections";
import { MeasureView, SIGNS, useLengthNames } from "./goldenratio-views";
import { PreviewPending, type PreviewMode } from "./preview-mode";
import {
  figures,
  SEED_MAX,
  STICKS_MAX,
  STICKS_MIN,
  TOLERANCE_MAX,
  TOLERANCE_MIN,
  type RatioFigures,
  type Setup,
  type Target,
  type Thing,
} from "./simulate/goldenratio";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const THINGS: readonly Thing[] = ["pentagram", "parthenon", "sticks"];
const TARGET_NAMES: readonly Target[] = ["root2", "threehalves", "phi", "root3", "two"];
/** Nearer than this the two decimals shown say 0.00 percent. */
const EXACT_PCT = 0.005;

/** The setup with a pair that hits, if there is one, else the thing's first two lengths: for another thing or another draw. */
function withPair(setup: Setup): Setup {
  const fresh = { ...setup, first: 0, second: 1 };
  const hit = figures(fresh).hits.at(0);
  return hit ? { ...fresh, first: hit[0], second: hit[1] } : fresh;
}

/** The setup with the hit after the one shown, round and round. */
function withNextHit(setup: Setup, hits: RatioFigures["hits"]): Setup {
  const shown = hits.findIndex((pair) => pair.includes(setup.first) && pair.includes(setup.second));
  const [first, second] = hits[(shown + 1) % hits.length];
  return { ...setup, first, second };
}

/** What a check case asks for, over the reader's setup. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    thing: THINGS.find((thing) => thing === setting.thing) ?? current.thing,
    sticks: settingNumber(setting, "sticks", current.sticks),
    seed: settingNumber(setting, "seed", current.seed),
    target: TARGET_NAMES.find((target) => target === setting.target) ?? current.target,
    tolerance_pct: settingNumber(setting, "tolerance_pct", current.tolerance_pct),
    first: settingNumber(setting, "first", current.first),
    second: settingNumber(setting, "second", current.second),
  };
}

/**
 * The golden ratio, measured (`experiments.goldenratio`): every length of a pentagram, of the Parthenon's front or of sticks drawn by
 * lot divided into every other, and which pairs hit the ratio looked for. From the browser port (`simulate/goldenratio.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing moves by itself, nothing is stored.
 */
export function GoldenratioPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.goldenratio as GoldenratioRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="goldenratio"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.goldenratio.at.claim")}</p>
          <p>{t("experiments.goldenratio.at.try")}</p>
        </>
      }
      whatHappens={<GoldenRatioModel />}
      computed={<GoldenRatioComputed />}
      sweetSpot={<GoldenRatioTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RatioPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pentagram with two of its lengths and the scale of ratios, still, for the overview. */
export function GoldenratioPreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.goldenratio as GoldenratioRequest | undefined;
  return start ? <RatioPlay start={start} preview /> : <PreviewPending />;
}

/** The status line: how many pairs hit, and where the pair shown lies. */
function useStatus(setup: Setup, shown: RatioFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const off = Math.abs(shown.off_pct);
  const words: Record<string, string> = {
    target: SIGNS[setup.target],
    tolerance: formatNumber(setup.tolerance_pct, 2, locale),
    hits: String(shown.hits.length),
    pairs: String(shown.ratios.length),
    ratio: formatNumber(shown.ratio, 3, locale),
    off: formatNumber(off, 2, locale),
  };
  const s = (key: string) => t(`experiments.goldenratio.play.status.${key}`, words);
  const where = off < EXACT_PCT ? "exact" : shown.off_pct > 0 ? "above" : "below";
  return [s("hits"), s(where), s(off <= setup.tolerance_pct ? "counts" : "misses")].join(" ");
}

interface Controls {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** What is measured, and which two of its lengths. */
function ThingChoices({ setup, onSetup }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.goldenratio.play.${key}`);
  const names = useLengthNames(setup);
  const lengthChoice = (key: "first" | "second", other: "first" | "second") => (
    <Select
      label={p(key)}
      value={String(setup[key])}
      onChange={(e) => onSetup({ ...setup, [key]: Number(e.target.value) })}
    >
      {names.map((name, place) => (
        <option key={name} value={String(place)} disabled={place === setup[other]}>
          {name}
        </option>
      ))}
    </Select>
  );
  return (
    <>
      <ToggleGroup
        label={p("thing")}
        labelPlacement="above"
        overflow="wrap"
        size="sm"
        value={setup.thing}
        onChange={(thing: Thing) => onSetup(withPair({ ...setup, thing }))}
        options={THINGS.map((value) => ({ value, label: p(`things.${value}`) }))}
      />
      {lengthChoice("first", "second")}
      {lengthChoice("second", "first")}
    </>
  );
}

/** The ruler: how far off still counts, which ratio is looked for, and how many sticks there are. */
function RulerControls({ setup, onSetup }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.goldenratio.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tolerance")}
        unit="%"
        value={setup.tolerance_pct}
        min={TOLERANCE_MIN}
        max={TOLERANCE_MAX}
        step={0.01}
        digits={2}
        log
        hint={p("tolerance_hint")}
        onChange={(v) => onSetup({ ...setup, tolerance_pct: Math.min(TOLERANCE_MAX, Math.max(TOLERANCE_MIN, v)) })}
      />
      <ToggleGroup
        label={p("target")}
        labelPlacement="above"
        overflow="wrap"
        size="sm"
        value={setup.target}
        onChange={(target: Target) => onSetup({ ...setup, target })}
        options={TARGET_NAMES.map((value) => ({ value, label: SIGNS[value] }))}
      />
      {setup.thing === "sticks" && (
        <SliderField
          label={p("sticks")}
          unit=""
          value={setup.sticks}
          min={STICKS_MIN}
          max={STICKS_MAX}
          step={1}
          digits={0}
          hint={p("sticks_hint")}
          onChange={(v) =>
            onSetup(withPair({ ...setup, sticks: Math.min(STICKS_MAX, Math.max(STICKS_MIN, Math.round(v))) }))
          }
        />
      )}
    </>
  );
}

/** The ratio of the pair shown, the hits, and what sticks drawn by lot would give for as many pairs. */
function RatioTiles({ shown }: { shown: RatioFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.goldenratio.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "ratio", label: p("ratio_tile"), value: shown.ratio, digits: 3, unit: "" },
        { key: "hits", label: p("hits_tile"), value: shown.hits.length, digits: 0, unit: "" },
        { key: "expected", label: p("expected_tile"), value: shown.expected, digits: 2, unit: "" },
      ]}
    />
  );
}

function RatioPlay({ start, preview = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const says = useStatus(setup, shown);

  useCheckSetting("goldenratio", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <MeasureView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.goldenratio.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.hits.length === 0}
            onClick={() => setSetup(withNextHit(setup, shown.hits))}
          >
            {p("next")}
          </Button>
          {setup.thing === "sticks" && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSetup(withPair({ ...setup, seed: (setup.seed + 1) % (SEED_MAX + 1) }))}
            >
              {p("draw")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ThingChoices setup={setup} onSetup={setSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RulerControls setup={setup} onSetup={setSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <RatioTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
