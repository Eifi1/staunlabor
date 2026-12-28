import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RiverstonesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/riverstones";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RiverstonesComputed, RiverstonesModel, RiverstonesTrick } from "./riverstones-sections";
import { RiverView, digitsOf } from "./riverstones-views";
import {
  DEPTH_M,
  LENGTH_KM,
  SAND_MM,
  STONE_MM,
  WEAR_PER_KM,
  at,
  carried,
  fall,
  journey,
  weight,
  type Journey,
  type Stone,
} from "./simulate/riverstones";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = RiverstonesRequest;

/** How fast the stone is drawn travelling, km a second: the drawing's own pace, a real stone lies still for years between floods. */
const PACE_KM_S = 12;
/** The preview begins on the way, and the stone lies a while where it ends. */
const PREVIEW = { from_km: 12, round_km: 85 } as const;
/** Nearer to the end than this, km, is there: the slider shows a tenth. */
const THERE_KM = 0.05;

/** Something of every kind a river carries, mm. */
const KINDS = { boulder: 500, cobble: 200, pebble: 30, sand: 1, mud: 0.02 } as const;
type Kind = keyof typeof KINDS;
const KIND_NAMES = Object.keys(KINDS) as Kind[];

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * The river that sorts its stones (`experiments.riverstones`): a stone put in at the source, rolled, rounded and left lying, or carried to
 * the sea, from the browser port (`simulate/riverstones.ts`, held to the engine by `simulate.test.ts`). No route; nothing stored.
 */
