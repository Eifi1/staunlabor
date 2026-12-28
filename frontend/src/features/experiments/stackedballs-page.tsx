import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StackedballsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stackedballs";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, ROOF_M, UPPER_G, type Setup, type StackFigures } from "./simulate/stackedballs";
import { StackedballsComputed, StackedballsModel, StackedballsTrick } from "./stackedballs-sections";
import { HitsView, RatioChart, SceneView } from "./stackedballs-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drop is shown this many times slower than in truth. */
const SLOW = 3;
/** How long the preview stays at the small ball's highest point, in seconds shown, before it begins anew. */
const PREVIEW_REST_S = 1.5;
/** Climbs below this many drops are told as lower than the fall: 1.0 is what the page would print from here on. */
const AS_HIGH = 0.95;
const NBSP = "\u00a0";
/** The sliders' reach, inside the port's bounds: a number typed beyond it is taken back, or the port would refuse to answer. */
const DROP_M = [0.3, 2.5] as const;
const LOWER_G = [200, 700] as const;
const BOUNCE = [0.5, 1] as const;
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

type Bounces = "real" | "springy";
const SPRINGY = { floor_e: 1, ball_e: 1 } as const;

/**
 * The small ball on the big one (`experiments.stackedballs`): the reader drops both together and sees how high the small one climbs, from the
 * browser port (`simulate/stackedballs.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StackedballsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stackedballs as StackedballsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="stackedballs"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stackedballs.at.drop")}</p>
          <p>{t("experiments.stackedballs.at.page")}</p>
        </>
      }
      whatHappens={<StackedballsModel />}
      computed={<StackedballsComputed />}
      sweetSpot={<StackedballsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StackedballsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two balls fall and the small one shoots above the roof, again and again, for the overview. */
export function StackedballsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stackedballs as StackedballsRequest | undefined;
  if (!start) return <PreviewPending />;
  return <StackedballsPlay start={start} preview paused={paused} />;
}

/** What comes of the drop, in the model: the climb beside the fall, and whether it goes above the roof. */
function useStatus(setup: Setup, shown: StackFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const metres = (m: number, digits: number) => `${formatNumber(m, digits, locale)}${NBSP}m`;
  const key = shown.times < AS_HIGH ? "lower" : shown.top_m > ROOF_M ? "over" : "under";
  return t(`experiments.stackedballs.play.status.${key}`, {
    drop: metres(setup.drop_m, 2),
    climb: metres(shown.climb_m, 2),
    times: formatNumber(shown.times, 1, locale),
    top: metres(shown.top_m, 2),
    roof: metres(ROOF_M, 0),
  });
}

function StackedballsSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stackedballs.play.${key}`);
  return (
    <>
      <SliderField
        label={p("drop")}
        unit="m"
        value={setup.drop_m}
        min={DROP_M[0]}
        max={DROP_M[1]}
        step={0.05}
        digits={2}
        hint={p("drop_hint")}
        onChange={(v) => onChange({ ...setup, drop_m: clamp(v, DROP_M) })}
      />
      <SliderField
        label={p("lower")}
        unit="g"
        value={setup.lower_g}
        min={LOWER_G[0]}
        max={LOWER_G[1]}
        step={10}
        digits={0}
        hint={p("lower_hint")}
        onChange={(v) => onChange({ ...setup, lower_g: clamp(v, LOWER_G) })}
      />
      <SliderField
        label={p("upper")}
        unit="g"
        value={setup.upper_g}
        min={UPPER_G[0]}
        max={UPPER_G[1]}
        step={1}
        digits={0}
        hint={p("upper_hint")}
        onChange={(v) => onChange({ ...setup, upper_g: clamp(v, UPPER_G) })}
      />
      <SliderField
        label={p("floor_e")}
        unit=""
        value={setup.floor_e}
        min={BOUNCE[0]}
        max={BOUNCE[1]}
        step={0.01}
        digits={2}
        hint={p("floor_e_hint")}
        onChange={(v) => onChange({ ...setup, floor_e: clamp(v, BOUNCE) })}
      />
      <SliderField
        label={p("ball_e")}
        unit=""
        value={setup.ball_e}
        min={BOUNCE[0]}
        max={BOUNCE[1]}
        step={0.01}
        digits={2}
        hint={p("ball_e_hint")}
        onChange={(v) => onChange({ ...setup, ball_e: clamp(v, BOUNCE) })}
      />
    </>
  );
}

function StackedballsTiles({ shown }: { shown: StackFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stackedballs.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "times", label: p("times_tile"), value: shown.times, digits: 1, unit: "×" },
        { key: "limit", label: p("limit_tile"), value: shown.limit_times, digits: 1, unit: "×" },
        { key: "alone", label: p("alone_tile"), value: shown.alone_m, digits: 2, unit: "m" },
        { key: "lower", label: p("lower_tile"), value: shown.lower_climb_m, digits: 2, unit: "m" },
        { key: "upper_pct", label: p("upper_pct_tile"), value: shown.upper_pct, digits: 0, unit: "%" },
        { key: "lower_pct", label: p("lower_pct_tile"), value: shown.lower_pct, digits: 0, unit: "%" },
        { key: "lost_floor", label: p("lost_floor_tile"), value: shown.lost_floor_pct, digits: 0, unit: "%" },
        { key: "lost_balls", label: p("lost_balls_tile"), value: shown.lost_balls_pct, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** Which of the two pairs of bounces is set, if either. */
function bouncesOf(setup: Setup, start: Setup): Bounces | "" {
  const is = (e: Pick<Setup, "floor_e" | "ball_e">) => setup.floor_e === e.floor_e && setup.ball_e === e.ball_e;
  return is(start) ? "real" : is(SPRINGY) ? "springy" : "";
}

function StackedballsPlay({ start, preview = false, paused = false }: { start: StackedballsRequest } & PreviewMode) {
  const { t } = useTranslation();
  // It waits for the reader: letting go is his.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  const [elapsed, setElapsed] = useState(0);
  const shown = figures(setup);
  const seconds = Math.min(shown.end_s, elapsed);
  const ended = seconds >= shown.end_s;
  const status = useStatus(setup, shown);

  useFrameLoop(running && (preview || !ended), (dt) =>
    setElapsed((before) => {
      const next = before + dt / SLOW;
      return preview && next > shown.end_s + PREVIEW_REST_S / SLOW ? 0 : next;
    }),
  );

  /** Other balls or another height: both are held up again. */
  const change = (next: Setup) => {
    setRunning(false);
    setElapsed(0);
    setSetup(next);
  };

  // A check case's "Set it up".
  useCheckSetting("stackedballs", (setting) => {
    if (preview) return false;
    change({
      drop_m: settingNumber(setting, "drop_m", setup.drop_m),
      lower_g: settingNumber(setting, "lower_g", setup.lower_g),
      upper_g: settingNumber(setting, "upper_g", setup.upper_g),
      floor_e: settingNumber(setting, "floor_e", setup.floor_e),
      ball_e: settingNumber(setting, "ball_e", setup.ball_e),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} seconds={seconds} slow={SLOW} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.stackedballs.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            started={seconds > 0}
            disabled={ended}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => setElapsed(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...setup, upper_g: clamp(shown.stop_g, UPPER_G) })}
          >
            {p("stop")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("bounces")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={bouncesOf(setup, start)}
            onChange={(chosen: string) => {
              const { floor_e, ball_e } = chosen === "springy" ? SPRINGY : start;
              if (chosen) change({ ...setup, floor_e, ball_e });
            }}
            options={(["real", "springy"] as const).map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HitsView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stackedballs.hits.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RatioChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stackedballs.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StackedballsSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <StackedballsTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
