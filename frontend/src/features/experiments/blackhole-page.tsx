import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BlackholeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BlackholeComputed, BlackholeModel, BlackholeTrick } from "./blackhole-sections";
import { SceneView, SkyView, lengthOf } from "./blackhole-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blackhole";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CRITICAL,
  HOLES,
  MOST_AIM,
  figures,
  ray,
  type BlackholeFigures,
  type Hole,
  type Setup,
} from "./simulate/blackhole";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the light runs across the drawing, the hole's radii a second, and how long it then rests, as a way. */
const SPEED = 6;
const REST = 6;
/** The button's ray that goes once round and gets away again. */
const ONCE_ROUND = 2.6;
const HOLE_NAMES = Object.keys(HOLES) as Hole[];

/**
 * The black hole (`experiments.blackhole`): a ray of light aimed past it that
 * is bent, runs round it or never comes back, and the dark disc one sees for
 * it, from the browser port (`simulate/blackhole.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BlackholePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.blackhole as BlackholeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="blackhole"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blackhole.at.hole")}</p>
          <p>{t("experiments.blackhole.at.page")}</p>
        </>
      }
      whatHappens={<BlackholeModel />}
      computed={<BlackholeComputed />}
      sweetSpot={<BlackholeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlackholePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ray that goes once round the hole and gets away, for the overview. */
export function BlackholePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blackhole as BlackholeRequest | undefined;
  return start ? <BlackholePlay start={{ ...start, aim: ONCE_ROUND }} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence tells what becomes of the ray. */
function statusKey(aim: number, { fate, turn_deg }: BlackholeFigures): string {
  if (fate === "round") return "round";
  if (turn_deg === null) return aim === 0 ? "straight" : "in";
  if (turn_deg >= 360) return "once";
  return turn_deg >= 180 ? "back" : "away";
}

function BlackholeTiles({ hole, shown }: { hole: Hole; shown: BlackholeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.blackhole.play.${key}`, values);
  const gone = shown.fate === "in" ? p("gone") : undefined;
  // As the papers print the rings: 51.8 ± 2.3 and 42 ± 3.
  const digits = hole === "sgra" ? 1 : 0;
  return (
    <Figures
      tiles={[
        {
          key: "turn",
          label: p("turn_tile"),
          value: shown.turn_deg,
          digits: 0,
          unit: "°",
          note: shown.fate === "round" ? p("endless") : gone,
        },
        { key: "nearest", label: p("nearest_tile"), value: shown.nearest, digits: 2, unit: "rₛ", note: gone },
        {
          key: "horizon",
          label: p("horizon_tile"),
          value: shown.horizon_gm,
          digits,
          unit: p("million_km"),
        },
        {
          key: "shadow",
          label: p("shadow_tile"),
          value: shown.shadow_uas,
          digits: 0,
          unit: "µas",
          note: p("ring_note", {
            ring: formatNumber(shown.ring_uas, digits, locale),
            error: formatNumber(shown.ring_error_uas, digits, locale),
          }),
        },
      ]}
    />
  );
}

function BlackholePlay({ start, preview = false, paused = false }: { start: BlackholeRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [now, setNow] = useState<Setup>(start);
  const path = useMemo(() => ray(now.aim).path, [now.aim]);
  const length = useMemo(() => lengthOf(path), [path]);
  const shown = useMemo(() => figures(now), [now]);
  // Where nothing may move by itself, the ray stands there whole from the start.
  const [run, setRun] = useState(() => (preview || startsRunning() ? 0 : length));

  useFrameLoop(running, (dt) => setRun((was) => (was > length + REST ? 0 : was + SPEED * dt)));

  /** Another ray: sent off anew while the light runs, shown whole while it stands. */
  const set = (next: Setup) => {
    if (next.aim !== now.aim) setRun(running ? 0 : Infinity);
    setNow(next);
  };

  // A check case's "Set it up": its ray and its hole, the ray shown whole.
  useCheckSetting("blackhole", (setting) => {
    if (preview) return false;
    setRunning(false);
    setRun(Infinity);
    setNow({
      aim: settingNumber(setting, "aim", now.aim),
      hole: HOLE_NAMES.find((hole) => hole === setting.hole) ?? now.hole,
    });
    return true;
  });

  if (preview) return <SceneView aim={now.aim} path={path} run={run} />;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.blackhole.play.${key}`, values);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setNow(start);
              setRun(0);
            }}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={() => set({ ...now, aim: ONCE_ROUND })}>
            {p("once")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...now, aim: CRITICAL })}>
            {p("circle")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("hole")}
            labelPlacement="above"
            size="sm"
            value={now.hole}
            onChange={(hole: Hole) => set({ ...now, hole })}
            options={HOLE_NAMES.map((hole) => ({ value: hole, label: p(`hole_${hole}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SceneView aim={now.aim} path={path} run={run} onAim={(aim) => set({ ...now, aim })} />
            <figcaption className="text-center text-caption text-muted">{p("caption_scene")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SkyView aim={now.aim} name={p(`hole_${now.hole}`)} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_sky")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("aim")}
            unit="rₛ"
            value={now.aim}
            min={0}
            max={MOST_AIM}
            step={0.01}
            digits={3}
            marks={[CRITICAL]}
            hint={p("aim_hint")}
            onChange={(v) => set({ ...now, aim: Math.min(MOST_AIM, Math.max(0, v)) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKey(now.aim, shown)}`, {
              turn: formatNumber(shown.turn_deg ?? 0, 0, locale),
              nearest: formatNumber(shown.nearest ?? 0, 2, locale),
            })}
          </p>
          <BlackholeTiles hole={now.hole} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
