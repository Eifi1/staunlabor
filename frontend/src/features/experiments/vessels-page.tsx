import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VesselsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vessels";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  byRule,
  CORONARY,
  CUBES,
  figures,
  FLOW_ML_MIN,
  SHARE,
  SQUARES,
  WIDTH_MM,
  type Setup,
  type VesselsFigures,
} from "./simulate/vessels";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VesselsComputed, VesselsModel, VesselsTrick } from "./vessels-sections";
import { CostChart, ForkView, PARTS, type Part } from "./vessels-views";

/** Which width in the setup is a vessel's. */
const WIDTH_OF = { trunk: "trunk_mm", upper: "upper_mm", lower: "lower_mm" } as const;
/** The buttons that set all three widths, and the exponent each sets them by. */
const RULES = [
  { key: "cubes", x: CUBES },
  { key: "coronary", x: CORONARY },
  { key: "squares", x: SQUARES },
] as const;
/** The dots' pace: the scene's units a second for a mm/s of blood (28 a millimetre, forty times slowed), and the most. */
const PACE = { per: 28 / 40, most: 300 } as const;
const START_WAY: Record<Part, number> = { trunk: 0, upper: 0, lower: 0 };
/** The preview: all three widths swell and shrink about the cheapest, once in so many seconds, by this power of two. */
const PREVIEW = { period: 10, swell: 0.6 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.vessels.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The dots after `dt` seconds more. */
const onward = (was: Record<Part, number>, shown: VesselsFigures, dt: number): Record<Part, number> => {
  const next = (part: Part) => was[part] + dt * Math.min(PACE.most, shown[part].speed_mm_s * PACE.per);
  return { trunk: next("trunk"), upper: next("upper"), lower: next("lower") };
};

/**
 * The forking vessel (`experiments.vessels`): the reader makes the trunk and its two branches wider or narrower and
 * looks for the widths that cost least, from the browser port (`simulate/vessels.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function VesselsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vessels as VesselsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="vessels"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vessels.at.fork")}</p>
          <p>{t("experiments.vessels.at.costs")}</p>
          <p>{t("experiments.vessels.at.model")}</p>
        </>
      }
      whatHappens={<VesselsModel />}
      computed={<VesselsComputed />}
      sweetSpot={<VesselsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VesselsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fork swelling and shrinking about its cheapest widths, for the overview. */
export function VesselsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vessels as VesselsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const [travelled, setTravelled] = useState(START_WAY);
  const best = byRule(start, CUBES);
  const swell = 2 ** (PREVIEW.swell * Math.sin((2 * Math.PI * clock) / PREVIEW.period));
  const shown = figures({
    ...best,
    trunk_mm: best.trunk_mm * swell,
    upper_mm: best.upper_mm * swell,
    lower_mm: best.lower_mm * swell,
  });
  useFrameLoop(running, (dt) => {
    setClock((was) => was + dt);
    setTravelled((was) => onward(was, shown, dt));
  });
  return <ForkView shown={shown} travelled={travelled} />;
}

/** What the reader is told: how the chosen vessel stands, and then the whole fork. */
function useStatus(chosen: Part, shown: VesselsFigures): string {
  const { p, n } = useWords();
  const one = shown[chosen];
  const more = (share: number) => {
    const percent = Math.max(0, 100 * share);
    return n(percent, percent < 10 ? 1 : 0);
  };
  const vessel = p(`status.${one.way}`, {
    name: p(`parts.${chosen}`),
    more: more(one.cost_uw / one.least_uw - 1),
    drag: n(one.drag_pa, 2),
  });
  const all = PARTS.every((part) => shown[part].way === "best");
  return `${vessel} ${all ? p("status.fork_best") : p("status.fork", { more: more(shown.extra) })}`;
}

