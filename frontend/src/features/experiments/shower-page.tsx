import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shower";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ShowerComputed, ShowerModel, ShowerTrick } from "./shower-sections";
import { RunChart, SceneView, type Run } from "./shower-views";
import {
  COLD_C,
  COMFORT_C,
  delayS,
  figures,
  HANDS,
  HOT_C,
  later,
  mixedAt,
  STEP_S,
  WANTED_C,
  type Hand,
  type Shower,
  type ShowerFigures,
} from "./simulate/shower";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends; the hand's eagerness and the visitor's own tap in per cent. */
const PIPE_M = { lowest: 1, highest: 30 } as const;
const FLOW = { lowest: 4, highest: 20 } as const;
const EAGER = { lowest: 0.5, highest: 40 } as const;
const OWN = { lowest: 0, highest: 100 } as const;
/** The preview starts at fifteen seconds, the pipe filling with hot water, and begins again after ninety. */
const PREVIEW = { from: 300, until: 1800 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));
/** The tap's way from cold to hot, 0 to 100, as the temperature it mixes, and back. */
const mixes = (percent: number) => COLD_C + (percent / 100) * (HOT_C - COLD_C);
const percentOf = (c: number) => (100 * (c - COLD_C)) / (HOT_C - COLD_C);

/** A tap fully cold and a pipe full of cold water. */
const FROM_COLD: Run = { taps: [COLD_C], steps: 0, rest: 0 };

/** The run `dt` seconds on: whole steps, the rest kept for the next frame. */
function advance(shower: Shower, run: Run, dt: number): Run {
  const due = run.rest + dt;
  const steps = Math.floor(due / STEP_S);
  return {
    taps: steps > 0 ? later(shower, run.taps, steps) : run.taps,
    steps: run.steps + steps,
    rest: due - steps * STEP_S,
  };
}

/** The most eager hand that never passes the wish, as the slider can show it: rounded down, never up. */
const patientHand = (f: ShowerFigures) => clamp(Math.floor(f.patient * 1000) / 10, EAGER) / 100;

/**
 * The shower (`experiments.shower`): a tap, a long pipe, and a hand that turns
 * by what it feels while the water comes late, from the browser port
 * (`simulate/shower.ts`, held to the engine by `simulate.test.ts`). The visitor
 * may turn the tap himself. No route: the start comes with the defaults.
 */
export function ShowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shower as ShowerRequest | undefined) ?? null;
  const [chosen, setShower] = useState<Shower | null>(null);
  const shower = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="shower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shower.at.cold")}</p>
          <p>{t("experiments.shower.at.hot")}</p>
          <p>{t("experiments.shower.at.pipe")}</p>
        </>
      }
      whatHappens={<ShowerModel />}
      computed={<ShowerComputed />}
      sweetSpot={<ShowerTrick shower={start} />}
    >
      {defaults.isPending || !shower ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShowerPlay shower={shower} onShower={setShower} />
      )}
    </ExhibitFrame>
  );
}

/** The page's eager hand getting it cold, too hot and too cold, again and again, for the overview. */
export function ShowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const shower = defaults.data?.shower as ShowerRequest | undefined;
  const [run, setRun] = useState<Run | null>(null);
  const begun = (s: Shower): Run => ({ taps: later(s, [COLD_C], PREVIEW.from), steps: PREVIEW.from, rest: 0 });
  useFrameLoop(!paused && shower !== undefined, (dt) => {
    if (!shower) return;
    setRun((r) => {
      const next = advance(shower, r ?? begun(shower), dt);
      return next.steps < PREVIEW.until ? next : begun(shower);
    });
  });
  if (!shower) return <PreviewPending />;
  return <SceneView shower={shower} run={run ?? begun(shower)} />;
}

/** The seconds until the last turn of the visitor's own tap has arrived; naught once all of it has. */
function stillComing(shower: Shower, taps: readonly number[]): number {
  let back = 0;
  while (back < taps.length && taps[taps.length - 1 - back] === shower.own_c) back++;
  // All the taps kept are his: nothing else was ever in the pipe.
  return back === taps.length ? 0 : Math.max(0, delayS(shower) - back * STEP_S);
}

/** Less than this between tap and head is not worth a word: the status writes tenths of a degree. */
const FURTHER_C = 0.1;

type Status =
  "own_way" | "own_there" | "right" | "stop" | "passing" | "waits" | "reckons" | "cold" | "colder" | "hot" | "hotter";

/** The water is off the wish: whether what follows it is still further off, as when it swings back. */
function offKey(head: number, tap: number): Status {
  const further = (tap - head) * Math.sign(head - WANTED_C) >= FURTHER_C;
  if (head < WANTED_C) return further ? "colder" : "cold";
  return further ? "hotter" : "hot";
}

/** What the reader is told: what arrives, and what whoever has the tap makes of it. */
function statusKey(shower: Shower, taps: readonly number[]): Status {
  if (shower.hand === "own") return stillComing(shower, taps) > 0 ? "own_way" : "own_there";
  const near = (c: number) => Math.abs(c - WANTED_C) <= COMFORT_C;
  const delay = delayS(shower);
  const head = mixedAt(taps, delay);
  const tap = taps[taps.length - 1];
  if (near(head) && taps.slice(-Math.ceil(delay / STEP_S)).every(near)) return "right";
  if (shower.hand === "remembers") return near(tap) ? "waits" : "reckons";
  if ((tap >= HOT_C && head < WANTED_C) || (tap <= COLD_C && head > WANTED_C)) return "stop";
  if (near(head)) return "passing";
  return offKey(head, tap);
}

