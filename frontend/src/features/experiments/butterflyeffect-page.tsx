import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, formatPowerOfTen, useFrameLoop } from "@eifi1/ui-kit";
import type { ButterflyeffectRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ButterflyeffectComputed, ButterflyeffectModel, ButterflyeffectTrick } from "./butterflyeffect-sections";
import { TimeView, WingsView } from "./butterflyeffect-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/butterflyeffect";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIRS,
  DIGITS,
  DURATION,
  WEATHERS,
  figures,
  pair,
  type Air,
  type Setup,
  type WingFigures,
} from "./simulate/butterflyeffect";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Units of the model's time in a second: a round about a wing takes some three quarters of one. */
const PACE = 1;
/** Closer than this the two dots cover each other on the drawing: the page's own measure. */
const ALIKE = 1;
/** The preview begins once the two have parted and starts over from here. */
const PREVIEW_FROM = 12;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.butterflyeffect.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    /** A distance: two decimals, or a power of ten where they would read naught. */
    gap: (value: number) => (value >= 0.00995 ? formatNumber(value, 2, locale) : formatPowerOfTen(value, { locale })),
  };
}

/**
 * The butterfly's wing (`experiments.butterflyeffect`): two weathers of Lorenz's three equations that start a hair apart, followed by
 * the browser port (`simulate/butterflyeffect.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function ButterflyeffectPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.butterflyeffect as ButterflyeffectRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="butterflyeffect"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.butterflyeffect.at.air")}</p>
          <p>{t("experiments.butterflyeffect.at.two")}</p>
        </>
      }
      whatHappens={<ButterflyeffectModel />}
      computed={<ButterflyeffectComputed />}
      sweetSpot={<ButterflyeffectTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ButterflyeffectPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both paths after the parting, drawing the butterfly together, for the overview. */
export function ButterflyeffectPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.butterflyeffect as ButterflyeffectRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [t, setT] = useState(PREVIEW_FROM);
  const seen = useMemo(() => pair(start), [start]);
  useFrameLoop(running, (dt) => setT((was) => (was + PACE * dt < DURATION ? was + PACE * dt : PREVIEW_FROM)));
  return <WingsView seen={seen} shown={figures({ ...start, t }, seen)} t={t} />;
}

/** Which sentence is true at this moment. */
function statusOf(setup: Setup, shown: WingFigures): string {
  if (setup.air === "calm") return "calm";
  if (shown.parted !== null && shown.parted <= setup.t) return "apart";
  if (setup.t === 0) return "start";
  return shown.gap < ALIKE ? "alike" : "opening";
}

function StatusLine({ setup, shown }: { setup: Setup; shown: WingFigures }) {
  const { p, n, gap } = useWords();
  const values = { t: n(setup.t, 2), gap: gap(shown.gap), parted: n(shown.parted ?? 0, 2) };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${statusOf(setup, shown)}`, values)}
    </p>
  );
}

type Change = (change: Partial<Setup>) => void;

function Sliders({ setup, onChange, onTime }: { setup: Setup; onChange: Change; onTime: (t: number) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("digit")}
        unit=""
        value={setup.digit}
        min={DIGITS[0]}
        max={DIGITS[1]}
        step={1}
        digits={0}
        hint={p("digit_hint")}
        onChange={(v) => onChange({ digit: Math.round(clamp(v, DIGITS)) })}
      />
      <SliderField
        label={p("weather")}
        unit=""
        value={setup.weather}
        min={WEATHERS[0]}
        max={WEATHERS[1]}
        step={1}
        digits={0}
        hint={p("weather_hint")}
        onChange={(v) => onChange({ weather: Math.round(clamp(v, WEATHERS)) })}
      />
      <SliderField
        label={p("time")}
        unit=""
        value={setup.t}
        min={0}
        max={DURATION}
        step={0.05}
        digits={2}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, [0, DURATION]))}
      />
    </>
  );
}

function Tiles({ setup, shown }: { setup: Setup; shown: WingFigures }) {
  const { p, n } = useWords();
  const parted = shown.parted !== null && shown.parted <= setup.t ? shown.parted : null;
  return (
    <Figures
      tiles={[
        {
          key: "parted",
          label: p("parted_tile"),
          // The answer to the page's question: said once it has happened.
          value: parted,
          digits: 2,
          note: parted === null ? p(setup.air === "calm" ? "parted_never" : "parted_not_yet") : undefined,
        },
        {
          key: "reversals",
          label: p("reversals_tile"),
          value: shown.reversals,
          digits: 0,
          note: p("reversals_note", { twin: n(shown.twin_reversals, 0) }),
        },
        {
          key: "turning",
          label: p("turning_tile"),
          // Plus naught: a hair below it reads 0.0, not −0.0.
          value: Math.round(10 * shown.x) / 10 + 0,
          digits: 1,
          note: p("turning_note", { twin: n(Math.round(10 * shown.twin_x) / 10 + 0, 1) }),
        },
        { key: "layers", label: p("layers_tile"), value: shown.z, digits: 1 },
        {
          key: "heat",
          label: p("heat_tile"),
          value: shown.heat,
          digits: 0,
          note: p("heat_note", { limit: n(shown.limit_heat, 1) }),
        },
      ]}
    />
  );
}

/** A check case's pair of weathers and its moment. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    air: AIRS.find((air) => air === setting.air) ?? was.air,
    digit: Math.round(clamp(settingNumber(setting, "digit", was.digit), DIGITS)),
    weather: Math.round(clamp(settingNumber(setting, "weather", was.weather), WEATHERS)),
    t: clamp(settingNumber(setting, "t", was.t), [0, DURATION]),
  };
}

function ButterflyeffectPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const [pairing, setPairing] = useState<Omit<Setup, "t">>(start);
  const [t, setT] = useState(start.t);
  const { running, setRunning } = useRunning({ initially: false });
  const { air, digit, weather } = pairing;
  const seen = useMemo(() => pair({ air, digit, weather, t: 0 }), [air, digit, weather]);
  const setup: Setup = { air, digit, weather, t };
  const shown = figures(setup, seen);
  const change: Change = (next) => setPairing((was) => ({ ...was, ...next }));

  // The last moment counts as the end, whatever a frame's length leaves over.
  useFrameLoop(running && t < DURATION, (dt) => setT((was) => Math.min(DURATION, was + PACE * dt)));

  useCheckSetting("butterflyeffect", (setting) => {
    const next = setupFrom(setup, setting);
    setPairing(next);
    setT(next.t);
    setRunning(false);
    return true;
  });

  const run = (on: boolean) => {
    if (on && t >= DURATION) setT(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && t < DURATION} onRunningChange={run} started={t > 0} />
          <RestartButton onRunningChange={setRunning} onClick={() => setT(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("air")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={air}
            onChange={(next: Air) => change({ air: next })}
            options={AIRS.map((one) => ({ value: one, label: p(`airs.${one}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <WingsView seen={seen} shown={shown} t={t} />
            <figcaption className="text-center text-caption text-muted">{p("wings_caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <TimeView seen={seen} t={t} />
            <figcaption className="text-center text-caption text-muted">{p("time_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} />
          {/* A time typed while the weathers run would be overwritten by the next frame. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Sliders
              setup={setup}
              onChange={change}
              onTime={(next) => {
                setRunning(false);
                setT(next);
              }}
            />
          </div>
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
