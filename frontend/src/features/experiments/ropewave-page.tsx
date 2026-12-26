import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RopewaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ropewave";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RopewaveComputed, RopewaveModel, RopewaveTrick } from "./ropewave-sections";
import { RopeView, ShareChart, UNSEEN } from "./ropewave-views";
import { BOUNDS, ENDS, figures, type End, type RopeFigures, type Setup } from "./simulate/ropewave";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page runs so many times slower than the rope, and the overview's preview so many. */
const SLOWER = 5;
const PREVIEW_SLOWER = 3;
/** The moment shown at first, the hump on its way, and the one after a change of setting, the turn over: shares of the run. */
const FIRST = 0.375;
const TURNED = 0.9;
/** How long the preview rests at each run's end, in the rope's own time, s. */
const PREVIEW_REST = 0.25;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The wave comes back upside down (`experiments.ropewave`): a hump runs along a rope to a wall, a loose ring or a second rope,
 * from the browser port (`simulate/ropewave.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function RopewavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ropewave as RopewaveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ropewave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ropewave.at.rope")}</p>
          <p>{t("experiments.ropewave.at.you")}</p>
        </>
      }
      whatHappens={<RopewaveModel />}
      computed={<RopewaveComputed />}
      sweetSpot={<RopewaveTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RopePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hump at the wall, at the ring and at the heavier rope, one after the other, for the overview. */
export function RopewavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ropewave as RopewaveRequest | undefined;
  return start ? <Ends start={start} preview paused={paused} /> : <PreviewPending />;
}

function Ends({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const home = figures(start).home_s;
  const [clock, setClock] = useState(FIRST * home);
  const one = home + PREVIEW_REST;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt / PREVIEW_SLOWER) % (ENDS.length * one)));
  const end = ENDS[Math.min(ENDS.length - 1, Math.floor(clock / one))];
  return <RopeView setup={{ ...start, end }} now={Math.min(home, clock % one)} mirror={false} />;
}

/** Which of the status lines holds at the moment `now`. */
function statusKey(setup: Setup, f: RopeFigures, now: number): string {
  const same = Math.abs(f.back) < UNSEEN;
  if (now < setup.flick_s) return "hand";
  if (now <= f.arrive_s) return "before";
  if (now < f.turned_s) return same ? "turn_same" : `turn_${setup.end}`;
  if (setup.end !== "rope") return `after_${setup.end}`;
  return same ? "after_same" : f.back < 0 ? "after_heavier" : "after_lighter";
}

function Status({ setup, f, now }: { setup: Setup; f: RopeFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const values: Record<string, string> = {
    v: n(f.speed_m_s, 1),
    cm: n(100 * f.end_m),
    back: n(100 * Math.abs(f.back)),
    on: n(100 * (f.on ?? 0)),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.ropewave.play.status.${statusKey(setup, f, now)}`, values)}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: keyof typeof BOUNDS;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
  log?: boolean;
}

