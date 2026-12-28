import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElectromagnetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/electromagnet";
import { ElectromagnetComputed, ElectromagnetModel, ElectromagnetTrick } from "./electromagnet-sections";
import { CraneView, type Heights } from "./electromagnet-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type ElectromagnetFigures, type Setup } from "./simulate/electromagnet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the current, A; the turns; the gap at each pole, mm; the car, kg. */
const CURRENT = { min: 0, max: 60, step: 0.5 } as const;
const TURNS = { min: 100, max: 1000, step: 50 } as const;
const GAP = { min: 0, max: 40, step: 0.5 } as const;
const CAR = { min: 500, max: 3000, step: 50 } as const;
/** How long the crane takes to lift the car or to let its empty magnet down, seconds. */
const HOIST_S = 1.4;
/** Longer than any of the crane's movements: with reduced motion each is over in one frame. */
const AT_ONCE_S = 10;

/** The preview: the car hangs, drops, is fetched again, seconds. */
const PREVIEW = { whole_s: 7, off_s: 2.5, on_s: 5.2 } as const;

/** The crane in motion: where magnet and car are, and of a falling car from where and for how long, seconds. */
interface Motion extends Heights {
  from: number;
  fallen_s: number;
}
const GROUND: Motion = { magnet: 0, car: 0, from: 0, fallen_s: 0 };
const LIFTED: Motion = { magnet: 1, car: 1, from: 0, fallen_s: 0 };

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

const touches = (m: Heights) => m.magnet === m.car;
/** Whether the crane has anything left to do. */
const moves = (m: Motion, holds: boolean) =>
  touches(m) ? (holds ? m.magnet < 1 : m.car > 0) : m.car > 0 || m.magnet > 0;

/** The crane `dt` seconds on: it lifts what holds; what does not falls freely, and the magnet is let down after it. */
function step(m: Motion, holds: boolean, fall_s: number, dt: number): Motion {
  if (touches(m) && holds) {
    const height = Math.min(1, m.magnet + dt / HOIST_S);
    return { magnet: height, car: height, from: 0, fallen_s: 0 };
  }
  if (m.car > 0) {
    const from = touches(m) ? m.car : m.from;
    const fallen_s = (touches(m) ? 0 : m.fallen_s) + dt;
    return { ...m, car: Math.max(0, from - (fallen_s / fall_s) ** 2), from, fallen_s };
  }
  return { ...GROUND, magnet: Math.max(0, m.magnet - dt / HOIST_S) };
}

// Kept as they are while the car hangs or falls: set anew with every frame, their formulas would be too.
const MODEL = <ElectromagnetModel />;
const COMPUTED = <ElectromagnetComputed />;

/**
 * The crane's electromagnet (`experiments.electromagnet`): current through a winding round iron, and a car hangs from it, from the
 * browser port (`simulate/electromagnet.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ElectromagnetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electromagnet as ElectromagnetRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="electromagnet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electromagnet.at.crane")}</p>
          <p>{t("experiments.electromagnet.at.see")}</p>
        </>
      }
      whatHappens={MODEL}
      computed={COMPUTED}
      sweetSpot={<ElectromagnetTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElectromagnetPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The car hanging, dropped and fetched again, for the overview. */
export function ElectromagnetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electromagnet as ElectromagnetRequest | undefined;
  return start ? <ElectromagnetLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ElectromagnetLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const [motion, setMotion] = useState(LIFTED);
  const at = clock % PREVIEW.whole_s;
  const on = at < PREVIEW.off_s || at >= PREVIEW.on_s;
  const setup = { ...start, current_a: on ? start.current_a : 0 };
  const { holds, fall_s } = figures(setup);
  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    setMotion((m) => step(m, holds, fall_s, dt));
  });
  return <CraneView setup={setup} heights={motion} />;
}

function useStatus(live: Setup, shown: ElectromagnetFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const kind = live.current_a === 0 ? "off" : shown.holds ? "holds" : "weak";
  const values: Record<string, string> = {
    // Rounded so that "too little" and "enough" stay true of the figures as they are read.
    pull: formatNumber(Math.floor(shown.pull_kg), 0, locale),
    least: formatNumber(Math.ceil(10 * shown.least_a) / 10, 1, locale),
    car: formatNumber(live.car_kg, 0, locale),
    turns: formatNumber(live.turns, 0, locale),
  };
  return t(`experiments.electromagnet.play.status.${kind}`, values);
}

function ElectromagnetSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electromagnet.play.${key}`);
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={setup.current_a}
        {...CURRENT}
        digits={1}
        onChange={(v) => onChange({ current_a: clamp(v, CURRENT) })}
      />
      <SliderField
        label={p("turns")}
        unit=""
        value={setup.turns}
        {...TURNS}
        digits={0}
        hint={p("turns_hint")}
        onChange={(v) => onChange({ turns: Math.round(clamp(v, TURNS)) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_mm}
        {...GAP}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_mm: clamp(v, GAP) })}
      />
      <SliderField
        label={p("car")}
        unit="kg"
        value={setup.car_kg}
        {...CAR}
        digits={0}
        onChange={(v) => onChange({ car_kg: Math.round(clamp(v, CAR)) })}
      />
    </>
  );
}

function ElectromagnetPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electromagnet.play.${key}`);
  const [on, setOn] = useState(false);
  const [motion, setMotion] = useState(GROUND);
  const live = { ...setup, current_a: on ? setup.current_a : 0 };
  const shown = figures(live);
  const status = useStatus(live, shown);

  useFrameLoop(moves(motion, shown.holds), (dt) => {
    const seconds = prefersReducedMotion(false) ? AT_ONCE_S : dt;
    setMotion((m) => step(m, shown.holds, shown.fall_s, seconds));
  });

  // A check case's "Set it up": the magnet is on, or nothing would be seen of it.
  useCheckSetting("electromagnet", (setting) => {
    onSetup({
      current_a: settingNumber(setting, "current_a", setup.current_a),
      turns: settingNumber(setting, "turns", setup.turns),
      gap_mm: settingNumber(setting, "gap_mm", setup.gap_mm),
      car_kg: settingNumber(setting, "car_kg", setup.car_kg),
    });
    setOn(true);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button variant="secondary" size="sm" onClick={() => setOn(!on)}>
          {p(on ? "turn_off" : "turn_on")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CraneView setup={live} heights={motion} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <div className="space-y-4">
            <ElectromagnetSliders setup={setup} onChange={(next) => onSetup({ ...setup, ...next })} />
          </div>
          <Figures
            tiles={[
              { key: "carries", label: p("carries"), value: shown.pull_kg, digits: 0, unit: "kg" },
              { key: "field", label: p("field"), value: shown.field_t, digits: 2, unit: "T" },
              { key: "heat", label: p("heat"), value: shown.heat_w, digits: 0, unit: "W" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
