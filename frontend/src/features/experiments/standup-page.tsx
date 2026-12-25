import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StandupRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/standup";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAN_DEG,
  LOAD_KG,
  SEAT_CM,
  SHIN_DEG,
  SPEED_M_S,
  type Setup,
  type StandupFigures,
} from "./simulate/standup";
import { SIDE } from "./stage";
import { StandupComputed, StandupModel, StandupTrick } from "./standup-sections";
import { CentreChart, StandupView } from "./standup-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a try is drawn, s: all the way up, off the seat and back down, or over the toes. */
const TRY_S = { up: 2.2, back: 1.1, forward: 1.6 } as const;
/** How far off the seat a vain try gets, how far up one that tips over, and by how many degrees it tips. */
const DRAWN = { lifted: 0.1, halfway: 0.45, tilt: 14 } as const;
/** The preview: a vain try, the lean to `lean`, the rise, a rest; the seconds at which each ends. */
const PREVIEW = { tried: 1.1, leant: 2.2, risen: 4.4, loop: 6.5, lean: 46 } as const;
/** The button for a swing: this lean at this speed. */
const SWING = { lean_deg: 30, speed_m_s: 0.4 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The speed that is enough, up to the slider's next step: rounded to the nearest, the figure shown could be too little. */
const enoughSpeed = (needed: number) => Math.max(0, Math.ceil(100 * needed - 1e-9) / 100);
/** From 0 to 1, slow at both ends. */
const eased = (share: number) => {
  const u = clamp(share, [0, 1]);
  return u * u * (3 - 2 * u);
};

/** The figure `t` seconds into a try: how far up, and how far over the toes; null is before any try. */
function drawnAt(verdict: StandupFigures["verdict"], t: number | null): { risen: number; tilt: number } {
  if (t === null) return { risen: 0, tilt: 0 };
  const share = clamp(t / TRY_S[verdict], [0, 1]);
  if (verdict === "up") return { risen: eased(share), tilt: 0 };
  if (verdict === "back") return { risen: share < 1 ? DRAWN.lifted * Math.sin(Math.PI * share) : 0, tilt: 0 };
  return { risen: DRAWN.halfway * eased(share), tilt: DRAWN.tilt * share * share };
}

/** The preview's lean and rise at `clock` seconds. */
function previewAt(clock: number): { lean_deg: number; risen: number } {
  const t = clock % PREVIEW.loop;
  if (t < PREVIEW.tried) return { lean_deg: 0, risen: drawnAt("back", t).risen };
  const lean_deg = PREVIEW.lean * eased((t - PREVIEW.tried) / (PREVIEW.leant - PREVIEW.tried));
  return { lean_deg, risen: eased((t - PREVIEW.leant) / (PREVIEW.risen - PREVIEW.leant)) };
}

/**
 * Getting up from a chair (`experiments.standup`): whether a posture brings the centre of mass over the feet, from the
 * browser port (`simulate/standup.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function StandupPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.standup as StandupRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="standup"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.standup.at.chair")}</p>
          <p>{t("experiments.standup.at.you")}</p>
        </>
      }
      whatHappens={<StandupModel />}
      computed={<StandupComputed />}
      sweetSpot={<StandupTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StandupPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Someone who tries with a straight back, leans forward and gets up, again and again, for the overview. */
export function StandupPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.standup as StandupRequest | undefined;
  return start ? <Preview start={start} paused={paused} /> : <PreviewPending />;
}

function Preview({ start, paused }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const { lean_deg, risen } = previewAt(clock);
  return <StandupView setup={{ ...start, lean_deg }} risen={risen} tilt={0} />;
}

/** Which of the status lines holds. */
function statusKind(setup: Setup, now: StandupFigures): string {
  if (now.verdict === "forward") return "forward";
  if (now.verdict === "back") {
    if (setup.speed_m_s > 0) return "back_swing";
    return now.needed_deg === null ? "back_feet" : "back";
  }
  if (now.ahead_m < -1e-9) return "swing";
  return now.ahead_m < 0.005 ? "edge" : "up";
}

