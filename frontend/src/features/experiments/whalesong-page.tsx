import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WhalesongRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/whalesong";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEEP_C,
  figures,
  LEAST_RANGE_KM,
  LEAST_SOURCE_M,
  MOST_LAUNCH_DEG,
  MOST_RANGE_KM,
  MOST_SOURCE_M,
  MOST_SURFACE_C,
  trace,
  type Ray,
  type Setup,
  type SofarFigures,
} from "./simulate/whalesong";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WhalesongComputed, WhalesongModel, WhalesongTrick } from "./whalesong-sections";
import { SeaView } from "./whalesong-views";

/** The rays drawn from the source, degrees, downwards positive. */
const FAN: readonly number[] = Array.from({ length: 15 }, (_, k) => 2 * k - 14);
/** So many of the sound's seconds pass in one of ours; after a round the sound sets out again. */
const PACE = 10;
const ROUND_S = 104;
/** The two places to choose, m: where whales sing, and in the channel. */
const PLACES = { whale: 30, channel: 1000 } as const;
type Place = keyof typeof PLACES;
const isPlace = (name: string): name is Place => name in PLACES;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The channel that carries the whale's song (`experiments.whalesong`): sound in a deep sea, bent back
 * from above and below towards the depth where it is slowest, from the browser port
 * (`simulate/whalesong.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function WhalesongPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.whalesong as WhalesongRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const shown = chosen ?? request ?? null;
  return (
    <ExhibitFrame
      exhibit="whalesong"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whalesong.at.deep")}</p>
          <p>{t("experiments.whalesong.at.bent")}</p>
          <p>{t("experiments.whalesong.at.page")}</p>
        </>
      }
      whatHappens={<WhalesongModel />}
      computed={<WhalesongComputed />}
      sweetSpot={
        request ? <WhalesongTrick setup={request} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhalesongPlay setup={shown} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The sound setting out from the channel's depth, again and again, for the overview. */
export function WhalesongPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.whalesong as WhalesongRequest | undefined;
  if (!request) return <PreviewPending />;
  return <WhalesongPlay setup={request} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What becomes of the ray followed. */
function rayStatus(s: Say, n: (v: number, digits?: number) => string, shown: SofarFigures, ray: Ray): string {
  // A ray that all but grazes an edge: the drawing's steps and the reckoning may differ on it.
  if (shown.kept !== (ray.end === "through")) return s("graze");
  if (!shown.kept) return s(`lost_${ray.end}`, { km: n(ray.xs_km[ray.xs_km.length - 1]) });
  if (shown.upper_m === null || shown.lower_m === null || shown.swing_km === null) return s("straight");
  return s("kept", { upper: n(shown.upper_m), lower: n(shown.lower_m), swing: n(shown.swing_km, 1) });
}

/** What the reader is told: of the ray, of the channel from this depth, and of the listener. */
function statusOf(t: Say, setup: Setup, shown: SofarFigures, ray: Ray, locale: string): string {
  const s: Say = (key, o) => t(`experiments.whalesong.play.status.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (shown.axis_m === 0) return s("cold");
  if (shown.share === 0) return s("fast");
  const channel = s("channel", { limit: n(shown.limit_deg, 1), share: n(shown.share * 100) });
  const km = n(setup.range_km);
  const heard =
    shown.times === null ? s("not_full", { km }) : s("heard", { km, min: n(shown.travel_min), times: n(shown.times) });
  return `${rayStatus(s, n, shown, ray)} ${channel} ${heard}`;
}

