import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WhipcrackRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/whipcrack";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  clock,
  figures,
  HAND_M_S,
  LENGTH_M,
  LOOP_M,
  PULL_M_S,
  SOUND_M_S,
  STEPS,
  TIP_SHARE,
  type Whip,
  type WhipFigures,
} from "./simulate/whipcrack";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WhipcrackComputed, WhipcrackModel, WhipcrackTrick } from "./whipcrack-sections";
import { cracks, SpeedChart, WhipView } from "./whipcrack-views";

/** The whole run, a fraction of a second, is shown in this many seconds. */
const SHOWN_S = 6;
/** The preview begins halfway through the run and rests at its end. */
const PREVIEW = { from: 3, rest: 2.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How much cord still moves when `part` of the run's time is over, between the clock's two nearest places. */
function leftAt(whip: Whip, times: number[], part: number): number {
  if (part >= 1) return whip.loop_m;
  const t = part * times[STEPS];
  let low = 0;
  let high = STEPS;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (times[middle] <= t) low = middle;
    else high = middle;
  }
  const place = low + (t - times[low]) / (times[high] - times[low]);
  const left = whip.length_m - (place * (whip.length_m - whip.loop_m)) / STEPS;
  return clamp(left, [whip.loop_m, whip.length_m]);
}

/** {@link leftAt} turned round: which part of the run's time is over with `left` metres still moving. */
function partAt(whip: Whip, left: number): number {
  // The slider's end is a difference of two lengths: its last bits must not keep the loop from opening.
  if (left <= whip.loop_m + 1e-9) return 1;
  const times = clock(whip);
  const place = clamp((STEPS * (whip.length_m - left)) / (whip.length_m - whip.loop_m), [0, STEPS]);
  const low = Math.min(STEPS - 1, Math.floor(place));
  return (times[low] + (place - low) * (times[low + 1] - times[low])) / times[STEPS];
}

/**
 * The whip (`experiments.whipcrack`): a loop runs along a cord that thins, the moving rest gets ever lighter and faster,
 * and the loop outruns sound, from the browser port (`simulate/whipcrack.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function WhipcrackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whipcrack as WhipcrackRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="whipcrack"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whipcrack.at.whip")}</p>
          <p>{t("experiments.whipcrack.at.you")}</p>
        </>
      }
      whatHappens={<WhipcrackModel />}
      computed={<WhipcrackComputed />}
      sweetSpot={<WhipcrackTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhipcrackPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The loop running to the tip again and again, for the overview. */
export function WhipcrackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whipcrack as WhipcrackRequest | undefined;
  return start ? <WhipcrackPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at this moment. */
function statusKind(whip: Whip, left: number, now: WhipFigures): string {
  if (cracks(now)) return "crack";
  const tip = now.tip_m_s >= SOUND_M_S;
  if (left <= whip.loop_m) return tip ? "end_tip" : "end_slow";
  if (tip) return "tip_over";
  return left >= whip.length_m ? "ready" : "slower";
}

function Status({ whip, left, now }: { whip: Whip; left: number; now: WhipFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <StatusLine>
      {t(`experiments.whipcrack.play.status.${statusKind(whip, left, now)}`, {
        hand: n(whip.hand_m_s, 1),
        tip: n(now.tip_m_s, now.tip_m_s < 100 ? 1 : 0),
        loop: n(now.loop_m_s, now.loop_m_s < 100 ? 1 : 0),
        cm: n(100 * (now.crack_m ?? 0), 1),
        mach: n(now.tip_m_s / SOUND_M_S, 1),
      })}
    </StatusLine>
  );
}

