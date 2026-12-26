import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { SauerkrautRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sauerkraut";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SauerkrautComputed, SauerkrautModel, SauerkrautTrick } from "./sauerkraut-sections";
import { CrockView, SourView, STILL_A_DAY } from "./sauerkraut-views";
import {
  DAYS,
  SALT_PCT,
  START_LOG,
  TEMP_C,
  course,
  stop,
  type Crock,
  type SauerkrautMoment,
  type SauerkrautStop,
} from "./simulate/sauerkraut";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The two buttons: with lactic bacteria, and salt alone. */
const FILLINGS = [
  ["with", true],
  ["salt_only", false],
] as const;
/** How many days pass in a second, on the page and in the preview, and where the preview ends and how long it rests there. */
const PACE = { page: 1, preview: 1.5 } as const;
const PREVIEW = { until: 9, rest_s: 1.5 } as const;
/** Up to so much acid, g/L, the status says there is hardly any; under so many doublings a day it says that the others hardly grow. */
const FRESH_G_L = 0.1;
const HARDLY_A_DAY = 0.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The half hour nearest to a day. */
const at = (moments: SauerkrautMoment[], day: number) => moments[Math.min(moments.length - 1, Math.round(48 * day))];

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.sauerkraut.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Sauerkraut (`experiments.sauerkraut`): lactic bacteria turn sugar into acid, and the acid stops the others first, from the browser
 * port (`simulate/sauerkraut.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SauerkrautPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sauerkraut as SauerkrautRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sauerkraut"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sauerkraut.at.crock")}</p>
          <p>{t("experiments.sauerkraut.at.you")}</p>
        </>
      }
      whatHappens={<SauerkrautModel />}
      computed={<SauerkrautComputed />}
      sweetSpot={<SauerkrautTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SauerkrautPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's crock turning sour, again and again, for the overview. */
export function SauerkrautPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sauerkraut as SauerkrautRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Crock } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const moments = useMemo(() => course(start), [start]);
  const round = PREVIEW.until / PACE.preview + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % round));
  return <CrockView now={at(moments, Math.min(PREVIEW.until, clock * PACE.preview))} fresh={moments[0]} />;
}

/** Which of the status line's sentences holds. */
function statusOf(now: SauerkrautMoment, lactic: boolean): string {
  if (!lactic) return "salt";
  if (now.others_a_day === 0) {
    if (now.early_a_day >= STILL_A_DAY) return "stopped";
    return now.late_a_day >= STILL_A_DAY ? "late" : "end";
  }
  if (now.acid_g_l < FRESH_G_L) return "fresh";
  return now.others_a_day < HARDLY_A_DAY ? "hardly" : "souring";
}

/** What goes on in the crock, in a sentence or two. */
function StatusLine({ now, ends, lactic }: { now: SauerkrautMoment; ends: SauerkrautStop | null; lactic: boolean }) {
  const { p, n } = useWords();
  const values = {
    ph: n(now.ph, 1),
    hours: now.others_a_day > 0 ? n(24 / now.others_a_day, 1) : "",
    day: ends ? n(ends.day, 1) : "",
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${statusOf(now, lactic)}`, values)}
    </p>
  );
}

function Controls({ crock, onChange }: { crock: Crock; onChange: (change: Partial<Crock>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("temp")}
        unit="°C"
        value={crock.temp_c}
        min={TEMP_C[0]}
        max={TEMP_C[1]}
        step={1}
        digits={0}
        hint={p("temp_hint")}
        onChange={(v) => onChange({ temp_c: clamp(v, TEMP_C) })}
      />
      <SliderField
        label={p("salt")}
        unit="%"
        value={crock.salt_pct}
        min={SALT_PCT[0]}
        max={SALT_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("salt_hint")}
        onChange={(v) => onChange({ salt_pct: clamp(v, SALT_PCT) })}
      />
      <SliderField
        label={p("start")}
        unit=""
        value={crock.start_log}
        min={START_LOG[0]}
        max={START_LOG[1]}
        step={0.1}
        digits={1}
        disabled={!crock.lactic}
        hint={p("start_hint")}
        onChange={(v) => onChange({ start_log: clamp(v, START_LOG) })}
      />
    </>
  );
}

