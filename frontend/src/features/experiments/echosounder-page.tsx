import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EchosounderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/echosounder";
import { EchosounderComputed, EchosounderModel, EchosounderTrick } from "./echosounder-sections";
import { SceneView, type Ping } from "./echosounder-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  across,
  BEAM_RANGE,
  CALLS,
  DEPTH_RANGE,
  figures,
  GROUNDS,
  PLACE_RANGE,
  SALT_RANGE,
  SURFACE_RANGE,
  TILT_RANGE,
  type Ground,
  type Sounding,
  type SoundingFigures,
} from "./simulate/echosounder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The way across takes this many seconds, however long the calls really need. */
const SAIL_S = 8;
/** The preview's clock runs on to here, a quarter of the way more, before the ship starts anew. */
const REST = 1.25 * CALLS;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Where the ship calls from as it makes its `done`th call, in depths of the plain. */
const placeOf = (done: number) => (2 * Math.min(CALLS - 1, Math.floor(done))) / (CALLS - 1) - 1;

/** The sea a check case asks for, over the reader's. */
function soundingFrom(current: Sounding, setting: CheckSetting): Sounding {
  const n = (key: Exclude<keyof Sounding, "ground">) => settingNumber(setting, key, current[key]);
  return {
    ground: GROUNDS.find((ground) => ground === setting.ground) ?? current.ground,
    depth_m: n("depth_m"),
    beam_deg: n("beam_deg"),
    surface_c: n("surface_c"),
    salt: n("salt"),
    place: n("place"),
    tilt_deg: n("tilt_deg"),
  };
}

/**
 * Hearing the sea floor (`experiments.echosounder`): a ship calls down, waits for the echo and sails across a trough, a
 * mountain or a slope, from the browser port (`simulate/echosounder.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function EchosounderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.echosounder as EchosounderRequest | undefined) ?? null;
  const [chosen, setSounding] = useState<Sounding | null>(null);
  const sounding = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="echosounder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.echosounder.at.ship")}</p>
          <p>{t("experiments.echosounder.at.call")}</p>
          <p>{t("experiments.echosounder.at.look")}</p>
        </>
      }
      whatHappens={<EchosounderModel />}
      computed={<EchosounderComputed />}
      sweetSpot={<EchosounderTrick sounding={sounding} />}
    >
      {defaults.isPending || !sounding ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EchosounderPlay sounding={sounding} onSounding={setSounding} />
      )}
    </ExhibitFrame>
  );
}

/** The ship across the trough, call by call, again and again, for the overview. */
export function EchosounderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.echosounder as EchosounderRequest | undefined;
  return start ? <EchosounderPlay sounding={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the call on its way, what its echo says, the way across, what it found. */
function statusOf(s: Say, f: SoundingFigures, ping: Ping | null, sailed: number, locale: string): string {
  const n = (value: number, d = 0) => formatNumber(value, d, locale);
  if (ping && !ping.back) return s("under_way", { t: n(ping.seconds, 1) });
  if (ping) {
    const o = { t: n(f.now.time_s, 2), e: n(f.now.echo_m), h: n(f.now.under_m) };
    return s(o.e === o.h ? "right" : "short", o);
  }
  if (sailed <= 0) return s("ready");
  if (sailed < CALLS) return s("sailing", { i: n(Math.floor(sailed) + 1), of: n(CALLS) });
  return s("across", { of: n(CALLS), h: n(f.deepest_m), e: n(f.deepest_echo_m) });
}

/** The ground, the sounder and the sea, what the ship does now and the figures. */
function EchosounderControls({
  sounding,
  place,
  onSounding,
  onPlace,
  f,
  status,
}: {
  sounding: Sounding;
  place: number;
  onSounding: (next: Sounding) => void;
  onPlace: (next: number) => void;
  f: SoundingFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o: Record<string, string> = {}) => t(`experiments.echosounder.play.${key}`, o);
  const n = (value: number, d = 0) => formatNumber(value, d, locale);
  const row = (
    key: Exclude<keyof Sounding, "ground" | "place">,
    name: string,
    unit: string,
    range: readonly [number, number],
    step: number,
  ) => (
    <SliderField
      label={p(name)}
      unit={unit}
      value={sounding[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={0}
      hint={p(`${name}_hint`)}
      onChange={(v) => onSounding({ ...sounding, [key]: clamp(v, range) })}
    />
  );
  const km = sounding.depth_m / 1000;
  return (
    <>
      <SliderField
        label={p("place")}
        unit="km"
        value={place * km}
        min={PLACE_RANGE[0] * km}
        max={PLACE_RANGE[1] * km}
        step={km / 20}
        digits={2}
        hint={p("place_hint")}
        onChange={(v) => onPlace(clamp(v / km, PLACE_RANGE))}
      />
      {row("beam_deg", "beam", "°", BEAM_RANGE, 1)}
      {row("depth_m", "depth", "m", DEPTH_RANGE, 50)}
      {sounding.ground === "slope" && row("tilt_deg", "tilt", "°", TILT_RANGE, 1)}
      {row("surface_c", "surface", "°C", SURFACE_RANGE, 1)}
      {row("salt", "salt", "‰", SALT_RANGE, 1)}
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "time", label: p("time_tile"), value: f.now.time_s, digits: 2, unit: "s" },
          {
            key: "echo",
            label: p("echo_tile"),
            value: f.now.echo_m,
            digits: 0,
            unit: "m",
            note: p("echo_note", { h: n(f.now.under_m) }),
          },
          { key: "round", label: p("round_tile"), value: f.round_m, digits: 0, unit: "m" },
          { key: "mean", label: p("mean_tile"), value: f.mean_ms, digits: 1, unit: "m/s" },
          { key: "top", label: p("top_tile"), value: f.top_ms, digits: 1, unit: "m/s" },
          { key: "spot", label: p("spot_tile"), value: f.spot_m, digits: 0, unit: "m" },
          {
            key: "deepest",
            label: p("deepest_tile"),
            value: f.deepest_echo_m,
            digits: 0,
            unit: "m",
            note: p("deepest_note", { h: n(f.deepest_m) }),
          },
          {
            key: "steepest",
            label: p("steepest_tile"),
            value: f.steepest_echo_deg,
            digits: 1,
            unit: "°",
            note: p("steepest_note", { a: n(f.steepest_deg, 1) }),
          },
        ]}
      />
    </>
  );
}

