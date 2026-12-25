import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CraneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/crane";
import { CraneComputed, CraneModel, CraneTrick } from "./crane-sections";
import { LoadChart, SceneView } from "./crane-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BALLASTS_T,
  BASES_M,
  COUNTERS_T,
  COUNTER_T,
  JIB_ONLY_T,
  LOADS_T,
  REACHES_M,
  figures,
  type Crane,
  type CraneFigures,
} from "./simulate/crane";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's round: the trolley's way out, its rest at either end, seconds, and where in the round it begins. */
const PREVIEW = { way: 6, rest: 1, start: 2.5 } as const;
/** Under this much, tonne-metres, the page says that nothing pulls at the tower. */
const NOTHING_TM = 0.05;

type Translate = (key: string, values?: Record<string, string>) => string;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The crane a check case asks for, over the reader's. */
function craneFrom(now: Crane, setting: CheckSetting): Crane {
  const n = (key: keyof Crane) => settingNumber(setting, key, now[key]);
  return {
    load_t: clamp(n("load_t"), LOADS_T),
    reach_m: clamp(n("reach_m"), REACHES_M),
    counter_t: clamp(n("counter_t"), COUNTERS_T),
    ballast_t: clamp(n("ballast_t"), BALLASTS_T),
    base_m: n("base_m") === BASES_M[0] ? BASES_M[0] : BASES_M[1],
  };
}

/**
 * The crane that leans back when empty (`experiments.crane`): a tower crane whose counterweight balances the jib and half
 * the load, from the browser port (`simulate/crane.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function CranePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.crane as CraneRequest | undefined) ?? null;
  const [chosen, setCrane] = useState<Crane | null>(null);
  const crane = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="crane"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crane.at.site")}</p>
          <p>{t("experiments.crane.at.page")}</p>
        </>
      }
      whatHappens={<CraneModel />}
      computed={<CraneComputed />}
      sweetSpot={<CraneTrick start={start} />}
    >
      {defaults.isPending || !crane ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CranePlay crane={crane} onCrane={setCrane} />
      )}
    </ExhibitFrame>
  );
}

/** The trolley's place `clock` seconds into the preview: out, a rest, in, a rest. */
function trolleyAt(clock: number): number {
  const { way, rest } = PREVIEW;
  const at = clock % (2 * (way + rest));
  const out = at < way + rest ? Math.min(1, at / way) : 1 - Math.min(1, (at - way - rest) / way);
  // Clamped: the last bit over the jib's end would be refused.
  return clamp(REACHES_M[0] + out * (REACHES_M[1] - REACHES_M[0]), REACHES_M);
}

/** The load the jib's end may carry, run out and in again, for the overview: the weight wanders across the base. */
export function CranePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crane as CraneRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const load = figures({ ...start, reach_m: REACHES_M[1] }).allowed_t;
  const crane = { ...start, load_t: load, reach_m: trolleyAt(clock) };
  return <SceneView crane={crane} shown={figures(crane)} />;
}

/** What the reader is told: which way the crane is pulled and where its weight acts, or which way it falls; then whether
 *  the load is over the curve. */