export function RiverstonesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.riverstones;
  return (
    <ExhibitFrame
      exhibit="riverstones"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.riverstones.at.river")}</p>
          <p>{t("experiments.riverstones.at.do")}</p>
        </>
      }
      whatHappens={<RiverstonesModel />}
      computed={<RiverstonesComputed />}
      sweetSpot={<RiverstonesTrick />}
    >
      {start ? <RiverstonesPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

function RiverstonesPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.riverstones.play.${key}`);
  const [setup, setSetup] = useState(start);
  const [km, setKm] = useState(0);
  // The stone waits at the source for its Start.
  const { running, setRunning } = useRunning({ initially: false });
  const way = useMemo(() => journey(setup), [setup]);
  const stone = useMemo(() => at(setup, km), [setup, km]);
  const done = km >= way.end_km;

  useFrameLoop(running && !done, (dt) => {
    const next = km + PACE_KM_S * dt;
    if (next >= way.end_km - THERE_KM) setRunning(false);
    setKm(next >= way.end_km - THERE_KM ? way.end_km : next);
  });

  /** Puts the stone somewhere on its way, at its end if it does not come so far, and stops the run, so that no frame overwrites a number
   *  being typed. */
  const place = (next: Setup, to: number) => {
    const { end_km: end } = journey(next);
    setRunning(false);
    setSetup(next);
    setKm(to >= end - THERE_KM ? end : Math.max(0, to));
  };
  /** Another stone or another flood shows at once where it ends. */
  const change = (next: Setup) => place(next, LENGTH_KM);

  useCheckSetting("riverstones", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, start[key]);
    const next = { stone_mm: n("stone_mm"), wear_per_km: n("wear_per_km"), depth_m: n("depth_m") };
    place(next, settingNumber(setting, "km", 0));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} started={km > 0} disabled={done} onRunningChange={setRunning} />
          <RestartButton onClick={() => setKm(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={KIND_NAMES.find((kind) => KINDS[kind] === setup.stone_mm) ?? ""}
            onChange={(kind: string) => place({ ...setup, stone_mm: KINDS[kind as Kind] }, 0)}
            options={KIND_NAMES.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <RiverView setup={setup} km={km} stone={stone} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        {/* A run would overwrite a number being typed. */}
        <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
          <Status setup={setup} way={way} km={km} stone={stone} moving={running && !done} />
          <Controls setup={setup} km={km} onSetup={change} onKm={(to) => place(setup, to)} />
          <Tiles setup={setup} way={way} km={km} stone={stone} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Which sentence the stone's place calls for. */
function stateOf(setup: Setup, { round_km: rounded, end_km: end, sea }: Journey, km: number, stone: Stone): string {
  if (end === 0) return "stuck";
  if (km >= end) return sea ? "sea" : "rest";
  if (km === 0) return "start";
  if (stone.floats) return "floats";
  if (setup.stone_mm < SAND_MM) return "sand";
  return rounded !== null && km >= rounded ? "round" : "edges";
}

/** What becomes of the stone where it is; not read out while it moves, when the words change with every frame. */
function Status({
  setup,
  way,
  km,
  stone,
  moving,
}: {
  setup: Setup;
  way: Journey;
  km: number;
  stone: Stone;
  moving: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const figure = (value: number) => formatNumber(value, digitsOf(value), locale);
  const values: Record<string, string> = {
    km: formatNumber(km, 1, locale),
    size: figure(stone.width_mm),
    left: figure(100 * stone.left),
    largest: figure(carried(km, setup.depth_m)),
  };
  return (
    <StatusLine aria-live={moving ? "off" : "polite"}>
      {t(`experiments.riverstones.status.${stateOf(setup, way, km, stone)}`, values)}
    </StatusLine>
  );
}

function Controls({
  setup,
  km,
  onSetup,
  onKm,
}: {
  setup: Setup;
  km: number;
  onSetup: (next: Setup) => void;
  onKm: (km: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.riverstones.play.${key}`);
  return (
    <>
      <SliderField
        label={p("km")}
        unit="km"
        value={km}
        min={0}
        max={LENGTH_KM}
        step={1}
        digits={1}
        hint={p("km_hint")}
        onChange={onKm}
      />
      <SliderField
        label={p("stone")}
        unit="mm"
        value={setup.stone_mm}
        min={STONE_MM[0]}
        max={STONE_MM[1]}
        step={0.01}
        digits={digitsOf(setup.stone_mm)}
        log
        onChange={(v) => onSetup({ ...setup, stone_mm: clamp(v, STONE_MM) })}
      />
      <SliderField
        label={p("wear")}
        unit={p("wear_unit")}
        value={100 * setup.wear_per_km}
        min={100 * WEAR_PER_KM[0]}
        max={100 * WEAR_PER_KM[1]}
        step={0.01}
        digits={2}
        log
        hint={p("wear_hint")}
        readoutClassName="w-40"
        onChange={(v) => onSetup({ ...setup, wear_per_km: clamp(v / 100, WEAR_PER_KM) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={DEPTH_M[0]}
        max={DEPTH_M[1]}
        step={0.1}
        digits={1}
        hint={p("depth_hint")}
        onChange={(v) => onSetup({ ...setup, depth_m: clamp(v, DEPTH_M) })}
      />
    </>
  );
}

/** A weight in the unit that suits it, from a boulder's kilograms to a mud grain's micrograms. */
function weightIn(kg: number): { value: number; unit: string } {
  if (kg >= 1) return { value: kg, unit: "kg" };
  if (kg >= 1e-3) return { value: 1e3 * kg, unit: "g" };
  if (kg >= 1e-6) return { value: 1e6 * kg, unit: "mg" };
  return { value: 1e9 * kg, unit: "µg" };
}

function Tiles({ setup, way, km, stone }: { setup: Setup; way: Journey; km: number; stone: Stone }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = (key: string, values?: Record<string, string>) => t(`experiments.riverstones.figures.${key}`, values);
  const heavy = weightIn(weight(setup, stone));
  const left = 100 * stone.left;
  const largest = carried(km, setup.depth_m);
  const falls = 100 * fall(stone.width_mm);
  return (
    <Figures
      title={f("title", { km: formatNumber(km, 1, locale) })}
      tiles={[
        { key: "weight", label: f("weight"), value: heavy.value, digits: digitsOf(heavy.value), unit: heavy.unit },
        { key: "left", label: f("left"), value: left, digits: digitsOf(left), unit: "%" },
        { key: "largest", label: f("largest"), value: largest, digits: digitsOf(largest), unit: "mm" },
        { key: "falls", label: f("falls"), value: falls, digits: digitsOf(falls), unit: "cm/s" },
        {
          key: "rolls",
          label: f("rolls"),
          value: way.rolls_km < LENGTH_KM ? way.rolls_km : null,
          digits: 1,
          unit: "km",
        },
        { key: "round", label: f("round"), value: way.round_km, digits: 1, unit: "km" },
      ]}
    />
  );
}

/** The stone on its way from the gorge to where it lies, again and again, for the overview. */
export function RiverstonesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.riverstones;
  return start ? <StoneAfterStone start={start} paused={paused} /> : <PreviewPending />;
}

function StoneAfterStone({ start, paused }: { start: Setup } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [km, setKm] = useState<number>(PREVIEW.from_km);
  const end = useMemo(() => journey(start).end_km, [start]);
  useFrameLoop(running, (dt) => setKm((was) => (was + PACE_KM_S * dt) % PREVIEW.round_km));
  const here = Math.min(km, end);
  return <RiverView setup={start} km={here} stone={at(start, here)} />;
}
