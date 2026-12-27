import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DiscusthrowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/discusthrow";
import { DiscusthrowComputed, DiscusthrowModel, DiscusthrowTrick } from "./discusthrow-sections";
import { ThrowView, WindChart, type Flown } from "./discusthrow-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bestByWind,
  bestThrow,
  figures,
  flight,
  rangeByWind,
  RELEASE_DEG,
  SPEED_M_S,
  TILT_DEG,
  WIND_M_S,
  winds,
  type Best,
  type DiscusFigures,
  type Throw,
} from "./simulate/discusthrow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the landed disc is shown before the same throw starts again, seconds. */
const REST_S = 2;
/** Where on its way a throw stands that is not running: past the top, both forces to be seen. */
const STANDS_AT = 0.6;
/** Real time, and a quarter of it to follow the forces. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The discus against the wind (`experiments.discusthrow`): one throw with the wind ahead, behind and still, from the
 * browser port (`simulate/discusthrow.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function DiscusthrowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.discusthrow as DiscusthrowRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="discusthrow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.discusthrow.at.disc")}</p>
          <p>{t("experiments.discusthrow.at.you")}</p>
        </>
      }
      whatHappens={<DiscusthrowModel />}
      computed={<DiscusthrowComputed />}
      sweetSpot={<DiscusthrowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DiscusthrowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw again and again, for the overview. */
export function DiscusthrowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.discusthrow as DiscusthrowRequest | undefined;
  return start ? <DiscusthrowPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The two throws worth trying, and how fast they are shown. */
function DiscusthrowChoices({
  thrown,
  best,
  onChange,
  speed,
  onSpeed,
}: {
  thrown: Throw;
  best: Best;
  onChange: (next: Partial<Throw>) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.discusthrow.play.${key}`);
  const take = ({ release_deg, tilt_deg }: Best) => onChange({ release_deg, tilt_deg });
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => take(best)}>
          {p("take_best")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => take(bestThrow(thrown.speed_m_s, 0))}>
          {p("take_still")}
        </Button>
      </div>
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function DiscusthrowSliders({ thrown, onChange }: { thrown: Throw; onChange: (next: Partial<Throw>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.discusthrow.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={thrown.wind_m_s}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.5}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_m_s: clamp(v, WIND_M_S) })}
      />
      <SliderField
        label={p("release")}
        unit="°"
        value={thrown.release_deg}
        min={RELEASE_DEG[0]}
        max={RELEASE_DEG[1]}
        step={1}
        digits={0}
        hint={p("release_hint")}
        onChange={(v) => onChange({ release_deg: Math.round(clamp(v, RELEASE_DEG)) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={thrown.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: Math.round(clamp(v, TILT_DEG)) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={thrown.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.5}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
    </>
  );
}

/** Which sentence holds, by the ranges as the page prints them, to a decimetre. */
function statusKind({ wind_m_s }: Throw, { range_m, still_m }: DiscusFigures): string {
  if (wind_m_s === 0) return "calm";
  const gained = Math.round(range_m * 10) - Math.round(still_m * 10);
  const side = wind_m_s > 0 ? "ahead" : "behind";
  return gained === 0 ? "same" : `${side}_${gained > 0 ? "more" : "less"}`;
}

/** The page's numbers for the reader's throw. */
function DiscusthrowTiles({ shown, best }: { shown: DiscusFigures; best: Best }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.discusthrow.play.${key}`, values);
  return (
    <Figures
      tiles={[
        { key: "range", label: p("range"), value: shown.range_m, digits: 1, unit: "m" },
        { key: "gain", label: p("gain"), value: shown.gain_m, digits: 1, unit: "m" },
        { key: "turned", label: p("turned"), value: shown.turned_m, digits: 1, unit: "m" },
        {
          key: "best",
          label: p("best"),
          value: best.range_m,
          digits: 1,
          unit: "m",
          note: p("best_note", {
            up: formatNumber(best.release_deg, 0, locale),
            tilt: formatNumber(best.tilt_deg, 0, locale),
          }),
        },
        { key: "vacuum", label: p("vacuum"), value: shown.vacuum_m, digits: 1, unit: "m" },
        {
          key: "airspeed",
          label: p("airspeed"),
          value: shown.airspeed_m_s,
          digits: 1,
          unit: "m/s",
          note: p("at_start"),
        },
        { key: "attack", label: p("attack"), value: shown.attack_deg, digits: 0, unit: "°", note: p("attack_note") },
        { key: "lift", label: p("lift"), value: 100 * shown.most_lift, digits: 0, unit: "%", note: p("lift_note") },
        { key: "time", label: p("time"), value: shown.time_s, digits: 1, unit: "s" },
        { key: "top", label: p("top"), value: shown.top_m, digits: 1, unit: "m" },
      ]}
    />
  );
}

