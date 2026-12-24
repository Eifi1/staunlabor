import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RfidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rfid";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RfidComputed, RfidModel, RfidTrick } from "./rfid-sections";
import { AnswerView, FieldChart, SceneView } from "./rfid-views";
import { FIELD_MAX, figures, type CardCircuit, type RfidFigures, type Setup } from "./simulate/rfid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the distance in cm, the tilt, the loop's radius in cm, the ampere-turns, the tuning in MHz. */
const DISTANCE = { lowest: 0, highest: 40 } as const;
const TILT = { lowest: 0, highest: 90 } as const;
const LOOP = { lowest: 3, highest: 12 } as const;
const AMP_TURNS = { lowest: 0.1, highest: 3.2 } as const;
const TUNED = { lowest: 11, highest: 20 } as const;
/** The card's way to and fro while it runs, cm, and its speed, cm a second. */
const GLIDE = { near: 0.5, far: 16, speed: 4 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The card's place on its way, and whether it comes nearer. */
interface Glide {
  cm: number;
  inward: boolean;
}

/** The card `dt` seconds on: towards the reader, back at the near end, and in again from the far one. */
function glided({ cm, inward }: Glide, dt: number): Glide {
  const next = cm + (inward ? -1 : 1) * GLIDE.speed * dt;
  if (inward && next <= GLIDE.near) return { cm: GLIDE.near, inward: false };
  if (!inward && next >= GLIDE.far) return { cm: GLIDE.far, inward: true };
  return { cm: next, inward };
}

const setupOf = (start: RfidRequest): Setup => ({
  distance_cm: start.distance_cm,
  tilt_deg: start.tilt_deg,
  loop_cm: start.loop_cm,
  amp_turns: start.amp_turns,
  circuit: start.circuit,
  tuned_mhz: start.tuned_mhz,
});

/** The card and reader a check case asks for, over the reader's own. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "circuit">) => settingNumber(setting, key, current[key]);
  return {
    distance_cm: n("distance_cm"),
    tilt_deg: n("tilt_deg"),
    loop_cm: n("loop_cm"),
    amp_turns: n("amp_turns"),
    circuit: setting.circuit === "tuned" || setting.circuit === "bare" ? setting.circuit : current.circuit,
    tuned_mhz: n("tuned_mhz"),
  };
}

/**
 * The card without a battery (`experiments.rfid`): a contactless card gliding up to its reader,
 * whose field runs its chip from some distance on, from the browser port (`simulate/rfid.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RfidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.rfid as RfidRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="rfid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rfid.at.card")}</p>
          <p>{t("experiments.rfid.at.play")}</p>
        </>
      }
      whatHappens={<RfidModel />}
      computed={<RfidComputed />}
      sweetSpot={<RfidTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RfidPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The card gliding up to its reader and away again, for the overview. */
export function RfidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.rfid as RfidRequest | undefined;
  return sent ? <GlidingPreview start={setupOf(sent)} paused={paused} /> : <PreviewPending />;
}

