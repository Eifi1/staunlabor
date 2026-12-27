import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MarsdayRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/marsday";
import { ExhibitFrame } from "./exhibit-frame";
import { MarsdayComputed, MarsdayModel, MarsdayTrick } from "./marsday-sections";
import { BandView, ClocksView, clockText } from "./marsday-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CURIOSITY,
  figures,
  FIRST_SOL,
  landerClock,
  LAST_SOL,
  LAST_UNIX,
  LEAPS,
  LONGEST_H,
  PERSEVERANCE,
  PRIME,
  type Lander,
  type MarsdayFigures,
  type Setup,
} from "./simulate/marsday";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, beside the sols': the shift's hour and length on the rover's clock, the office's zone. */
const SHIFT = { lowest: 0, highest: 24 } as const;
const LENGTH = { lowest: 1, highest: LONGEST_H } as const;
const ZONE = { lowest: -12, highest: 14 } as const;
/** Sols that go by in a second, and half a turn of the shift round the clock, in sols. */
const PACE = 2;
const HALF_TURN = 18;
/** Closer than this, in hours, the two clocks count as alike; less night than this is none (it would read 0.0). */
const ALIKE_H = 0.5;
const NO_NIGHT_H = 0.05;
/** How often the time on Mars now is read anew, in ms: the page shows minutes. */
const READ_EVERY_MS = 5000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The visitor's clock as Unix time, kept to the years the engine answers for. */
const readNow = () => clamp(Date.now() / 1000, LEAPS[0][0], LAST_UNIX);

/** The sol, the shift and the office a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    sol: settingNumber(setting, "sol", now.sol),
    shift_h: settingNumber(setting, "shift_h", now.shift_h),
    length_h: settingNumber(setting, "length_h", now.length_h),
    zone_h: settingNumber(setting, "zone_h", now.zone_h),
  };
}

/**
 * A day 40 minutes longer (`experiments.marsday`): the shift of Curiosity's team on the rover's clock and on the office's, sol by sol, and
 * what time it is on Mars now, from the browser port (`simulate/marsday.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults. The visitor's own clock is read, never sent or kept.
 */
export function MarsdayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.marsday as MarsdayRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="marsday"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.marsday.at.team")}</p>
          <p>{t("experiments.marsday.at.here")}</p>
        </>
      }
      whatHappens={<MarsdayModel />}
      computed={<MarsdayComputed />}
      sweetSpot={<MarsdayTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MarsdayPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two clocks, the sols going by, for the overview. */
export function MarsdayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.marsday as MarsdayRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [reached, setReached] = useState<number>(start.sol);
  useFrameLoop(running, (dt) => setReached((was) => (was + dt * PACE > LAST_SOL ? FIRST_SOL : was + dt * PACE)));
  const setup = { ...start, sol: Math.floor(reached) };
  return <ClocksView setup={setup} shown={figures(setup)} />;
}

/** What the reader is told: the day, the shift in the office, whether the clocks agree, and how much of it is night. */
function Status({ setup, shown }: { setup: Setup; shown: MarsdayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.marsday.play.status.${key}`, values);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const night = shown.night_h < NO_NIGHT_H ? "day" : "night";
  return (
    <StatusLine>
      {s("shift", {
        sol: String(setup.sol),
        date: date.format(shown.day * 86_400_000),
        start: clockText(shown.start_h),
        end: clockText(shown.end_h),
      })}
      {Math.abs(shown.gap_h) < ALIKE_H && ` ${s("alike")}`}{" "}
      {s(night, { hours: formatNumber(shown.night_h, 1, locale) })}
    </StatusLine>
  );
}

/** What the clocks on Mars show now, or at the moment a check case asks for. */
function NowOnMars({ fixed, onNow }: { fixed: number | null; onNow: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [now, setNow] = useState(readNow);
  useEffect(() => {
    const id = window.setInterval(() => setNow(readNow()), READ_EVERY_MS);
    return () => window.clearInterval(id);
  }, []);
  const n = (key: string, values?: Record<string, string>) => t(`experiments.marsday.now.${key}`, values);
  const moment = fixed ?? now;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const rover = (lander: Lander) => {
    const shows = landerClock(moment, lander);
    if (shows.sol < 0) return n("not_yet");
    return n("sol_time", { sol: formatNumber(shows.sol, 0, locale), time: clockText(shows.hour) });
  };
  const rows = [
    { key: "curiosity", time: rover(CURIOSITY) },
    { key: "perseverance", time: rover(PERSEVERANCE) },
    { key: "prime", time: clockText(landerClock(moment, PRIME).hour) },
  ];
  return (
    <section className="space-y-2 rounded-lg border border-subtle p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          {fixed === null ? n("title") : n("then", { date: date.format(fixed * 1000) })}
        </h3>
        {fixed !== null && (
          <Button variant="secondary" size="sm" onClick={onNow}>
            {n("back")}
          </Button>
        )}
      </div>
      <dl className="space-y-1">
        {rows.map(({ key, time }) => (
          <div key={key} className="flex flex-wrap justify-between gap-x-4">
            <dt className="text-muted">{n(key)}</dt>
            <dd className="font-medium tabular-nums">{time}</dd>
          </div>
        ))}
      </dl>
      <p className="text-caption text-muted">{n("note")}</p>
    </section>
  );
}

function ShiftSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.marsday.play.${key}`);
  return (
    <>
      <SliderField
        label={p("shift")}
        unit="h"
        value={setup.shift_h}
        min={SHIFT.lowest}
        max={SHIFT.highest}
        step={0.5}
        digits={1}
        marks={[16]}
        hint={p("shift_hint")}
        onChange={(v) => onChange({ shift_h: clamp(v, SHIFT.lowest, SHIFT.highest) })}
      />
      <SliderField
        label={p("length")}
        unit="h"
        value={setup.length_h}
        min={LENGTH.lowest}
        max={LENGTH.highest}
        step={0.5}
        digits={1}
        marks={[8]}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_h: clamp(v, LENGTH.lowest, LENGTH.highest) })}
      />
      <SliderField
        label={p("zone")}
        unit="h"
        value={setup.zone_h}
        min={ZONE.lowest}
        max={ZONE.highest}
        step={0.5}
        digits={1}
        marks={[-7, 2]}
        hint={p("zone_hint")}
        onChange={(v) => onChange({ zone_h: clamp(v, ZONE.lowest, ZONE.highest) })}
      />
    </>
  );
}

