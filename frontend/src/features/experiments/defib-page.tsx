import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DefibRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/defib";
import { DefibComputed, DefibModel, DefibTrick } from "./defib-sections";
import { PulseChart, ShareChart, TissueKey, TissueView } from "./defib-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { STEP, advance, excited, fibrillating, figures, shock, silent, type Jolt, type Sheet } from "./simulate/defib";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Time units a second, and the steps between two looks at the sheet. */
const RATE = 5;
const LOOK_STEPS = 5;
const LOOK = LOOK_STEPS * STEP;
/** How many time units the chart holds, and how many looks that is. */
const SPAN = 60;
const LOOKS = SPAN / LOOK;
/** A frame counts for this much at most, s: a tab that slept does not catch up. */
const LONGEST_FRAME_S = 0.1;
/** For this long after a jolt, in time units, the line under the controls speaks of the jolt itself. */
const FRESH = 6;
/** The preview: jolted after this many time units, from the start again after that many. */
const PREVIEW = { jolt: 25, loop: 90 } as const;

/** The sliders' ends: the lift and the energies, sizes and chests. */
const STRENGTH_PCT = { lowest: 5, highest: 95 } as const;
const ENERGY_J = { lowest: 10, highest: 400 } as const;
const CAPACITANCE_UF = { lowest: 5, highest: 200 } as const;
const RESISTANCE_OHM = { lowest: 25, highest: 1000 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The sheet now and what has been seen of it. */
interface Play {
  sheet: Sheet;
  /** The excited share at every look, the newest last. */
  shares: number[];
  /** Whether it has been silent since it last whirled: what runs since then is the pacemaker's. */
  calm: boolean;
  /** The jolts given, by the sheet's steps, and the last one's lift. */
  jolts: number[];
  strength: number;
  /** Time not yet stepped, in time units. */
  spare: number;
}

const beginning = (): Play => {
  const sheet = fibrillating();
  return { sheet, shares: [excited(sheet)], calm: false, jolts: [], strength: 0, spare: 0 };
};

/** The play `units` time units on, a look at a time. */
function follow(play: Play, units: number, pacemaker: boolean): Play {
  const due = play.spare + units;
  const looks = Math.floor(due / LOOK);
  let { sheet, calm } = play;
  const shares = [...play.shares];
  for (let n = 0; n < looks; n++) {
    sheet = advance(sheet, LOOK_STEPS, pacemaker);
    calm ||= silent(sheet);
    shares.push(excited(sheet));
  }
  return { ...play, sheet, calm, shares: shares.slice(-LOOKS - 1), spare: due - looks * LOOK };
}

/** The play with a jolt on it: whether the whirl is over shows anew. */
function jolted(play: Play, strength: number): Play {
  const sheet = shock(play.sheet, strength);
  const shares = [...play.shares.slice(0, -1), excited(sheet)];
  return { ...play, sheet, shares, calm: false, strength, jolts: [...play.jolts, sheet.steps] };
}

/**
 * The defibrillator (`experiments.defib`): a sheet of excitable tissue in which broken waves chase one another, a jolt
 * that lifts every cell at once, a pacemaker at its edge, and the capacitor's pulse through the chest, from the browser
 * port (`simulate/defib.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DefibPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.defib as DefibRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="defib"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.defib.at.box")}</p>
          <p>{t("experiments.defib.at.page")}</p>
          <p>{t("experiments.defib.at.model")}</p>
        </>
      }
      whatHappens={<DefibModel />}
      computed={<DefibComputed />}
      sweetSpot={<DefibTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DefibPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The whirl, the jolt and the beat after it, again and again, for the overview. */
export function DefibPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.defib as DefibRequest | undefined;
  return start ? <DefibPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line fits the sheet now. */
function statusKey({ sheet, calm, jolts }: Play, pacemaker: boolean): string {
  if (silent(sheet)) return pacemaker ? "silent" : "flat";
  const last = jolts.at(-1);
  if (last !== undefined && (sheet.steps - last) * STEP < FRESH) return "jolt";
  if (calm) return pacemaker ? "beat" : "last";
  if (last !== undefined) return "left";
  return pacemaker ? "whirl" : "whirl_off";
}

/** What the reader is told: the whirl, the jolt, what is left of it, the silence, the beat. */
function useStatus(play: Play, pacemaker: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.defib.play.status.${statusKey(play, pacemaker)}`, {
    s: formatNumber(100 * play.strength, 0, locale),
  });
}

/** The jolt on the sheet; then the box it comes from: its energy, its capacitor, the chest. */
function DefibSliders({ jolt, onChange }: { jolt: Jolt; onChange: (next: Partial<Jolt>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.defib.play.${key}`);
  return (
    <>
      <SliderField
        label={p("strength")}
        unit="%"
        value={100 * jolt.strength}
        min={STRENGTH_PCT.lowest}
        max={STRENGTH_PCT.highest}
        step={5}
        digits={0}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength: clamp(v, STRENGTH_PCT) / 100 })}
      />
      <SliderField
        label={p("energy")}
        unit="J"
        value={jolt.energy_j}
        min={ENERGY_J.lowest}
        max={ENERGY_J.highest}
        step={5}
        digits={0}
        marks={[150]}
        hint={p("energy_hint")}
        onChange={(v) => onChange({ energy_j: clamp(v, ENERGY_J) })}
      />
      <SliderField
        label={p("capacitance")}
        unit="µF"
        value={jolt.capacitance_uf}
        min={CAPACITANCE_UF.lowest}
        max={CAPACITANCE_UF.highest}
        step={1}
        digits={0}
        log
        marks={[100]}
        hint={p("capacitance_hint")}
        onChange={(v) => onChange({ capacitance_uf: clamp(v, CAPACITANCE_UF) })}
      />
      <SliderField
        label={p("resistance")}
        unit="Ω"
        value={jolt.resistance_ohm}
        min={RESISTANCE_OHM.lowest}
        max={RESISTANCE_OHM.highest}
        step={5}
        digits={0}
        log
        marks={[80]}
        hint={p("resistance_hint")}
        onChange={(v) => onChange({ resistance_ohm: clamp(v, RESISTANCE_OHM) })}
      />
    </>
  );
}