function GlidingPreview({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [glide, setGlide] = useState<Glide>({ cm: start.distance_cm, inward: true });
  useFrameLoop(running, (dt) => setGlide((g) => glided(g, dt)));
  const setup = { ...start, distance_cm: glide.cm };
  return <SceneView setup={setup} shown={figures(setup)} />;
}

/** Which sentence says what the card does now. */
function stateOf(setup: Setup, shown: RfidFigures): string {
  if (setup.tilt_deg === 90) return "edge";
  if (shown.reach_cm === null) return "never";
  return shown.awake ? "awake" : "silent";
}

/** Where the card is and how it is held, the reader's loop and current, and what the card is tuned to. */
function RfidSliders({
  setup,
  onSetup,
  onDistance,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  onDistance: (cm: number) => void;
  shown: RfidFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rfid.play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="cm"
        value={setup.distance_cm}
        min={DISTANCE.lowest}
        max={DISTANCE.highest}
        step={0.1}
        digits={1}
        marks={shown.reach_cm !== null && shown.reach_cm <= DISTANCE.highest ? [shown.reach_cm] : []}
        hint={p("distance_hint")}
        onChange={(v) => onDistance(clamp(v, DISTANCE.lowest, DISTANCE.highest))}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT.lowest}
        max={TILT.highest}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("tilt_hint")}
        onChange={(v) => onSetup({ ...setup, tilt_deg: clamp(v, TILT.lowest, TILT.highest) })}
      />
      <SliderField
        label={p("amp_turns")}
        unit="A"
        value={setup.amp_turns}
        min={AMP_TURNS.lowest}
        max={AMP_TURNS.highest}
        step={0.05}
        digits={2}
        marks={[0.4, 3.2]}
        hint={p("amp_turns_hint")}
        onChange={(v) => onSetup({ ...setup, amp_turns: clamp(v, AMP_TURNS.lowest, AMP_TURNS.highest) })}
      />
      <SliderField
        label={p("loop")}
        unit="cm"
        value={setup.loop_cm}
        min={LOOP.lowest}
        max={LOOP.highest}
        step={0.1}
        digits={1}
        marks={[5]}
        hint={p("loop_hint")}
        onChange={(v) => onSetup({ ...setup, loop_cm: clamp(v, LOOP.lowest, LOOP.highest) })}
      />
      <SliderField
        label={p("tuned")}
        unit="MHz"
        value={setup.tuned_mhz}
        min={TUNED.lowest}
        max={TUNED.highest}
        step={0.01}
        digits={2}
        marks={[13.56, 15]}
        disabled={setup.circuit === "bare"}
        hint={p("tuned_hint")}
        onChange={(v) => onSetup({ ...setup, tuned_mhz: clamp(v, TUNED.lowest, TUNED.highest) })}
      />
    </>
  );
}

/** What the card does in words, and its figures where it is. */
function RfidReadout({ setup, shown }: { setup: Setup; shown: RfidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.rfid.play.${key}`, o);
  const edge = shown.need_a_m === null;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${stateOf(setup, shown)}`, { reach: formatNumber(shown.reach_cm ?? 0, 1, locale) })}
      </p>
      <Figures
        tiles={[
          {
            key: "field",
            label: p("field_tile"),
            value: shown.field_a_m,
            digits: 2,
            unit: "A/m",
            note: shown.field_a_m > FIELD_MAX ? p("over") : undefined,
          },
          {
            key: "need",
            label: p("need_tile"),
            value: shown.need_a_m,
            digits: 2,
            unit: "A/m",
            note: edge ? p("no_field") : undefined,
          },
          { key: "induced", label: p("induced_tile"), value: shown.induced_v, digits: 2, unit: "V" },
          { key: "gain", label: p("gain_tile"), value: shown.gain, digits: 2, unit: "×" },
          { key: "chip", label: p("chip_tile"), value: shown.chip_v, digits: 2, unit: "V" },
          { key: "power", label: p("power_tile"), value: shown.power_mw, digits: 1, unit: "mW" },
          {
            key: "reach",
            label: p("reach_tile"),
            value: shown.reach_cm,
            digits: 1,
            unit: "cm",
            note: shown.reach_cm === null ? p("nowhere") : undefined,
          },
          {
            key: "answer",
            label: p("answer_tile"),
            value: shown.awake ? 100 * shown.answer_share : null,
            digits: 3,
            unit: "%",
            note: shown.awake ? undefined : p("silent_note"),
          },
        ]}
      />
    </>
  );
}

function RfidPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const [inward, setInward] = useState(true);
  const { running, setRunning } = useRunning({});
  const shown = figures(setup);

  useFrameLoop(running, (dt) => {
    const next = glided({ cm: setup.distance_cm, inward }, dt);
    setInward(next.inward);
    setSetup({ ...setup, distance_cm: next.cm });
  });

  /** The card set down at a distance: it stays there. */
  const place = (cm: number) => {
    setRunning(false);
    setSetup({ ...setup, distance_cm: cm });
  };

  // A check case's "Set it up": its card and reader, standing still.
  useCheckSetting("rfid", (setting) => {
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.rfid.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={setup.distance_cm !== start.distance_cm}
          />
          <RestartButton
            onClick={() => {
              setInward(true);
              setSetup({ ...setup, distance_cm: start.distance_cm });
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("circuit")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.circuit}
            onChange={(v: CardCircuit) => setSetup({ ...setup, circuit: v })}
            options={[
              { value: "tuned", label: p("circuits.tuned") },
              { value: "bare", label: p("circuits.bare") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FieldChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rfid.chart.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <AnswerView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rfid.answer.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RfidSliders setup={setup} onSetup={setSetup} onDistance={place} shown={shown} />
          <RfidReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