/** Who turns the tap, how eagerly or how far, the pipe and the flow. */
function ShowerSliders({
  shower,
  shown,
  onOwn,
  onChange,
}: {
  shower: Shower;
  shown: ShowerFigures;
  onOwn: (c: number) => void;
  onChange: (next: Partial<Shower>, again: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shower.play.${key}`);
  // The two borders, where this pipe has them on the slider.
  const borders = [100 * shown.patient, (100 * Math.PI) / 2 / shown.delay_s].filter((mark) => mark <= EAGER.highest);
  return (
    <>
      {shower.hand === "own" ? (
        <SliderField
          label={p("own")}
          unit="%"
          value={percentOf(shower.own_c)}
          min={OWN.lowest}
          max={OWN.highest}
          step={1}
          digits={0}
          hint={p("own_hint")}
          onChange={(v) => onOwn(mixes(clamp(v, OWN)))}
        />
      ) : (
        <SliderField
          label={p("eager")}
          unit="%/s"
          value={shower.eager * 100}
          min={EAGER.lowest}
          max={EAGER.highest}
          step={0.1}
          digits={1}
          marks={shower.hand === "reacts" ? borders : undefined}
          hint={p(shower.hand === "reacts" ? "eager_hint" : "eager_hint_remembers")}
          onChange={(v) => onChange({ eager: clamp(v, EAGER) / 100 }, false)}
        />
      )}
      <SliderField
        label={p("pipe")}
        unit="m"
        value={shower.pipe_m}
        min={PIPE_M.lowest}
        max={PIPE_M.highest}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("pipe_hint")}
        onChange={(v) => onChange({ pipe_m: clamp(v, PIPE_M) }, true)}
      />
      <SliderField
        label={p("flow")}
        unit="l/min"
        value={shower.flow_l_min}
        min={FLOW.lowest}
        max={FLOW.highest}
        step={0.5}
        digits={1}
        marks={[6, 10, 18]}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_l_min: clamp(v, FLOW) }, true)}
      />
    </>
  );
}

function ShowerTiles({ shower, shown }: { shower: Shower; shown: ShowerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shower.play.${key}`);
  const tiles: Tile[] = [
    { key: "delay", label: p("delay_tile"), value: shown.delay_s, digits: 1, unit: "s" },
    { key: "litres", label: p("litres_tile"), value: shown.litres, digits: 2, unit: "l" },
  ];
  if (shower.hand !== "own") {
    tiles.push(
      { key: "hottest", label: p("hottest_tile"), value: shown.hottest_c, digits: 1, unit: "°C" },
      {
        key: "settled",
        label: p("settled_tile"),
        value: shown.settled_s,
        digits: 0,
        unit: "s",
        note: shown.settled_s === null ? p("not_settled") : undefined,
      },
    );
  }
  if (shower.hand === "reacts") {
    tiles.push(
      {
        key: "product",
        label: p("product_tile"),
        value: shown.product,
        digits: 2,
        note: p(`regime.${shown.regime}`),
      },
      {
        key: "next",
        label: p("next_tile"),
        value: shown.next_swing === null ? null : 100 * shown.next_swing,
        digits: 0,
        unit: "%",
        note: shown.next_swing === null ? p("no_swing") : undefined,
      },
    );
  }
  return <Figures tiles={tiles} />;
}

function ShowerPlay({ shower, onShower }: { shower: Shower; onShower: (next: Shower) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [run, setRun] = useState<Run>(FROM_COLD);
  const shown = useMemo(() => figures(shower), [shower]);
  const patient = patientHand(shown);

  useFrameLoop(running, (dt) => setRun((r) => advance(shower, r, dt)));

  /** Another hand, pipe or flow begins with cold water; a hand grown more eager or less goes on. */
  const change = (next: Partial<Shower>, again: boolean) => {
    if (again) setRun(FROM_COLD);
    onShower({ ...shower, ...next });
  };
  const handOver = (hand: Hand) => {
    change({ hand, own_c: COLD_C }, true);
    setRunning(true);
  };

  // A check case's "Set it up": its hand and pipe, from cold.
  useCheckSetting("shower", (setting) => {
    const n = (key: "pipe_m" | "flow_l_min" | "eager" | "own_c") => settingNumber(setting, key, shower[key]);
    setRun(FROM_COLD);
    onShower({
      pipe_m: n("pipe_m"),
      flow_l_min: n("flow_l_min"),
      hand: HANDS.find((hand) => hand === setting.hand) ?? shower.hand,
      eager: n("eager"),
      own_c: n("own_c"),
    });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.shower.play.${key}`, o);
  const status = p(`status.${statusKey(shower, run.taps)}`, {
    head: formatNumber(mixedAt(run.taps, delayS(shower)), 1, locale),
    tap: formatNumber(run.taps[run.taps.length - 1], 1, locale),
    s: formatNumber(Math.ceil(stillComing(shower, run.taps)), 0, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.steps > 0} />
          <RestartButton onClick={() => setRun(FROM_COLD)} />
          <Button
            variant="secondary"
            size="sm"
            disabled={shower.hand === "reacts" && shower.eager === patient}
            onClick={() => {
              change({ hand: "reacts", eager: patient }, true);
              setRunning(true);
            }}
          >
            {p("patient")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("hand")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={shower.hand}
            onChange={(v: string) => handOver(v as Hand)}
            options={HANDS.map((hand) => ({ value: hand, label: p(`hands.${hand}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView shower={shower} run={run} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RunChart shower={shower} run={run} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shower.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShowerSliders shower={shower} shown={shown} onOwn={(own_c) => change({ own_c }, false)} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ShowerTiles shower={shower} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
