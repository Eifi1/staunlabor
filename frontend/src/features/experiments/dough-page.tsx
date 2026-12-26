import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { DoughRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dough";
import { DoughComputed, DoughModel, DoughTrick } from "./dough-sections";
import { DoughView, RiseView } from "./dough-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HOURS,
  STIFFENING,
  THINNER_PCT,
  YEAST_G,
  limit,
  state,
  type Dough,
  type DoughLimit,
  type DoughState,
} from "./simulate/dough";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons: how strongly the dough stiffens, not at all and as measured on two wheats. */
const DOUGHS = [
  ["none", 0],
  ["vivant", 1.6],
  ["hereward", 1.8],
] as const;
/** How many hours pass in a second, on the page and in the preview, and where the preview ends and how long it rests there. */
const PACE = { page: 0.25, preview: 0.5 } as const;
const PREVIEW = { until_h: 2.6, rest_s: 1.5 } as const;
/** Up to so much lost gas the status says that a wall is tearing just now, L: most of a second of the run. */
const JUST_TORN_L = 0.15;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.dough.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Bread dough rises (`experiments.dough`): yeast makes the gas and the stretched walls hold it, from the browser port
 * (`simulate/dough.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DoughPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dough as DoughRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dough"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dough.at.dough")}</p>
          <p>{t("experiments.dough.at.you")}</p>
        </>
      }
      whatHappens={<DoughModel />}
      computed={<DoughComputed />}
      sweetSpot={<DoughTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DoughPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's dough rising until its first wall has torn, again and again, for the overview. */
export function DoughPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dough as DoughRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Dough } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = PREVIEW.until_h / PACE.preview + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % round));
  const hours = Math.min(PREVIEW.until_h, clock * PACE.preview);
  return <DoughView now={state(start, hours)} hours={hours} />;
}

/** What the dough is doing, in one sentence. */
function StatusLine({ ends, now }: { ends: DoughLimit; now: DoughState }) {
  const { p, n } = useWords();
  const justTorn = now.phase === "leaking" && now.lost_l < JUST_TORN_L;
  const values = {
    from: n(60 * ends.from_h, 0),
    rise: n(now.rise, 1),
    thin: n(now.thin_um, 0),
    lost: n(now.lost_l, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${justTorn ? "torn" : now.phase}`, values)}
    </p>
  );
}

function Controls({ dough, onChange }: { dough: Dough; onChange: (change: Partial<Dough>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("stiffening")}
        unit=""
        value={dough.stiffening}
        min={STIFFENING[0]}
        max={STIFFENING[1]}
        step={0.1}
        digits={1}
        hint={p("stiffening_hint")}
        onChange={(v) => onChange({ stiffening: clamp(v, STIFFENING) })}
      />
      <SliderField
        label={p("thinner")}
        unit="%"
        value={dough.thinner_pct}
        min={THINNER_PCT[0]}
        max={THINNER_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("thinner_hint")}
        onChange={(v) => onChange({ thinner_pct: clamp(v, THINNER_PCT) })}
      />
      <SliderField
        label={p("yeast")}
        unit="g"
        value={dough.yeast_g}
        min={YEAST_G[0]}
        max={YEAST_G[1]}
        step={0.5}
        digits={1}
        hint={p("yeast_hint")}
        onChange={(v) => onChange({ yeast_g: clamp(v, YEAST_G) })}
      />
    </>
  );
}

function Tiles({ ends, now }: { ends: DoughLimit; now: DoughState }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "size", label: p("size_tile"), value: now.rise, digits: 1, note: p("size_note") },
        { key: "share", label: p("share_tile"), value: 100 * now.gas_share, digits: 0, unit: "%" },
        {
          key: "made",
          label: p("made_tile"),
          value: now.made_l,
          digits: 2,
          unit: "L",
          note: p("made_note", { dissolved: n(now.dissolved_l, 2) }),
        },
        { key: "lost", label: p("lost_tile"), value: now.lost_l, digits: 2, unit: "L" },
        {
          key: "end",
          label: p("end_tile"),
          value: ends.rise,
          digits: 1,
          note: p("end_note", { hours: n(ends.hours, 1) }),
        },
        { key: "sugar", label: p("sugar_tile"), value: now.sugar_g, digits: 1, unit: "g", note: p("sugar_note") },
      ]}
    />
  );
}

/** A check case's dough. */
function doughFrom(was: Dough, setting: CheckSetting): Dough {
  return {
    stiffening: clamp(settingNumber(setting, "stiffening", was.stiffening), STIFFENING),
    thinner_pct: clamp(settingNumber(setting, "thinner_pct", was.thinner_pct), THINNER_PCT),
    yeast_g: clamp(settingNumber(setting, "yeast_g", was.yeast_g), YEAST_G),
  };
}

function DoughPlay({ start }: { start: Dough }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [dough, setDough] = useState<Dough>(start);
  /** Since kneading, h. */
  const [hours, setHours] = useState(0);
  const ends = useMemo(() => limit(dough), [dough]);
  const now = useMemo(() => state(dough, hours), [dough, hours]);

  useFrameLoop(running, (dt) => {
    const next = Math.min(HOURS[1], hours + dt * PACE.page);
    setHours(next);
    if (next >= HOURS[1]) setRunning(false);
  });

  /** Run and Pause; a run that has come to its end begins anew. */
  const go = (on: boolean) => {
    if (on && hours >= HOURS[1]) setHours(0);
    setRunning(on);
  };
  /** The hours by hand: the run stops, or its next frame would take the reader's value away. */
  const goTo = (h: number) => {
    setRunning(false);
    setHours(clamp(h, HOURS));
  };
  /** One of the three doughs, freshly kneaded, and it rises. */
  const knead = (stiffening: number) => {
    setDough((was) => ({ ...was, stiffening }));
    setHours(0);
    setRunning(true);
  };

  useCheckSetting("dough", (setting) => {
    setDough((was) => doughFrom(was, setting));
    goTo(settingNumber(setting, "hours", 0));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={hours > 0 && hours < HOURS[1]} onRunningChange={go} />
          <RestartButton onClick={() => setHours(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {DOUGHS.map(([key, stiffening]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => knead(stiffening)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <DoughView now={now} hours={hours} />
            <figcaption className="text-center text-caption text-muted">{p("caption_dough")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <RiseView ends={ends} now={now} hours={hours} />
            <figcaption className="text-center text-caption text-muted">{p("caption_rise")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine ends={ends} now={now} />
          {/* The run stops as soon as the reader is in the field, or the next frame would overwrite what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("hours")}
              unit="h"
              value={hours}
              min={HOURS[0]}
              max={HOURS[1]}
              step={0.05}
              digits={2}
              onChange={goTo}
            />
          </div>
          <Controls dough={dough} onChange={(change) => setDough((was) => ({ ...was, ...change }))} />
          <Tiles ends={ends} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
