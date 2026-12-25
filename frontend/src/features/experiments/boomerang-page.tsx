import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BoomerangRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoomerangComputed, BoomerangModel, BoomerangTrick } from "./boomerang-sections";
import { FlightView, LeanChart } from "./boomerang-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/boomerang";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLIMB_DEG,
  figures,
  flight,
  LEAN_DEG,
  LIFT,
  MASS_G,
  SPEED_MS,
  SPIN_REV_S,
  type BoomerangFigures,
  type Flight,
  type Throw,
} from "./simulate/boomerang";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a flight's end is shown before the same throw starts again, seconds. */
const REST_S = 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The boomerang that comes back (`experiments.boomerang`): one throw in real time, from above, from the
 * side and from behind, from the browser port (`simulate/boomerang.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BoomerangPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.boomerang as BoomerangRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="boomerang"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.boomerang.at.wood")}</p>
          <p>{t("experiments.boomerang.at.origin")}</p>
          <p>{t("experiments.boomerang.at.you")}</p>
        </>
      }
      whatHappens={<BoomerangModel />}
      computed={<BoomerangComputed />}
      sweetSpot={<BoomerangTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BoomerangPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw again and again, for the overview. */
export function BoomerangPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boomerang as BoomerangRequest | undefined;
  return start ? <BoomerangPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the throw ends, where and when. */
function useStatus(flown: Flight): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const end = flown.moments[flown.moments.length - 1];
  return t(`experiments.boomerang.play.status.${flown.ended}`, {
    t: n(end.t_s, 1),
    far: n(flown.farthest_m, 1),
    miss: n(flown.miss_m, 1),
    lean: n(end.lean_deg, 0),
  });
}

/** The four throws that show what it takes: a good one, and three that lack one thing each. */
function BoomerangThrows({ start, onChange }: { start: Throw; onChange: (next: Throw) => void }) {
  const { t } = useTranslation();
  const throws: { key: string; change: Partial<Throw> }[] = [
    { key: "good", change: {} },
    { key: "flat", change: { lean_deg: 90 } },
    { key: "slack", change: { spin_rev_s: 10 } },
    { key: "stick", change: { lift: 0 } },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {throws.map(({ key, change }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange({ ...start, ...change })}>
          {t(`experiments.boomerang.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function BoomerangSliders({ thrown, onChange }: { thrown: Throw; onChange: (next: Throw) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.boomerang.play.${key}`);
  const sliders: {
    key: keyof Throw;
    label: string;
    unit: string;
    range: readonly [number, number];
    step: number;
    digits: number;
  }[] = [
    { key: "speed_ms", label: "speed", unit: "m/s", range: SPEED_MS, step: 0.5, digits: 1 },
    { key: "spin_rev_s", label: "spin", unit: "1/s", range: SPIN_REV_S, step: 0.5, digits: 1 },
    { key: "lean_deg", label: "lean", unit: "°", range: LEAN_DEG, step: 1, digits: 0 },
    { key: "climb_deg", label: "climb", unit: "°", range: CLIMB_DEG, step: 1, digits: 0 },
    { key: "mass_g", label: "mass", unit: "g", range: MASS_G, step: 1, digits: 0 },
    { key: "lift", label: "lift", unit: "", range: LIFT, step: 0.01, digits: 2 },
  ];
  return (
    <>
      {sliders.map(({ key, label, unit, range, step, digits }) => (
        <SliderField
          key={key}
          label={p(label)}
          unit={unit}
          value={thrown[key]}
          min={range[0]}
          max={range[1]}
          step={step}
          digits={digits}
          hint={p(`${label}_hint`)}
          onChange={(v) => onChange({ ...thrown, [key]: clamp(v, range) })}
        />
      ))}
    </>
  );
}

function BoomerangTiles({ flown, shown }: { flown: Flight; shown: BoomerangFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.boomerang.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <Figures
      tiles={[
        { key: "far", label: p("far_tile"), value: flown.farthest_m, digits: 1, unit: "m" },
        { key: "high", label: p("high_tile"), value: flown.highest_m, digits: 1, unit: "m" },
        {
          key: "radius",
          label: p("radius_tile"),
          value: shown.radius_m,
          digits: 1,
          unit: "m",
          note: shown.radius_m === null ? p("no_circle") : undefined,
        },
        {
          key: "spin",
          label: p("circle_spin_tile"),
          value: shown.radius_m === null ? null : shown.circle_spin_rev_s,
          digits: 1,
          unit: "1/s",
        },
        {
          key: "lift",
          label: p("lift_tile"),
          value: shown.lift_n,
          digits: 1,
          unit: "N",
          note: p("lift_note", { weight: n(shown.weight_n, 1) }),
        },
        {
          key: "top",
          label: p("top_tile"),
          value: shown.top_ms,
          digits: 1,
          unit: "m/s",
          note: p("top_note", { bottom: n(shown.bottom_ms, 1) }),
        },
      ]}
    />
  );
}

function BoomerangPlay({ start, preview = false, paused = false }: { start: BoomerangRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [thrown, setThrown] = useState<Throw>(start);
  const flown = useMemo(() => flight(thrown), [thrown]);
  const shown = useMemo(() => figures(thrown), [thrown]);
  const status = useStatus(flown);
  const lasts = flown.moments[flown.moments.length - 1].t_s;
  // Past the end the flight stands complete: so it starts as a still preview, and for a reader who
  // asked for reduced motion.
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? Infinity : 0));
  const now = Math.min(clock, lasts);

  useFrameLoop(running, (dt) => setClock((was) => (was >= lasts + REST_S ? 0 : was + dt)));

  /** A new throw is seen from the hand on; while nothing runs, it stands complete. */
  const change = (next: Throw) => {
    setThrown(next);
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its throw.
  useCheckSetting("boomerang", (setting) => {
    if (preview) return false;
    const n = (key: keyof Throw) => settingNumber(setting, key, thrown[key]);
    change({
      speed_ms: n("speed_ms"),
      spin_rev_s: n("spin_rev_s"),
      lean_deg: n("lean_deg"),
      climb_deg: n("climb_deg"),
      mass_g: n("mass_g"),
      lift: n("lift"),
    });
    return true;
  });

  const scene = <FlightView flown={flown} weight={shown.weight_n} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.boomerang.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <BoomerangThrows start={start} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LeanChart flown={flown} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.boomerang.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BoomerangSliders thrown={thrown} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BoomerangTiles flown={flown} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
