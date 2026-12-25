import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpinhabitatRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spinhabitat";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEIGHT_M,
  PROPOSALS_RPM,
  RADIUS_M,
  RPM,
  SPEED_M_S,
  THROWS,
  type HabitatFigures,
  type Setup,
  type Throw,
} from "./simulate/spinhabitat";
import { SpinhabitatComputed, SpinhabitatModel, SpinhabitatTrick } from "./spinhabitat-sections";
import { lengthText, RingView, TurnsChart, type Seen } from "./spinhabitat-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [0.25, 1, 4] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview: a quarter of the ball's pace, and how long it lies before the next, s of the flight. */
const PREVIEW = { rate: 0.25, rest: 0.4 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    locale,
    p: (key: string, o?: Record<string, string>) => t(`experiments.spinhabitat.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The ring and the ball a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    radius_m: settingNumber(setting, "radius_m", now.radius_m),
    rpm: settingNumber(setting, "rpm", now.rpm),
    height_m: settingNumber(setting, "height_m", now.height_m),
    throw: THROWS.find((kind) => kind === setting.throw) ?? now.throw,
    speed_m_s: settingNumber(setting, "speed_m_s", now.speed_m_s),
  };
}

/** How long the ball is watched, s: till it lands, or for one turn of the ring if it does not or drifts too long. */
const watched = (setup: Setup, shown: HabitatFigures) => shown.lands_s ?? 60 / setup.rpm;

/**
 * Weight made by turning (`experiments.spinhabitat`): a turning ring in space whose size and turning the reader sets,
 * and a ball let go or thrown in it, from the browser port (`simulate/spinhabitat.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpinhabitatPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spinhabitat as SpinhabitatRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spinhabitat"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spinhabitat.at.ring")}</p>
          <p>{t("experiments.spinhabitat.at.ball")}</p>
        </>
      }
      whatHappens={<SpinhabitatModel />}
      computed={<SpinhabitatComputed />}
      sweetSpot={<SpinhabitatTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpinhabitatPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ball let go in the page's ring, again and again, for the overview. */
export function SpinhabitatPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spinhabitat as SpinhabitatRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = figures(start);
  const end = watched(start, shown);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt * PREVIEW.rate) % (end + PREVIEW.rest)));
  return <RingView setup={start} shown={shown} seen="inside" clock={Math.min(clock, end)} end={end} />;
}

/** What the reader is told: where the ball lands, and how many proposals allow this turning. */
function useStatus(shown: HabitatFigures): string {
  const { p, n, locale } = useWords();
  const { offset_m: offset, lands_s: lands, allowed_by: allowed } = shown;
  const of = PROPOSALS_RPM.length;
  const turning = p(`status.${allowed === of ? "all" : allowed === 0 ? "none" : "some"}`, { k: n(allowed, 0) });
  if (offset === null || lands === null) return `${p(shown.still ? "status.never" : "status.drifts")} ${turning}`;
  const where = Math.abs(offset) < 0.005 ? "feet" : offset < 0 ? "behind" : "ahead";
  return `${p(`status.${where}`, { d: lengthText(offset, locale), s: n(lands, 2) })} ${turning}`;
}

/** The ring's size and turning, the hand's height and the throw's speed. */
function SpinhabitatSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("radius")}
        unit="m"
        value={setup.radius_m}
        min={RADIUS_M[0]}
        max={RADIUS_M[1]}
        step={1}
        digits={0}
        log
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_m: clamp(v, RADIUS_M) })}
      />
      <SliderField
        label={p("rpm")}
        unit="1/min"
        value={setup.rpm}
        min={RPM[0]}
        max={RPM[1]}
        step={0.1}
        digits={2}
        readoutClassName="w-36"
        hint={p("rpm_hint")}
        onChange={(v) => onChange({ rpm: clamp(v, RPM) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.1}
        digits={2}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.1}
        digits={2}
        readoutClassName="w-36"
        disabled={setup.throw === "drop"}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
    </>
  );
}

function SpinhabitatTiles({ shown }: { shown: HabitatFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "feet", label: p("feet_tile"), value: shown.feet_g, digits: 2, unit: "g" },
        {
          key: "head",
          label: p("head_tile"),
          value: shown.head_g,
          digits: 2,
          unit: "g",
          note: p("head_note", { percent: n(100 * shown.head_less, 1) }),
        },
        { key: "rim", label: p("rim_tile"), value: shown.rim_m_s, digits: 1, unit: "m/s" },
        { key: "drop", label: p("drop_tile"), value: 100 * shown.drop_m, digits: 0, unit: "cm" },
        { key: "one", label: p("one_tile"), value: shown.one_g_radius_m, digits: 0, unit: "m" },
      ]}
    />
  );
}

/** What is done with the ball, from where it is watched, how fast, and the two buttons that set the ring or the throw. */
function SpinhabitatChoices({
  setup,
  shown,
  onChange,
  seen,
  onSeen,
  speed,
  onSpeed,
}: {
  setup: Setup;
  shown: HabitatFigures;
  onChange: (change: Partial<Setup>) => void;
  seen: Seen;
  onSeen: (seen: Seen) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("seen")}
        labelPlacement="above"
        size="sm"
        value={seen}
        onChange={(v: Seen) => onSeen(v)}
        options={[
          { value: "inside", label: p("inside") },
          { value: "outside", label: p("outside") },
        ]}
      />
      <ToggleGroup
        label={p("throw")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.throw}
        onChange={(v: Throw) => onChange({ throw: v })}
        options={THROWS.map((kind) => ({ value: kind, label: p(`throws.${kind}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
      <Button variant="secondary" size="sm" onClick={() => onChange({ rpm: clamp(shown.one_g_rpm, RPM) })}>
        {p("one_g")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={shown.hand_m_s > SPEED_M_S[1]}
        onClick={() => onChange({ throw: "against", speed_m_s: shown.hand_m_s })}
      >
        {p("float")}
      </Button>
    </div>
  );
}

function SpinhabitatPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [seen, setSeen] = useState<Seen>("inside");
  const [speed, setSpeed] = useState<Speed>(0.25);
  const [clock, setClock] = useState(0);
  // The clock as the frames add to it: several can come before React draws again.
  const time = useRef(0);
  const shown = figures(setup);
  const end = watched(setup, shown);
  const status = useStatus(shown);

  const moveTo = (s: number) => {
    time.current = s;
    setClock(s);
  };

  useFrameLoop(running, (dt) => {
    moveTo(Math.min(time.current + dt * speed, end));
    if (time.current >= end) setRunning(false);
  });

  /** Another ring or throw: the ball leaves the hand afresh. */
  const letGo = (next: Setup) => {
    setSetup(next);
    moveTo(0);
    setRunning(true);
  };
  const change = (part: Partial<Setup>) => letGo({ ...setup, ...part });

  // A check case's "Set it up": its ring, the hand's height and the throw.
  useCheckSetting("spinhabitat", (setting) => {
    letGo(setupFrom(setup, setting));
    return true;
  });

  /** Run from the start again where the ball is already down. */
  const play = (on: boolean) => {
    if (on && clock >= end) moveTo(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play} started={clock > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpinhabitatChoices
            setup={setup}
            shown={shown}
            onChange={change}
            seen={seen}
            onSeen={setSeen}
            speed={speed}
            onSpeed={setSpeed}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RingView setup={setup} shown={shown} seen={seen} clock={clock} end={end} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${seen}`)}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TurnsChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spinhabitat.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpinhabitatSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SpinhabitatTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
