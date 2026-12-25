import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlutterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flutter";
import { ExhibitFrame } from "./exhibit-frame";
import { FlutterComputed, FlutterModel, FlutterTrick } from "./flutter-sections";
import { SceneView, TRACK_S, TraceChart, type Moment } from "./flutter-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAMPINGS,
  LEAST_RAD,
  MOST_RAD,
  START_RAD,
  STIFFNESSES,
  advance,
  figures,
  type Deck,
  type FlutterFigures,
  type Twist,
} from "./simulate/flutter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How much faster than the bridge the page runs, and how often the chart keeps the deck, in the bridge's seconds. */
const SPEED = 5;
const KEEP_S = 0.25;
/** What the button runs ahead. */
const AHEAD_S = 60;
/** The preview: it begins with a larger twist, and again after this long, in the bridge's seconds. */
const PREVIEW_RAD = 0.3;
const PREVIEW_END_S = 70;
const KMH = 3.6;
/** The slider's strongest wind, km/h. */
const WIND_KMH = 100;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The deck's swing now, the time since it was nudged, and its track for the chart. */
interface Swinging {
  twist: Twist;
  t: number;
  track: Moment[];
}

function nudged(size: number): Swinging {
  return { twist: { size, phase: 0 }, t: 0, track: [{ t: 0, angle: size }] };
}

/** The deck that many seconds later, its track kept four times a second. */
function swing(deck: Deck, { twist, t, track }: Swinging, seconds: number): Swinging {
  const kept = [...track];
  let [now, at, left] = [twist, t, seconds];
  while (left > 0) {
    const step = Math.min(left, KEEP_S);
    now = advance(deck, now, step);
    at += step;
    left -= step;
    if (at - kept[kept.length - 1].t >= KEEP_S - 1e-9) kept.push({ t: at, angle: now.size * Math.cos(now.phase) });
  }
  return { twist: now, t: at, track: kept.filter((m) => m.t >= at - TRACK_S) };
}

/**
 * The bridge that twisted (`experiments.flutter`): the deck of the old Tacoma Narrows Bridge in section in a steady
 * wind, from the browser port (`simulate/flutter.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function FlutterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flutter as FlutterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="flutter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flutter.at.deck")}</p>
          <p>{t("experiments.flutter.at.wind")}</p>
          <p>{t("experiments.flutter.at.real")}</p>
        </>
      }
      whatHappens={<FlutterModel />}
      computed={<FlutterComputed />}
      sweetSpot={<FlutterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlutterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The deck twisting further and further in that morning's wind, for the overview. */
export function FlutterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flutter as FlutterRequest | undefined;
  return start ? <FlutterPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the swings grow, die away or stay, and where the measured curve has ended. */
function useStatus(shown: FlutterFigures, size: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.flutter.play.status.${key}`, o);
  const lasts = (seconds: number) =>
    seconds < 120
      ? s("seconds", { n: formatNumber(seconds, 0, locale) })
      : s("minutes", { n: formatNumber(seconds / 60, 1, locale) });
  const says = () => {
    if (shown.double_s === null) return s("steady");
    if (shown.net < 0) return size >= MOST_RAD ? s("full") : s("grows", { time: lasts(shown.double_s) });
    if (size <= LEAST_RAD) return s("calm");
    return s(shown.fed < 0 ? "brakes" : "dies", { time: lasts(shown.double_s) });
  };
  return shown.beyond ? `${says()} ${s("beyond")}` : says();
}

function FlutterSliders({ deck, onChange }: { deck: Deck; onChange: (next: Partial<Deck>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flutter.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wind")}
        unit="km/h"
        value={deck.wind_m_s * KMH}
        min={0}
        max={WIND_KMH}
        step={1}
        digits={0}
        marks={[30, 68]}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_m_s: clamp(v, [0, WIND_KMH]) / KMH })}
      />
      <SliderField
        label={p("stiffness")}
        unit="×"
        value={deck.stiffness}
        min={STIFFNESSES[0]}
        max={STIFFNESSES[1]}
        step={0.1}
        digits={1}
        marks={[1, 4]}
        hint={p("stiffness_hint")}
        onChange={(v) => onChange({ stiffness: clamp(v, STIFFNESSES) })}
      />
      <SliderField
        label={p("damping")}
        unit="%"
        value={deck.damping * 100}
        min={DAMPINGS[0] * 100}
        max={DAMPINGS[1] * 100}
        step={0.1}
        digits={1}
        marks={[0.5]}
        hint={p("damping_hint")}
        onChange={(v) => onChange({ damping: clamp(v / 100, DAMPINGS) })}
      />
    </>
  );
}

function FlutterTiles({ shown }: { shown: FlutterFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flutter.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "critical", label: p("critical_tile"), value: shown.critical_m_s * KMH, digits: 0, unit: "km/h" },
        { key: "fed", label: p("fed_tile"), value: shown.fed * 100, digits: 2, unit: "%" },
        { key: "net", label: p("net_tile"), value: shown.net * 100, digits: 2, unit: "%" },
        {
          key: "reach",
          label: p("reach_tile"),
          value: shown.reach_s === null ? null : shown.reach_s / 60,
          digits: 1,
          unit: "min",
          note: shown.reach_s === null ? p("reach_none") : undefined,
        },
        { key: "beat", label: p("beat_tile"), value: shown.beat_hz, digits: 2, unit: "Hz" },
        { key: "shed", label: p("shed_tile"), value: shown.shed_hz, digits: 2, unit: "Hz" },
        { key: "in_time", label: p("in_time_tile"), value: shown.in_time_m_s * KMH, digits: 0, unit: "km/h" },
      ]}
    />
  );
}

function FlutterPlay({ start, preview = false, paused = false }: { start: FlutterRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [deck, setDeck] = useState<Deck>(start);
  const [swinging, setSwinging] = useState<Swinging>(() => nudged(preview ? PREVIEW_RAD : START_RAD));
  const shown = useMemo(() => figures(deck), [deck]);
  const status = useStatus(shown, swinging.twist.size);

  useFrameLoop(running, (dt) => {
    if (preview && swinging.t > PREVIEW_END_S) setSwinging(nudged(PREVIEW_RAD));
    else setSwinging(swing(deck, swinging, SPEED * dt));
  });

  // A check case's "Set it up": its wind and its deck, nudged anew.
  useCheckSetting("flutter", (setting) => {
    if (preview) return false;
    setDeck({
      wind_m_s: settingNumber(setting, "wind_m_s", deck.wind_m_s),
      damping: settingNumber(setting, "damping", deck.damping),
      stiffness: settingNumber(setting, "stiffness", deck.stiffness),
    });
    setSwinging(nudged(START_RAD));
    return true;
  });

  const scene = <SceneView deck={deck} twist={swinging.twist} seconds={swinging.t} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.flutter.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSwinging(nudged(START_RAD))} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => setSwinging(swing(deck, swinging, AHEAD_S))}>
            {p("play.ahead")}
          </Button>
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
            <TraceChart track={swinging.track} />
            <figcaption className="text-center text-caption text-muted">{p("trace.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setDeck({ ...deck, wind_m_s: shown.critical_m_s })}>
              {p("play.to_critical")}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setDeck(start)}>
              {p("play.to_start")}
            </Button>
          </div>
          <FlutterSliders deck={deck} onChange={(next) => setDeck({ ...deck, ...next })} />
          <FlutterTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
