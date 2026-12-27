import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OilwaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oilwave";
import { ExhibitFrame } from "./exhibit-frame";
import { OilwaveComputed, OilwaveModel, OilwaveTrick } from "./oilwave-sections";
import { LayerView, TimesChart, WaterView } from "./oilwave-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  END_S,
  figures,
  FILM_MN_M,
  moment,
  WAVE_CM,
  type Moment,
  type OilwaveFigures,
  type Setup,
} from "./simulate/oilwave";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview runs from where the oiled water has begun to calm until it lies still, and again. */
const PREVIEW_S = { from: 3, to: 16 } as const;
/** Below this the film is said to do little, and below this share of their height the waves to be gone. */
const LITTLE_TIMES = 2;
const GONE = 0.01;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** Digits for a time or a way that may be a tenth or a thousand: about two or three figures. */
const digitsFor = (value: number) => (value < 1 ? 2 : value < 20 ? 1 : 0);

/**
 * Oil calms the waves (`experiments.oilwave`): the same waves on clean water and under a film of oil, from the browser port
 * (`simulate/oilwave.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function OilwavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oilwave as OilwaveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="oilwave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oilwave.at.pond")}</p>
          <p>{t("experiments.oilwave.at.you")}</p>
        </>
      }
      whatHappens={<OilwaveModel />}
      computed={<OilwaveComputed />}
      sweetSpot={<OilwaveTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OilwavePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The water growing calm, again and again, for the overview. */
export function OilwavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oilwave as OilwaveRequest | undefined;
  return start ? <OilwavePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: no film, a film that does little, before the start, on the way, or as good as smooth. */
function useStatus(setup: Setup, shown: OilwaveFigures, now: Moment, at: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.oilwave.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (setup.film_mn_m === 0) return s("bare");
  if (shown.times < LITTLE_TIMES) return s("little", { times: n(shown.times, 2) });
  if (at === 0) {
    const [clean, oiled] = [shown.clean_half_s, shown.oil_half_s].map((half) => n(half, digitsFor(half)));
    return s("ready", { clean, oiled });
  }
  const values = { at: n(at, 1), clean: n(100 * now.clean, 0), oiled: n(100 * now.oiled, 0) };
  if (now.oiled >= GONE) return s("going", values);
  return now.clean >= GONE ? s("calm", values) : s("both", values);
}

function OilwaveSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oilwave.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wave")}
        unit="cm"
        value={setup.wave_cm}
        min={WAVE_CM[0]}
        max={WAVE_CM[1]}
        step={0.1}
        digits={1}
        log
        hint={p("wave_hint")}
        onChange={(v) => onSetup({ ...setup, wave_cm: clamp(v, WAVE_CM) })}
      />
      <SliderField
        label={p("film")}
        unit="mN/m"
        value={setup.film_mn_m}
        min={FILM_MN_M[0]}
        max={FILM_MN_M[1]}
        step={0.5}
        digits={1}
        hint={p("film_hint")}
        onChange={(v) => onSetup({ ...setup, film_mn_m: clamp(v, FILM_MN_M) })}
      />
    </>
  );
}

function OilwaveTiles({ shown }: { shown: OilwaveFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oilwave.play.${key}`);
  const tile = (key: string, value: number | null, unit: string, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: value === null ? 0 : digitsFor(value),
    unit,
    note,
  });
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { ...tile("times", shown.times, "", p("times_note")), digits: 1 },
        tile("clean_half", shown.clean_half_s, "s"),
        tile("oil_half", shown.oil_half_s, "s"),
        tile("clean_run", shown.clean_run_m, "m", p("run_note")),
        tile("oil_run", shown.oil_run_m, "m", p("run_note")),
        { ...tile("layer", shown.layer_mm, "mm", p("layer_note")), digits: 2 },
        { ...tile("most", shown.most_cm, "cm", p(shown.most_cm === null ? "most_none" : "most_note")), digits: 1 },
        { ...tile("best", shown.best_mn_m, "mN/m", p("best_note")), digits: 1 },
        { ...tile("stiff", shown.stiff_times, "", p("stiff_note")), digits: 1 },
        { ...tile("swell", shown.swell_half_h, "h", p("swell_note")), digits: 1 },
      ]}
    />
  );
}

function OilwavePlay({ start, preview = false, paused = false }: { start: OilwaveRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [at, setAt] = useState<number>(preview ? PREVIEW_S.from : 0);
  const shown = useMemo(() => figures(setup), [setup]);
  const now = moment(setup, at);
  const status = useStatus(setup, shown, now, at);
  const done = at >= END_S;

  useFrameLoop(running, (dt) => {
    const next = at + dt;
    if (preview) setAt(next < PREVIEW_S.to ? next : PREVIEW_S.from);
    else if (next < END_S) setAt(next);
    else {
      setAt(END_S);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && done) setAt(0);
    setRunning(on);
  };
  /** Other waves or another film: both waters begin again, equally rough. */
  const change = (next: Setup) => {
    setRunning(false);
    setAt(0);
    setSetup(next);
  };

  useCheckSetting("oilwave", (setting) => {
    if (preview) return false;
    change({
      wave_cm: settingNumber(setting, "wave_cm", setup.wave_cm),
      film_mn_m: settingNumber(setting, "film_mn_m", setup.film_mn_m),
    });
    return true;
  });

  const scene = <WaterView setup={setup} now={now} at={at} hz={shown.hz} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.oilwave.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && !done} onRunningChange={go} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LayerView setup={setup} at={at} hz={shown.hz} layer_mm={shown.layer_mm} />
            <figcaption className="text-center text-caption text-muted">{p("layer.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimesChart setup={setup} times={shown.times} swell={shown.swell_times} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types a moment is not overtaken by the clock. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.at")}
              unit="s"
              value={at}
              min={0}
              max={END_S}
              step={0.1}
              digits={1}
              hint={p("play.at_hint")}
              onChange={(v) => {
                setRunning(false);
                // The track's last step counts as the end, however the browser rounds it.
                setAt(v > END_S - 0.05 ? END_S : Math.max(0, v));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <OilwaveSliders setup={setup} onSetup={change} />
          <OilwaveTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
