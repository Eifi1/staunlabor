import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CableechoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CableechoComputed, CableechoModel, CableechoTrick } from "./cableecho-sections";
import { CableView, isLost, windowUs } from "./cableecho-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cableecho";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOUNDS, figures, FROM_END_M, KINDS, type CableFigures, type FaultKind, type Line } from "./simulate/cableecho";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The whole trace, some tens of microseconds, takes this long on the page, s. */
const PLAY_S = 8;
/** The preview's trace stays this long once it is drawn, as a share of the run. */
const PREVIEW_REST = 0.25;

type Setting = Exclude<keyof Line, "kind">;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The line the controls ask for, its fault kept on the cable. */
const allowed = (line: Line): Line => ({
  ...line,
  place_m: clamp(line.place_m, BOUNDS.place_m[0], line.length_m - FROM_END_M),
});

/**
 * Where is the cable broken (`experiments.cableecho`): a pulse into a buried cable, its echo at the device, and the place
 * reckoned from the time, from the browser port (`simulate/cableecho.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function CableechoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cableecho as CableechoRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cableecho"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cableecho.at.cable")}</p>
          <p>{t("experiments.cableecho.at.you")}</p>
        </>
      }
      whatHappens={<CableechoModel />}
      computed={<CableechoComputed />}
      sweetSpot={<CableechoTrick line={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CablePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pulse on its way again and again, for the overview. */
export function CableechoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cableecho as CableechoRequest | undefined;
  return start ? <CablePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds. */
function statusKind(line: Line, f: CableFigures): string {
  if (isLost(f.echo)) return "lost";
  // A sound cable too: its open end can lie within the blind spot.
  if (f.echo_us < line.width_us) return "blind";
  return line.kind;
}

function Status({ line, f }: { line: Line; f: CableFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const percent = 100 * Math.abs(f.echo);
  const truth = line.kind === "sound" ? line.length_m : line.place_m;
  const off = f.near_m - truth;
  const values: Record<string, string> = {
    us: n(f.echo_us, 1),
    percent: n(percent, percent < 10 ? 1 : 0),
    m: n(f.near_m),
    off: n(Math.abs(off)),
  };
  const s = (key: string) => t(`experiments.cableecho.play.status.${key}`, values);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {s(statusKind(line, f))}
      {!isLost(f.echo) && Math.abs(off) >= 0.5 && ` ${s(off > 0 ? "too_far" : "too_near")}`}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: Setting;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
  log?: boolean;
}

const SLIDERS: SliderRow[] = [
  { key: "place_m", unit: "m", step: 5, digits: 0, marks: [1025] },
  { key: "ohm", unit: "Ω", step: 1, digits: 0, marks: [33], log: true },
  { key: "set_factor", unit: "", step: 0.01, digits: 2, marks: [0.57] },
  { key: "factor", unit: "", step: 0.01, digits: 2, marks: [0.57, 0.66] },
  { key: "length_m", unit: "m", step: 10, digits: 0, marks: [3000] },
  { key: "width_us", unit: "µs", step: 0.1, digits: 1, marks: [0.5] },
  { key: "loss_db_km", unit: "dB/km", step: 0.1, digits: 1, marks: [3] },
];

function Sliders({ line, onChange }: { line: Line; onChange: (next: Line) => void }) {
  const { t } = useTranslation();
  const resistive = line.kind === "joint" || line.kind === "leak";
  return (
    <>
      {SLIDERS.map(({ key, unit, step, digits, marks, log }) => {
        const [low, end] = BOUNDS[key];
        const high = key === "place_m" ? line.length_m - FROM_END_M : end;
        return (
          <SliderField
            key={key}
            label={t(`experiments.cableecho.play.${key}`)}
            unit={unit}
            value={line[key]}
            min={low}
            max={high}
            step={step}
            digits={digits}
            marks={marks.filter((mark) => mark <= high)}
            log={log}
            disabled={(key === "ohm" && !resistive) || (key === "place_m" && line.kind === "sound")}
            hint={t(`experiments.cableecho.play.${key}_hint`)}
            onChange={(v) => onChange(allowed({ ...line, [key]: clamp(v, low, high) }))}
          />
        );
      })}
    </>
  );
}

/** What the device reads from both ends, and what follows from it. */
function Tiles({ line, f }: { line: Line; f: CableFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.cableecho.play.${key}`, o);
  const m = (v: number) => formatNumber(v, 0, locale);
  const sound = line.kind === "sound";
  // A reading only where the echo is there to be read.
  const near = !isLost(f.echo);
  const far = !isLost(f.far_echo);
  const unread = (read: boolean) => (read ? undefined : p("unread"));
  return (
    <Figures
      tiles={[
        { key: "echo", label: p("echo"), value: near ? f.echo_us : null, digits: 1, unit: "µs", note: unread(near) },
        { key: "near", label: p("near"), value: near ? f.near_m : null, digits: 0, unit: "m", note: unread(near) },
        {
          key: "far",
          label: p("far"),
          value: far ? f.far_m : null,
          digits: 0,
          unit: "m",
          note:
            sound || !near || !far
              ? unread(far)
              : p("far_note", { sum: m(f.near_m + f.far_m), length: m(line.length_m) }),
        },
        {
          key: "both",
          label: p("both"),
          value: near && far ? f.both_m : null,
          digits: 0,
          unit: "m",
          note: sound ? p("both_none") : unread(near && far),
        },
        { key: "blind", label: p("blind"), value: f.blind_m, digits: 0, unit: "m", note: p("blind_note") },
      ]}
    />
  );
}

function CablePlay({ start, preview = false, paused = false }: { start: Line } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The whole trace stands there at first, so that a slider shows its effect at once; the run button sends a pulse.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [line, setLine] = useState<Line>(start);
  /** How much of the trace is drawn, naught to one; the preview counts on a little, to rest. */
  const [share, setShare] = useState<number>(preview ? 0 : 1);
  const f = useMemo(() => figures(line), [line]);
  const span = windowUs(line, f);
  const over = share >= 1;

  useFrameLoop(running && (preview || !over), (dt) =>
    setShare((was) => {
      if (preview) return was > 1 + PREVIEW_REST ? 0 : was + dt / PLAY_S;
      return Math.min(1, was + dt / PLAY_S);
    }),
  );

  const show = (next: Line) => {
    setLine(next);
    setShare(1);
    setRunning(false);
  };
  /** Run: on from here, or a new pulse where the trace is complete. */
  const run = (on: boolean) => {
    if (on && over) setShare(0);
    setRunning(on);
  };

  // A check case's "Set it up": its cable, the whole trace drawn.
  useCheckSetting("cableecho", (setting) => {
    if (preview) return false;
    const next: Line = { ...line, kind: KINDS.find((kind) => kind === setting.kind) ?? line.kind };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, line[key]), ...BOUNDS[key]);
    show(allowed(next));
    return true;
  });

  const scene = <CableView line={line} now={Math.min(1, share) * span} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.cableecho.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={share > 0 && !over} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={line.kind}
            onChange={(kind: FaultKind) => show({ ...line, kind })}
            options={KINDS.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { us: formatNumber(span, 1, locale), s: formatNumber(PLAY_S, 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status line={line} f={f} />
          <Sliders line={line} onChange={show} />
          <Tiles line={line} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
