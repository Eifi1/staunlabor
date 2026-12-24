import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AreasRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AreasComputed, AreasModel, AreasTrick } from "./areas-sections";
import { inYears, OrbitView, PaceChart } from "./areas-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/areas";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { A_AU, BODIES, figures, MOST_E, PARTS, YEAR_D, type Orbit, type OrbitFigures } from "./simulate/areas";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A lap on the screen, seconds, and how far past its end, in laps, it rests before the next. */
const LAP_S = 16;
const REST = 1.1;
/** Where a lap stands that does not start by itself, the body on its way in; and the preview's start. */
const STILL = 0.94;
const PREVIEW = 0.75;

type Body = keyof typeof BODIES;
const BODY_NAMES: readonly Body[] = ["halley", "mercury", "earth"];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Fast when near, slow when far (`experiments.areas`): a body on its path round the sun, the lap cut
 * into pieces of equal time, from the browser port (`simulate/areas.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AreasPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.areas as AreasRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="areas"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.areas.at.comet")}</p>
          <p>{t("experiments.areas.at.kepler")}</p>
          <p>{t("experiments.areas.at.you")}</p>
        </>
      }
      whatHappens={<AreasModel />}
      computed={<AreasComputed />}
      sweetSpot={<AreasTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AreasPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The comet coming in, rushing round and going out again, for the overview. */
export function AreasPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.areas as AreasRequest | undefined;
  return start ? <AreasPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how much faster near than far, and how short the near half of the path is. */
function useStatus(shown: OrbitFigures, parts: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.areas.play.status.${key}`, values);
  // So round that the figures shown could not tell near from far.
  if (shown.ratio < 1.005) return s("circle", { speed: formatNumber(shown.near_km_s, 1, locale) });
  const years = inYears(shown.period_d);
  const time = (days: number) => formatNumber(years ? days / YEAR_D : days, 1, locale);
  return s(years ? "years" : "days", {
    ratio: formatNumber(shown.ratio, shown.ratio < 10 ? 2 : 0, locale),
    near: time(shown.near_half * shown.period_d),
    lap: time(shown.period_d),
    parts: String(parts),
  });
}

/** How long drawn the path is, how large, and into how many pieces the lap is cut. */
function AreasSliders({ orbit, onChange }: { orbit: Orbit; onChange: (next: Orbit) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.areas.play.${key}`);
  return (
    <>
      <SliderField
        label={p("shape")}
        unit=""
        value={orbit.e}
        min={0}
        max={MOST_E}
        step={0.0001}
        digits={4}
        hint={p("shape_hint")}
        onChange={(v) => onChange({ ...orbit, e: clamp(v, [0, MOST_E]) })}
      />
      <SliderField
        label={p("size")}
        unit="au"
        value={orbit.a_au}
        min={A_AU[0]}
        max={A_AU[1]}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("size_hint")}
        onChange={(v) => onChange({ ...orbit, a_au: clamp(v, A_AU) })}
      />
      <SliderField
        label={p("parts")}
        unit=""
        value={orbit.parts}
        min={PARTS[0]}
        max={PARTS[1]}
        step={1}
        digits={0}
        hint={p("parts_hint")}
        onChange={(v) => onChange({ ...orbit, parts: Math.round(clamp(v, PARTS)) })}
      />
    </>
  );
}

function AreasTiles({ shown }: { shown: OrbitFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.areas.play.${key}`);
  const years = inYears(shown.period_d);
  const time = (days: number) => ({ value: years ? days / YEAR_D : days, unit: p(years ? "years" : "days") });
  const never = shown.inside_d === 0;
  const always = shown.inside_d === shown.period_d;
  return (
    <Figures
      tiles={[
        { key: "lap", label: p("lap_tile"), digits: 1, ...time(shown.period_d) },
        { key: "piece", label: p("piece_tile"), digits: 1, ...time(shown.piece_d) },
        {
          key: "area",
          label: p("area_tile"),
          value: shown.piece_au2,
          digits: shown.piece_au2 < 1 ? 4 : 1,
          unit: "au²",
          note: p("area_note"),
        },
        {
          key: "inside",
          label: p("inside_tile"),
          value: never ? null : shown.inside_d,
          digits: 0,
          unit: p("days"),
          note: never ? p("never") : always ? p("always") : undefined,
        },
      ]}
    />
  );
}

function AreasPlay({ start, preview = false, paused = false }: { start: AreasRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [orbit, setOrbit] = useState<Orbit>(start);
  const [clock, setClock] = useState(() => (preview ? PREVIEW : startsRunning() ? 0 : STILL));
  const shown = useMemo(() => figures(orbit), [orbit]);
  const status = useStatus(shown, orbit.parts);
  const share = Math.min(1, clock);

  useFrameLoop(running, (dt) => setClock((was) => (was >= REST ? 0 : was + dt / LAP_S)));

  // A check case's "Set it up": its path and pieces and, where the case is about one, its moment.
  useCheckSetting("areas", (setting) => {
    if (preview) return false;
    setOrbit({
      a_au: settingNumber(setting, "a_au", orbit.a_au),
      e: settingNumber(setting, "e", orbit.e),
      parts: settingNumber(setting, "parts", orbit.parts),
    });
    if (setting.share !== undefined) {
      setClock(settingNumber(setting, "share", share));
      setRunning(false);
    }
    return true;
  });

  const scene = <OrbitView orbit={orbit} shown={shown} share={share} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.areas.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          {BODY_NAMES.map((body) => (
            <Button
              key={body}
              variant="secondary"
              size="sm"
              onClick={() => setOrbit({ ...orbit, a_au: BODIES[body][0], e: BODIES[body][1] })}
            >
              {p(body)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PaceChart orbit={orbit} shown={shown} share={share} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.areas.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AreasSliders orbit={orbit} onChange={setOrbit} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <AreasTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
