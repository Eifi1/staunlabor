import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MayonnaiseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mayonnaise";
import { ExhibitFrame } from "./exhibit-frame";
import { MayonnaiseComputed, MayonnaiseModel, MayonnaiseTrick } from "./mayonnaise-sections";
import { BowlView, micrometres, pictureUm, StiffChart } from "./mayonnaise-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CEILING,
  figures,
  JAMMED,
  OIL_ML,
  sizeUm,
  WATER_ML,
  WHISK_UM,
  YOLK_G,
  type Bowl,
  type MayonnaiseFigures,
} from "./simulate/mayonnaise";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The play's clock, s: the whisk first, up to naught, then the merging, a bare drop's mean life in a quarter of a second. */
const WHISK_S = 2;
const MERGE_S = 7;
const LIVES_A_SECOND = 4;
/** The whisk starts with drops this many times as wide. */
const COARSE = 9;
/** The preview's drawing stays this long once it is complete, s. */
const PREVIEW_REST_S = 3;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** How large the drops are at a moment of the play, µm. */
function sizeAt(bowl: Bowl, clock: number): number {
  if (clock < 0) return bowl.whisk_um * COARSE ** (-clock / WHISK_S);
  return sizeUm(bowl, clock * LIVES_A_SECOND);
}

/**
 * Oil and water, for good (`experiments.mayonnaise`): a bowl of oil, yolk and a little water, whisked; the drops as they merge
 * until the yolk covers them, and how stiffly they press, from the browser port (`simulate/mayonnaise.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MayonnaisePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mayonnaise as MayonnaiseRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="mayonnaise"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mayonnaise.at.bowl")}</p>
          <p>{t("experiments.mayonnaise.at.you")}</p>
        </>
      }
      whatHappens={<MayonnaiseModel />}
      computed={<MayonnaiseComputed />}
      sweetSpot={start ? <MayonnaiseTrick start={start} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhiskPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The mayonnaise whisked again and again, for the overview. */
export function MayonnaisePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mayonnaise as MayonnaiseRequest | undefined;
  return start ? <WhiskPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/**
 * How many digits the oil's share is printed with, percent: one, and more just beside a limit, so that a bowl past 84 % never
 * reads "84.0 %, more than 84 %". On a limit itself one digit says it.
 */
function shareDigits(percent: number): number {
  const limits = [100 * JAMMED, 100 * CEILING];
  if (limits.some((limit) => Math.abs(percent - limit) < 1e-9)) return 1;
  return [1, 2].find((digits) => limits.every((l) => percent.toFixed(digits) !== l.toFixed(digits))) ?? 3;
}

/** Which line holds: the state, and for a standing or running bowl whether its drops had to merge first. `stands` means that the
 * mass springs back; whether it stays put in a tilted glass is not worked out. */
function statusKind(bowl: Bowl, now: MayonnaiseFigures): string {
  const merged = now.final_um !== null && now.final_um > bowl.whisk_um;
  return merged && (now.state === "stands" || now.state === "runs") ? `${now.state}_merged` : now.state;
}

