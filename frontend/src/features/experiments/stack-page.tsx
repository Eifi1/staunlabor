import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StackRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stack";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_RINGS,
  MATERIALS,
  MOST_PUSH_N,
  MOST_RINGS,
  REMANENCE_T,
  widestHoleM,
  type Material,
  type StackFigures,
} from "./simulate/stack";
import { StackComputed, StackModel, StackTrick } from "./stack-sections";
import { ForceChart, StackView } from "./stack-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the ring, how many, the push. */
type Setup = StackRequest;

/** How fast the drawn rings settle where the port puts them, s; and how far
 *  above the stack a ring set on it starts, m. Drawn, not computed: the page
 *  shows where the stack comes to rest, not how it gets there. */
const SETTLE_S = 0.18;
const DROP_M = 0.03;
/** The preview's loop: a ring more every 1.2 s, from two to eight. */
const PREVIEW_S = 1.2;

const clampRings = (n: number) => Math.min(MOST_RINGS, Math.max(LEAST_RINGS, Math.round(n)));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const material = MATERIALS.find((m) => m === setting.material) ?? current.material;
  const outer = settingNumber(setting, "outer_m", current.outer_m);
  return {
    outer_m: outer,
    inner_m: Math.min(settingNumber(setting, "inner_m", current.inner_m), widestHoleM(outer)),
    thickness_m: settingNumber(setting, "thickness_m", current.thickness_m),
    remanence_t: settingNumber(setting, "remanence_t", current.remanence_t),
    material,
    rings: clampRings(settingNumber(setting, "rings", current.rings)),
    push_n: settingNumber(setting, "push_n", current.push_n),
  };
}

/** One frame of the drawn rings settling towards `target`: a ring set on the
 *  stack starts a little above it, a ring taken off goes at once. */
function settle(drawn: readonly number[], target: readonly number[], dt: number): number[] {
  const share = 1 - Math.exp(-dt / SETTLE_S);
  return target.map((z, k) => {
    const from = drawn[k] ?? z + DROP_M;
    return Math.abs(z - from) < 1e-5 ? z : from + (z - from) * share;
  });
}

/** The rings' lower faces as drawn: settling where the port puts them, or
 *  there at once for a reader who asked for reduced motion. */
function useSettled(target: readonly number[]): readonly number[] {
  const [moves] = useState(startsRunning);
  const [drawn, setDrawn] = useState<readonly number[]>(target);
  const still = drawn.length === target.length && drawn.every((z, k) => z === target[k]);
  useFrameLoop(moves && !still, (dt) => setDrawn((d) => settle(d, target, dt)));
  return moves ? drawn : target;
}

/**
 * The floating ring magnets (`experiments.stack`): ring magnets on a rod,
 * every other one turned over, each floating where the others' push carries
 * the rings above it; from the browser port (`simulate/stack.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stack as StackRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="stack"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stack.at.rod")}</p>
          <p>{t("experiments.stack.at.push")}</p>
          <p>{t("experiments.stack.at.here")}</p>
        </>
      }
      whatHappens={<StackModel />}
      computed={<StackComputed />}
      sweetSpot={<StackTrick />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StackPlay setup={setup} onSetup={setSetup} start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Rings set on the rod one by one, two to eight, for the overview. */
export function StackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stack as StackRequest | undefined;
  return start ? <StackPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Where a gap stands, in words: the top one, the bottom one, or its number from the bottom. */
function placeOf(t: (key: string, o?: Record<string, string>) => string, c: number, count: number) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.stack.play.status.places.${key}`, o);
  if (c === count - 1) return s("top");
  return c === 0 ? s("bottom") : s("n", { n: String(c + 1) });
}

/** What the reader is told: which gap is the largest, and by how much. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: StackFigures, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.stack.play.status.${key}`, o);
  const n = (metres: number) => formatNumber(metres * 1000, 1, locale);
  const gaps = shown.gaps_m;
  if (shown.closed.every(Boolean)) return s("all_shut");
  if (gaps.length === 1) return s("two", { gap: n(gaps[0]) });
  const large = { large: placeOf(t, shown.largest, gaps.length), large_mm: n(gaps[shown.largest]) };
  if (shown.ratio === null) return s("shut", large);
  const small = shown.smallest;
  // Two digits where two gaps nearly tie for the smallest, as eight rings' first two do.
  const smallMm = formatNumber(gaps[small] * 1000, small === 0 ? 1 : 2, locale);
  return s("spread", {
    ...large,
    ratio: formatNumber(shown.ratio, 2, locale),
    small: placeOf(t, small, gaps.length),
    small_mm: smallMm,
  });
}