function statusOf(t: Translate, crane: Crane, shown: CraneFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.crane.play.status.${key}`, values);
  const values = { tm: n(Math.abs(shown.moment_tm), 1), x: n(Math.abs(shown.offset_m), 2) };
  const back = shown.moment_tm < 0;
  let told = s(back ? "back" : "front", values);
  if (!shown.stands) told = s(back ? "falls_back" : "falls_front", values);
  else if (Math.abs(shown.moment_tm) < NOTHING_TM) told = s("even");
  // Half a kilogram over is the buttons' rounding, not the reader's load.
  if (crane.load_t <= shown.allowed_t + 0.0005) return told;
  return `${told} ${s("over", { allowed: n(shown.allowed_t, 2) })}`;
}

/** Load, reach, counterweight and ballast, what the crane does and the figures, in the column beside the views. */
function CraneControls({
  crane,
  onCrane,
  shown,
}: {
  crane: Crane;
  onCrane: (next: Crane) => void;
  shown: CraneFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.crane.play.${key}`);
  /** What the four sliders share: their words, their ends and a typed number held to them. */
  const slider = (key: string, field: keyof Crane, ends: readonly [number, number]) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    value: crane[field],
    min: ends[0],
    max: ends[1],
    onChange: (v: number) => onCrane({ ...crane, [field]: clamp(v, ends) }),
  });
  const even = shown.even_t !== null && shown.even_t <= shown.allowed_t ? shown.even_t : null;
  const tips = shown.tips_t !== null && shown.tips_t <= LOADS_T[1] ? shown.tips_t : null;
  return (
    <>
      <SliderField {...slider("load", "load_t", LOADS_T)} unit="t" step={0.05} digits={2} marks={[shown.allowed_t]} />
      <SliderField {...slider("reach", "reach_m", REACHES_M)} unit="m" step={0.1} digits={1} />
      <SliderField
        {...slider("counter", "counter_t", COUNTERS_T)}
        unit="t"
        step={0.05}
        digits={2}
        marks={[JIB_ONLY_T, COUNTER_T]}
      />
      <SliderField {...slider("ballast", "ballast_t", BALLASTS_T)} unit="t" step={0.5} digits={1} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, crane, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "moment",
            label: p("moment"),
            value: Math.abs(shown.moment_tm),
            digits: 1,
            unit: "t·m",
            note: Math.abs(shown.moment_tm) < NOTHING_TM ? undefined : p(shown.moment_tm < 0 ? "to_back" : "to_front"),
          },
          {
            key: "reserve",
            label: p("reserve"),
            value: Math.max(0, shown.reserve_tm),
            digits: 1,
            unit: "t·m",
            note: shown.stands ? undefined : p("fallen"),
          },
          { key: "allowed", label: p("allowed"), value: shown.allowed_t, digits: 2, unit: "t" },
          {
            key: "tips",
            label: p("tips"),
            value: tips,
            digits: 2,
            unit: "t",
            note: tips === null ? p(shown.tips_t === null ? "tips_bare" : "tips_far") : undefined,
          },
          {
            key: "even",
            label: p("even"),
            value: even,
            digits: 2,
            unit: "t",
            note: even === null ? p(shown.even_t === null ? "even_none" : "even_far") : undefined,
          },
          { key: "weight", label: p("weight"), value: shown.weight_t, digits: 1, unit: "t" },
          { key: "least", label: p("least"), value: shown.least_t, digits: 1, unit: "t" },
          { key: "most", label: p("most"), value: shown.most_t, digits: 1, unit: "t" },
        ]}
      />
    </>
  );
}

function CranePlay({ crane, onCrane }: { crane: Crane; onCrane: (next: Crane) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.crane.play.${key}`);
  const shown = figures(crane);
  // A check case's "Set it up": its load and reach, its counterweight and base.
  useCheckSetting("crane", (setting) => {
    onCrane(craneFrom(crane, setting));
    return true;
  });
  const hang = (load_t: number) => onCrane({ ...crane, load_t });
  const even = shown.even_t;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => hang(0)}>
            {p("hang_none")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={even === null || even > shown.allowed_t}
            onClick={() => even !== null && hang(even)}
          >
            {p("hang_even")}
          </Button>
          <Button size="sm" onClick={() => hang(shown.allowed_t)}>
            {p("hang_full")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("base")}
            labelPlacement="above"
            size="sm"
            value={String(crane.base_m)}
            onChange={(v: string) => onCrane({ ...crane, base_m: Number(v) })}
            options={BASES_M.map((m) => ({ value: String(m), label: `${formatNumber(m, 1, locale)} m` }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView crane={crane} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LoadChart crane={crane} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.crane.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CraneControls crane={crane} onCrane={onCrane} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
