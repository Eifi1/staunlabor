import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BayestestRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BayestestComputed, BayestestModel, BayestestTrick } from "./bayestest-sections";
import { CrowdKey, CrowdView, CurveView, sorted } from "./bayestest-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bayestest";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  crowd,
  figures,
  KINDS,
  MAIL,
  PEOPLE,
  SENSITIVITY_PCT,
  SICK,
  SPECIFICITY_PCT,
  type BayestestFigures,
  type Kind,
  type Setup,
} from "./simulate/bayestest";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.bayestest.status",
  widest: {
    running: { n: "000", alarms: "00" },
  },
};

/** People tested a second, and how long the preview shows them all before it begins anew. */
const RATE = 125;
const PREVIEW_REST_S = 4;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** A share, %, with one decimal; with four where one would round it up to a certainty it is not. */
const digitsOf = (share: number) => (share > 0.9995 && share < 1 ? 4 : 1);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, asked: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "kind">) => settingNumber(asked, key, current[key]);
  return {
    kind: asked.kind === "mail" ? "mail" : "illness",
    sick: n("sick"),
    sensitivity_pct: n("sensitivity_pct"),
    specificity_pct: n("specificity_pct"),
    tests: n("tests"),
  };
}

/**
 * Positive, and mostly healthy still (`experiments.bayestest`): a thousand people tested, a ring for every alarm, and how
 * many of the rings are round an ill one; the same sum for a spam filter. All of it from the browser port
 * (`simulate/bayestest.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BayestestPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bayestest as BayestestRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="bayestest"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bayestest.at.thousand")}</p>
          <p>{t("experiments.bayestest.at.rings")}</p>
          <p>{t("experiments.bayestest.at.no_advice")}</p>
        </>
      }
      whatHappens={<BayestestModel />}
      computed={<BayestestComputed />}
      sweetSpot={<BayestestTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TestCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** What the reader is told: while the testing goes on the rings so far, then what an alarm is worth. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: BayestestFigures,
  people: readonly number[],
  tested: number,
  locale: string,
) {
  const n = (v: number) => formatNumber(v, 0, locale);
  const { right, wrong } = sorted(people, setup.tests, tested);
  const alarms = n(right + wrong);
  if (tested < PEOPLE) return t("experiments.bayestest.status.running", { n: n(tested), alarms, right: n(right) });
  const counts =
    right + wrong === 0
      ? t("experiments.bayestest.status.few")
      : t(`experiments.bayestest.words.${setup.kind}.count_${setup.tests}`, { alarms, right: n(right) });
  const p = shown.alarm_right;
  const verdict = p === 1 ? "always" : Math.abs(p - 0.5) < 0.0005 ? "half" : p < 0.5 ? "wrong" : "right";
  const worth = t(`experiments.bayestest.status.${verdict}`, { p: formatNumber(100 * p, digitsOf(p), locale) });
  return `${counts} ${worth}`;
}

/** What is sorted, and how many tests must agree. */
function Choices({ setup, start, onChange }: { setup: Setup; start: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bayestest.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={setup.kind}
        onChange={(kind: Kind) => onChange(kind === "mail" ? MAIL : start)}
        options={KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
      />
      {setup.kind === "illness" && (
        <ToggleGroup
          label={p("tests")}
          labelPlacement="above"
          size="sm"
          value={String(setup.tests)}
          onChange={(tests: string) => onChange({ ...setup, tests: Number(tests) })}
          options={["1", "2"].map((value) => ({ value, label: p(`tests_${value}`) }))}
        />
      )}
    </div>
  );
}

/** The sliders: how frequent, how much is found, how much is let pass. */
function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.bayestest.words.${setup.kind}.${key}`);
  return (
    <>
      <SliderField
        label={w("sick")}
        unit=""
        value={setup.sick}
        min={SICK[0]}
        max={SICK[1]}
        step={1}
        digits={1}
        log
        marks={[10, 100]}
        onChange={(v) => onChange({ ...setup, sick: clamp(v, SICK) })}
      />
      <SliderField
        label={w("sensitivity")}
        unit="%"
        value={setup.sensitivity_pct}
        min={SENSITIVITY_PCT[0]}
        max={SENSITIVITY_PCT[1]}
        step={0.1}
        digits={1}
        hint={w("sensitivity_hint")}
        onChange={(v) => onChange({ ...setup, sensitivity_pct: clamp(v, SENSITIVITY_PCT) })}
      />
      <SliderField
        label={w("specificity")}
        unit="%"
        value={setup.specificity_pct}
        min={SPECIFICITY_PCT[0]}
        max={SPECIFICITY_PCT[1]}
        step={0.1}
        digits={1}
        hint={w("specificity_hint")}
        onChange={(v) => onChange({ ...setup, specificity_pct: clamp(v, SPECIFICITY_PCT) })}
      />
    </>
  );
}

/** The figures: the alarm's worth beside the test's, then the mistakes and the factor. */
function Tiles({ kind, shown }: { kind: Kind; shown: BayestestFigures }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.bayestest.figures.${key}`);
  const w = (key: string) => t(`experiments.bayestest.words.${kind}.${key}`);
  const share = (key: string, label: string, value: number) => ({
    key,
    label,
    value: 100 * value,
    digits: digitsOf(value),
    unit: "%",
  });
  return (
    <Figures
      tiles={[
        share("alarm_right", w("alarm_right"), shown.alarm_right),
        share("all_right", f("all_right"), shown.all_right),
        share("quiet_right", w("quiet_right"), shown.quiet_right),
        { key: "false_alarms", label: f("false_alarms"), value: shown.false_alarms, digits: 2 },
        { key: "missed", label: w("missed"), value: shown.missed, digits: 2 },
        {
          key: "factor",
          label: f("factor"),
          value: shown.factor,
          digits: 1,
          note: shown.factor === null ? f("no_factor") : undefined,
        },
      ]}
    />
  );
}

