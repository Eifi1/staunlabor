import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MetaldetectorRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/metaldetector";
import { ExhibitFrame } from "./exhibit-frame";
import { MetaldetectorComputed, MetaldetectorModel, MetaldetectorTrick } from "./metaldetector-sections";
import { AnswerView, MUTE_US, SandView, loudness } from "./metaldetector-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COIL_M,
  DEPTH_M,
  FIND_NAMES,
  REJECT_US,
  SIDE_M,
  figures,
  type DetectorFigures,
  type Find,
  type Setup,
} from "./simulate/metaldetector";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sweep over the sand: how far to each side, m, and how long there and back, s. */
const SWEEP = { reach_m: 0.45, period_s: 6 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const sideAt = (clock_s: number) => SWEEP.reach_m * Math.sin((2 * Math.PI * clock_s) / SWEEP.period_s);
/** When the sweep passes `side_m`, so that it goes on from where the reader left the coil. */
const clockAt = (side_m: number) =>
  (Math.asin(clamp(side_m / SWEEP.reach_m, [-1, 1])) / (2 * Math.PI)) * SWEEP.period_s;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    t,
    p: (key: string, o?: Record<string, string>) => t(`experiments.metaldetector.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The treasure in the sand (`experiments.metaldetector`): a coil that is switched off and listens how long a find's current lasts, from
 * the browser port (`simulate/metaldetector.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MetaldetectorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.metaldetector as MetaldetectorRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="metaldetector"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.metaldetector.at.device")}</p>
          <p>{t("experiments.metaldetector.at.you")}</p>
        </>
      }
      whatHappens={<MetaldetectorModel />}
      computed={<MetaldetectorComputed />}
      sweetSpot={<MetaldetectorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MetaldetectorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The coil going to and fro over the silver coin, for the overview. */
export function MetaldetectorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.metaldetector as MetaldetectorRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  // From the left: it is over the coin a quarter of the way through.
  const [clock, setClock] = useState(-SWEEP.period_s / 4);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const setup = { ...start, side_m: sideAt(clock) };
  return <SandView setup={setup} shown={figures(setup)} />;
}

/** What the device does: too deep, too far beside, kept silent, or sounding. */
function StatusLine({ setup, shown }: { setup: Setup; shown: DetectorFigures }) {
  const { p, n } = useWords();
  const says = () => {
    if (!shown.heard && setup.depth_m > shown.deepest_m)
      return p("status.deep", { deepest: n(100 * shown.deepest_m, 1) });
    if (!shown.heard) return p("status.beside");
    const us = n(shown.measured_us, 1);
    if (!shown.passes) return p("status.muted", { us, limit: n(setup.reject_us, 0) });
    return p("status.sounds", { us, uv: n(shown.early_uv, shown.early_uv < 10 ? 1 : 0) });
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {says()}
    </p>
  );
}

function Controls({
  setup,
  onChange,
  onTyping,
}: {
  setup: Setup;
  onChange: (change: Partial<Setup>) => void;
  onTyping: () => void;
}) {
  const { p } = useWords();
  return (
    <>
      {/* The sweep would write over a number being typed. */}
      <div onFocusCapture={onTyping}>
        <SliderField
          label={p("side")}
          unit="cm"
          value={100 * setup.side_m}
          min={100 * SIDE_M[0]}
          max={100 * SIDE_M[1]}
          step={1}
          digits={0}
          hint={p("side_hint")}
          onChange={(v) => onChange({ side_m: clamp(v / 100, SIDE_M) })}
        />
      </div>
      <SliderField
        label={p("depth")}
        unit="cm"
        value={100 * setup.depth_m}
        min={100 * DEPTH_M[0]}
        max={100 * DEPTH_M[1]}
        step={1}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onChange({ depth_m: clamp(v / 100, DEPTH_M) })}
      />
      <SliderField
        label={p("reject")}
        unit="µs"
        value={setup.reject_us}
        min={REJECT_US[0]}
        max={REJECT_US[1]}
        step={1}
        digits={0}
        hint={p("reject_hint")}
        onChange={(v) => onChange({ reject_us: Math.round(clamp(v, REJECT_US)) })}
      />
      <SliderField
        label={p("coil")}
        unit="cm"
        value={100 * setup.coil_m}
        min={100 * COIL_M[0]}
        max={100 * COIL_M[1]}
        step={1}
        digits={0}
        hint={p("coil_hint")}
        onChange={(v) => onChange({ coil_m: clamp(v / 100, COIL_M) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: DetectorFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        {
          key: "measured",
          label: p("measured_tile"),
          value: shown.measured_us,
          digits: 1,
          unit: "µs",
          note: p("measured_note"),
        },
        { key: "tau", label: p("tau_tile"), value: shown.tau_us, digits: 1, unit: "µs", note: p("tau_note") },
        {
          key: "early",
          label: p("early_tile"),
          value: shown.early_uv,
          digits: 1,
          unit: "µV",
          note: p("early_note", { late: n(shown.late_uv, 1) }),
        },
        {
          key: "deepest",
          label: p("deepest_tile"),
          value: 100 * shown.deepest_m,
          digits: 1,
          unit: "cm",
          note: p("deepest_note"),
        },
        { key: "field", label: p("field_tile"), value: 1000 * Math.abs(shown.field_mt), digits: 1, unit: "µT" },
        { key: "tone", label: p("tone_tile"), value: shown.tone_hz, digits: 0, unit: "Hz", note: p("tone_note") },
      ]}
    />
  );
}

/** A check case's find and coil. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    find: FIND_NAMES.find((find) => find === setting.find) ?? was.find,
    depth_m: clamp(settingNumber(setting, "depth_m", was.depth_m), DEPTH_M),
    side_m: clamp(settingNumber(setting, "side_m", was.side_m), SIDE_M),
    coil_m: clamp(settingNumber(setting, "coil_m", was.coil_m), COIL_M),
    reject_us: clamp(settingNumber(setting, "reject_us", was.reject_us), REJECT_US),
  };
}

function MetaldetectorPlay({ start }: { start: Setup }) {
  const { t, p } = useWords();
  // The coil rests over the find until the reader sweeps it.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The sweep's clock, s; none before the first sweep. */
  const [clock, setClock] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  const loud = loudness(shown);
  const pitches = useMemo(() => [shown.tone_hz], [shown.tone_hz]);
  const levels = useMemo(() => [loud], [loud]);
  const tones = useTones(soundOn, pitches, levels);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? clockAt(setup.side_m)) + dt;
    setClock(next);
    setSetup((was) => ({ ...was, side_m: sideAt(next) }));
  });

  /** Run and Pause: the sweep goes on from where the coil is. */
  const go = (on: boolean) => {
    if (on && clock === null) setClock(clockAt(setup.side_m));
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => {
    // A coil moved by hand stops the sweep, which else would take it back at the next frame.
    if (next.side_m !== undefined) {
      setRunning(false);
      setClock(null);
    }
    setSetup((was) => ({ ...was, ...next }));
  };

  useCheckSetting("metaldetector", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={clock !== null} onRunningChange={go} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("find")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.find}
            onChange={(find: Find) => change({ find })}
            options={FIND_NAMES.map((find) => ({ value: find, label: t(`experiments.metaldetector.finds.${find}`) }))}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => change({ reject_us: MUTE_US })}>
              {p("mute")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change({ reject_us: 0 })}>
              {p("all")}
            </Button>
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SandView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_sand")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <AnswerView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_answer")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={tones.available} hint={p("sound_hint")} />
          <Controls setup={setup} onChange={change} onTyping={() => setRunning(false)} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
