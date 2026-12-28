import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HaircurlRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/haircurl";
import { ExhibitFrame } from "./exhibit-frame";
import { HaircurlComputed, HaircurlModel, HaircurlTrick } from "./haircurl-sections";
import { CurlChart, HairView, timeSpan } from "./haircurl-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, HELD_S, RH_PCT, TIME_S, type Curl, type CurlFigures } from "./simulate/haircurl";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.haircurl",
  widest: {
    "scene.keeps": { share: "000" },
    "play.status.dry": { time: "000" },
  },
};

/** The clock runs in powers of ten: so many of them in a second of the reader's. */
const DECADES_PER_S = 1 / 3;
/** How long the drawn opening in the water takes, s. */
const SOAK_S = 0.8;
/** The preview, s: seven powers of ten in air, then the water. */
const PREVIEW = { air_s: 7, whole_s: 10 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Curls that hate water (`experiments.haircurl`): a hair set with water and a permed one, cut from the rod, in air and in
 * water. From the browser port (`simulate/haircurl.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function HaircurlPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.haircurl as HaircurlRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="haircurl"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.haircurl.at.curls")}</p>
          <p>{t("experiments.haircurl.at.you")}</p>
        </>
      }
      whatHappens={<HaircurlModel />}
      computed={<HaircurlComputed />}
      sweetSpot={<HaircurlTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HaircurlPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both curls opening in air, then in water, again and again, for the overview. */
export function HaircurlPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.haircurl as HaircurlRequest | undefined;
  return start ? <HaircurlLoop start={start} paused={paused} /> : <PreviewPending />;
}

function HaircurlLoop({ start, paused = false }: { start: Curl } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [at, setAt] = useState(0);
  useFrameLoop(running, (dt) => setAt((s) => (s + dt) % PREVIEW.whole_s));
  const time_s = clamp(TIME_S[0] * 10 ** Math.min(at, PREVIEW.air_s), TIME_S);
  const soaked = Math.min(1, Math.max(0, (at - PREVIEW.air_s) / SOAK_S));
  return <HairView air={figures({ ...start, time_s, wet: false })} soaked={soaked} />;
}

/** The air, the time on the rod and the time since. */
function Sliders({ curl, onChange }: { curl: Curl; onChange: (next: Partial<Curl>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.haircurl.play.${key}`);
  return (
    <>
      <SliderField
        label={p("air")}
        unit="%"
        value={curl.rh_pct}
        min={RH_PCT[0]}
        max={RH_PCT[1]}
        step={1}
        digits={0}
        hint={p("air_hint")}
        onChange={(v) => onChange({ rh_pct: clamp(v, RH_PCT) })}
      />
      <SliderField
        label={p("held")}
        unit="min"
        value={curl.held_s / 60}
        min={HELD_S[0] / 60}
        max={HELD_S[1] / 60}
        step={1}
        digits={0}
        log
        hint={p("held_hint")}
        onChange={(v) => onChange({ held_s: clamp(v * 60, HELD_S) })}
      />
      <SliderField
        label={p("time")}
        unit="h"
        value={curl.time_s / 3600}
        min={TIME_S[0] / 3600}
        max={TIME_S[1] / 3600}
        step={0.001}
        digits={3}
        log
        readoutClassName="w-40"
        hint={p("time_hint")}
        onChange={(v) => onChange({ time_s: clamp(v * 3600, TIME_S) })}
      />
      {/* Hours run from 0.003 to 27 778: the same time once more in a unit one can read. */}
      <p className="text-caption text-muted">= {timeSpan(curl.time_s, locale).text}</p>
    </>
  );
}

/** What is left of both curls in words, and the figures. */
function Readout({ curl, shown }: { curl: Curl; shown: CurlFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.haircurl.play.${key}`, o);
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const half = shown.half_s === null ? null : timeSpan(shown.half_s, locale);
  return (
    <>
      <StatusLine room={ROOM}>
        {p(`status.${curl.wet ? "wet" : "dry"}`, {
          time: timeSpan(curl.time_s, locale).text,
          air: formatNumber(curl.rh_pct, 0, locale),
          wave: percent(shown.wave),
          perm: percent(shown.perm),
        })}
      </StatusLine>
      <Figures
        tiles={[
          {
            key: "wave",
            label: p("wave_tile"),
            value: shown.wave_mm,
            digits: 1,
            unit: "mm",
            note: shown.wave_mm === null ? p("straight") : undefined,
          },
          { key: "perm", label: p("perm_tile"), value: shown.perm_mm, digits: 1, unit: "mm" },
          {
            key: "half",
            label: p("half_tile"),
            value: half?.value ?? null,
            digits: half?.digits ?? 0,
            unit: half?.unit,
            note: half === null ? p("later") : undefined,
          },
          { key: "soft", label: p("soft_tile"), value: shown.soft_c, digits: 0, unit: "°C" },
        ]}
      />
    </>
  );
}

/** How far the water has opened the rings, 0 to 1; for a reader who asked for less motion all at once. */
function useSoak(wet: boolean) {
  const [soaked, setSoaked] = useState(0);
  useFrameLoop(wet && soaked < 1, (dt) => setSoaked((s) => Math.min(1, s + (startsRunning() ? dt / SOAK_S : 1))));
  return { soaked: wet ? soaked : 0, dry: () => setSoaked(0) };
}

function HaircurlPlay({ start }: { start: Curl }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [curl, setCurl] = useState<Curl>(start);
  const { soaked, dry } = useSoak(curl.wet);
  const shown = figures(curl);
  const over = curl.wet || curl.time_s >= TIME_S[1];

  useFrameLoop(running, (dt) => {
    const time_s = Math.min(TIME_S[1], curl.time_s * 10 ** (dt * DECADES_PER_S));
    setCurl({ ...curl, time_s });
    if (time_s >= TIME_S[1]) setRunning(false);
  });

  /** Two dry curls with these settings: after the water, new ones. */
  const change = (next: Partial<Curl>) => {
    dry();
    setCurl({ ...curl, wet: false, ...next });
  };
  /** By hand: the clock stands. */
  const byHand = (next: Partial<Curl>) => {
    setRunning(false);
    change(next);
  };
  const run = (on: boolean) => {
    if (on && over) change({ time_s: TIME_S[0] });
    setRunning(on);
  };

  // A check case's "Set it up": its air, its time on the rod and its moment.
  useCheckSetting("haircurl", (setting) => {
    byHand({
      rh_pct: settingNumber(setting, "rh_pct", curl.rh_pct),
      held_s: settingNumber(setting, "held_s", curl.held_s),
      time_s: settingNumber(setting, "time_s", curl.time_s),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.haircurl.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={curl.time_s > TIME_S[0]} />
          <RestartButton onClick={() => change({ time_s: TIME_S[0] })} />
          <Button
            variant="secondary"
            size="sm"
            disabled={curl.wet}
            onClick={() => {
              setRunning(false);
              setCurl({ ...curl, wet: true });
            }}
          >
            {p("play.soak")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HairView air={figures({ ...curl, wet: false })} soaked={soaked} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurlChart curl={curl} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders curl={curl} onChange={byHand} />
          <Readout curl={curl} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
