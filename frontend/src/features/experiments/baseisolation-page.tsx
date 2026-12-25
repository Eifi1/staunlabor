import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BaseisolationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { exaggeration } from "./baseisolation-scale";
import { BaseisolationComputed, BaseisolationModel, BaseisolationTrick } from "./baseisolation-sections";
import { HousesView, SpectrumView, TracesView } from "./baseisolation-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/baseisolation";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEARING_DAMPING,
  BEARING_S,
  GROUND_S,
  HOUSE_S,
  LENGTH_S,
  SEED,
  STEP_S,
  STRENGTH_G,
  course,
  figures,
  type QuakeFigures,
  type Setup,
} from "./simulate/baseisolation";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's part of the quake, s: the shaking at its full. */
const PREVIEW = { from: 4, to: 18 } as const;
/** The periods of the hard ground and of Mexico City's lakebed, s, marked on the slider. */
const GROUND_MARKS = [0.4, 2.5];
/** The gap round Te Papa in Wellington, cm. */
const TE_PAPA_CM = 40;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The house on cushions (`experiments.baseisolation`): one drawn earthquake under a house on its foundation and
 * under the same house on soft bearings, from the browser port (`simulate/baseisolation.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BaseisolationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.baseisolation as BaseisolationRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="baseisolation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.baseisolation.at.houses")}</p>
          <p>{t("experiments.baseisolation.at.page")}</p>
        </>
      }
      whatHappens={<BaseisolationModel />}
      computed={<BaseisolationComputed />}
      sweetSpot={<BaseisolationTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BaseisolationPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two houses while the quake is at its full, again and again, for the overview. */
export function BaseisolationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.baseisolation as BaseisolationRequest | undefined;
  return start ? <BaseisolationPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the bearings do in this quake: how much of the push is left, and Te Papa's gap where the room is more. */
function useStatus(shown: QuakeFigures): string[] {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.baseisolation.play.status.${key}`, values);
  const percent = Math.round(100 * shown.ratio);
  const values = {
    percent: formatNumber(percent, 0, locale),
    room: formatNumber(shown.room_cm, 0, locale),
  };
  const kind = percent <= 50 ? "little" : percent < 100 ? "some" : percent === 100 ? "same" : "worse";
  const lines = [s(kind, values)];
  if (Math.round(shown.room_cm) > TE_PAPA_CM) lines.push(s("wide", { gap: formatNumber(TE_PAPA_CM, 0, locale) }));
  return lines;
}

function BaseisolationSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.baseisolation.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ground")}
        unit="s"
        value={setup.ground_s}
        min={GROUND_S[0]}
        max={GROUND_S[1]}
        step={0.1}
        digits={1}
        marks={GROUND_MARKS}
        hint={p("ground_hint")}
        onChange={(v) => onChange({ ground_s: clamp(v, GROUND_S) })}
      />
      <SliderField
        label={p("bearing")}
        unit="s"
        value={setup.bearing_s}
        min={BEARING_S[0]}
        max={BEARING_S[1]}
        step={0.1}
        digits={1}
        hint={p("bearing_hint")}
        onChange={(v) => onChange({ bearing_s: clamp(v, BEARING_S) })}
      />
      <SliderField
        label={p("damping")}
        unit="%"
        value={100 * setup.bearing_damping}
        min={100 * BEARING_DAMPING[0]}
        max={100 * BEARING_DAMPING[1]}
        step={1}
        digits={0}
        hint={p("damping_hint")}
        onChange={(v) => onChange({ bearing_damping: clamp(v / 100, BEARING_DAMPING) })}
      />
      <SliderField
        label={p("house")}
        unit="s"
        value={setup.house_s}
        min={HOUSE_S[0]}
        max={HOUSE_S[1]}
        step={0.05}
        digits={2}
        hint={p("house_hint")}
        onChange={(v) => onChange({ house_s: clamp(v, HOUSE_S) })}
      />
      <SliderField
        label={p("strength")}
        unit="g"
        value={setup.strength_g}
        min={STRENGTH_G[0]}
        max={STRENGTH_G[1]}
        step={0.05}
        digits={2}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength_g: clamp(v, STRENGTH_G) })}
      />
    </>
  );
}

function BaseisolationTiles({ shown }: { shown: QuakeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.baseisolation.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "fixed_g", label: p("fixed_g"), value: shown.fixed_g, digits: 2, unit: "g" },
        { key: "isolated_g", label: p("isolated_g"), value: shown.isolated_g, digits: 2, unit: "g" },
        { key: "fixed_cm", label: p("fixed_cm"), value: shown.fixed_cm, digits: 1, unit: "cm" },
        { key: "isolated_cm", label: p("isolated_cm"), value: shown.isolated_cm, digits: 1, unit: "cm" },
        { key: "room", label: p("room"), value: shown.room_cm, digits: 0, unit: "cm" },
        { key: "slow", label: p("slow"), value: shown.slow_s, digits: 2, unit: "s" },
      ]}
    />
  );
}

function BaseisolationPlay({ start, preview = false, paused = false }: { start: BaseisolationRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const run = useMemo(() => course(setup), [setup]);
  const shown = useMemo(() => figures(setup, run), [setup, run]);
  const status = useStatus(shown);
  const times = exaggeration(run, shown);
  const done = clock >= LENGTH_S;

  useFrameLoop(running && !done, (dt) => {
    const next = clock + dt;
    if (preview && next > PREVIEW.to) setClock(PREVIEW.from);
    else setClock(Math.min(LENGTH_S, next));
  });

  // A check case's "Set it up": the quake and the house, the whole quake written.
  useCheckSetting("baseisolation", (setting) => {
    if (preview) return false;
    setSetup({
      seed: settingNumber(setting, "seed", setup.seed),
      strength_g: settingNumber(setting, "strength_g", setup.strength_g),
      ground_s: settingNumber(setting, "ground_s", setup.ground_s),
      house_s: settingNumber(setting, "house_s", setup.house_s),
      bearing_s: settingNumber(setting, "bearing_s", setup.bearing_s),
      bearing_damping: settingNumber(setting, "bearing_damping", setup.bearing_damping),
    });
    setRunning(false);
    setClock(LENGTH_S);
    return true;
  });

  const index = Math.min(run.ground_g.length - 1, Math.round(clock / STEP_S));
  const scene = <HousesView run={run} shown={shown} index={index} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.baseisolation.play.${key}`, o);
  /** Run at the quake's end starts it anew. */
  const play = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };
  const another = () => {
    setSetup({ ...setup, seed: setup.seed < SEED[1] ? setup.seed + 1 : SEED[0] });
    setClock(0);
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={play} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={another}>
            {p("another")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.baseisolation.scene.caption", {
                times: formatNumber(times, times < 10 ? 1 : 0, locale),
              })}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <TracesView run={run} index={index} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.baseisolation.traces.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <SpectrumView setup={setup} run={run} shown={shown} label={t("experiments.baseisolation.view_chart")} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.baseisolation.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status.join(" ")}
          </p>
          <BaseisolationSliders setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <BaseisolationTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