function Tiles({ now, ends }: { now: SauerkrautMoment; ends: SauerkrautStop | null }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "acid", label: p("acid_tile"), value: now.acid_g_l, digits: 1, unit: "g/L" },
        {
          key: "early",
          label: p("early_tile"),
          value: now.early_ml / 1e6,
          digits: 1,
          note: p("count_note"),
        },
        { key: "late", label: p("late_tile"), value: now.late_ml / 1e6, digits: 1, note: p("count_note") },
        { key: "doubled", label: p("doubled_tile"), value: now.others_doubled, digits: 1, note: p("doubled_note") },
        {
          key: "stop",
          label: p("stop_tile"),
          value: ends ? 24 * ends.day : null,
          digits: 0,
          unit: "h",
          note: ends ? p("stop_note", { times: n(ends.doubled, 1) }) : p("stop_never"),
        },
      ]}
    />
  );
}

/** A check case's crock. */
function crockFrom(was: Crock, setting: CheckSetting): Crock {
  return {
    temp_c: clamp(settingNumber(setting, "temp_c", was.temp_c), TEMP_C),
    salt_pct: clamp(settingNumber(setting, "salt_pct", was.salt_pct), SALT_PCT),
    start_log: clamp(settingNumber(setting, "start_log", was.start_log), START_LOG),
    lactic: settingNumber(setting, "lactic", 1) > 0,
  };
}

function SauerkrautPlay({ start }: { start: Crock }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [crock, setCrock] = useState<Crock>(start);
  /** Since the cabbage was cut and salted. */
  const [day, setDay] = useState(0);
  const moments = useMemo(() => course(crock), [crock]);
  const ends = useMemo(() => stop(crock), [crock]);
  const now = at(moments, day);

  useFrameLoop(running, (dt) => {
    const next = Math.min(DAYS[1], day + dt * PACE.page);
    setDay(next);
    if (next >= DAYS[1]) setRunning(false);
  });

  /** Run and Pause; a run that has come to its end begins anew. */
  const go = (on: boolean) => {
    if (on && day >= DAYS[1]) setDay(0);
    setRunning(on);
  };
  /** The day by hand: the run stops, or its next frame would take the reader's value away. */
  const goTo = (d: number) => {
    setRunning(false);
    setDay(clamp(d, DAYS));
  };
  /** A fresh crock, with lactic bacteria or without, and the days run. */
  const fill = (lactic: boolean) => {
    setCrock((was) => ({ ...was, lactic }));
    setDay(0);
    setRunning(true);
  };

  useCheckSetting("sauerkraut", (setting) => {
    setCrock((was) => crockFrom(was, setting));
    goTo(settingNumber(setting, "day", 0));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={day > 0 && day < DAYS[1]} onRunningChange={go} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {FILLINGS.map(([key, lactic]) => (
            <Button
              key={key}
              variant="secondary"
              size="sm"
              aria-pressed={crock.lactic === lactic}
              onClick={() => fill(lactic)}
            >
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CrockView now={now} fresh={moments[0]} />
            <figcaption className="text-center text-caption text-muted">{p("caption_crock")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <SourView moments={moments} now={now} ends={ends} />
            <figcaption className="text-center text-caption text-muted">
              {p(ends ? "caption_sour" : "caption_salt")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine now={now} ends={ends} lactic={crock.lactic} />
          {/* Whoever is in the day's field stops the run, or the next frame would write over what he types. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("day")}
              unit={p("day_unit")}
              value={day}
              min={DAYS[0]}
              max={DAYS[1]}
              step={0.25}
              digits={2}
              onChange={goTo}
            />
          </div>
          <Controls crock={crock} onChange={(change) => setCrock((was) => ({ ...was, ...change }))} />
          <Tiles now={now} ends={ends} />
        </div>
      </div>
    </WidgetCard>
  );
}