/** How much is excited now (here, not in the live line above: it changes with every frame), and the jolt's figures. */
function DefibTiles({ jolt, share }: { jolt: Jolt; share: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.defib.play.${key}`);
  const shown = figures(jolt);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share"), value: 100 * share, digits: 0, unit: "%" },
        { key: "reach", label: p("reach"), value: 100 * shown.reach, digits: 0, unit: "%" },
        { key: "rest", label: p("rest"), value: 100 * shown.rest_threshold, digits: 1, unit: "%" },
        { key: "voltage", label: p("voltage"), value: shown.voltage_v, digits: 0, unit: "V" },
        { key: "peak", label: p("peak"), value: shown.peak_a, digits: 1, unit: "A" },
        { key: "tau", label: p("tau"), value: shown.tau_ms, digits: shown.tau_ms < 1 ? 2 : 1, unit: "ms" },
        { key: "given", label: p("given"), value: shown.delivered_j, digits: 1, unit: "J" },
        { key: "left", label: p("left_v"), value: shown.left_v, digits: 0, unit: "V" },
      ]}
    />
  );
}

function DefibPlay({ start, preview = false, paused = false }: { start: DefibRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [jolt, setJolt] = useState<Jolt>(start);
  const [play, setPlay] = useState<Play>(beginning);
  const status = useStatus(play, jolt.pacemaker);

  useFrameLoop(running, (dt) => {
    const next = follow(play, RATE * Math.min(LONGEST_FRAME_S, dt), jolt.pacemaker);
    if (!preview) {
      setPlay(next);
      return;
    }
    const gone = (next.sheet.steps - fibrillating().steps) * STEP;
    if (gone >= PREVIEW.loop) setPlay(beginning());
    else setPlay(gone >= PREVIEW.jolt && next.jolts.length === 0 ? jolted(next, jolt.strength) : next);
  });

  /** The jolt, and the clock on: who presses wants to see what comes of it. */
  const strike = () => {
    setPlay(jolted(play, jolt.strength));
    setRunning(true);
  };

  // A check case's "Set it up": its jolt and its box, the sheet whirling as at the start.
  useCheckSetting("defib", (setting) => {
    if (preview) return false;
    const n = (key: "energy_j" | "capacitance_uf" | "resistance_ohm" | "strength") =>
      settingNumber(setting, key, jolt[key]);
    setJolt({
      ...jolt,
      energy_j: n("energy_j"),
      capacitance_uf: n("capacitance_uf"),
      resistance_ohm: n("resistance_ohm"),
      strength: n("strength"),
    });
    setPlay(beginning());
    return true;
  });

  const { shares, sheet, jolts } = play;
  const course = useMemo(() => [{ values: shares, from: SPAN - (shares.length - 1) * LOOK, every: LOOK }], [shares]);
  const scene = <TissueView sheet={sheet} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.defib.play.${key}`);
  const marks = jolts.map((at) => SPAN - (sheet.steps - at) * STEP).filter((at) => at >= 0);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setPlay(beginning())} onRunningChange={setRunning} />
          <Button size="sm" onClick={strike}>
            {p("strike")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("pacemaker")}
            labelPlacement="above"
            size="sm"
            value={jolt.pacemaker ? "on" : "off"}
            onChange={(v: "on" | "off") => setJolt({ ...jolt, pacemaker: v === "on" })}
            options={[
              { value: "on", label: p("pacemaker_on") },
              { value: "off", label: p("pacemaker_off") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <TissueKey />
              <span className="block">{t("experiments.defib.scene.caption")}</span>
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ShareChart
              courses={course}
              span={SPAN}
              jolts={marks}
              words={{
                label: t("experiments.defib.view_share"),
                left: t("experiments.defib.chart.ago", { t: formatNumber(SPAN, 0, locale) }),
                right: t("experiments.defib.chart.now"),
              }}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.defib.chart.share_caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <PulseChart jolt={jolt} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.defib.chart.pulse_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DefibSliders jolt={jolt} onChange={(next) => setJolt({ ...jolt, ...next })} />
          <DefibTiles jolt={jolt} share={excited(sheet)} />
        </div>
      </div>
    </WidgetCard>
  );
}