/** The chosen vessel's width, the trunk's flow and how it is shared out. */
function VesselsSliders({
  setup,
  chosen,
  onChange,
}: {
  setup: Setup;
  chosen: Part;
  onChange: (change: Partial<Setup>) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("width")}
        unit="mm"
        value={setup[WIDTH_OF[chosen]]}
        min={WIDTH_MM[0]}
        max={WIDTH_MM[1]}
        step={0.01}
        digits={2}
        hint={p("width_hint")}
        onChange={(v) => onChange({ [WIDTH_OF[chosen]]: clamp(v, WIDTH_MM) })}
      />
      <SliderField
        label={p("flow")}
        unit="mL/min"
        value={setup.flow_ml_min}
        min={FLOW_ML_MIN[0]}
        max={FLOW_ML_MIN[1]}
        step={0.1}
        digits={1}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_ml_min: clamp(v, FLOW_ML_MIN) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share * 100}
        min={SHARE[0] * 100}
        max={SHARE[1] * 100}
        step={1}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share: clamp(v / 100, SHARE) })}
      />
    </>
  );
}

function VesselsTiles({ chosen, shown }: { chosen: Part; shown: VesselsFigures }) {
  const { p, n } = useWords();
  const one = shown[chosen];
  const [d0, d1, d2] = PARTS.map((part) => shown[part].width_mm ** 3);
  return (
    <>
      <Figures
        title={p(`parts.${chosen}`)}
        tiles={[
          { key: "push", label: p("push_tile"), value: one.push_uw, digits: 2, unit: "µW/cm" },
          { key: "keep", label: p("keep_tile"), value: one.keep_uw, digits: 2, unit: "µW/cm" },
          { key: "drag", label: p("drag_tile"), value: one.drag_pa, digits: 2, unit: "Pa" },
          { key: "speed", label: p("speed_tile"), value: one.speed_mm_s, digits: 0, unit: "mm/s" },
          {
            key: "drop",
            label: p("drop_tile"),
            value: one.drop_pa,
            digits: 0,
            unit: "Pa/cm",
            note: p("drop_note", { times: n(one.drop_times, one.drop_times < 10 ? 2 : 0) }),
          },
        ]}
      />
      <Figures
        title={p("fork_title")}
        tiles={[
          { key: "trunk_cube", label: p("trunk_cube_tile"), value: d0, digits: 2, unit: "mm³" },
          { key: "branch_cubes", label: p("branch_cubes_tile"), value: d1 + d2, digits: 2, unit: "mm³" },
          {
            key: "exponent",
            label: p("exponent_tile"),
            value: shown.exponent,
            digits: 2,
            note: shown.exponent === null ? p("no_exponent") : undefined,
          },
        ]}
      />
    </>
  );
}

function VesselsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [chosen, setChosen] = useState<Part>("trunk");
  const [travelled, setTravelled] = useState(START_WAY);
  const shown = figures(setup);
  const status = useStatus(chosen, shown);

  useFrameLoop(running, (dt) => setTravelled((was) => onward(was, shown, dt)));

  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its flow and widths, the trunk chosen.
  useCheckSetting("vessels", (setting) => {
    const of = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({
      flow_ml_min: of("flow_ml_min"),
      share: of("share"),
      trunk_mm: of("trunk_mm"),
      upper_mm: of("upper_mm"),
      lower_mm: of("lower_mm"),
    });
    setChosen("trunk");
    return true;
  });

  const width = WIDTH_OF[chosen];
  const again = () => {
    setSetup(start);
    setTravelled(START_WAY);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={again} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup[width] <= WIDTH_MM[0]}
            onClick={() => change({ [width]: clamp(setup[width] / 2, WIDTH_MM) })}
          >
            {p("half")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("vessel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={chosen}
            onChange={(v: Part) => setChosen(v)}
            options={PARTS.map((part) => ({ value: part, label: p(`parts.${part}`) }))}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("rules_label")}>
            {RULES.map(({ key, x }) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => setSetup(byRule(setup, x))}>
                {p(`rules.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ForkView shown={shown} travelled={travelled} chosen={chosen} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CostChart flow={flowOf(setup, chosen)} shown={shown[chosen]} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vessels.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <VesselsSliders setup={setup} chosen={chosen} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <VesselsTiles chosen={chosen} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What a vessel carries, mL/min. */
function flowOf(setup: Setup, part: Part): number {
  if (part === "trunk") return setup.flow_ml_min;
  return setup.flow_ml_min * (part === "upper" ? setup.share : 1 - setup.share);
}
