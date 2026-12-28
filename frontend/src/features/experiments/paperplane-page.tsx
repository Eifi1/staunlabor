import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PaperplaneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/paperplane";
import { ExhibitFrame } from "./exhibit-frame";
import { PaperplaneComputed, PaperplaneModel, PaperplaneTrick } from "./paperplane-sections";
import { SceneView, WingView } from "./paperplane-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, flight, STEP_S, type Moment, type PlaneFigures, type Throw } from "./simulate/paperplane";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
/** The sliders' ends: the clip in g, the throw's speed in m/s, its direction in degrees. */
const CLIP_G = { lowest: 0, highest: 1.2 } as const;
const SPEED_M_S = { lowest: 1, highest: 5 } as const;
const LAUNCH_DEG = { lowest: -20, highest: 20 } as const;
/** The buttons: no clip, one that lets it glide, too much of one, and the glider thrown hard enough for a loop. */
const THROWS = [
  ["bare", { clip_g: 0, speed_m_s: 2, launch_deg: 0 }],
  ["right", { clip_g: 0.5, speed_m_s: 2, launch_deg: 0 }],
  ["heavy", { clip_g: 1, speed_m_s: 2, launch_deg: 0 }],
  ["loop", { clip_g: 0.5, speed_m_s: 5, launch_deg: 0 }],
] as const;
/** So many earlier throws stay in the picture. */
const KEPT = 2;
/** The preview: the glide between the paths without a clip and with too much of one, and a rest on the ground, s. */
const PREVIEW = { earlier: [THROWS[0][1], THROWS[2][1]], rest: 1.7 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The step a clock shows: the last one from the landing on. */
const stepAt = (way: readonly Moment[], clock: number) =>
  clock >= way[way.length - 1].t ? way.length - 1 : Math.floor(clock / STEP_S + 1e-6);

/** The throw a check case asks for, over the reader's. */
function throwFrom(current: Throw, setting: CheckSetting): Throw {
  return {
    clip_g: settingNumber(setting, "clip_g", current.clip_g),
    speed_m_s: settingNumber(setting, "speed_m_s", current.speed_m_s),
    launch_deg: settingNumber(setting, "launch_deg", current.launch_deg),
  };
}

/** What there is to say: in the hand, on the way with the lift before or behind the centre of mass, and how it went. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: PlaneFigures,
  now: Moment | null,
  landed: boolean,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.paperplane.play.status.${key}`, values);
  if (now === null) return say("ready", { mass: n(100 * (0.5 - shown.mass_at), 0) });
  if (landed) {
    const went = say(shown.kind, { turns: n(shown.turns, 0), angle: n(shown.most_deg, 0) });
    const where = shown.reach_m < 0 ? "behind" : "before";
    return `${went} ${say(where, { time: n(shown.time_s, 1), reach: n(Math.abs(shown.reach_m), 1) })}`;
  }
  const lead = 100 * (now.lift_at - shown.mass_at);
  // `|| 0`: a hair under naught would read −0.0.
  const angle = n(Math.round(10 * now.wind_deg) / 10 || 0, 1);
  if (Math.abs(lead) < 0.5) return say("level", { angle });
  return say(lead > 0 ? "ahead" : "back", { angle, share: n(Math.abs(lead), 0) });
}

/** The widest numbers the sentences on the way come to, so that their lines break where they broke before. */
const ROOM = {
  at: "experiments.paperplane.play.status",
  widest: {
    ahead: { angle: "\u2212180.0", share: "60" },
    back: { angle: "\u2212180.0", share: "60" },
    level: { angle: "\u2212180.0" },
  },
} as const;

/**
 * The paper plane and its nose weight (`experiments.paperplane`): a strip of paper with a clip on its front edge, thrown and flown to
 * the ground, from the browser port (`simulate/paperplane.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function PaperplanePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.paperplane as PaperplaneRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="paperplane"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.paperplane.at.strip")}</p>
          <p>{t("experiments.paperplane.at.clip")}</p>
          <p>{t("experiments.paperplane.at.picture")}</p>
        </>
      }
      whatHappens={<PaperplaneModel />}
      computed={<PaperplaneComputed />}
      sweetSpot={<PaperplaneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PaperplanePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The glide again and again between the two that fail, for the overview. */
export function PaperplanePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.paperplane as PaperplaneRequest | undefined;
  return start ? <PaperplanePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The clip and the throw, what happens and the balance, in the column beside the views. */
function PaperplaneControls({
  thrown,
  onThrow,
  status,
  shown,
}: {
  thrown: Throw;
  onThrow: (next: Throw) => void;
  status: string;
  shown: PlaneFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.paperplane.play.${key}`);
  const slider = (key: keyof Throw, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: thrown[key],
    onChange: (v: number) => onThrow({ ...thrown, [key]: clamp(v, range.lowest, range.highest) }),
  });
  return (
    <>
      <SliderField {...slider("clip_g", "g", CLIP_G)} step={0.01} digits={2} marks={[0.5]} />
      <SliderField {...slider("speed_m_s", "m/s", SPEED_M_S)} step={0.1} digits={1} marks={[2]} />
      <SliderField {...slider("launch_deg", "°", LAUNCH_DEG)} step={1} digits={0} marks={[0]} />
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={ROOM}>
        {status}
      </StatusLine>
      <Figures
        tiles={[
          { key: "mass", label: p("mass"), value: 100 * (0.5 - shown.mass_at), digits: 0, unit: "%" },
          { key: "wind", label: p("wind"), value: shown.wind_deg, digits: 1, unit: "°" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 1 },
          { key: "steady", label: p("steady"), value: shown.steady_m_s, digits: 1, unit: "m/s" },
        ]}
      />
    </>
  );
}

function PaperplanePlay({ start, preview = false, paused = false }: { start: Throw } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [thrown, setThrown] = useState<Throw>(start);
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(1);
  const [earlier, setEarlier] = useState<readonly (readonly Moment[])[]>(() =>
    preview ? PREVIEW.earlier.map((one) => flight(one)) : [],
  );
  const way = useMemo(() => flight(thrown), [thrown]);
  const shown = useMemo(() => figures(thrown, way), [thrown, way]);
  const end = way[way.length - 1].t;
  const landed = clock !== null && clock >= end;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt) % (end + PREVIEW.rest));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** Another plane or throw: in the hand again; one that has landed stays in the picture, dashed. */
  const change = (next: Throw) => {
    if (landed) setEarlier([...earlier, way].slice(-KEPT));
    setRunning(false);
    setClock(null);
    setThrown(next);
  };
  /** Off it goes; for a reader who asked for reduced motion it has landed at once. */
  const launch = (next: Throw) => {
    if (startsRunning()) {
      setClock(0);
      setRunning(true);
    } else {
      const there = flight(next);
      setClock(there[there.length - 1].t);
    }
  };
  const throwAs = (next: Throw) => {
    change(next);
    launch(next);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || landed)) launch(thrown);
    else setRunning(next);
  };

  // A check case's "Set it up": its clip and its throw.
  useCheckSetting("paperplane", (setting) => {
    if (preview) return false;
    change(throwFrom(thrown, setting));
    return true;
  });

  const step = stepAt(way, clock ?? 0);
  const scene = <SceneView way={way} step={step} clipG={thrown.clip_g} earlier={earlier} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.paperplane.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => launch(thrown)}>
            {p("throw")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && !landed} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {THROWS.map(([key, one]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => throwAs(one)}>
                {p(`throws.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WingView now={way[step]} shown={shown} clipG={thrown.clip_g} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.paperplane.wing.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PaperplaneControls
            thrown={thrown}
            onThrow={change}
            status={statusOf(t, shown, clock === null ? null : way[step], landed, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
