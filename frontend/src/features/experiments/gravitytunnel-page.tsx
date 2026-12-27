import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GravitytunnelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gravitytunnel";
import { ExhibitFrame } from "./exhibit-frame";
import { GravitytunnelComputed, GravitytunnelModel, GravitytunnelTrick } from "./gravitytunnel-sections";
import { RaceLegend, RaceView, TimeChart } from "./gravitytunnel-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DISTANCE_KM, EARTHS, figures, type Earth, type Setup, type TunnelFigures } from "./simulate/gravitytunnel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Minutes of the fall a second on the screen. */
const PACES = [1, 3, 10] as const;
type Pace = (typeof PACES)[number];
/** The preview: seconds of the fall a second, and how long the arrived capsules rest, s of the fall. */
const PREVIEW = { rate: 240, rest: 480 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.gravitytunnel.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The tunnel a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    distance_km: settingNumber(setting, "distance_km", now.distance_km),
    earth: EARTHS.find((earth) => earth === setting.earth) ?? now.earth,
  };
}

/** Until both capsules and the satellite have arrived, s: the satellite is never the first. */
const watched = (shown: TunnelFigures) => Math.max(shown.time_s, shown.centre_time_s, shown.satellite_s);

/**
 * Falling through the Earth (`experiments.gravitytunnel`): a straight tunnel whose other end the reader sets, beside the
 * one through the middle, in an evenly dense Earth or a layered one, from the browser port
 * (`simulate/gravitytunnel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GravitytunnelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gravitytunnel as GravitytunnelRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gravitytunnel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gravitytunnel.at.hole")}</p>
          <p>{t("experiments.gravitytunnel.at.race")}</p>
        </>
      }
      whatHappens={<GravitytunnelModel />}
      computed={<GravitytunnelComputed />}
      sweetSpot={<GravitytunnelTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GravitytunnelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both capsules fall through the page's Earth, again and again, for the overview. */
export function GravitytunnelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gravitytunnel as GravitytunnelRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  const end = watched(shown);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt * PREVIEW.rate) % (end + PREVIEW.rest)));
  return <RaceView setup={start} shown={shown} clock={Math.min(clock, end)} />;
}

/** What the reader is told: how long the fall takes, and how it compares with the one through the middle. */
function useStatus(setup: Setup, shown: TunnelFigures): string {
  const { p, n } = useWords();
  const minutes = n(shown.time_s / 60, 1);
  if (setup.earth === "uniform") return p("status.same", { t: minutes });
  const longer = (shown.time_s - shown.centre_time_s) / 60;
  return longer < 0.05 ? p("status.least", { t: minutes }) : p("status.longer", { t: minutes, d: n(longer, 1) });
}

function GravitytunnelTiles({ shown }: { shown: TunnelFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "time", label: p("time_tile"), value: shown.time_s / 60, digits: 1, unit: "min" },
        { key: "middle", label: p("middle_tile"), value: shown.centre_time_s / 60, digits: 1, unit: "min" },
        { key: "speed", label: p("speed_tile"), value: shown.top_speed_m_s / 1000, digits: 1, unit: "km/s" },
        { key: "length", label: p("length_tile"), value: shown.length_km, digits: 0, unit: "km" },
        {
          key: "deepest",
          label: p("deepest_tile"),
          value: shown.deepest_km,
          digits: shown.deepest_km < 100 ? 1 : 0,
          unit: "km",
          note: p("dip_note", { deg: n(shown.dip_deg, 1) }),
        },
      ]}
    />
  );
}

/** Which Earth, how fast the clock runs, and the button that leads the tunnel through the middle. */
function GravitytunnelChoices({
  setup,
  onChange,
  pace,
  onPace,
}: {
  setup: Setup;
  onChange: (change: Partial<Setup>) => void;
  pace: Pace;
  onPace: (pace: Pace) => void;
}) {
  const { p, n } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("earth")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.earth}
        onChange={(v: Earth) => onChange({ earth: v })}
        options={EARTHS.map((earth) => ({ value: earth, label: p(`earths.${earth}`) }))}
      />
      <SpeedToggle
        speeds={PACES}
        value={pace}
        onChange={onPace}
        label={p("pace")}
        labelOf={(minutes) => p("pace_of", { m: n(minutes, 0) })}
      />
      <Button variant="secondary" size="sm" onClick={() => onChange({ distance_km: DISTANCE_KM[1] })}>
        {p("through_middle")}
      </Button>
    </div>
  );
}

function GravitytunnelPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [pace, setPace] = useState<Pace>(3);
  const [clock, setClock] = useState(0);
  // The clock as the frames add to it: several can come before React draws again.
  const time = useRef(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const end = watched(shown);
  const status = useStatus(setup, shown);

  const moveTo = (s: number) => {
    time.current = s;
    setClock(s);
  };

  useFrameLoop(running, (dt) => {
    moveTo(Math.min(time.current + dt * pace * 60, end));
    if (time.current >= end) setRunning(false);
  });

  /** Another tunnel or Earth: the capsules are let go afresh. */
  const letGo = (next: Setup) => {
    setSetup(next);
    moveTo(0);
    setRunning(true);
  };
  const change = (part: Partial<Setup>) => letGo({ ...setup, ...part });

  // A check case's "Set it up": its tunnel and its Earth.
  useCheckSetting("gravitytunnel", (setting) => {
    letGo(setupFrom(setup, setting));
    return true;
  });

  /** Run from the start again where all have arrived. */
  const play = (on: boolean) => {
    if (on && clock >= end) moveTo(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play} started={clock > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <GravitytunnelChoices setup={setup} onChange={change} pace={pace} onPace={setPace} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RaceView setup={setup} shown={shown} clock={clock} />
            <figcaption className="space-y-2 text-center text-caption text-muted">
              <RaceLegend />
              <p>{p("caption")}</p>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <TimeChart setup={setup} minutes={shown.time_s / 60} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gravitytunnel.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("distance")}
            unit="km"
            value={setup.distance_km}
            min={DISTANCE_KM[0]}
            max={DISTANCE_KM[1]}
            // From 100 on, steps of 5 end exactly on the other side.
            step={5}
            digits={0}
            readoutClassName="w-36"
            hint={p("distance_hint")}
            onChange={(v) => change({ distance_km: clamp(v, DISTANCE_KM) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GravitytunnelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