/** The thousand tested one after another, the sliders, and the worth of an alarm by how frequent the illness is. */
function TestCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  // A reader who asked for reduced motion finds them all tested.
  const [clock, setClock] = useState<number>(() => (startsRunning() ? 0 : PEOPLE));
  const tested = Math.floor(clock);
  const shown = useMemo(() => figures(setup), [setup]);
  const people = useMemo(() => crowd(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = Math.min(PEOPLE, clock + dt * RATE);
    setClock(next);
    if (next >= PEOPLE) setRunning(false);
  });

  /** Another setting: all of them tested at once, so the slider is answered while it moves. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(PEOPLE);
    setSetup(next);
  };

  useCheckSetting("bayestest", (asked) => {
    change(setupFrom(setup, asked));
    return true;
  });

  const p = (key: string) => t(`experiments.bayestest.play.${key}`);
  const done = tested >= PEOPLE;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={tested > 0} disabled={done} />
          <RestartButton
            onClick={() => {
              setClock(0);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} start={start} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <CrowdView kind={setup.kind} people={people} tests={setup.tests} tested={tested} />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <CrowdKey kind={setup.kind} tests={setup.tests} />
              <span className="block">{t("experiments.bayestest.crowd_caption")}</span>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <CurveView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.bayestest.curve_caption_${setup.tests}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onChange={change} />
          <StatusLine room={ROOM}>{statusOf(t, setup, shown, people, tested, locale)}</StatusLine>
          <Tiles kind={setup.kind} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The thousand tested over and over, for the overview. */
export function BayestestPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bayestest as BayestestRequest | undefined;
  return start ? <BayestestPreviewPlay setup={start} paused={paused} /> : <PreviewPending />;
}

function BayestestPreviewPlay({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(0);
  const people = useMemo(() => crowd(setup), [setup]);
  useFrameLoop(running, (dt) => {
    const next = clock + dt * RATE;
    setClock(next >= PEOPLE + PREVIEW_REST_S * RATE ? 0 : next);
  });
  return (
    <CrowdView kind={setup.kind} people={people} tests={setup.tests} tested={Math.min(PEOPLE, Math.floor(clock))} />
  );
}