const SLIDERS: SliderRow[] = [
  { key: "second_g_m", unit: "g/m", step: 5, digits: 0, marks: [100, 400], log: true },
  { key: "rope_g_m", unit: "g/m", step: 5, digits: 0, marks: [100] },
  { key: "tension_n", unit: "N", step: 0.5, digits: 1, marks: [10] },
  { key: "flick_s", unit: "s", step: 0.01, digits: 2, marks: [0.15] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return SLIDERS.map(({ key, unit, step, digits, marks, log }) => {
    const [low, high] = BOUNDS[key];
    return (
      <SliderField
        key={key}
        label={t(`experiments.ropewave.play.${key}`)}
        unit={unit}
        value={setup[key]}
        min={low}
        max={high}
        step={step}
        digits={digits}
        marks={marks}
        log={log}
        disabled={key === "second_g_m" && setup.end !== "rope"}
        hint={t(`experiments.ropewave.play.${key}_hint`)}
        onChange={(v) => onChange({ ...setup, [key]: clamp(v, low, high) })}
      />
    );
  });
}

function Tiles({ setup, f }: { setup: Setup; f: RopeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ropewave.play.${key}`);
  const seen = Math.abs(f.back) >= UNSEEN;
  const alone = setup.end === "rope" ? undefined : p("no_second");
  return (
    <Figures
      tiles={[
        {
          key: "back",
          label: p("back"),
          value: 100 * Math.abs(f.back),
          digits: 0,
          unit: "%",
          note: seen ? p(f.back < 0 ? "flipped" : "upright") : undefined,
        },
        { key: "on", label: p("on"), value: f.on === null ? null : 100 * f.on, digits: 0, unit: "%", note: alone },
        { key: "energy", label: p("energy_back"), value: 100 * f.energy_back, digits: 0, unit: "%" },
        { key: "end", label: p("end_high"), value: 100 * f.end_m, digits: 1, unit: "cm" },
        { key: "speed", label: p("speed"), value: f.speed_m_s, digits: 1, unit: "m/s" },
        { key: "hump", label: p("hump"), value: f.hump_m, digits: 2, unit: "m" },
      ]}
    />
  );
}

/** The state of the play: the rope, the moment shown, the clock and what the buttons do. */
function useRope(start: Setup) {
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [now, setNow] = useState(() => FIRST * figures(start).home_s);
  const [mirror, setMirror] = useState(false);
  const f = useMemo(() => figures(setup), [setup]);
  const over = now >= f.home_s;

  useFrameLoop(running && !over, (dt) => setNow((was) => Math.min(f.home_s, was + dt / SLOWER)));

  /** Stops at a moment of the run. */
  const stopAt = (moment: number) => {
    setRunning(false);
    setNow(moment);
  };
  /** Another rope: shown once the hump has turned, so that a change is seen at once. */
  const show = (next: Setup, moment?: number) => {
    const home = figures(next).home_s;
    setSetup(next);
    stopAt(clamp(moment ?? TURNED * home, 0, home));
  };
  /** Run: on from here, or a new flick where the wave is back. */
  const run = (on: boolean) => {
    if (on && over) setNow(0);
    setRunning(on);
  };

  // A check case's "Set it up": its rope at its moment.
  useCheckSetting("ropewave", (setting) => {
    const next: Setup = { ...setup, end: ENDS.find((end) => end === setting.end) ?? setup.end };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), ...BOUNDS[key]);
    show(next, settingNumber(setting, "time_s", TURNED * figures(next).home_s));
    return true;
  });

  return { setup, f, now, mirror, setMirror, running: running && !over, over, setRunning, setNow, stopAt, show, run };
}

function RopePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rope = useRope(start);
  const { setup, f, now, running, over } = rope;
  const p = (key: string, o?: Record<string, string>) => t(`experiments.ropewave.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={rope.run} started={now > 0 && !over} />
          <RestartButton onClick={() => rope.setNow(0)} onRunningChange={rope.setRunning} />
          <Button variant="secondary" size="sm" onClick={() => rope.stopAt(f.arrive_s + setup.flick_s / 2)}>
            {p("to_turn")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("end")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.end}
            onChange={(end: End) => rope.show({ ...setup, end })}
            options={ENDS.map((end) => ({ value: end, label: p(`ends.${end}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RopeView setup={setup} now={now} mirror={rope.mirror} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slower: formatNumber(SLOWER, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ropewave.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} f={f} now={now} />
          {/* A reader in the time's field holds the clock, or the next frame would write over what is typed. */}
          <div onFocus={() => rope.setRunning(false)}>
            <SliderField
              label={p("time")}
              unit="s"
              value={now}
              min={0}
              max={f.home_s}
              step={0.005}
              digits={2}
              hint={p("time_hint")}
              onChange={(v) => rope.stopAt(clamp(v, 0, f.home_s))}
            />
          </div>
          <Switch
            label={p("mirror")}
            description={p("mirror_hint")}
            checked={rope.mirror}
            disabled={setup.end === "rope"}
            onCheckedChange={rope.setMirror}
          />
          <Sliders setup={setup} onChange={rope.show} />
          <Tiles setup={setup} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