/** Where the sound starts: a whale, the channel, or wherever the slider stands. */
function PlaceSelect({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whalesong.play.${key}`);
  const now = (Object.keys(PLACES) as Place[]).find((name) => PLACES[name] === setup.source_m) ?? "own";
  return (
    <Select
      label={p("place")}
      value={now}
      onChange={(e) => {
        const name = e.target.value;
        if (isPlace(name)) onSetup({ ...setup, source_m: PLACES[name] });
      }}
    >
      <option value="whale">{p("place_whale")}</option>
      <option value="channel">{p("place_channel")}</option>
      {now === "own" && <option value="own">{p("place_own")}</option>}
    </Select>
  );
}

function WhalesongSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whalesong.play.${key}`);
  return (
    <>
      <SliderField
        label={p("source")}
        unit="m"
        value={setup.source_m}
        min={LEAST_SOURCE_M}
        max={MOST_SOURCE_M}
        step={10}
        digits={0}
        marks={[PLACES.channel]}
        hint={p("source_hint")}
        onChange={(v) => onSetup({ ...setup, source_m: clamp(v, LEAST_SOURCE_M, MOST_SOURCE_M) })}
      />
      <SliderField
        label={p("launch")}
        unit="°"
        value={setup.launch_deg}
        min={-MOST_LAUNCH_DEG}
        max={MOST_LAUNCH_DEG}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("launch_hint")}
        onChange={(v) => onSetup({ ...setup, launch_deg: clamp(v, -MOST_LAUNCH_DEG, MOST_LAUNCH_DEG) })}
      />
      <SliderField
        label={p("surface")}
        unit="°C"
        value={setup.surface_c}
        min={DEEP_C}
        max={MOST_SURFACE_C}
        step={0.5}
        digits={1}
        hint={p("surface_hint")}
        onChange={(v) => onSetup({ ...setup, surface_c: clamp(v, DEEP_C, MOST_SURFACE_C) })}
      />
      <SliderField
        label={p("range")}
        unit="km"
        value={setup.range_km}
        min={LEAST_RANGE_KM}
        max={MOST_RANGE_KM}
        step={100}
        digits={0}
        hint={p("range_hint")}
        onChange={(v) => onSetup({ ...setup, range_km: clamp(v, LEAST_RANGE_KM, MOST_RANGE_KM) })}
      />
    </>
  );
}

function WhalesongTiles({ shown }: { shown: SofarFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: t(`experiments.whalesong.play.${key}_tile`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("axis", shown.axis_m, 0, "m"),
        tile("slowest", shown.axis_m_s, 0, "m/s"),
        tile("limit", shown.limit_deg, 1, "°"),
        tile("share", shown.share * 100, 0, "%"),
        tile("foot", shown.foot_m, 0, "m"),
        tile("swing", shown.swing_km, 1, "km"),
        tile("lead", shown.lead_s, 2, "s"),
        tile("full", shown.full_km, 0, "km"),
        tile("travel", shown.travel_min, 1, "min"),
        tile("times", shown.times, 0, "×"),
      ]}
    />
  );
}

function WhalesongPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(0);

  useFrameLoop(running, (dt) => setSeconds((now) => (now + dt * PACE) % ROUND_S));

  // A check case's "Set it up": its sea, its source, its ray and its listener, the sound setting out anew.
  useCheckSetting("whalesong", (setting) => {
    if (preview || !onSetup) return false;
    onSetup({
      surface_c: settingNumber(setting, "surface_c", setup.surface_c),
      source_m: settingNumber(setting, "source_m", setup.source_m),
      launch_deg: settingNumber(setting, "launch_deg", setup.launch_deg),
      range_km: settingNumber(setting, "range_km", setup.range_km),
    });
    setSeconds(0);
    return true;
  });

  // Fifteen rays of 1500 steps: traced once for a sea and a source, not on every frame.
  const fan = useMemo(() => FAN.map((angle) => trace(setup, angle)), [setup]);
  const chosen = useMemo(() => trace(setup, setup.launch_deg), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);

  const scene = <SeaView setup={setup} axisM={shown.axis_m} fan={fan} chosen={chosen} seconds={seconds} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.whalesong.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={seconds > 0} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <PlaceSelect setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WhalesongSliders setup={setup} onSetup={onSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, shown, chosen, locale)}
          </p>
          <WhalesongTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