function ShiftTiles({ shown }: { shown: MarsdayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.marsday.play.${key}`, values);
  const sols = formatNumber(shown.turn_sols, 1, locale);
  return (
    <Figures
      tiles={[
        { key: "drift", label: p("drift"), value: shown.drift_min, digits: 1, unit: "min" },
        { key: "moved", label: p("moved"), value: shown.moved_h, digits: 1, unit: "h" },
        { key: "days", label: p("days"), value: shown.days, digits: 1, unit: "d" },
        { key: "turn", label: p("turn"), value: shown.turn_days, digits: 1, unit: "d", note: p("turn_note", { sols }) },
        { key: "real", label: p("real"), value: shown.length_h, digits: 2, unit: "h" },
        { key: "hour", label: p("hour"), value: shown.hour_min, digits: 1, unit: "min" },
        { key: "body", label: p("body"), value: shown.body_min, digits: 0, unit: "min" },
      ]}
    />
  );
}

function MarsdayPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.marsday.play.${key}`);
  // At rest at first: the start is the sol on which both clocks agree.
  const { running, setRunning } = useRunning({ initially: false });
  const [chosen, setChosen] = useState<Setup>(start);
  const [reached, setReached] = useState<number>(start.sol);
  const [fixed, setFixed] = useState<number | null>(null);
  const setup = useMemo(() => ({ ...chosen, sol: Math.floor(reached) }), [chosen, reached]);
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (some: Partial<Setup>) => setChosen((was) => ({ ...was, ...some }));
  const atEnd = reached >= LAST_SOL;

  useFrameLoop(running && !atEnd, (dt) => setReached((was) => Math.min(LAST_SOL, was + dt * PACE)));

  // A check case's "Set it up": its sol, shift and office, and the moment its clocks are read at.
  useCheckSetting("marsday", (setting) => {
    setRunning(false);
    const next = setupFrom(setup, setting);
    setChosen(next);
    setReached(next.sol);
    setFixed("unix_s" in setting ? settingNumber(setting, "unix_s", readNow()) : null);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !atEnd}
            onRunningChange={setRunning}
            started={reached !== start.sol}
            disabled={atEnd}
          />
          <RestartButton onClick={() => setReached(start.sol)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.sol + HALF_TURN > LAST_SOL}
            onClick={() => {
              setRunning(false);
              setReached(setup.sol + HALF_TURN);
            }}
          >
            {p("half_turn")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <ClocksView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <BandView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.marsday.band.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          {/* The sol moves with the frames: it stands as soon as the reader is in its field, or his number would be lost. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("sol")}
              unit=""
              value={setup.sol}
              min={FIRST_SOL}
              max={LAST_SOL}
              step={1}
              digits={0}
              marks={[26, 44, 62]}
              hint={p("sol_hint")}
              onChange={(v) => setReached(Math.round(clamp(v, FIRST_SOL, LAST_SOL)))}
            />
          </div>
          <ShiftSliders setup={setup} onChange={change} />
          <NowOnMars fixed={fixed} onNow={() => setFixed(null)} />
          <ShiftTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
