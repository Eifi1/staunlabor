import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SquidjetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/squidjet";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BODY_KG,
  WATCH_S,
  figures,
  momentAt,
  phaseAt,
  swimPath,
  type Moment,
  type Phase,
  type Swim,
  type SwimFigures,
} from "./simulate/squidjet";
import { SquidjetComputed, SquidjetModel, SquidjetTrick } from "./squidjet-sections";
import { SceneView, SpeedView } from "./squidjet-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.1 | 0.25;
/** No faster: at its real pace the ruler's marks would flicker past. */
const SPEEDS: readonly Speed[] = [0.1, 0.25];

/** The sliders in the order they stand in, in the unit shown: by how many of it the engine's unit has. */
const SLIDERS = [
  { key: "water", unit: "%", lowest: 10, highest: 100, by: 100, step: 5, digits: 0 },
  { key: "jet_m_s", unit: "m/s", lowest: 1, highest: 12, by: 1, step: 0.1, digits: 1 },
  { key: "jets", unit: "", lowest: 1, highest: 6, by: 1, step: 1, digits: 0 },
  { key: "drag", unit: "", lowest: 0, highest: 0.5, by: 1, step: 0.01, digits: 2 },
] as const;

const PHASES: readonly Phase[] = ["squeeze", "refill", "glide"];
/** The preview: the page's squid with two squeezes, at a quarter of real time. */
const PREVIEW = { speed: 0.25, jets: 2 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The swim a check case asks for, over the reader's. */
function setupFrom(swim: Swim, setting: CheckSetting): Swim {
  const n = (key: keyof Swim) => settingNumber(setting, key, swim[key]);
  return { water: n("water"), jet_m_s: n("jet_m_s"), drag: n("drag"), jets: n("jets") };
}

type Words = (key: string, o?: Record<string, string>) => string;

/** What is happening: before the first squeeze, on the way and at the end. */
function statusOf(t: Words, swim: Swim, shown: SwimFigures, now: Moment | null, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.squidjet.play.status.${key}`, values);
  if (!now) return say("ready", { water: n(1000 * swim.water * BODY_KG, 0), body: n(1000 * BODY_KG, 0) });
  const values = { t: n(now.t_s, 2), v: n(now.speed_m_s, 1), way: n(now.way_m / shown.length_m, 1) };
  return say(now.t_s >= WATCH_S ? "done" : phaseAt(swim, now.t_s), values);
}

/** The running sentences with the widest numbers they come to. */
function widestOf(t: Words, shown: SwimFigures, locale: string): string[] {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const values = { t: n(WATCH_S, 2), v: n(shown.top_m_s, 1), way: n(shown.end_lengths, 1) };
  return PHASES.map((phase) => t(`experiments.squidjet.play.status.${phase}`, values));
}

/**
 * The squid as a rocket (`experiments.squidjet`): it squeezes water out, is pushed the other way, fills up again and glides on; from the
 * browser port (`simulate/squidjet.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SquidjetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.squidjet as SquidjetRequest | undefined) ?? null;
  const [chosen, setSwim] = useState<Swim | null>(null);
  const swim = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="squidjet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.squidjet.at.squid")}</p>
          <p>{t("experiments.squidjet.at.act")}</p>
        </>
      }
      whatHappens={<SquidjetModel />}
      computed={<SquidjetComputed />}
      sweetSpot={<SquidjetTrick swim={start} />}
    >
      {defaults.isPending || !swim ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SquidjetPlay swim={swim} onSwim={setSwim} />
      )}
    </ExhibitFrame>
  );
}

/** Two squeezes and the glide after them, again and again, in slow motion, for the overview. */
export function SquidjetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.squidjet as SquidjetRequest | undefined;
  if (!start) return <PreviewPending />;
  return <SquidjetPlay swim={{ ...start, jets: PREVIEW.jets }} preview paused={paused} />;
}

/** What is seen, the sliders and the figures, in the column beside the views. */
function SquidjetControls({
  swim,
  onSwim,
  shown,
  now,
}: {
  swim: Swim;
  onSwim: (next: Swim) => void;
  shown: SwimFigures;
  now: Moment | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.squidjet.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" widest={widestOf(t, shown, locale)}>
        {statusOf(t, swim, shown, now, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, lowest, highest, by, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          value={by * swim[key]}
          onChange={(v) => {
            const value = clamp(v, lowest, highest) / by;
            onSwim({ ...swim, [key]: key === "jets" ? Math.round(value) : value });
          }}
        />
      ))}
      <Figures
        tiles={[
          tile("top", shown.top_m_s, 1, "m/s"),
          tile("lengths", shown.top_lengths, 1, ""),
          tile("second", shown.second_lengths, 1, ""),
          tile("end", shown.end_lengths, 1, ""),
          tile("thrust", shown.thrust_n, 1, "N"),
          tile("weights", shown.thrust_weights, 1, ""),
          tile("work", shown.work_j, 1, "J"),
          tile("kept", 100 * shown.kept, 0, "%"),
          tile("efficiency", 100 * shown.efficiency, 0, "%"),
        ]}
      />
    </>
  );
}

function SquidjetPlay({
  swim,
  onSwim,
  preview = false,
  paused = false,
}: { swim: Swim; onSwim?: (next: Swim) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const { water, jet_m_s, drag, jets } = swim;
  const { shown, path } = useMemo(() => {
    const asked = { water, jet_m_s, drag, jets };
    return { shown: figures(asked), path: swimPath(asked) };
  }, [water, jet_m_s, drag, jets]);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % WATCH_S);
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= WATCH_S) setRunning(false);
    setClock(Math.min(next, WATCH_S));
  });

  /** From rest; for a reader who asked for reduced motion, straight to the end. */
  const go = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : WATCH_S);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= WATCH_S)) go();
    else setRunning(next);
  };
  /** Another squid: at rest and full of water. */
  const change = (next: Swim) => {
    setRunning(false);
    setClock(null);
    onSwim?.(next);
  };

  // A check case's "Set it up": its swim.
  useCheckSetting("squidjet", (setting) => {
    if (preview || !onSwim) return false;
    change(setupFrom(swim, setting));
    return true;
  });

  const now = momentAt(path, clock ?? 0);
  const phase = clock === null || clock >= WATCH_S ? null : phaseAt(swim, clock);
  const scene = <SceneView shown={shown} now={now} phase={phase} />;
  if (preview || !onSwim) return scene;

  const p = (key: string) => t(`experiments.squidjet.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={go}>
            {p("go")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < WATCH_S} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedView swim={swim} shown={shown} path={path} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.squidjet.speed.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SquidjetControls swim={swim} onSwim={change} shown={shown} now={clock === null ? null : now} />
        </div>
      </div>
    </WidgetCard>
  );
}