function EchosounderPlay({
  sounding,
  onSounding,
  preview = false,
  paused = false,
}: { sounding: Sounding; onSounding?: (next: Sounding) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // How long the call has been under way, in seconds; null before one.
  const [called, setCalled] = useState<number | null>(null);
  // The calls made on the way across; a preview starts, and stands still, with the ship across.
  const [sailed, setSailed] = useState<number>(preview ? CALLS : 0);
  const [here, setHere] = useState(sounding.place);
  const place = preview ? placeOf(sailed) : here;
  const calls = useMemo(() => across(sounding), [sounding]);
  const f = useMemo(() => figures({ ...sounding, place }, calls), [sounding, place, calls]);
  const ping = called === null ? null : { seconds: Math.min(called, f.now.time_s), back: called >= f.now.time_s };
  const underWay = ping !== null && !ping.back;

  useFrameLoop(running, (dt) => {
    if (underWay && called !== null) {
      setCalled(called + dt);
      if (called + dt >= f.now.time_s) setRunning(false);
      return;
    }
    const next = sailed + (dt * CALLS) / SAIL_S;
    if (preview) {
      setSailed(next >= REST ? 0 : next);
      return;
    }
    setSailed(Math.min(CALLS, next));
    setHere(placeOf(next));
    if (next >= CALLS) setRunning(false);
  });

  /** Another place or another sea: the call that was under way is void. */
  const hush = () => {
    if (called !== null) setRunning(false);
    setCalled(null);
  };
  const move = (next: number) => {
    setRunning(false);
    setCalled(null);
    setHere(next);
  };
  const change = (next: Sounding) => {
    hush();
    onSounding?.(next);
  };
  /** A call from where the ship is; for a reader who asked for reduced motion its echo is back at once. */
  const callDown = () => {
    const moving = startsRunning();
    setCalled(moving ? 0 : Infinity);
    setRunning(moving);
  };

  // A check case's "Set it up": its sea, the ship in its place, the echo back.
  useCheckSetting("echosounder", (setting) => {
    if (preview || !onSounding) return false;
    const next = soundingFrom(sounding, setting);
    onSounding(next);
    move(next.place);
    setSailed(CALLS);
    setCalled(Infinity);
    return true;
  });

  const scene = (
    <SceneView sounding={sounding} f={f} heard={calls.filter((_, i) => i < Math.floor(sailed))} ping={ping} />
  );
  if (preview || !onSounding) return scene;

  const p = (key: string) => t(`experiments.echosounder.play.${key}`);
  /** On with the call or the way across; from the left end where neither is under way. */
  const go = (on: boolean) => {
    if (on && !underWay) {
      setCalled(null);
      if (sailed >= CALLS) setSailed(0);
    }
    setRunning(on);
  };
  const status = statusOf(
    (key, o) => t(`experiments.echosounder.play.status.${key}`, o ?? {}),
    f,
    ping,
    sailed,
    locale,
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={callDown}>
            {p("call")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={underWay || (sailed > 0 && sailed < CALLS)}
            labels={{ start: p("sail") }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("ground")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={sounding.ground}
            onChange={(ground: Ground) => change({ ...sounding, ground })}
            options={GROUNDS.map((ground) => ({ value: ground, label: p(`grounds.${ground}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EchosounderControls
            sounding={sounding}
            place={place}
            onSounding={change}
            onPlace={move}
            f={f}
            status={status}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
