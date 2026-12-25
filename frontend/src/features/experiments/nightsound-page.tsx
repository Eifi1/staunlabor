import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NightsoundRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/nightsound";
import { ExhibitFrame } from "./exhibit-frame";
import { NightsoundComputed, NightsoundModel, NightsoundTrick } from "./nightsound-sections";
import { LakeView, LoudChart, MOST_DRAWN, stretch } from "./nightsound-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISTANCE_M,
  EAR_M,
  figures,
  speed,
  WARMER_K,
  WATER_C,
  ways,
  WIND_M_S,
  type NightsoundFigures,
  type Setup,
} from "./simulate/nightsound";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the call's arrival is shown before the next one sets out, s. */
const REST_S = 1.2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The voices across the lake (`experiments.nightsound`): a call over the water, in air that is colder or warmer higher
 * up, from the browser port (`simulate/nightsound.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function NightsoundPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nightsound as NightsoundRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="nightsound"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.nightsound.at.lake")}</p>
          <p>{t("experiments.nightsound.at.you")}</p>
        </>
      }
      whatHappens={<NightsoundModel />}
      computed={<NightsoundComputed />}
      sweetSpot={<NightsoundTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NightsoundPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One call after another over the cool lake, for the overview. */
export function NightsoundPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nightsound as NightsoundRequest | undefined;
  return start ? <NightsoundPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds. */
function statusKind(shown: NightsoundFigures): string {
  if (shown.gradient === 0) return "even";
  if (shown.gradient < 0) return shown.ways === 0 ? "shadow" : "before";
  return shown.gain_db === null ? "bent" : "caught";
}

function Status({ shown }: { shown: NightsoundFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number | null, digits: number) => formatNumber(v ?? 0, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.nightsound.play.status.${statusKind(shown)}`, {
        shadow: n(shown.shadow_m, 0),
        climb: n(shown.climb_m, 0),
        ways: n(shown.ways, 0),
        gain: n(shown.gain_db, 1),
      })}
    </p>
  );
}

/** The three airs to choose from, all without wind. */
function Airs({ onAir }: { onAir: (warmer: number) => void }) {
  const { t } = useTranslation();
  const airs: [string, number][] = [
    ["colder", -1],
    ["even", 0],
    ["warmer", 1],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {airs.map(([key, warmer]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onAir(warmer)}>
          {t(`experiments.nightsound.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nightsound.play.${key}`);
  return (
    <>
      <SliderField
        label={p("warmth")}
        unit="K"
        value={setup.warmer_k}
        min={WARMER_K[0]}
        max={WARMER_K[1]}
        step={0.1}
        digits={1}
        marks={[-1, 0, 1]}
        hint={p("warmth_hint")}
        onChange={(v) => onChange({ warmer_k: clamp(v, WARMER_K) })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={setup.wind_m_s}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_m_s: clamp(v, WIND_M_S) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={10}
        digits={0}
        marks={[800]}
        onChange={(v) => onChange({ distance_m: clamp(v, DISTANCE_M) })}
      />
      <SliderField
        label={p("ear")}
        unit="m"
        value={setup.ear_m}
        min={EAR_M[0]}
        max={EAR_M[1]}
        step={0.1}
        digits={1}
        marks={[1.6]}
        hint={p("ear_hint")}
        onChange={(v) => onChange({ ear_m: clamp(v, EAR_M) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: NightsoundFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nightsound.play.${key}`);
  const radius = shown.radius_m;
  return (
    <Figures
      tiles={[
        { key: "ways", label: p("ways"), value: shown.ways, digits: 0, note: p("ways_note") },
        { key: "gain", label: p("gain"), value: shown.gain_db, digits: 1, unit: "dB", note: p("gain_note") },
        { key: "shadow", label: p("shadow"), value: shown.shadow_m, digits: 0, unit: "m", note: p("shadow_note") },
        { key: "climb", label: p("climb"), value: shown.climb_m, digits: 0, unit: "m", note: p("climb_note") },
        {
          key: "radius",
          label: p("radius"),
          value: radius === null ? null : radius / 1000,
          digits: 1,
          unit: "km",
          note: p("radius_note"),
        },
        { key: "lead", label: p("lead"), value: shown.lead_m, digits: 2, unit: "m", note: p("lead_note") },
      ]}
    />
  );
}

function NightsoundPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  // Since the call set out, s: it runs in real time.
  const [clock, setClock] = useState(0);
  const found = useMemo(() => ways(setup), [setup]);
  const shown = useMemo(() => figures(setup, found), [setup, found]);
  const way = setup.distance_m / speed(WATER_C);

  useFrameLoop(running, (dt) => setClock((was) => (was + dt > way + REST_S ? 0 : was + dt)));

  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(0);
  };

  // A check case's "Set it up": its air and its listener.
  useCheckSetting("nightsound", (setting) => {
    if (preview) return false;
    change({
      warmer_k: settingNumber(setting, "warmer_k", setup.warmer_k),
      wind_m_s: settingNumber(setting, "wind_m_s", setup.wind_m_s),
      distance_m: settingNumber(setting, "distance_m", setup.distance_m),
      ear_m: settingNumber(setting, "ear_m", setup.ear_m),
    });
    return true;
  });

  const scene = <LakeView setup={setup} ways={found} front={clock * speed(WATER_C)} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.nightsound.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Airs onAir={(warmer_k) => change({ warmer_k, wind_m_s: 0 })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("play.caption", {
                times: formatNumber(stretch(setup.distance_m), 0, locale),
                most: formatNumber(MOST_DRAWN, 0, locale),
              })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LoudChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} />
          <Sliders setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
