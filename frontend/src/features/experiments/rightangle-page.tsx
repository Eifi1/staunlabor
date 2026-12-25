import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RightangleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rightangle";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RightangleComputed, RightangleModel, RightangleTrick } from "./rightangle-sections";
import { AngleChart, SceneView, TriangleView } from "./rightangle-views";
import {
  OFFSETS,
  RATIOS,
  RESTITUTIONS,
  RUN_M,
  SPEEDS_M_S,
  figures,
  type Hit,
  type RightangleFigures,
} from "./simulate/rightangle";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The struck pucks the buttons set: their mass over the pushed one's. */
const PUCKS = { light: 0.25, equal: 1, heavy: 4 } as const;
type Puck = keyof typeof PUCKS;
/** The preview meets the puck another way each time, and shows the end this long. */
const TOUR = [0.5, 0.2, 0.8] as const;
const REST_S = 1.2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The hit a check case asks for, over the reader's. */
function hitFrom(current: Hit, setting: CheckSetting): Hit {
  const n = (key: keyof Hit) => settingNumber(setting, key, current[key]);
  return { offset: n("offset"), ratio: n("ratio"), restitution: n("restitution"), speed_m_s: n("speed_m_s") };
}

/**
 * Always at a right angle (`experiments.rightangle`): a puck on an air table strikes another at rest off centre, from
 * the browser port (`simulate/rightangle.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function RightanglePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rightangle as RightangleRequest | undefined) ?? null;
  const [chosen, setHit] = useState<Hit | null>(null);
  const hit = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rightangle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rightangle.at.table")}</p>
          <p>{t("experiments.rightangle.at.page")}</p>
        </>
      }
      whatHappens={<RightangleModel />}
      computed={<RightangleComputed />}
      sweetSpot={<RightangleTrick />}
    >
      {defaults.isPending || !hit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RightanglePlay hit={hit} onHit={setHit} />
      )}
    </ExhibitFrame>
  );
}

/** Equal pucks, met another way each time, for the overview. */
export function RightanglePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rightangle as RightangleRequest | undefined;
  return start ? <RightanglePlay hit={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the pucks part, or why a full hit has no such angle. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: RightangleFigures,
  locale: string,
): string {
  const deg = (v: number | null) => (v === null ? "–" : formatNumber(v, 1, locale));
  return t(`experiments.rightangle.play.status.${shown.outcome}`, {
    between: deg(shown.between_deg),
    pushed: deg(shown.pushed_deg),
    struck: deg(shown.struck_deg),
  });
}

/** The hit's four sliders. */
function RightangleSliders({ hit, onHit }: { hit: Hit; onHit: (next: Hit) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rightangle.play.${key}`);
  return (
    <>
      <SliderField
        label={p("offset")}
        unit="%"
        value={100 * hit.offset}
        min={100 * OFFSETS[0]}
        max={100 * OFFSETS[1]}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("offset_hint")}
        onChange={(v) => onHit({ ...hit, offset: clamp(v / 100, OFFSETS) })}
      />
      <SliderField
        label={p("ratio")}
        unit="×"
        value={hit.ratio}
        min={RATIOS[0]}
        max={RATIOS[1]}
        step={0.01}
        digits={2}
        log
        marks={[0.25, 1, 4]}
        hint={p("ratio_hint")}
        onChange={(v) => onHit({ ...hit, ratio: clamp(v, RATIOS) })}
      />
      <SliderField
        label={p("restitution")}
        unit=""
        value={hit.restitution}
        min={RESTITUTIONS[0]}
        max={RESTITUTIONS[1]}
        step={0.01}
        digits={2}
        marks={[0.9]}
        hint={p("restitution_hint")}
        onChange={(v) => onHit({ ...hit, restitution: clamp(v, RESTITUTIONS) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={hit.speed_m_s}
        min={SPEEDS_M_S[0]}
        max={SPEEDS_M_S[1]}
        step={0.05}
        digits={2}
        marks={[0.5]}
        hint={p("speed_hint")}
        onChange={(v) => onHit({ ...hit, speed_m_s: clamp(v, SPEEDS_M_S) })}
      />
    </>
  );
}

function RightangleTiles({ hit, shown }: { hit: Hit; shown: RightangleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rightangle.play.${key}`);
  const weighedNote = shown.weighed === null ? p("no_fork") : hit.restitution < 1 ? p("too_light") : undefined;
  return (
    <Figures
      tiles={[
        {
          key: "between",
          label: p("between"),
          value: shown.between_deg,
          digits: 1,
          unit: "°",
          note: shown.between_deg === null ? p("stands") : undefined,
        },
        {
          key: "pushed_deg",
          label: p("pushed_deg"),
          value: shown.pushed_deg,
          digits: 1,
          unit: "°",
          note: shown.pushed_deg === null ? p("stands") : undefined,
        },
        { key: "struck_deg", label: p("struck_deg"), value: shown.struck_deg, digits: 1, unit: "°" },
        { key: "pushed_speed", label: p("pushed_speed"), value: shown.pushed_m_s, digits: 2, unit: "m/s" },
        { key: "struck_speed", label: p("struck_speed"), value: shown.struck_m_s, digits: 2, unit: "m/s" },
        { key: "pushed_energy", label: p("pushed_energy"), value: 100 * shown.pushed_energy, digits: 0, unit: "%" },
        { key: "struck_energy", label: p("struck_energy"), value: 100 * shown.struck_energy, digits: 0, unit: "%" },
        { key: "lost_energy", label: p("lost_energy"), value: 100 * shown.lost_energy, digits: 0, unit: "%" },
        { key: "weighed", label: p("weighed"), value: shown.weighed, digits: 2, unit: "×", note: weighedNote },
      ]}
    />
  );
}

