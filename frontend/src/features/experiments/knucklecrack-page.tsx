import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KnucklecrackRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/knucklecrack";
import { ExhibitFrame } from "./exhibit-frame";
import { KnucklecrackComputed, KnucklecrackModel, KnucklecrackTrick } from "./knucklecrack-sections";
import { JointView, PullChart } from "./knucklecrack-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BUBBLE_MM,
  DISSOLVED,
  figures,
  GAP_MM,
  MINUTES,
  PULL_N,
  type Joint,
  type KnuckleFigures,
} from "./simulate/knucklecrack";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.knucklecrack.play.status",
  widest: {
    sticks: { pull: "00", kpa: "00" },
    tension: { kpa: "−000" },
  },
};

/** The run button's pull grows by so much, N a second; the preview starts here, and holds the crack so long, s. */
const PULLING_N_S = 20;
const PREVIEW = { from: 30, holds: 2.5 } as const;
/** The waits the two buttons set, minutes: gas left at the page's start, and none left. */
const WAITS = [10, 20] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * What cracks in a finger (`experiments.knucklecrack`): the joint at the finger's root pulled until its fluid tears, the gas
 * that stays and blocks a second crack, and the wait until it has dissolved, from the browser port
 * (`simulate/knucklecrack.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function KnucklecrackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.knucklecrack as KnucklecrackRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="knucklecrack"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.knucklecrack.at.finger")}</p>
          <p>{t("experiments.knucklecrack.at.you")}</p>
        </>
      }
      whatHappens={<KnucklecrackModel />}
      computed={<KnucklecrackComputed />}
      sweetSpot={<KnucklecrackTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KnucklecrackPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The joint pulled until it cracks, again and again, for the overview. */
export function KnucklecrackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.knucklecrack as KnucklecrackRequest | undefined;
  return start ? <KnucklecrackPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function Status({ joint, now }: { joint: Joint; now: KnuckleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  // Rounded up: at the minute it names, the gas is gone.
  const wait = Math.ceil(now.life_min - joint.minutes);
  return (
    <StatusLine room={ROOM}>
      {t(`experiments.knucklecrack.play.status.${now.state}`, {
        pull: n(joint.pull_n, 0),
        kpa: n((now.centre_pa ?? 0) / 1000, 0),
        gas: n(now.gas_mm, 1),
        mm: n(now.gap_mm, 2),
        wait: n(wait, 0),
      })}
    </StatusLine>
  );
}

/** A slider's setting: its key, unit, ends, step, digits and marks. */
interface Setting {
  key: keyof Joint;
  unit: string;
  ends: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
}

const PULL: Setting = { key: "pull_n", unit: "N", ends: PULL_N, step: 1, digits: 0, marks: [80] };
const WAIT: Setting = { key: "minutes", unit: "min", ends: MINUTES, step: 1, digits: 0, marks: [20] };
const SETTINGS: Setting[] = [
  { key: "gap_mm", unit: "mm", ends: GAP_MM, step: 0.01, digits: 2, marks: [0.93, 1.4] },
  { key: "bubble_mm", unit: "mm", ends: BUBBLE_MM, step: 0.05, digits: 2, marks: [2.5] },
  { key: "dissolved", unit: "%", ends: DISSOLVED, step: 0.01, digits: 0, marks: [0.3] },
];

/** One slider of the joint; the share of gas dissolved is shown in per cent. */
function JointSlider({ of, joint, onChange }: { of: Setting; joint: Joint; onChange: (next: Partial<Joint>) => void }) {
  const { t } = useTranslation();
  const times = of.unit === "%" ? 100 : 1;
  return (
    <SliderField
      label={t(`experiments.knucklecrack.play.${of.key}`)}
      unit={of.unit}
      value={joint[of.key] * times}
      min={of.ends[0] * times}
      max={of.ends[1] * times}
      step={of.step * times}
      digits={of.digits}
      marks={of.marks.map((mark) => mark * times)}
      hint={t(`experiments.knucklecrack.play.${of.key}_hint`)}
      onChange={(v) => onChange({ [of.key]: clamp(v / times, of.ends) })}
    />
  );
}

/** The figures: the pressure at the middle, the pull that tears, the gap, the gas and how long it lasts. */
function Tiles({ now }: { now: KnuckleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.knucklecrack.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "centre",
          label: p("centre"),
          value: now.centre_pa === null ? null : now.centre_pa / 1000,
          digits: 0,
          unit: "kPa",
          note: now.centre_pa === null ? p("centre_gas") : undefined,
        },
        {
          key: "needed",
          label: p("needed"),
          value: now.needed_n,
          digits: 0,
          unit: "N",
          note: p("needed_note", { n: formatNumber(now.tension_n, 0, locale) }),
        },
        { key: "gap", label: p("gap"), value: now.gap_mm, digits: 2, unit: "mm" },
        { key: "gas", label: p("gas"), value: now.gas_mm, digits: 1, unit: "mm" },
        { key: "life", label: p("life"), value: now.life_min, digits: 1, unit: "min" },
      ]}
    />
  );
}

function KnucklecrackPlay({ start, preview = false, paused = false }: { start: Joint } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The visitor pulls, so on the page the joint rests until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [joint, setJoint] = useState<Joint>(preview ? { ...start, pull_n: PREVIEW.from } : start);
  const [held, setHeld] = useState(0);
  const now = useMemo(() => figures(joint), [joint]);
  const cracked = now.state === "cracks";
  const over = cracked || joint.pull_n >= PULL_N[1];

  useFrameLoop(running && (preview || !over), (dt) => {
    if (!over) {
      // Never past the pull that tears: the run ends at the crack, not beyond it.
      const most = now.state === "sticks" || now.state === "tension" || now.state === "rest" ? now.needed_n : PULL_N[1];
      setJoint((was) => ({ ...was, pull_n: Math.min(most, was.pull_n + PULLING_N_S * dt) }));
    } else if (held < PREVIEW.holds) {
      setHeld(held + dt);
    } else {
      setHeld(0);
      setJoint((was) => ({ ...was, pull_n: PREVIEW.from }));
    }
  });

  const show = (next: Joint) => {
    setJoint(next);
    setRunning(false);
  };
  /** The settings moved by hand. Easing off after a crack is a time naught after it, not the crack undone. */
  const change = (next: Partial<Joint>) => {
    const eased = cracked && next.pull_n !== undefined && next.pull_n < joint.pull_n;
    show({ ...joint, ...(eased ? { minutes: 0 } : {}), ...next });
  };
  /** Run: on from here; after a crack, let go and pulled again at once; at the slider's end, pulled once more. */
  const run = (on: boolean) => {
    if (on && over) setJoint({ ...joint, pull_n: 0, minutes: cracked ? 0 : joint.minutes });
    setRunning(on);
  };

  // A check case's "Set it up": its joint, held still.
  useCheckSetting("knucklecrack", (setting) => {
    if (preview) return false;
    const n = (key: keyof Joint, ends: readonly [number, number]) =>
      clamp(settingNumber(setting, key, joint[key]), ends);
    show({
      pull_n: n("pull_n", PULL_N),
      gap_mm: n("gap_mm", GAP_MM),
      bubble_mm: n("bubble_mm", BUBBLE_MM),
      dissolved: n("dissolved", DISSOLVED),
      minutes: n("minutes", MINUTES),
    });
    return true;
  });

  const scene = <JointView joint={joint} now={now} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.knucklecrack.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={joint.pull_n > 0 && !over} />
          <RestartButton onClick={() => setJoint(start)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => show({ ...joint, pull_n: 0, minutes: 0 })}>
              {p("play.at_once")}
            </Button>
            {WAITS.map((minutes) => (
              <Button
                key={minutes}
                variant="secondary"
                size="sm"
                onClick={() => show({ ...joint, pull_n: 0, minutes })}
              >
                {p("play.after", { min: formatNumber(minutes, 0, locale) })}
              </Button>
            ))}
          </div>
          <JointSlider of={PULL} joint={joint} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PullChart joint={joint} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status joint={joint} now={now} />
          {/* While one waits, nobody pulls. */}
          <JointSlider of={WAIT} joint={joint} onChange={(next) => show({ ...joint, ...next, pull_n: 0 })} />
          {SETTINGS.map((of) => (
            <JointSlider key={of.key} of={of} joint={joint} onChange={change} />
          ))}
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
