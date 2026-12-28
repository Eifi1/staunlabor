import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ToastRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/toast";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  fall,
  GRIP,
  HEIGHT_CM,
  LENGTH_CM,
  OVERHANG_CM,
  PUSH_M_S,
  THICK_CM,
  type Fall,
  type Moment,
  type Toast,
} from "./simulate/toast";
import { SIDE } from "./stage";
import { ToastComputed, ToastModel, ToastTrick } from "./toast-sections";
import { landedKey, TableChart, TumbleView } from "./toast-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The fall is over in half a second: the clock runs this many times slower. */
const SLOWER = 8;
/** The preview begins as the slice tips, and rests this long on the floor, seconds of the slowed clock. */
const PREVIEW = { from: 0.1, rest: 0.2 } as const;
/** The middle stays this far inside the slice's outer half, cm. */
const INSIDE_CM = 0.1;
/** What the two buttons beside the start's change: a hard push, and a table twice as high. */
const FLICK_M_S = 1.6;
const HIGH_CM = 150;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The slab the sliders ask for, held to what the engine takes: over the edge by less than half its length, and sliding no
 *  harder than it is held. */
function allowed(toast: Toast): Toast {
  const furthest = Math.min(OVERHANG_CM[1], toast.length_cm / 2 - INSIDE_CM);
  return {
    ...toast,
    overhang_cm: clamp(toast.overhang_cm, [OVERHANG_CM[0], furthest]),
    slide: Math.min(toast.slide, toast.grip),
  };
}

/** The last moment on the edge reckoned at or before `t`: they lie a millisecond apart. */
function momentAt(fallen: Fall, t: number): Moment {
  const { moments } = fallen;
  let low = 0;
  let high = moments.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (moments[middle].t <= t) low = middle;
    else high = middle - 1;
  }
  return moments[low];
}

const offAt = (fallen: Fall) => fallen.moments[fallen.moments.length - 1].t;
const landsAt = (fallen: Fall) => offAt(fallen) + fallen.fall_s;

/**
 * The bread that falls on its butter (`experiments.toast`): a slice let go or pushed over a table's edge, its tumble to the
 * floor, and the turn over the table's height, from the browser port (`simulate/toast.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ToastPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.toast as ToastRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="toast"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.toast.at.table")}</p>
          <p>{t("experiments.toast.at.you")}</p>
        </>
      }
      whatHappens={<ToastModel />}
      computed={<ToastComputed />}
      sweetSpot={<ToastTrick board={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ToastPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slice tumbling again and again, for the overview. */
export function ToastPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.toast as ToastRequest | undefined;
  return start ? <ToastPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at this moment. */
function statusKind(toast: Toast, fallen: Fall, at: Moment, now: number): string {
  if (now >= landsAt(fallen)) return `landed_${landedKey(fallen)}`;
  if (now >= offAt(fallen)) return "falls";
  if (now === 0) return toast.push_m_s > 0 ? "ready_push" : "ready";
  return at.slide_m_s === 0 ? "tips" : "slides";
}

function Status({ toast, fallen, at, now }: { toast: Toast; fallen: Fall; at: Moment; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <StatusLine>
      {t(`experiments.toast.play.status.${statusKind(toast, fallen, at, now)}`, {
        out: n(toast.overhang_cm, 1),
        push: n(toast.push_m_s, 2),
        tilt: n(degrees(at.tilt), 0),
        turn: n(degrees(fallen.turn), 0),
        s: n(landsAt(fallen), 2),
      })}
    </StatusLine>
  );
}

