import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GolfswingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/golfswing";
import { ExhibitFrame } from "./exhibit-frame";
import { GolfswingComputed, GolfswingModel, GolfswingTrick } from "./golfswing-sections";
import { SpeedChart, SwingView, TimingChart } from "./golfswing-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COCKS_DEG,
  PUSHES_NM,
  PUSH_FROM_DEG,
  SHOULDERS_NM,
  figures,
  run,
  type Swing,
  type SwingFigures,
} from "./simulate/golfswing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the swing runs here against a real one, which takes a third of a second. */
const SPEEDS = [0.05, 0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's speed, and how long it then rests at the ball, seconds. */
const PREVIEW = { speed: 0.1, rest: 2 } as const;
/** The three ways of the buttons: the wrists only let go, push from the start, push late. */
const WAYS = {
  free: { push_nm: 0, push_from_deg: 120 },
  early: { push_nm: 15, push_from_deg: 0 },
  late: { push_nm: 15, push_from_deg: 120 },
} as const;
/** A speed as the page writes it: differences are told between these, so that a line never says "47.1 instead of 47.1". */
const tenths = (v: number) => Math.round(10 * v);
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The swing a check case asks for, over the reader's. */
function swingFrom(current: Swing, setting: CheckSetting): Swing {
  const n = (key: keyof Swing) => settingNumber(setting, key, current[key]);
  return {
    cock_deg: n("cock_deg"),
    shoulder_nm: n("shoulder_nm"),
    push_nm: n("push_nm"),
    push_from_deg: n("push_from_deg"),
  };
}

/**
 * The club that takes the swing (`experiments.golfswing`): a golf downswing as two pendulums, arms and club, from the
 * browser port (`simulate/golfswing.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function GolfswingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.golfswing as GolfswingRequest | undefined) ?? null;
  const [chosen, setSwing] = useState<Swing | null>(null);
  const swing = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="golfswing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.golfswing.at.swing")}</p>
          <p>{t("experiments.golfswing.at.page")}</p>
        </>
      }
      whatHappens={<GolfswingModel />}
      computed={<GolfswingComputed />}
      sweetSpot={<GolfswingTrick start={start} />}
    >
      {defaults.isPending || !swing ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GolfswingPlay swing={swing} onSwing={setSwing} />
      )}
    </ExhibitFrame>
  );
}

/** The page's swing in slow motion, again and again, for the overview. */
export function GolfswingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.golfswing as GolfswingRequest | undefined;
  return start ? <GolfswingPlay swing={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told of the whole swing: what a push of the wrists did, or how fast the hands still are. */
function Status({ swing, shown }: { swing: Swing; shown: SwingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 1, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.golfswing.play.status.${key}`, values);
  const gain = tenths(shown.speed_ms) - tenths(shown.free_ms);
  const head = n(shown.speed_ms);
  let line: string;
  if (swing.push_nm > 0) {
    const kind = gain === 0 ? "alike" : gain > 0 ? "gain" : "loss";
    line = s(kind, { head, free: n(shown.free_ms), change: n(Math.abs(gain) / 10) });
  } else {
    const slowing = tenths(shown.hands_top_ms) > tenths(shown.hands_ms);
    line = s(slowing ? "slowing" : "steady", {
      head,
      deg: formatNumber(shown.release_deg, 0, locale),
      top: n(shown.hands_top_ms),
      hands: n(shown.hands_ms),
    });
  }
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {line}
    </p>
  );
}

/** The angle at the wrists, the shoulders' torque, the wrists' push and when it begins. */
function SwingSliders({ swing, onSwing }: { swing: Swing; onSwing: (next: Swing) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.golfswing.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cock")}
        unit="°"
        value={swing.cock_deg}
        min={COCKS_DEG[0]}
        max={COCKS_DEG[1]}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("cock_hint")}
        onChange={(v) => onSwing({ ...swing, cock_deg: clamp(v, COCKS_DEG) })}
      />
      <SliderField
        label={p("push")}
        unit="N·m"
        value={swing.push_nm}
        min={PUSHES_NM[0]}
        max={PUSHES_NM[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("push_hint")}
        onChange={(v) => onSwing({ ...swing, push_nm: clamp(v, PUSHES_NM) })}
      />
      <SliderField
        label={p("from")}
        unit="°"
        value={swing.push_from_deg}
        min={PUSH_FROM_DEG[0]}
        max={PUSH_FROM_DEG[1]}
        step={1}
        digits={0}
        marks={[120]}
        hint={p("from_hint")}
        disabled={swing.push_nm === 0}
        onChange={(v) => onSwing({ ...swing, push_from_deg: clamp(v, PUSH_FROM_DEG) })}
      />
      <SliderField
        label={p("shoulder")}
        unit="N·m"
        value={swing.shoulder_nm}
        min={SHOULDERS_NM[0]}
        max={SHOULDERS_NM[1]}
        step={1}
        digits={0}
        marks={[110]}
        hint={p("shoulder_hint")}
        onChange={(v) => onSwing({ ...swing, shoulder_nm: clamp(v, SHOULDERS_NM) })}
      />
    </>
  );
}

/** The figures of the whole swing. */
function SwingTiles({ shown }: { shown: SwingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.golfswing.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: p("speed"),
          value: shown.speed_ms,
          digits: 1,
          unit: "m/s",
          note: p("speed_note", { kmh: n(3.6 * shown.speed_ms, 0) }),
        },
        {
          key: "hands",
          label: p("hands"),
          value: shown.hands_ms,
          digits: 1,
          unit: "m/s",
          note: p("hands_note", { top: n(shown.hands_top_ms, 1) }),
        },
        {
          key: "release",
          label: p("release"),
          value: shown.release_deg,
          digits: 0,
          unit: "°",
          note: p("release_note", { time: n(shown.release_s, 3), whole: n(shown.time_s, 3) }),
        },
        {
          key: "share",
          label: p("share"),
          value: (100 * shown.club_j) / (shown.club_j + shown.arm_j),
          digits: 0,
          unit: "%",
          note: p("share_note", { club: n(shown.club_j, 0), arms: n(shown.arm_j, 0) }),
        },
        {
          key: "work",
          label: p("work"),
          value: shown.shoulder_j,
          digits: 0,
          unit: "J",
          note: p("work_note", { wrist: n(shown.wrist_j, 0), gravity: n(shown.gravity_j, 0) }),
        },
        { key: "stiff", label: p("stiff"), value: shown.stiff_ms, digits: 1, unit: "m/s", note: p("stiff_note") },
        {
          key: "coast",
          label: p("coast"),
          value: 100 * shown.coast_share,
          digits: 0,
          unit: "%",
          note: p("coast_note", { kg: n(shown.stop_kg, 2) }),
        },
      ]}
    />
  );
}

function GolfswingPlay({
  swing,
  onSwing,
  preview = false,
  paused = false,
}: { swing: Swing; onSwing?: (next: Swing) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const swung = useMemo(() => run(swing), [swing]);
  const shown = useMemo(() => figures(swing), [swing]);
  const whole = shown.time_s;
  // A reader who asked for reduced motion sees the whole swing at once.
  const [clock, setClock] = useState(() => (preview || startsRunning() ? 0 : whole));
  const [speed, setSpeed] = useState<Speed>(SPEEDS[0]);
  const over = clock >= whole;

  useFrameLoop(running && (preview || !over), (dt) => {
    if (preview) {
      setClock((c) => (c > whole + PREVIEW.rest * PREVIEW.speed ? 0 : c + dt * PREVIEW.speed));
      return;
    }
    const next = Math.min(whole, clock + dt * speed);
    setClock(next);
    if (next >= whole) setRunning(false);
  });

  /** Another swing: shown as a whole at once, the way to the ball drawn behind it. */
  const change = (next: Swing) => {
    setRunning(false);
    setClock(Number.POSITIVE_INFINITY);
    onSwing?.(next);
  };
  const play = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its swing.
  useCheckSetting("golfswing", (setting) => {
    if (preview || !onSwing) return false;
    change(swingFrom(swing, setting));
    return true;
  });

  const now = Math.min(clock, whole);
  const scene = <SwingView swung={swung} t={now} />;
  if (preview || !onSwing) return scene;

  const p = (key: string) => t(`experiments.golfswing.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running && !over} onRunningChange={play} started={clock > 0 && !over} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {(["free", "early", "late"] as const).map((way) => (
              <Button key={way} variant="secondary" size="sm" onClick={() => change({ ...swing, ...WAYS[way] })}>
                {p(`way_${way}`)}
              </Button>
            ))}
          </div>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-2xl space-y-1" data-no-dock>
            <SpeedChart swung={swung} t={now} />
            <figcaption className="text-center text-caption text-muted">{p("speeds_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-2xl space-y-1" data-no-dock>
            <TimingChart swing={swing} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("timing_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status swing={swing} shown={shown} />
          <SwingSliders swing={swing} onSwing={change} />
          <SwingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