function RightanglePlay({
  hit: set,
  onHit,
  preview = false,
  paused = false,
}: { hit: Hit; onHit?: (next: Hit) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The seconds since the push, none before it; and which hit of its tour a preview shows.
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [stop, setStop] = useState(0);
  const hit = useMemo(() => (preview ? { ...set, offset: TOUR[stop % TOUR.length] } : set), [preview, set, stop]);
  const shown = useMemo(() => figures(hit), [hit]);
  /** From the push to the hit, and as long again after it. */
  const half = RUN_M / hit.speed_m_s;
  const over = clock !== null && clock >= 2 * half;

  useFrameLoop(running && clock !== null && (preview || !over), (dt) => {
    if (clock === null) return;
    if (!preview) return setClock(Math.min(2 * half, clock + dt));
    if (clock + dt < 2 * half + REST_S) return setClock(clock + dt);
    setClock(0);
    setStop(stop + 1);
  });

  /** Any change lays both pucks back. */
  const change = (next: Hit) => {
    setRunning(false);
    setClock(null);
    onHit?.(next);
  };
  /** The push; for a reader who asked for reduced motion straight to the end of both ways. */
  const push = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : 2 * half);
    setRunning(moves);
  };

  // A check case's "Set it up": its hit, both pucks laid back.
  useCheckSetting("rightangle", (setting) => {
    if (preview || !onHit) return false;
    change(hitFrom(hit, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.rightangle.play.${key}`);
  const scene = <SceneView hit={hit} shown={shown} t={Math.min(clock ?? 0, 2 * half) - half} />;
  if (preview || !onHit) return scene;

  const puck = (Object.keys(PUCKS) as Puck[]).find((key) => Math.abs(PUCKS[key] - hit.ratio) < 1e-9);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={push}>
            {p("push")}
          </Button>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={(clock ?? 0) > 0}
            disabled={clock === null || over}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("puck")}
            labelPlacement="above"
            size="sm"
            value={puck ?? ""}
            onChange={(v: string) => change({ ...hit, ratio: PUCKS[v as Puck] })}
            options={[
              { value: "light", label: p("light") },
              { value: "equal", label: p("equal") },
              { value: "heavy", label: p("heavy") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-no-dock>
            <figure className="space-y-1">
              <TriangleView shown={shown} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.rightangle.triangle.caption")}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <AngleChart hit={hit} shown={shown} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.rightangle.chart.caption")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <RightangleSliders hit={hit} onHit={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, locale)}
          </p>
          <RightangleTiles hit={hit} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