function Status({ setup, now }: { setup: Setup; now: StandupFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.standup.play.status.${statusKind(setup, now)}`, {
        away: n(100 * Math.abs(now.ahead_m), 1),
        lean: n(now.needed_deg ?? 0, 0),
        speed: n(setup.speed_m_s, 2),
        needed: n(enoughSpeed(now.needed_m_s), 2),
      })}
    </p>
  );
}

/** Four postures to choose from: the straight back, the lean that is just enough, feet under the knees, a swing. */
function Choices({ now, onChange }: { now: StandupFigures; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  // Rounded up to the slider's step: rounded down, the centre would stay behind the heels.
  const enough = clamp(Math.ceil((now.needed_deg ?? 0) - 1e-9), LEAN_DEG);
  const choices: [string, Partial<Setup>, boolean?][] = [
    ["straight", { lean_deg: 0, speed_m_s: 0 }],
    // Where even the furthest lean is too little, the button would promise too much.
    ["enough", { lean_deg: enough, speed_m_s: 0 }, now.needed_deg === null],
    ["swing", SWING],
    ["square", { shin_deg: 0 }],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {choices.map(([key, next, disabled]) => (
        <Button key={key} variant="secondary" size="sm" disabled={disabled} onClick={() => onChange(next)}>
          {t(`experiments.standup.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.standup.play.${key}`);
  const slider = (
    key: "lean" | "shins" | "speed" | "seat" | "load",
    value: number,
    range: readonly [number, number],
    set: (v: number) => Partial<Setup>,
    look: { unit: string; step: number; digits: number; marks?: number[] },
  ) => (
    <SliderField
      label={p(key)}
      value={value}
      min={range[0]}
      max={range[1]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange(set(clamp(v, range)))}
      {...look}
    />
  );
  return (
    <>
      {slider("lean", setup.lean_deg, LEAN_DEG, (lean_deg) => ({ lean_deg }), {
        unit: "°",
        step: 1,
        digits: 0,
        marks: [46],
      })}
      {slider("shins", setup.shin_deg, SHIN_DEG, (shin_deg) => ({ shin_deg }), {
        unit: "°",
        step: 1,
        digits: 0,
        marks: [20],
      })}
      {slider("speed", setup.speed_m_s, SPEED_M_S, (speed_m_s) => ({ speed_m_s }), {
        unit: "m/s",
        step: 0.01,
        digits: 2,
        marks: [0.4],
      })}
      {slider("seat", setup.seat_cm, SEAT_CM, (seat_cm) => ({ seat_cm }), {
        unit: "cm",
        step: 1,
        digits: 0,
        marks: [40],
      })}
      {slider("load", setup.load_kg, LOAD_KG, (load_kg) => ({ load_kg }), {
        unit: "kg",
        step: 1,
        digits: 0,
        marks: [10],
      })}
      <ToggleGroup
        label={p("load_at")}
        labelPlacement="above"
        size="sm"
        value={setup.load_at}
        onChange={(v: Setup["load_at"]) => onChange({ load_at: v })}
        options={[
          { value: "back", label: p("on_back") },
          { value: "hands", label: p("in_hands") },
        ]}
      />
    </>
  );
}

function Tiles({ now }: { now: StandupFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.standup.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "ahead",
          label: p("ahead"),
          value: 100 * now.ahead_m,
          digits: 1,
          unit: "cm",
          tone: now.ahead_m < -1e-9 ? "warning" : "neutral",
          note: p("ahead_note"),
        },
        {
          key: "needed",
          label: p("needed"),
          value: now.needed_deg,
          digits: 1,
          unit: "°",
          note: now.needed_deg === null ? p("needed_none") : p("needed_note"),
        },
        {
          key: "needed_speed",
          label: p("needed_speed"),
          value: enoughSpeed(now.needed_m_s),
          digits: 2,
          unit: "m/s",
        },
        { key: "knee", label: p("knee"), value: now.knee_nm, digits: 0, unit: "N·m", note: p("joint_note") },
        { key: "hip", label: p("hip"), value: now.hip_nm, digits: 0, unit: "N·m", note: p("joint_note") },
        { key: "sum", label: p("sum"), value: now.sum_nm, digits: 0, unit: "N·m", note: p("sum_note") },
      ]}
    />
  );
}

function StandupPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  // Seconds into a try; null while nobody has tried from this posture.
  const [tried, setTried] = useState<number | null>(null);
  const now = figures(setup);
  const whole = TRY_S[now.verdict];
  const { risen, tilt } = drawnAt(now.verdict, tried);

  useFrameLoop(tried !== null && tried < whole, (dt) => {
    setTried((was) => (was === null ? null : Math.min(whole, was + dt)));
  });

  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setTried(null);
  };

  // A check case's "Set it up": its posture, sitting or standing.
  useCheckSetting("standup", (setting) => {
    const n = (key: Exclude<keyof Setup, "load_at">) => settingNumber(setting, key, setup[key]);
    change({
      lean_deg: n("lean_deg"),
      shin_deg: n("shin_deg"),
      seat_cm: n("seat_cm"),
      speed_m_s: n("speed_m_s"),
      load_kg: n("load_kg"),
      load_at: setting.load_at === "hands" ? "hands" : "back",
    });
    // The case about a standing body leans enough to get up, and is shown at the top.
    if (settingNumber(setting, "risen", 0) === 1) setTried(TRY_S.up);
    return true;
  });

  const p = (key: string) => t(`experiments.standup.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          {/* Without motion for a reader who asked for that: straight to the try's end. */}
          <Button size="sm" onClick={() => setTried(startsRunning() ? 0 : whole)}>
            {p("play.try")}
          </Button>
          <Button variant="secondary" size="sm" disabled={tried === null} onClick={() => setTried(null)}>
            {p("play.sit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices now={now} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <StandupView setup={setup} risen={risen} tilt={tilt} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CentreChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} now={now} />
          <Sliders setup={setup} onChange={change} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
