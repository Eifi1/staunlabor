import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RubblepileRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rubblepile";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RubblepileComputed, RubblepileModel, RubblepileTrick } from "./rubblepile-sections";
import { PullView, SceneView, SpinChart } from "./rubblepile-views";
import {
  ASTEROIDS,
  DENSITY,
  DIAMETER_M,
  figures,
  PERIOD_H,
  type Asteroid,
  type SpinFigures,
} from "./simulate/rubblepile";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A second on the page is twenty minutes there: at the shortest turn, one hour, once round in three seconds. */
const HOURS_A_SECOND = 1 / 3;
/** The preview: past the barrier, begun a moment after the stones were let go. */
const PREVIEW = { period_h: 2, from: 0.3 } as const;

/** Two asteroids to set up, each with its measured density, kg/m³. */
const KNOWN = [
  { name: "Bennu", density: 1190 },
  { name: "1950 DA", density: 1700 },
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.rubblepile.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The asteroid that flies apart (`experiments.rubblepile`): a heap of rubble seen from above its pole, turned faster until
 * the loose stones at its equator lift off, from the browser port (`simulate/rubblepile.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RubblepilePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rubblepile as RubblepileRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="rubblepile"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rubblepile.at.heap")}</p>
          <p>{t("experiments.rubblepile.at.turn")}</p>
        </>
      }
      whatHappens={<RubblepileModel />}
      computed={<RubblepileComputed />}
      sweetSpot={<RubblepileTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RubblepilePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The stones going up and coming back, again and again, for the overview. */
export function RubblepilePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rubblepile as RubblepileRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Asteroid } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [hours, setHours] = useState<number>(PREVIEW.from);
  const asteroid = useMemo(() => ({ ...start, period_h: PREVIEW.period_h }), [start]);
  const shown = useMemo(() => figures(asteroid), [asteroid]);
  useFrameLoop(running, (dt) => setHours((was) => was + dt * HOURS_A_SECOND));
  return <SceneView asteroid={asteroid} shown={shown} hours={hours} base={0} />;
}

/** What the loose stones do, in words. */
function useStatus(shown: SpinFigures): string {
  const { p, n } = useWords();
  if (shown.needed <= shown.gravity) return p("status.stay", { times: n(shown.gravity / shown.needed, 1) });
  if (shown.highest === null || shown.back_h === null) return p("status.gone");
  return p("status.rise", { highest: n(shown.highest, 2), back: n(shown.back_h, 1) });
}

/** How long one turn takes, how dense the heap is, how large. */
function RubblepileSliders({
  asteroid,
  onChange,
}: {
  asteroid: Asteroid;
  onChange: (change: Partial<Asteroid>) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("period")}
        unit="h"
        value={asteroid.period_h}
        min={PERIOD_H[0]}
        max={PERIOD_H[1]}
        step={0.05}
        digits={2}
        log
        hint={p("period_hint")}
        onChange={(v) => onChange({ period_h: clamp(v, PERIOD_H) })}
      />
      <SliderField
        label={p("density")}
        readoutClassName="w-36"
        unit="kg/m³"
        value={asteroid.density}
        min={DENSITY[0]}
        max={DENSITY[1]}
        step={10}
        digits={0}
        hint={p("density_hint")}
        onChange={(v) => onChange({ density: clamp(v, DENSITY) })}
      />
      <SliderField
        label={p("diameter")}
        unit="m"
        value={asteroid.diameter_m}
        min={DIAMETER_M[0]}
        max={DIAMETER_M[1]}
        step={10}
        digits={0}
        log
        hint={p("diameter_hint")}
        onChange={(v) => onChange({ diameter_m: clamp(v, DIAMETER_M) })}
      />
    </>
  );
}

function RubblepileTiles({ shown }: { shown: SpinFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "barrier", label: p("barrier_tile"), value: shown.barrier_h, digits: 2, unit: "h" },
        { key: "escape", label: p("escape_tile"), value: shown.escape_h, digits: 2, unit: "h" },
        { key: "glued", label: p("glued_tile"), value: shown.glued_h, digits: 2, unit: "h" },
        { key: "ground", label: p("ground_tile"), value: shown.ground_m_s, digits: 2, unit: "m/s" },
        { key: "glue", label: p("glue_tile"), value: shown.glue_pa, digits: 1, unit: "Pa" },
      ]}
    />
  );
}

function RubblepilePlay({ start }: { start: Asteroid }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [asteroid, setAsteroid] = useState<Asteroid>(start);
  const [{ hours, base }, setMoment] = useState({ hours: 0, base: 0 });
  const shown = useMemo(() => figures(asteroid), [asteroid]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => setMoment((was) => ({ ...was, hours: was.hours + dt * HOURS_A_SECOND })));

  /** Another asteroid: its stones lie on the ground again and are let go anew, the heap turned as it just was. */
  const change = (next: Partial<Asteroid>) => {
    setAsteroid({ ...asteroid, ...next });
    setMoment({ hours: 0, base: (base + (2 * Math.PI * hours) / asteroid.period_h) % (2 * Math.PI) });
  };

  // A check case's "Set it up": its density, size and turn.
  useCheckSetting("rubblepile", (setting) => {
    change({
      density: settingNumber(setting, "density", asteroid.density),
      diameter_m: settingNumber(setting, "diameter_m", asteroid.diameter_m),
      period_h: settingNumber(setting, "period_h", asteroid.period_h),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={hours > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMoment({ hours: 0, base: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{p("known")}</span>
            {KNOWN.map(({ name, density }) => (
              <Button
                key={name}
                variant="secondary"
                size="sm"
                onClick={() => change({ density, diameter_m: ASTEROIDS[name][0], period_h: ASTEROIDS[name][1] })}
              >
                {name}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView asteroid={asteroid} shown={shown} hours={hours} base={base} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PullView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rubblepile.pull.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpinChart asteroid={asteroid} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rubblepile.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RubblepileSliders asteroid={asteroid} onChange={change} />
          <RubblepileTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