function Status({ bowl, now }: { bowl: Bowl; now: MayonnaiseFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    oil: formatNumber(100 * now.share, shareDigits(100 * now.share), locale),
    whisk: micrometres(bowl.whisk_um, locale),
    um: micrometres(now.final_um ?? bowl.whisk_um, locale),
    pa: formatNumber(now.stiffness_pa ?? 0, 0, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.mayonnaise.play.status.${statusKind(bowl, now)}`, values)}
    </p>
  );
}

/** Five bowls to choose from: the page's, one with a pinch of yolk, one without, one with too much oil, a thin one. */
function Choices({ start, onChange }: { start: Bowl; onChange: (next: Bowl) => void }) {
  const { t } = useTranslation();
  // Less yolk, more water: the oil's share stays, so that only the coat changes.
  const wet = start.yolk_g + start.water_ml;
  const bowls: [string, Bowl][] = [
    ["mayonnaise", start],
    ["pinch", { ...start, yolk_g: 1, water_ml: wet - 1 }],
    ["bare", { ...start, yolk_g: 0, water_ml: wet }],
    ["much", { ...start, oil_ml: 400 }],
    ["thin", { ...start, oil_ml: 50, water_ml: 60 }],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {bowls.map(([key, bowl]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(bowl)}>
          {t(`experiments.mayonnaise.play.choice.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** A slider's setting: its key, unit, ends, step, digits, marks and whether its track is logarithmic. */
interface Setting {
  key: keyof Bowl;
  unit: string;
  ends: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
  log?: boolean;
}

const SETTINGS: Setting[] = [
  { key: "oil_ml", unit: "mL", ends: OIL_ML, step: 10, digits: 0, marks: [150], log: true },
  { key: "yolk_g", unit: "g", ends: YOLK_G, step: 0.5, digits: 1, marks: [17] },
  { key: "water_ml", unit: "mL", ends: WATER_ML, step: 1, digits: 0, marks: [20] },
  { key: "whisk_um", unit: "µm", ends: WHISK_UM, step: 1, digits: 1, marks: [5], log: true },
];

function Sliders({ bowl, onChange }: { bowl: Bowl; onChange: (next: Bowl) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, ends, ...setting }) => (
        <SliderField
          key={key}
          label={t(`experiments.mayonnaise.play.${key}`)}
          value={bowl[key]}
          min={ends[0]}
          max={ends[1]}
          hint={t(`experiments.mayonnaise.play.${key}_hint`)}
          onChange={(v) => onChange({ ...bowl, [key]: clamp(v, ends) })}
          {...setting}
        />
      ))}
    </>
  );
}

function Tiles({ now }: { now: MayonnaiseFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mayonnaise.play.${key}`);
  const digits = (v: number) => (v < 9.95 ? 1 : 0);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share"), value: 100 * now.share, digits: shareDigits(100 * now.share), unit: "%" },
        { key: "final", label: p("final"), value: now.final_um, digits: digits(now.final_um ?? 0), unit: "µm" },
        { key: "surface", label: p("surface"), value: now.surface_m2, digits: digits(now.surface_m2), unit: "m²" },
        { key: "covered", label: p("covered"), value: now.covered_m2, digits: 0, unit: "m²" },
        { key: "stiffness", label: p("stiffness"), value: now.stiffness_pa, digits: 0, unit: "Pa" },
        { key: "most", label: p("most"), value: now.most_by_water_ml, digits: 0, unit: "mL" },
      ]}
    />
  );
}

function WhiskPlay({ start, preview = false, paused = false }: { start: Bowl } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [bowl, setBowl] = useState<Bowl>(start);
  /** The play's clock, s; the page opens at its end. */
  const [clock, setClock] = useState(MERGE_S);
  const now = useMemo(() => figures(bowl), [bowl]);
  const over = clock >= MERGE_S;

  useFrameLoop(running && (preview || !over), (dt) =>
    setClock((was) => {
      if (preview) return was > MERGE_S + PREVIEW_REST_S ? -WHISK_S : was + dt;
      return Math.min(MERGE_S, was + dt);
    }),
  );

  /** Run: on from here, or the whisk anew where the last run is over. */
  const run = (on: boolean) => {
    if (on && over) setClock(-WHISK_S);
    setRunning(on);
  };

  // A check case's "Set it up": its bowl, whisked and settled.
  useCheckSetting("mayonnaise", (setting) => {
    if (preview) return false;
    const n = (key: keyof Bowl, ends: readonly [number, number]) => clamp(settingNumber(setting, key, bowl[key]), ends);
    setBowl({
      oil_ml: n("oil_ml", OIL_ML),
      yolk_g: n("yolk_g", YOLK_G),
      water_ml: n("water_ml", WATER_ML),
      whisk_um: n("whisk_um", WHISK_UM),
    });
    setClock(MERGE_S);
    return true;
  });

  const scene = <BowlView bowl={bowl} now={now} size={sizeAt(bowl, Math.min(clock, MERGE_S))} settled={over} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.mayonnaise.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={clock > -WHISK_S && !over} />
          <RestartButton onClick={() => setClock(-WHISK_S)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} onChange={setBowl} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("play.caption", { um: formatNumber(pictureUm(bowl.whisk_um, now.share), 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StiffChart bowl={bowl} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status bowl={bowl} now={now} />
          <Sliders bowl={bowl} onChange={setBowl} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
