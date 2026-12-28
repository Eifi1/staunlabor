import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { AuroraRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AuroraComputed, AuroraModel, AuroraTrick } from "./aurora-sections";
import { SceneView } from "./aurora-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/aurora";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BEAMS,
  FAST_KEV,
  GREEN_RATE,
  HEIGHT_KM,
  OFF_S,
  RED_RATE,
  figures,
  type AuroraFigures,
  type Beam,
  type Sky,
} from "./simulate/aurora";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.aurora.play.status",
  widest: {
    off: { green: "0.000" },
  },
};

/** For a reader who asked for reduced motion the lights go straight to this long after the electrons stopped, s. */
const STILL_OFF_S = 2;
/** The preview: the fast electrons' energy swings by this many decades about the page's, once in so many seconds. */
const PREVIEW = { decades: 0.6, seconds: 8 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** A time as a reader would say it: thousandths of a second, seconds, minutes or hours. */
function lasting(seconds: number, locale: string): string {
  if (seconds < 0.1) return `${formatSig(1000 * seconds, locale, 2)} ms`;
  if (seconds < 600) return `${formatSig(seconds, locale, seconds < 100 ? 2 : 3)} s`;
  if (seconds < 7200) return `${formatSig(seconds / 60, locale, 2)} min`;
  return `${formatSig(seconds / 3600, locale, 2)} h`;
}

/** A share in percent; what rounding would turn into none or all is said to be nearly so. */
function percent(share: number, locale: string): string {
  if (share < 1e-4) return `< ${formatSig(0.01, locale)} %`;
  if (share > 0.999 && share < 1) return `> ${formatSig(99.9, locale)} %`;
  return `${formatSig(100 * share, locale, 2)} %`;
}

/**
 * Green below, red above (`experiments.aurora`): the northern lights by height, the electrons that make them, and a hundred
 * excited oxygen atoms of each colour at the height looked at; the electrons can be stopped, and the green goes out long
 * before the red. From the browser port (`simulate/aurora.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function AuroraPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.aurora as AuroraRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="aurora"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.aurora.at.look")}</p>
          <p>{t("experiments.aurora.at.why")}</p>
          <p>{t("experiments.aurora.at.stop")}</p>
        </>
      }
      whatHappens={<AuroraModel />}
      computed={<AuroraComputed />}
      sweetSpot={<AuroraTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AuroraPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fast electrons growing faster and slower, for the overview: the green sinks and climbs, the red stays. */
export function AuroraPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.aurora as AuroraRequest | undefined;
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(!paused, (dt) => setSeconds((s) => s + dt));
  if (!start) return <PreviewPending />;
  const swing = PREVIEW.decades * Math.sin((2 * Math.PI * seconds) / PREVIEW.seconds);
  return <SceneView sky={{ ...start, fast_kev: clamp(start.fast_kev * 10 ** swing, FAST_KEV) }} />;
}

/** Which electrons come, how fast, the height looked at and the time since they stopped. */
function AuroraControls({ sky, onChange }: { sky: Sky; onChange: (next: Partial<Sky>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aurora.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="km"
        value={sky.height_km}
        min={HEIGHT_KM[0]}
        max={HEIGHT_KM[1]}
        step={1}
        digits={0}
        marks={[110, 300]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_km: clamp(v, HEIGHT_KM) })}
      />
      <SliderField
        label={p("fast")}
        unit="keV"
        value={sky.fast_kev}
        min={FAST_KEV[0]}
        max={FAST_KEV[1]}
        step={0.5}
        digits={1}
        marks={[5]}
        disabled={sky.beam === "slow"}
        hint={p("fast_hint")}
        onChange={(v) => onChange({ fast_kev: clamp(v, FAST_KEV) })}
      />
      <SliderField
        label={p("off")}
        unit="s"
        value={sky.off_s}
        min={OFF_S[0]}
        max={OFF_S[1]}
        step={0.1}
        digits={1}
        hint={p("off_hint")}
        onChange={(v) => onChange({ off_s: clamp(v, OFF_S) })}
      />
    </>
  );
}

/** What the reader is told of the height looked at, and of what is left there once the electrons have stopped. */
function AuroraStatus({ sky, shown }: { sky: Sky; shown: AuroraFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.aurora.play.status.${key}`, values);
  const { wait } = shown;
  return (
    <StatusLine room={ROOM}>
      {s("wait", {
        km: formatSig(sky.height_km, locale),
        green: lasting(wait.green_hit_s, locale),
        red: lasting(wait.red_hit_s, locale),
        green_share: percent(wait.green_share, locale),
        red_share: percent(wait.red_share, locale),
      })}
      {sky.off_s > 0 &&
        ` ${s("off", {
          // As the slider has it: with the clock running, more digits only flicker.
          s: formatSig(Math.round(10 * sky.off_s) / 10, locale),
          green: percent(shown.green_left, locale),
          red: percent(shown.red_left, locale),
        })}`}
    </StatusLine>
  );
}

function AuroraTiles({ shown }: { shown: AuroraFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aurora.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "green_peak", label: p("green_peak"), value: shown.green_peak_km, digits: 0, unit: "km" },
        { key: "red_peak", label: p("red_peak"), value: shown.red_peak_km, digits: 0, unit: "km" },
        { key: "green_wait", label: p("green_wait"), value: 1 / GREEN_RATE, digits: 2, unit: "s" },
        { key: "red_wait", label: p("red_wait"), value: 1 / RED_RATE, digits: 0, unit: "s" },
        { key: "warm", label: p("warm"), value: shown.temp_k, digits: 0, unit: "K" },
        { key: "pairs", label: p("pairs"), value: shown.pairs, digits: 1 },
      ]}
    />
  );
}

function AuroraPlay({ start }: { start: Sky }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aurora.play.${key}`);
  const [sky, setSky] = useState<Sky>(start);
  const [running, setRunning] = useState(false);
  const stopped = running || sky.off_s > 0;
  const over = sky.off_s >= OFF_S[1];

  useFrameLoop(running, (dt) => {
    const off_s = Math.min(OFF_S[1], sky.off_s + dt);
    setSky({ ...sky, off_s });
    if (off_s >= OFF_S[1]) setRunning(false);
  });

  const change = (next: Partial<Sky>) => {
    if (next.off_s !== undefined) setRunning(false);
    setSky({ ...sky, ...next });
  };
  const stop = () => {
    if (startsRunning()) setRunning(true);
    else change({ off_s: STILL_OFF_S });
  };

  // A check case's "Set it up": its electrons, their energy, the height and the time.
  useCheckSetting("aurora", (setting) => {
    change({
      beam: BEAMS.find((beam) => beam === setting.beam) ?? sky.beam,
      fast_kev: settingNumber(setting, "fast_kev", sky.fast_kev),
      height_km: settingNumber(setting, "height_km", sky.height_km),
      off_s: settingNumber(setting, "off_s", 0),
    });
    return true;
  });

  const shown = figures(sky);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => (stopped ? change({ off_s: 0 }) : stop())}>
            {p(stopped ? "again" : "stop")}
          </Button>
          <RunPauseButton running={running} disabled={!stopped || over} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("beam")}
            labelPlacement="above"
            size="sm"
            value={sky.beam}
            onChange={(beam: Beam) => change({ beam })}
            options={BEAMS.map((beam) => ({ value: beam, label: p(`beams.${beam}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView sky={sky} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AuroraControls sky={sky} onChange={change} />
          <AuroraStatus sky={sky} shown={shown} />
          <AuroraTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
