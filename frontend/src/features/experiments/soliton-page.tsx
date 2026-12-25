import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SolitonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soliton";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEPTH_M,
  figures,
  HEIGHT_M,
  KINDS,
  SHARE,
  type Kind,
  type Setup,
  type SolitonFigures,
} from "./simulate/soliton";
import { SolitonComputed, SolitonModel, SolitonTrick } from "./soliton-sections";
import { CanalView, RowsView, timeOf, wayOf } from "./soliton-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a whole ride takes on the screen, s: two seconds of steepening are drawn out, minutes of a chase gathered. */
const SCREEN_S: Record<Kind, number> = { two: 20, alone: 12, spread: 14, steep: 6 };
/** The preview: a ride in twelve seconds, then its end for one and a half. */
const PREVIEW = { ride: 12, rest: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    locale,
    p: (key: string, o?: Record<string, string>) => t(`experiments.soliton.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The waves a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    depth_m: settingNumber(setting, "depth_m", now.depth_m),
    height_m: settingNumber(setting, "height_m", now.height_m),
    share: settingNumber(setting, "share", now.share),
    kind: KINDS.find((kind) => kind === setting.kind) ?? now.kind,
  };
}

/**
 * The wave that does not spread (`experiments.soliton`): one hump of water in a canal, or a tall one behind a low one, or
 * a hump with only one of the two effects that hold it together, from the browser port (`simulate/soliton.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SolitonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soliton as SolitonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="soliton"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soliton.at.russell")}</p>
          <p>{t("experiments.soliton.at.ride")}</p>
        </>
      }
      whatHappens={<SolitonModel />}
      computed={<SolitonComputed />}
      sweetSpot={<SolitonTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SolitonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tall wave passes the low one, again and again, for the overview. */
export function SolitonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soliton as SolitonRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (PREVIEW.ride + PREVIEW.rest)));
  return <CanalView setup={start} shown={shown} clock={shown.run_s * Math.min(1, clock / PREVIEW.ride)} />;
}

/** What the reader is told: how the meeting goes, or what becomes of the one hump. */
function useStatus(setup: Setup, shown: SolitonFigures): string {
  const { p, n, locale } = useWords();
  const [time, way] = [timeOf(shown.run_s, locale), wayOf(shown.ride_m, locale)];
  switch (setup.kind) {
    case "alone":
      return p("status.alone", { d: way, h: n(100 * shown.end_m, 0), v: n(3.6 * shown.speed_m_s, 1) });
    case "spread":
      return p("status.spread", { t: time, h: n(100 * shown.end_m, 0), h0: n(100 * setup.height_m, 0) });
    case "steep":
      return p("status.steep", { t: time, d: way });
    case "two": {
      const met = {
        gain: n(shown.speed_m_s - shown.low_speed_m_s, 2),
        meet: n(100 * shown.meeting_m, 0),
        jump: n(shown.jump_m, 1),
        back: n(shown.setback_m, 1),
      };
      if (!shown.one_crest) return p("status.two_crests", met);
      return p("status.one_crest", { ...met, sum: n(100 * (setup.height_m + shown.low_m), 0) });
    }
  }
}

function SolitonTiles({ setup, shown }: { setup: Setup; shown: SolitonFigures }) {
  const { p, n } = useWords();
  /** A height in cm, with its tenth only where it has one. */
  const cm = (m: number) => n(100 * m, Math.abs(100 * m - Math.round(100 * m)) < 0.05 ? 0 : 1);
  const wave = (key: string, height: number, speed: number, length: number) => ({
    key,
    label: p("wave_tile", { h: cm(height) }),
    value: 3.6 * speed,
    digits: 1,
    unit: "km/h",
    note: p("length_note", { m: n(length, 1) }),
  });
  const long = shown.run_s >= 600;
  const far = shown.ride_m >= 1000;
  return (
    <Figures
      tiles={[
        wave("tall", setup.height_m, shown.speed_m_s, shown.length_m),
        ...(setup.kind === "two" ? [wave("low", shown.low_m, shown.low_speed_m_s, shown.low_length_m)] : []),
        {
          key: "time",
          label: p("time_tile"),
          value: long ? shown.run_s / 60 : shown.run_s,
          digits: shown.run_s < 10 ? 1 : 0,
          unit: long ? "min" : "s",
        },
        {
          key: "ride",
          label: p("ride_tile"),
          value: far ? shown.ride_m / 1000 : shown.ride_m,
          digits: far ? 1 : 0,
          unit: far ? "km" : "m",
        },
      ]}
    />
  );
}

/** The canal's depth and the waves' heights; the low wave's only while there is one. */
function SolitonSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  const two = setup.kind === "two";
  return (
    <>
      <SliderField
        label={p(two ? "height" : "height_one")}
        unit="cm"
        value={100 * setup.height_m}
        min={100 * HEIGHT_M[0]}
        max={100 * HEIGHT_M[1]}
        step={1}
        digits={0}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(Math.round(v) / 100, HEIGHT_M) })}
      />
      {two && (
        <SliderField
          label={p("share")}
          unit="%"
          value={100 * setup.share}
          min={100 * SHARE[0]}
          max={100 * SHARE[1]}
          step={5}
          digits={0}
          hint={p("share_hint")}
          onChange={(v) => onChange({ share: clamp(Math.round(v) / 100, SHARE) })}
        />
      )}
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={DEPTH_M[0]}
        max={DEPTH_M[1]}
        step={0.1}
        digits={1}
        hint={p("depth_hint")}
        onChange={(v) => onChange({ depth_m: clamp(Math.round(10 * v) / 10, DEPTH_M) })}
      />
    </>
  );
}

function SolitonPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  // How much of the ride is over, 0 to 1; the ref as the frames add to it: several can come before React draws again.
  const [part, setPart] = useState(0);
  const at = useRef(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const clock = part * shown.run_s;

  const moveTo = (to: number) => {
    at.current = to;
    setPart(to);
  };

  useFrameLoop(running, (dt) => {
    moveTo(Math.min(1, at.current + dt / SCREEN_S[setup.kind]));
    if (at.current >= 1) setRunning(false);
  });

  /** Other waves or another canal: the ride starts afresh. */
  const ride = (next: Setup) => {
    setSetup(next);
    moveTo(0);
    setRunning(true);
  };
  const change = (some: Partial<Setup>) => ride({ ...setup, ...some });

  // A check case's "Set it up": its canal, its waves and what runs.
  useCheckSetting("soliton", (setting) => {
    ride(setupFrom(setup, setting));
    return true;
  });

  /** Run from the start again where the ride is over. */
  const play = (on: boolean) => {
    if (on && part >= 1) moveTo(0);
    setRunning(on);
  };
  const meet = () => {
    setRunning(false);
    moveTo(0.5);
  };
  const oneEffect = setup.kind === "spread" || setup.kind === "steep";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play} started={part > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.kind}
            onChange={(kind: Kind) => change({ kind })}
            options={(["two", "alone", "spread", "steep"] as const).map((kind) => ({
              value: kind,
              label: p(`kinds.${kind}`),
            }))}
          />
          {setup.kind === "two" && (
            <Button variant="secondary" size="sm" onClick={meet}>
              {p("to_meeting")}
            </Button>
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CanalView setup={setup} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {oneEffect && `${p("dashed")} `}
              {p("caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <RowsView setup={setup} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.soliton.chart.caption")}
              {setup.kind === "two" && ` ${t("experiments.soliton.chart.paths")}`}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SolitonSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SolitonTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