/** The magnets' material, above the views: it sets the remanence too. */
function StackChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stack.play.${key}`);
  return (
    <ToggleGroup
      label={p("material")}
      labelPlacement="above"
      size="sm"
      value={setup.material}
      onChange={(v: Material) => onSetup({ ...setup, material: v, remanence_t: REMANENCE_T[v] })}
      options={MATERIALS.map((m) => ({ value: m, label: p(m) }))}
    />
  );
}

/** The push, the ring's size and strength, what the reader is told and the figures. */
function StackControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: StackFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.stack.play.${key}`, o);
  const mm = (key: keyof Setup, v: number) => onSetup({ ...setup, [key]: v / 1000 });
  const widest = widestHoleM(setup.outer_m);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <SliderField
        label={p("push")}
        unit="N"
        value={setup.push_n}
        min={0.01}
        max={MOST_PUSH_N}
        step={0.01}
        digits={2}
        log
        zeroStop
        marks={[shown.weight_n]}
        hint={p("push_hint")}
        onChange={(v) => onSetup({ ...setup, push_n: Math.min(MOST_PUSH_N, Math.max(0, v)) })}
      />
      <SliderField
        label={p("outer")}
        unit="mm"
        value={setup.outer_m * 1000}
        min={3}
        max={60}
        step={0.5}
        digits={1}
        marks={[32]}
        onChange={(v) => {
          const outer = Math.min(0.06, Math.max(0.003, v / 1000));
          onSetup({ ...setup, outer_m: outer, inner_m: Math.min(setup.inner_m, widestHoleM(outer)) });
        }}
      />
      <SliderField
        label={p("inner")}
        unit="mm"
        value={setup.inner_m * 1000}
        min={0}
        max={widest * 1000}
        step={0.5}
        digits={1}
        marks={[17]}
        hint={p("inner_hint")}
        onChange={(v) => mm("inner_m", Math.min(widest * 1000, Math.max(0, v)))}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={setup.thickness_m * 1000}
        min={1}
        max={20}
        step={0.5}
        digits={1}
        marks={[6]}
        onChange={(v) => mm("thickness_m", Math.min(20, Math.max(1, v)))}
      />
      <SliderField
        label={p("remanence")}
        unit="T"
        value={setup.remanence_t}
        min={0.1}
        max={1.5}
        step={0.005}
        digits={3}
        marks={[REMANENCE_T.ferrite, REMANENCE_T.neodymium]}
        hint={p("remanence_hint")}
        onChange={(v) => onSetup({ ...setup, remanence_t: Math.min(1.5, Math.max(0.1, v)) })}
      />
      <Figures
        tiles={[
          { key: "largest", label: p("largest"), value: shown.gaps_m[shown.largest] * 1000, digits: 1, unit: "mm" },
          { key: "smallest", label: p("smallest"), value: shown.gaps_m[shown.smallest] * 1000, digits: 2, unit: "mm" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2, unit: "×" },
          { key: "dipole", label: p("dipole_ratio"), value: shown.dipole_ratio, digits: 2, unit: "×" },
          { key: "top", label: p("height"), value: shown.top_m * 1000, digits: 1, unit: "mm" },
          { key: "mass", label: p("mass"), value: shown.mass_kg * 1000, digits: 1, unit: "g" },
          { key: "contact", label: p("contact"), value: shown.contact_n, digits: 2, unit: "N" },
          { key: "scale", label: p("scale"), value: shown.scale_n, digits: 3, unit: "N", note: p("scale_note") },
        ]}
      />
    </>
  );
}

function StackPlay({
  setup,
  onSetup,
  start,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void; start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const rings = preview ? LEAST_RINGS + (Math.floor(clock / PREVIEW_S) % (MOST_RINGS - LEAST_RINGS + 1)) : setup.rings;
  const { outer_m, inner_m, thickness_m, remanence_t, material, push_n } = setup;
  const ring = useMemo(
    () => ({ outer_m, inner_m, thickness_m, remanence_t, material }),
    [outer_m, inner_m, thickness_m, remanence_t, material],
  );
  const shown = useMemo(() => figures(ring, { rings, push_n }), [ring, rings, push_n]);
  // The scale eight of these rings would need, unpushed: the drawing keeps it as rings come and go.
  const reach = useMemo(() => figures(ring, { rings: MOST_RINGS, push_n: 0 }).top_m, [ring]);
  const heights = useSettled(shown.heights_m);

  // A check case's "Set it up": its ring, its rings and its push.
  useCheckSetting("stack", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <StackView ring={ring} shown={shown} heights={heights} reach={reach} push={push_n} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.stack.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction
            icon={Plus}
            label={p("add")}
            disabled={setup.rings >= MOST_RINGS}
            onClick={() => onSetup({ ...setup, rings: clampRings(setup.rings + 1) })}
          />
          <IconAction
            icon={Minus}
            label={p("remove")}
            disabled={setup.rings <= LEAST_RINGS}
            onClick={() => onSetup({ ...setup, rings: clampRings(setup.rings - 1) })}
          />
          <IconAction icon={RotateCcw} label={p("again")} onClick={() => onSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <StackChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-md space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForceChart ring={ring} shown={shown} push={push_n} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stack.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StackControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