/** The three cords to choose from, and the loop's place by hand. */
function Choices({
  start,
  whip,
  left,
  onCord,
  onLeft,
}: {
  start: Whip;
  whip: Whip;
  left: number;
  onCord: (next: Whip) => void;
  onLeft: (left: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whipcrack.play.${key}`);
  const cords: [string, Whip][] = [
    ["whip", start],
    ["no_pull", { ...start, pull_m_s: 0 }],
    ["even", { ...start, tip_share: 1 }],
  ];
  const way = whip.length_m - whip.loop_m;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {cords.map(([key, cord]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onCord(cord)}>
            {p(key)}
          </Button>
        ))}
      </div>
      <SliderField
        label={p("way")}
        unit="m"
        value={whip.length_m - left}
        min={0}
        max={way}
        step={0.01}
        digits={2}
        hint={p("way_hint")}
        onChange={(v) => onLeft(whip.length_m - clamp(v, [0, way]))}
      />
    </div>
  );
}

function Sliders({ whip, onChange }: { whip: Whip; onChange: (next: Partial<Whip>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whipcrack.play.${key}`);
  // The hand draws back no faster than it threw: the pull's end follows the throw.
  const pullEnd = Math.min(PULL_M_S[1], whip.hand_m_s);
  return (
    <>
      <SliderField
        label={p("hand")}
        unit="m/s"
        value={whip.hand_m_s}
        min={HAND_M_S[0]}
        max={HAND_M_S[1]}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("hand_hint")}
        onChange={(v) => {
          const hand = clamp(v, HAND_M_S);
          onChange({ hand_m_s: hand, pull_m_s: Math.min(whip.pull_m_s, hand) });
        }}
      />
      <SliderField
        label={p("pull")}
        unit="m/s"
        value={whip.pull_m_s}
        min={PULL_M_S[0]}
        max={pullEnd}
        step={0.1}
        digits={1}
        hint={p("pull_hint")}
        onChange={(v) => onChange({ pull_m_s: clamp(v, [PULL_M_S[0], pullEnd]) })}
      />
      <SliderField
        label={p("tip")}
        unit="%"
        value={100 * whip.tip_share}
        min={100 * TIP_SHARE[0]}
        max={100 * TIP_SHARE[1]}
        step={1}
        digits={0}
        hint={p("tip_hint")}
        onChange={(v) => onChange({ tip_share: clamp(v / 100, TIP_SHARE) })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={whip.length_m}
        min={LENGTH_M[0]}
        max={LENGTH_M[1]}
        step={0.1}
        digits={1}
        marks={[3]}
        onChange={(v) => onChange({ length_m: clamp(v, LENGTH_M) })}
      />
      <SliderField
        label={p("loop")}
        unit="cm"
        value={100 * whip.loop_m}
        min={100 * LOOP_M[0]}
        max={100 * LOOP_M[1]}
        step={1}
        digits={0}
        marks={[10]}
        hint={p("loop_hint")}
        onChange={(v) => onChange({ loop_m: clamp(v / 100, LOOP_M) })}
      />
    </>
  );
}

/** The figures of this moment, and where this whip cracks. */
function Tiles({ now }: { now: WhipFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.whipcrack.play.${key}`, o);
  const speed = (v: number) => (v < 100 ? 1 : 0);
  return (
    <Figures
      tiles={[
        {
          key: "tip",
          label: p("tip_speed"),
          value: now.tip_m_s,
          digits: speed(now.tip_m_s),
          unit: "m/s",
          note: p("of_sound", { n: formatNumber(now.tip_m_s / SOUND_M_S, 2, locale) }),
        },
        {
          key: "loop",
          label: p("loop_speed"),
          value: now.loop_m_s,
          digits: speed(now.loop_m_s),
          unit: "m/s",
          note: p("of_sound", { n: formatNumber(now.loop_m_s / SOUND_M_S, 2, locale) }),
        },
        {
          key: "share",
          label: p("share"),
          value: 100 * now.share,
          digits: now.share < 0.01 ? 3 : 1,
          unit: "%",
          note: p("share_note"),
        },
        {
          key: "momentum",
          label: p("momentum"),
          value: 100 * now.momentum,
          digits: 1,
          unit: "%",
          note: p("hand_note"),
        },
        {
          key: "crack",
          label: p("crack"),
          value: now.crack_m === null ? null : 100 * now.crack_m,
          digits: 1,
          unit: "cm",
          note: p(now.crack_m === null ? "crack_none" : "crack_note"),
        },
      ]}
    />
  );
}

function WhipcrackPlay({ start, preview = false, paused = false }: { start: Whip } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The visitor throws, so on the page the loop waits at the hand until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [whip, setWhip] = useState<Whip>(start);
  /** The seconds shown so far; kept when a slider moves, so that a loop at its end shows the new end at once. */
  const [shown, setShown] = useState<number>(preview ? PREVIEW.from : 0);
  const times = useMemo(() => clock(whip), [whip]);
  const part = Math.min(1, shown / SHOWN_S);
  const over = part >= 1;
  const left = leftAt(whip, times, part);
  const now = figures(whip, left);

  useFrameLoop(running && (preview || !over), (dt) =>
    setShown((was) => {
      if (!preview) return Math.min(SHOWN_S, was + dt);
      return was > SHOWN_S + PREVIEW.rest ? PREVIEW.from : was + dt;
    }),
  );

  /** Run: on from here, or once more from the hand where the loop has opened. */
  const run = (on: boolean) => {
    if (on && over) setShown(0);
    setRunning(on);
  };

  // A check case's "Set it up": its cord, with as much of it still moving as the case speaks of.
  useCheckSetting("whipcrack", (setting) => {
    if (preview) return false;
    const next: Whip = {
      length_m: settingNumber(setting, "length_m", whip.length_m),
      tip_share: settingNumber(setting, "tip_share", whip.tip_share),
      hand_m_s: settingNumber(setting, "hand_m_s", whip.hand_m_s),
      pull_m_s: settingNumber(setting, "pull_m_s", whip.pull_m_s),
      loop_m: settingNumber(setting, "loop_m", whip.loop_m),
    };
    setWhip(next);
    setShown(SHOWN_S * partAt(next, settingNumber(setting, "left_m", next.length_m)));
    setRunning(false);
    return true;
  });

  const scene = <WhipView whip={whip} left={left} now={now} ms={1000 * part * times[STEPS]} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.whipcrack.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={shown > 0 && !over} />
          <RestartButton onClick={() => setShown(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices
            start={start}
            whip={whip}
            left={left}
            onCord={(next) => {
              setWhip(next);
              setShown(0);
              setRunning(true);
            }}
            onLeft={(at) => {
              setRunning(false);
              setShown(SHOWN_S * partAt(whip, at));
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("play.caption", { n: formatNumber(SHOWN_S / times[STEPS], 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart whip={whip} left={left} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status whip={whip} left={left} now={now} />
          <Sliders whip={whip} onChange={(next) => setWhip({ ...whip, ...next })} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