/** The chart over the wind. Its 21 searches hang on the speed alone, and wait until the rest of the page is drawn. */
function Winds({ thrown, range }: { thrown: Throw; range: number }) {
  const speed = useDeferredValue(thrown.speed_m_s);
  const best = useMemo(() => bestByWind(speed).map(({ range_m }) => range_m), [speed]);
  const { release_deg, tilt_deg, speed_m_s } = thrown;
  const own = useMemo(
    () => rangeByWind({ wind_m_s: 0, speed_m_s, release_deg, tilt_deg }),
    [speed_m_s, release_deg, tilt_deg],
  );
  return <WindChart winds={winds()} own={own} best={best} wind={thrown.wind_m_s} range={range} />;
}

function DiscusthrowPlay({ start, preview = false, paused = false }: { start: DiscusthrowRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [thrown, setThrown] = useState<Throw>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  const flown = useMemo<Flown>(
    () => ({
      own: flight(thrown),
      still: flight({ ...thrown, wind_m_s: 0 }),
      turned: flight({ ...thrown, wind_m_s: -thrown.wind_m_s }),
    }),
    [thrown],
  );
  const shown = useMemo(() => figures(thrown), [thrown]);
  const best = useMemo(() => bestThrow(thrown.speed_m_s, thrown.wind_m_s), [thrown.speed_m_s, thrown.wind_m_s]);
  const lasts = flown.own.time_s;
  // Null while nothing has run: the disc then stands on its way with its forces, as in a still preview and for a reader
  // who asked for reduced motion.
  const [clock, setClock] = useState<number | null>(() => ((preview ? paused : !startsRunning()) ? null : 0));
  const now = clock === null ? STANDS_AT * lasts : Math.min(clock, lasts);

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const from = was ?? STANDS_AT * lasts;
      return from >= lasts + REST_S * speed ? 0 : from + dt * speed;
    }),
  );

  /** A new throw is seen from the hand on; while nothing runs, it stands on its way. */
  const change = (next: Partial<Throw>) => {
    setThrown({ ...thrown, ...next });
    setClock(running ? 0 : null);
  };

  // A check case's "Set it up": its throw.
  useCheckSetting("discusthrow", (setting) => {
    if (preview) return false;
    change({
      wind_m_s: settingNumber(setting, "wind_m_s", thrown.wind_m_s),
      speed_m_s: settingNumber(setting, "speed_m_s", thrown.speed_m_s),
      release_deg: settingNumber(setting, "release_deg", thrown.release_deg),
      tilt_deg: settingNumber(setting, "tilt_deg", thrown.tilt_deg),
    });
    return true;
  });

  const scene = <ThrowView flown={flown} wind={thrown.wind_m_s} tilt={thrown.tilt_deg} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.discusthrow.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <DiscusthrowChoices thrown={thrown} best={best} onChange={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <Winds thrown={thrown} range={shown.range_m} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DiscusthrowSliders thrown={thrown} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.discusthrow.play.status.${statusKind(thrown, shown)}`, {
              m: formatNumber(shown.range_m, 1, locale),
              still: formatNumber(shown.still_m, 1, locale),
              best: formatNumber(best.range_m, 1, locale),
            })}
          </p>
          <DiscusthrowTiles shown={shown} best={best} />
        </div>
      </div>
    </WidgetCard>
  );
}
