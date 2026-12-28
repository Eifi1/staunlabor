import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LiquidnitrogenRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/liquidnitrogen";
import { ExhibitFrame } from "./exhibit-frame";
import { NitrogenComputed, NitrogenModel, NitrogenTrick } from "./liquidnitrogen-sections";
import { ColdChart, FlowerView } from "./liquidnitrogen-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  figures,
  FLOWERS,
  LITRES,
  PETAL_MM,
  ROOM_C,
  ROOM_M3,
  SECONDS,
  STEM_MM,
  type NitrogenFigures,
  type Setup,
} from "./simulate/liquidnitrogen";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many seconds of the dip pass in one of the reader's. */
const SPEED = 6;
/** The widest numbers of the sentences that run with the clock. */
const COLDEST = "\u2212000";
const ROOM: Room = {
  at: "experiments.liquidnitrogen.play.status",
  widest: {
    wet: { time: "0.0", petals: "00", stem: "00" },
    petals: { time: "0.0", petals_c: COLDEST, stem: "00" },
    stem: { time: "0.0", stem_c: COLDEST, petals: "00" },
    frozen: { time: "00", petals_c: COLDEST, stem_c: COLDEST },
  },
};
const FLOWER_CHOICES = ["1", "2", "3", "4", "5"] as const;
type FlowerChoice = (typeof FLOWER_CHOICES)[number];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** When the last of the flower is as cold as the nitrogen, on the slider's next whole second. */
const endOf = (shown: NitrogenFigures) =>
  Math.min(SECONDS[1], Math.ceil(Math.max(shown.petals_done_s, shown.stem_done_s)));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    litres: n("litres"),
    flowers: n("flowers"),
    petal_mm: n("petal_mm"),
    stem_mm: n("stem_mm"),
    room_m3: n("room_m3"),
    seconds: n("seconds"),
  };
}

/**
 * One litre becomes seven hundred (`experiments.liquidnitrogen`): a flower dipped in liquid nitrogen, how fast petals and stem freeze, and the
 * gas that comes of it, from the browser port (`simulate/liquidnitrogen.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function LiquidnitrogenPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.liquidnitrogen as LiquidnitrogenRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="liquidnitrogen"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.liquidnitrogen.at.dip")}</p>
          <p>{t("experiments.liquidnitrogen.at.page")}</p>
        </>
      }
      whatHappens={<NitrogenModel />}
      computed={<NitrogenComputed />}
      sweetSpot={<NitrogenTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NitrogenPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The dip again and again, for the overview. */
export function LiquidnitrogenPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.liquidnitrogen as LiquidnitrogenRequest | undefined;
  return start ? <NitrogenPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits petals and stem just now. */
function phaseOf(seconds: number, shown: NitrogenFigures): string {
  if (seconds === 0) return "start";
  if (seconds >= Math.max(shown.petals_done_s, shown.stem_done_s)) return "done";
  const petals = seconds >= shown.petals_through_s;
  const stem = seconds >= shown.stem_through_s;
  if (petals && stem) return "frozen";
  if (petals) return "petals";
  return stem ? "stem" : "wet";
}

