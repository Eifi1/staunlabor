import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BadrandomRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BadrandomComputed, BadrandomModel, BadrandomTrick } from "./badrandom-sections";
import { CloudView } from "./badrandom-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/badrandom";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  edgeYaw,
  figures,
  MOST_SEED,
  offDeg,
  POINTS,
  TILT_DEG,
  YAW_DEG,
  type Figures as CloudFigures,
  type MachineName,
  type Setup,
} from "./simulate/badrandom";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the cube turns by itself, degrees a second. */
const TURNING = 12;
/** The preview swings so far to either side of the turn that shows the planes, once in so many seconds. */
const SWING = { degrees: 50, seconds: 12 } as const;

const NAMES: readonly MachineName[] = ["randu", "minstd", "tiny"];
const within = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** Whether stripes can be made out: across the cube's depth a plane smears by less than half the way to the next. The half is the
 *  page's own measure. */
const striped = (gap: number, off: number) => Math.tan((off * Math.PI) / 180) < gap / 2;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.badrandom.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Chance with stripes (`experiments.badrandom`): numbers a computer only reckons, three in a row a point in a cube that can be
 * turned until RANDU's fifteen planes show, from the browser port (`simulate/badrandom.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is held: a button turns the cube to the answer.
 */
export function BadrandomPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.badrandom as BadrandomRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="badrandom"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.badrandom.at.cube")}</p>
          <p>{t("experiments.badrandom.at.turn")}</p>
        </>
      }
      whatHappens={<BadrandomModel />}
      computed={<BadrandomComputed />}
      sweetSpot={<BadrandomTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BadrandomPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cube swinging to and fro about the turn that shows the planes, for the overview. */
export function BadrandomPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.badrandom as BadrandomRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const edge = edgeYaw(start.machine, start.yaw_deg, start.tilt_deg);
  // The cube of the sine lingers where the planes are seen from their edge.
  const yaw_deg = edge + SWING.degrees * Math.sin((2 * Math.PI * clock) / SWING.seconds) ** 3;
  return <CloudView setup={{ ...start, yaw_deg }} />;
}

/** What the points drawn show, and the machine behind them. */
function BadrandomTiles({ shown }: { shown: CloudFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "planes", label: p("planes_tile"), value: shown.planes_used, digits: 0, unit: "" },
        { key: "gap", label: p("gap_tile"), value: 100 * shown.gap, digits: 2, unit: "%" },
        { key: "most", label: p("most_tile"), value: shown.most_planes, digits: 0, unit: "" },
        { key: "sixes", label: p("sixes_tile"), value: 100 * shown.sixes, digits: 1, unit: "%" },
        { key: "different", label: p("different_tile"), value: shown.different, digits: 0, unit: "" },
        { key: "period", label: p("period_tile"), value: shown.period, digits: 0, unit: "" },
      ]}
    />
  );
}

/** The line beside the drawing: whether the planes are seen from their edge, and if not, how far off the look is. */
function useStatus(setup: Setup, shown: CloudFigures): string {
  const { p, n } = useWords();
  const { machine, yaw_deg, tilt_deg } = setup;
  if (machine === "minstd") return p("status.fine", { planes: n(shown.planes, 0), gap: n(100 * shown.gap, 2) });
  const off = offDeg(machine, yaw_deg, tilt_deg);
  if (striped(shown.gap, off)) {
    return p("status.striped", { points: n(shown.different, 0), planes: n(shown.planes_used, 0) });
  }
  const best = offDeg(machine, edgeYaw(machine, yaw_deg, tilt_deg), tilt_deg);
  return p(striped(shown.gap, best) ? "status.off" : "status.steep", { off: n(off, 0) });
}

function BadrandomSliders({ setup, change }: { setup: Setup; change: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("yaw")}
        unit="°"
        value={setup.yaw_deg}
        min={YAW_DEG[0]}
        max={YAW_DEG[1]}
        step={0.5}
        digits={1}
        onChange={(v) => change({ yaw_deg: within(v, YAW_DEG) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => change({ tilt_deg: within(v, TILT_DEG) })}
      />
      <SliderField
        label={p("points")}
        unit=""
        value={setup.points}
        min={POINTS[0]}
        max={POINTS[1]}
        step={100}
        digits={0}
        onChange={(v) => change({ points: within(Math.round(v), POINTS) })}
      />
    </>
  );
}

function BadrandomPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  // The look changes no figure: a turn does not reckon them anew.
  const { machine, seed, points } = setup;
  const shown = useMemo(() => figures({ machine, seed, points, yaw_deg: 0, tilt_deg: 0 }), [machine, seed, points]);
  const says = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  /** The reader turns the cube: it no longer turns by itself. */
  const turn = (next: Partial<Setup>) => {
    setRunning(false);
    change(next);
  };

  useFrameLoop(running, (dt) => setSetup((was) => ({ ...was, yaw_deg: (was.yaw_deg + dt * TURNING) % 360 })));

  // A check case's "Set it up": its machine, start, points and look.
  useCheckSetting("badrandom", (setting) => {
    turn({
      machine: NAMES.find((name) => name === setting.machine) ?? setup.machine,
      seed: settingNumber(setting, "seed", setup.seed),
      points: settingNumber(setting, "points", setup.points),
      yaw_deg: settingNumber(setting, "yaw_deg", setup.yaw_deg),
      tilt_deg: settingNumber(setting, "tilt_deg", setup.tilt_deg),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.yaw_deg !== start.yaw_deg} onRunningChange={setRunning} />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => turn({ yaw_deg: edgeYaw(machine, setup.yaw_deg, setup.tilt_deg) })}
          >
            {p("to_edge")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: 2 * Math.floor((Math.random() * (MOST_SEED + 1)) / 2) + 1 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("machine")}
            labelPlacement="above"
            size="sm"
            value={machine}
            onChange={(name: MachineName) => change({ machine: name })}
            options={NAMES.map((name) => ({ value: name, label: p(`machine_${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CloudView setup={setup} onTurn={turn} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.badrandom.cloud.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocusCapture={() => running && setRunning(false)}>
          <StatusLine room={{ at: "experiments.badrandom.play.status", widest: { off: { off: n(88, 0) } } }}>
            {says}
          </StatusLine>
          <p className="text-sm text-secondary">{p(`about_${machine}`)}</p>
          <BadrandomSliders setup={setup} change={turn} />
          <BadrandomTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