/** The three starts to choose from, and the moment of the fall. */
function Choices({
  start,
  onStart,
  now,
  total,
  onTime,
}: {
  start: Toast;
  onStart: (next: Toast) => void;
  now: number;
  total: number;
  onTime: (t: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.toast.play.${key}`);
  const starts: [string, Toast][] = [
    ["nudged", start],
    ["flicked", { ...start, push_m_s: FLICK_M_S }],
    ["high", { ...start, height_cm: HIGH_CM }],
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {starts.map(([key, toast]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onStart(toast)}>
            {p(key)}
          </Button>
        ))}
      </div>
      <SliderField
        label={p("time")}
        unit="s"
        value={now}
        min={0}
        max={total}
        step={total / 200}
        digits={2}
        hint={p("time_hint")}
        // Rounding can leave the slider's last stop one step short of the floor, and the slice would never land.
        onChange={(v) => onTime(v > total * 0.994 ? total : clamp(v, [0, total]))}
      />
    </div>
  );
}

/** A slider's setting: its key, unit, ends, step, digits and marks. */
interface Setting {
  key: keyof Toast;
  unit: string;
  ends: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
}

const SETTINGS: Setting[] = [
  { key: "overhang_cm", unit: "cm", ends: OVERHANG_CM, step: 0.1, digits: 1, marks: [0.5] },
  { key: "push_m_s", unit: "m/s", ends: PUSH_M_S, step: 0.05, digits: 2, marks: [FLICK_M_S] },
  { key: "height_cm", unit: "cm", ends: HEIGHT_CM, step: 1, digits: 0, marks: [76, HIGH_CM] },
  { key: "length_cm", unit: "cm", ends: LENGTH_CM, step: 0.1, digits: 1, marks: [10.2] },
  { key: "thick_cm", unit: "cm", ends: THICK_CM, step: 0.1, digits: 1, marks: [1.3] },
  { key: "grip", unit: "", ends: GRIP, step: 0.01, digits: 2, marks: [0.32, 0.62] },
  { key: "slide", unit: "", ends: GRIP, step: 0.01, digits: 2, marks: [0.24] },
];

function Sliders({ toast, onChange }: { toast: Toast; onChange: (next: Partial<Toast>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, unit, ends, step, digits, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.toast.play.${key}`)}
          unit={unit}
          value={toast[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          marks={marks}
          hint={t(`experiments.toast.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

/** The figures of the fall, each once it has happened. */
function Tiles({ fallen, now }: { fallen: Fall; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.toast.play.${key}`, o);
  const off = now >= offAt(fallen);
  const landed = now >= landsAt(fallen);
  const { spin } = fallen.moments[fallen.moments.length - 1];
  return (
    <Figures
      tiles={[
        {
          key: "slip",
          label: p("slip"),
          value: off && fallen.slip_tilt !== null ? degrees(fallen.slip_tilt) : null,
          digits: 0,
          unit: "°",
          note: off && fallen.slip_tilt === null ? p("slip_never") : undefined,
        },
        {
          key: "spin",
          label: p("spin"),
          value: off ? spin : null,
          digits: 1,
          unit: "rad/s",
          note: off ? p("spin_note", { n: formatNumber(spin / (2 * Math.PI), 1, locale) }) : undefined,
        },
        { key: "fall", label: p("fall"), value: landed ? fallen.fall_s : null, digits: 2, unit: "s" },
        { key: "turn", label: p("turn"), value: landed ? degrees(fallen.turn) : null, digits: 0, unit: "°" },
        {
          key: "tables",
          label: p("tables"),
          value: landed ? fallen.three_m : null,
          digits: 2,
          unit: "m",
          note: landed
            ? p("tables_note", {
                five: formatNumber(fallen.five_m, 2, locale),
                quarter: formatNumber(fallen.quarter_m, 2, locale),
              })
            : undefined,
        },
      ]}
    />
  );
}

function ToastPlay({ start, preview = false, paused = false }: { start: Toast } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The visitor lets the slice go, so on the page it lies there until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [toast, setToast] = useState<Toast>(start);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const fallen = useMemo(() => fall(toast), [toast]);
  const total = landsAt(fallen);
  const now = Math.min(clock, total);
  const over = now >= total;
  const at = momentAt(fallen, now);

  useFrameLoop(running && (preview || !over), (dt) =>
    setClock((was) => {
      if (preview && was > total + PREVIEW.rest) return PREVIEW.from;
      return preview ? was + dt / SLOWER : Math.min(total, was + dt / SLOWER);
    }),
  );

  const show = (next: Toast, time: number) => {
    setToast(next);
    setClock(time);
    setRunning(false);
  };
  /** Run: on from here, or once more from the start where the slice is down. */
  const run = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its slab, on the floor.
  useCheckSetting("toast", (setting) => {
    if (preview) return false;
    const n = (key: keyof Toast) => settingNumber(setting, key, toast[key]);
    const next = allowed({
      overhang_cm: n("overhang_cm"),
      push_m_s: n("push_m_s"),
      height_cm: n("height_cm"),
      length_cm: n("length_cm"),
      thick_cm: n("thick_cm"),
      grip: n("grip"),
      slide: n("slide"),
    });
    show(next, landsAt(fall(next)));
    return true;
  });

  const scene = <TumbleView toast={toast} fallen={fallen} moment={at} t={now} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.toast.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={now > 0 && !over} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices
            start={start}
            onStart={(next) => show(next, 0)}
            now={now}
            total={total}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("play.caption", { n: formatNumber(SLOWER, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TableChart toast={toast} fallen={fallen} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status toast={toast} fallen={fallen} at={at} now={now} />
          <Sliders toast={toast} onChange={(next) => show(allowed({ ...toast, ...next }), 0)} />
          <Tiles fallen={fallen} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