/** How far petals and stem are frozen and how cold they are; at the end, what it cost. */
function useStatus(setup: Setup, shown: NitrogenFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const { seconds } = setup;
  // Rounded down: nothing is called wholly frozen before it is.
  const ice = (share: number) => n(Math.floor(100 * share));
  const cold = (celsius: number) => n(Math.round(celsius) || 0);
  const words: Record<string, string> = {
    time: t("experiments.liquidnitrogen.play.time_s", { n: n(seconds, seconds < 10 ? 1 : 0) }),
    petals: ice(shown.petals_ice),
    stem: ice(shown.stem_ice),
    petals_c: cold(shown.petals_c),
    stem_c: cold(shown.stem_c),
    cold: cold(shown.stem_c),
    warm: n(ROOM_C),
    boiled: n(shown.boiled_ml),
    gas: n(shown.gas_l),
  };
  return t(`experiments.liquidnitrogen.play.status.${phaseOf(seconds, shown)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The time, the flower's two thicknesses, the nitrogen and the room. */
function Controls({
  setup,
  onTime,
  onHold,
  onChange,
}: {
  setup: Setup;
  onTime: (s: number) => void;
  onHold: () => void;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.liquidnitrogen.play.${key}`);
  return (
    <>
      {/* The clock stands as soon as the reader is in its field, or the next frame would overwrite what is typed. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("seconds")}
          unit="s"
          value={setup.seconds}
          min={SECONDS[0]}
          max={SECONDS[1]}
          step={0.1}
          digits={1}
          onChange={(v) => onTime(clamp(v, SECONDS))}
        />
      </div>
      <SliderField
        label={p("petal_mm")}
        unit="mm"
        value={setup.petal_mm}
        min={PETAL_MM[0]}
        max={PETAL_MM[1]}
        step={0.05}
        digits={2}
        onChange={(v) => onChange({ petal_mm: clamp(v, PETAL_MM) })}
      />
      <SliderField
        label={p("stem_mm")}
        unit="mm"
        value={setup.stem_mm}
        min={STEM_MM[0]}
        max={STEM_MM[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ stem_mm: clamp(v, STEM_MM) })}
      />
      <SliderField
        label={p("litres")}
        unit="l"
        value={setup.litres}
        min={LITRES[0]}
        max={LITRES[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ litres: clamp(v, LITRES) })}
      />
      <SliderField
        label={p("room_m3")}
        unit="m³"
        value={setup.room_m3}
        min={ROOM_M3[0]}
        max={ROOM_M3[1]}
        step={1}
        digits={0}
        hint={p("room_hint")}
        onChange={(v) => onChange({ room_m3: clamp(v, ROOM_M3) })}
      />
    </>
  );
}

/** When petals and stem are frozen through, what has boiled away, and what the whole nitrogen does to the room. */
function NitrogenTiles({ shown }: { shown: NitrogenFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.liquidnitrogen.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "petals", label: w("tiles.petals"), value: shown.petals_through_s, digits: 1, unit: "s" },
        { key: "stem", label: w("tiles.stem"), value: shown.stem_through_s, digits: 1, unit: "s" },
        { key: "boiled", label: w("tiles.boiled"), value: shown.boiled_ml, digits: 0, unit: "ml" },
        { key: "gas", label: w("tiles.gas"), value: shown.gas_l, digits: 0, unit: "l" },
        { key: "all", label: w("tiles.all"), value: shown.room_gas_l, digits: 0, unit: "l" },
        {
          key: "oxygen",
          label: w("tiles.oxygen"),
          value: shown.oxygen_pct,
          digits: 1,
          unit: "%",
          note: shown.hazardous ? w("low") : undefined,
        },
      ]}
    />
  );
}

function NitrogenPlay({ start, preview = false, paused = false }: { start: LiquidnitrogenRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The clock waits until the reader starts it: what freezes through first is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const { litres, flowers, petal_mm, stem_mm, room_m3 } = setup;
  // The dip does not depend on the clock: worked out anew only when a slider moves.
  const run = useMemo(
    () => course({ litres, flowers, petal_mm, stem_mm, room_m3, seconds: 0 }),
    [litres, flowers, petal_mm, stem_mm, room_m3],
  );
  const shown = figures(setup, run);
  const end = endOf(shown);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = setup.seconds + dt * SPEED;
    // A hair short of the end is the end.
    const over = next > end - 1e-9;
    if (preview) {
      setSetup({ ...setup, seconds: over ? 0 : next });
      return;
    }
    setSetup({ ...setup, seconds: over ? end : next });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const go = (on: boolean) => {
    if (on && setup.seconds >= end) setSetup({ ...setup, seconds: 0 });
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setTime = (seconds: number) => {
    setRunning(false);
    setSetup({ ...setup, seconds });
  };

  // A check case's "Set it up": its flower and its time, at rest.
  useCheckSetting("liquidnitrogen", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <FlowerView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.liquidnitrogen.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.seconds > 0} onRunningChange={go} />
          <RestartButton onClick={() => setSetup({ ...setup, seconds: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("flowers")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={FLOWER_CHOICES[clamp(flowers, FLOWERS) - 1]}
            onChange={(choice: FlowerChoice) => setSetup({ ...setup, flowers: Number(choice) })}
            options={FLOWER_CHOICES.map((choice) => ({ value: choice, label: choice }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ColdChart setup={setup} shown={shown} run={run} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onTime={setTime}
            onHold={() => setRunning(false)}
            onChange={(next) => setSetup({ ...setup, ...next })}
          />
          <NitrogenTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
