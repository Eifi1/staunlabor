import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OceancurrentRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oceancurrent";
import { ExhibitFrame } from "./exhibit-frame";
import { OceancurrentComputed, OceancurrentModel, OceancurrentTrick } from "./oceancurrent-sections";
import { SceneView, StatesChart, signed, type Place } from "./oceancurrent-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CONTRASTS_K,
  FRESH_SV,
  MIXINGS_SV,
  SALT_PSU,
  advance,
  figures,
  flowSv,
  restPsu,
  type OceancurrentFigures,
  type Ramp,
  type Sea,
} from "./simulate/oceancurrent";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything that moves: the sea, the salt between its boxes, the years gone by, the way through the chart, how far
 *  the arrows have run and whether the fresh water grows or falls. */
interface Ocean {
  sea: Sea;
  salt: number;
  years: number;
  trail: readonly Place[];
  drift: number;
  ramp: Ramp;
}

/** The years that pass in a second, and how far the arrows run in one for every Sv. */
const PACE = 600;
const ARROW_PX = 3;
/** The way through the chart: a new place once it moved by this much (Sv across, Sv up), and how many are kept. */
const TRAIL = { fresh: 0.004, flow: 0.15, most: 1500 } as const;
/** How close to its rest the flow counts as at rest, Sv. */
const NEAR_SV = 0.5;
/** The preview goes to and fro over both ends, faster than the page. */
const PREVIEW = { from: 0.7, low: 0.3, high: 1, pace: 1500 } as const;
const RAMPS = { more: 1, hold: 0, less: -1 } as const;
type RampKey = keyof typeof RAMPS;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The sea at rest, let go from this difference in salt, its way through the chart begun anew. */
function atRest(sea: Sea, from: number): Ocean {
  const salt = restPsu(sea, from);
  return { sea, salt, years: 0, trail: [[sea.fresh_sv, flowSv(sea, salt)]], drift: 0, ramp: 0 };
}

/** The way with where the sea is now, if that is far enough from its last place. */
function withPlace(trail: readonly Place[], sea: Sea, salt: number): readonly Place[] {
  const [fresh, flow] = [sea.fresh_sv, flowSv(sea, salt)];
  const last = trail[trail.length - 1];
  if (last && Math.abs(last[0] - fresh) < TRAIL.fresh && Math.abs(last[1] - flow) < TRAIL.flow) return trail;
  return [...trail.slice(1 - TRAIL.most), [fresh, flow]];
}

/** `dt` seconds later at `pace` years a second; at the fresh water's ends the growing or falling stops. */
function later(now: Ocean, dt: number, pace: number): Ocean {
  const years = dt * pace;
  const [fresh, salt] = advance(now.sea, now.salt, years, now.ramp);
  const sea = { ...now.sea, fresh_sv: fresh };
  const ended = (now.ramp > 0 && fresh >= FRESH_SV[1]) || (now.ramp < 0 && fresh <= FRESH_SV[0]);
  return {
    sea,
    salt,
    years: now.years + years,
    trail: withPlace(now.trail, sea, salt),
    drift: now.drift + dt * ARROW_PX * flowSv(sea, salt),
    ramp: ended ? 0 : now.ramp,
  };
}

/** The preview's next moment: past its upper end the fresh water falls, past its lower one it grows again. */
function previewed(now: Ocean, dt: number): Ocean {
  const next = later(now, dt, PREVIEW.pace);
  const fresh = next.sea.fresh_sv;
  const ramp: Ramp = fresh >= PREVIEW.high ? -1 : fresh <= PREVIEW.low ? 1 : now.ramp;
  return { ...next, ramp, trail: [] };
}

/** The sea a check case asks for, over the reader's, at rest in the state it names. */
function oceanFrom(now: Ocean, setting: CheckSetting): Ocean {
  const n = (key: keyof Sea) => settingNumber(setting, key, now.sea[key]);
  const sea = { fresh_sv: n("fresh_sv"), contrast_k: n("contrast_k"), mixing_sv: n("mixing_sv") };
  return atRest(sea, setting.state === "stopped" ? SALT_PSU : 0);
}

/**
 * Two states of one ocean (`experiments.oceancurrent`): Stommel's two boxes, whose current ends as fresh water is added
 * and does not begin again as it is taken away, from the browser port (`simulate/oceancurrent.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function OceancurrentPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.oceancurrent as OceancurrentRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="oceancurrent"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oceancurrent.at.ocean")}</p>
          <p>{t("experiments.oceancurrent.at.page")}</p>
        </>
      }
      whatHappens={<OceancurrentModel />}
      computed={<OceancurrentComputed />}
      sweetSpot={<OceancurrentTrick sea={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OceancurrentPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fresh water growing and falling again, over both ends, for the overview. */
export function OceancurrentPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oceancurrent as OceancurrentRequest | undefined;
  return start ? <OceancurrentPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the sea does: at rest in one of its states, and whether the other were possible, or on its way to a rest. */
function statusOf(
  t: (key: string, values?: Record<string, string>) => string,
  shown: OceancurrentFigures,
  target: number,
  locale: string,
): string {
  const s = (key: string, values: Record<string, string>) => t(`experiments.oceancurrent.play.status.${key}`, values);
  const n = (v: number) => signed(v, 1, locale);
  const flow = shown.flow_sv;
  if (Math.abs(flow - target) >= NEAR_SV) return s("moving", { flow: n(flow), target: n(target) });
  const two = shown.running_sv !== null && shown.stopped_sv !== null;
  if (target > 0) return s(two ? "running_two" : "running_only", { flow: n(flow), other: n(shown.stopped_sv ?? 0) });
  return s(two ? "stopped_two" : "stopped_only", { flow: n(flow), other: n(shown.running_sv ?? 0) });
}

/** The three sliders: the fresh water, which stops growing or falling once the reader is in its field, and the sea. */
function SeaSliders({ sea, onSea, onHold }: { sea: Sea; onSea: (next: Partial<Sea>) => void; onHold: () => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oceancurrent.play.${key}`);
  return (
    <>
      <div onFocus={onHold}>
        <SliderField
          label={p("fresh")}
          unit="Sv"
          value={sea.fresh_sv}
          min={FRESH_SV[0]}
          max={FRESH_SV[1]}
          step={0.01}
          digits={2}
          hint={p("fresh_hint")}
          onChange={(v) => onSea({ fresh_sv: clamp(v, FRESH_SV) })}
        />
      </div>
      <SliderField
        label={p("contrast")}
        unit="°C"
        value={sea.contrast_k}
        min={CONTRASTS_K[0]}
        max={CONTRASTS_K[1]}
        step={0.5}
        digits={1}
        marks={[20]}
        hint={p("contrast_hint")}
        onChange={(v) => onSea({ contrast_k: clamp(v, CONTRASTS_K) })}
      />
      <SliderField
        label={p("mixing")}
        unit="Sv"
        value={sea.mixing_sv}
        min={MIXINGS_SV[0]}
        max={MIXINGS_SV[1]}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("mixing_hint")}
        onChange={(v) => onSea({ mixing_sv: clamp(v, MIXINGS_SV) })}
      />
    </>
  );
}

/** The figures: now, and where the two states end. */
function SeaFigures({ shown, years }: { shown: OceancurrentFigures; years: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oceancurrent.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "flow", label: p("flow"), value: shown.flow_sv, digits: 1, unit: "Sv" },
        { key: "salt", label: p("salt"), value: shown.salt_psu, digits: 1, unit: "g/kg" },
        { key: "stop", label: p("stop"), value: shown.stop_sv, digits: 2, unit: "Sv" },
        { key: "restart", label: p("restart"), value: shown.restart_sv, digits: 2, unit: "Sv" },
        { key: "weakest", label: p("weakest"), value: shown.weakest_sv, digits: 1, unit: "Sv" },
        { key: "years", label: p("years"), value: years, digits: 0, unit: p("years_unit") },
      ]}
    />
  );
}

function OceancurrentPlay({ start, preview = false, paused = false }: { start: Sea } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [ocean, setOcean] = useState<Ocean>(() =>
    preview ? { ...atRest({ ...start, fresh_sv: PREVIEW.from }, 0), ramp: 1 } : atRest(start, 0),
  );
  const { sea, salt } = ocean;

  useFrameLoop(running, (dt) => setOcean((now) => (preview ? previewed(now, dt) : later(now, dt, PACE))));

  // A check case's "Set it up": its sea, at rest in the state it names.
  useCheckSetting("oceancurrent", (setting) => {
    if (preview) return false;
    setOcean((now) => oceanFrom(now, setting));
    return true;
  });

  const scene = <SceneView sea={sea} salt={salt} drift={ocean.drift} />;
  if (preview) return scene;

  /** A slider moved: the sea goes to its new rest as the years pass; with reduced motion it is there at once. */
  const change = (part: Partial<Sea>) => {
    const moves = startsRunning();
    setOcean((now) => {
      const next = { ...now.sea, ...part };
      const settled = moves ? now.salt : restPsu(next, now.salt);
      // Another line of rests: the way taken on the old one says nothing on it.
      const trail = part.fresh_sv === undefined ? [] : now.trail;
      return { ...now, sea: next, salt: settled, ramp: 0, trail: withPlace(trail, next, settled) };
    });
    if (moves) setRunning(true);
  };
  const steer = (key: RampKey) => {
    setOcean((now) => ({ ...now, ramp: RAMPS[key] }));
    if (key !== "hold") setRunning(true);
  };

  const p = (key: string, values?: Record<string, string>) => t(`experiments.oceancurrent.play.${key}`, values);
  const shown = figures(sea, salt);
  const steered = (Object.keys(RAMPS) as RampKey[]).find((key) => RAMPS[key] === ocean.ramp) ?? "hold";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint", { from: formatNumber(start.fresh_sv, 2, locale) })}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={ocean.years > 0} />
          <RestartButton onClick={() => setOcean(atRest(start, 0))} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("steer")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={steered}
            onChange={(v: string) => steer(v as RampKey)}
            options={(Object.keys(RAMPS) as RampKey[]).map((key) => ({ value: key, label: p(`steer_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StatesChart sea={sea} salt={salt} trail={ocean.trail} />
            <figcaption className="text-center text-caption text-muted">{p("states_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SeaSliders
            sea={sea}
            onSea={change}
            onHold={() => setOcean((now) => (now.ramp === 0 ? now : { ...now, ramp: 0 }))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, flowSv(sea, restPsu(sea, salt)), locale)}
          </p>
          <SeaFigures shown={shown} years={ocean.years} />
        </div>
      </div>
    </WidgetCard>
  );
}
