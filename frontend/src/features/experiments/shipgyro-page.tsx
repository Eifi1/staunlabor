import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { ShipgyroRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shipgyro";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShipgyroComputed, ShipgyroModel, ShipgyroTrick } from "./shipgyro-sections";
import { SceneView, TRACK_S, TraceChart, degrees, type Moment } from "./shipgyro-views";
import {
  BRAKES_NMS,
  FULL_RPM,
  HEIGHTS_M,
  SPINS_RPM,
  STEP_S,
  WAVES_S,
  advance,
  figures,
  locked,
  settled,
  type GyroFigures,
  type Sea,
  type Settled,
  type Yacht,
} from "./simulate/shipgyro";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How often the chart keeps the yacht, in seconds. */
const KEEP_S = 0.05;
/** The preview: the wheel is let go after this long, and all begins again after that. */
const PREVIEW_FREE_S = 2;
const PREVIEW_END_S = 22;
/** Rolls within this share of the locked yacht's count as the same. */
const SAME = 0.05;

const DEG = 180 / Math.PI;
const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The yacht, its track for the chart, and the part of a step the last frame left over. */
interface Sailing {
  yacht: Yacht;
  track: Moment[];
  rest: number;
}

const moment = ({ t, roll, tip }: Yacht): Moment => ({ t, roll, tip });

/** The yacht rolling as it does with its wheel locked. */
function setOff(sea: Sea): Sailing {
  const yacht = locked(sea);
  return { yacht, track: [moment(yacht)], rest: 0 };
}

/** The yacht that many seconds later, the track kept twenty times a second. */
function sail(sea: Sea, free: boolean, { yacht, track, rest }: Sailing, seconds: number): Sailing {
  let steps = Math.floor((rest + seconds) / STEP_S);
  const left = rest + seconds - steps * STEP_S;
  const kept = [...track];
  const most = Math.round(KEEP_S / STEP_S);
  let now = yacht;
  while (steps > 0) {
    const due = Math.max(1, most - Math.round((now.t - kept[kept.length - 1].t) / STEP_S));
    const taken = Math.min(steps, due);
    now = advance(sea, now, taken, free);
    if (taken === due) kept.push(moment(now));
    steps -= taken;
  }
  return { yacht: now, track: kept.filter((m) => m.t >= now.t - TRACK_S), rest: left };
}

/**
 * The gyro against rolling (`experiments.shipgyro`): a yacht at anchor in waves from the side and the wheel below
 * its deck, locked or free to tip, from the browser port (`simulate/shipgyro.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ShipgyroPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shipgyro as ShipgyroRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="shipgyro"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shipgyro.at.yacht")}</p>
          <p>{t("experiments.shipgyro.at.lock")}</p>
          <p>{t("experiments.shipgyro.at.real")}</p>
        </>
      }
      whatHappens={<ShipgyroModel />}
      computed={<ShipgyroComputed />}
      sweetSpot={<ShipgyroTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShipgyroPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The yacht rolling, then its wheel let go and the roll dying down, for the overview. */
export function ShipgyroPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shipgyro as ShipgyroRequest | undefined;
  return start ? <ShipgyroPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the roll settles with the wheel as it is now, and what the wheel does. */
function useStatus(sea: Sea, free: boolean, shown: GyroFigures, end: Settled): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.shipgyro.play.status.${key}`, o);
  if (sea.height_m === 0) return s("flat");
  const before = degrees(shown.locked, locale);
  if (sea.spin_rpm === 0) return s("still", { deg: before });
  if (!free) return s("locked", { deg: before });
  const share = end.roll / shown.locked;
  const how = share < 1 - SAME ? "helps" : share > 1 + SAME ? "worse" : "same";
  const roll = s(how, { deg: degrees(end.roll, locale), before });
  return `${roll} ${end.stops ? s("stops") : s("tips", { deg: degrees(end.tip, locale) })}`;
}

function ShipgyroSliders({ sea, onChange }: { sea: Sea; onChange: (next: Partial<Sea>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shipgyro.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="cm"
        value={sea.height_m * 100}
        min={HEIGHTS_M[0] * 100}
        max={HEIGHTS_M[1] * 100}
        step={1}
        digits={0}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v / 100, HEIGHTS_M) })}
      />
      <SliderField
        label={p("period")}
        unit="s"
        value={sea.period_s}
        min={WAVES_S[0]}
        max={WAVES_S[1]}
        step={0.05}
        digits={2}
        marks={[3.85]}
        hint={p("period_hint")}
        onChange={(v) => onChange({ period_s: clamp(v, WAVES_S) })}
      />
      <SliderField
        label={p("brake")}
        unit="N·m·s"
        value={sea.brake_nms}
        min={BRAKES_NMS[0]}
        max={BRAKES_NMS[1]}
        step={100}
        digits={0}
        hint={p("brake_hint")}
        onChange={(v) => onChange({ brake_nms: clamp(v, BRAKES_NMS) })}
      />
      <SliderField
        label={p("spin")}
        unit={p("rpm")}
        value={sea.spin_rpm}
        min={SPINS_RPM[0]}
        max={SPINS_RPM[1]}
        step={100}
        digits={0}
        marks={[FULL_RPM]}
        hint={p("spin_hint")}
        onChange={(v) => onChange({ spin_rpm: clamp(v, SPINS_RPM) })}
      />
    </>
  );
}

function ShipgyroTiles({ shown, end }: { shown: GyroFigures; end: Settled }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shipgyro.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "locked", label: p("locked_tile"), value: shown.locked * DEG, digits: 1, unit: "°" },
        { key: "free", label: p("free_tile"), value: end.roll * DEG, digits: 1, unit: "°" },
        { key: "tip", label: p("tip_tile"), value: end.tip * DEG, digits: 0, unit: "°" },
        {
          key: "needed",
          label: p("needed_tile"),
          value: shown.needed === null ? null : shown.needed * DEG,
          digits: 0,
          unit: "°",
          note: shown.needed === null ? p("needed_none") : undefined,
        },
        { key: "most", label: p("most_tile"), value: shown.most_m * 100, digits: 0, unit: "cm" },
        { key: "wave", label: p("wave_tile"), value: shown.wave_torque_nm / 1000, digits: 1, unit: "kN·m" },
        { key: "rated", label: p("rated_tile"), value: shown.rated_nm / 1000, digits: 1, unit: "kN·m" },
        { key: "length", label: p("length_tile"), value: shown.wave_length_m, digits: 0, unit: "m" },
      ]}
    />
  );
}

function ShipgyroPlay({ start, preview = false, paused = false }: { start: ShipgyroRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [sea, setSea] = useState<Sea>(start);
  const [chosen, setFree] = useState(false);
  const [sailing, setSailing] = useState<Sailing>(() => setOff(start));
  const shown = useMemo(() => figures(sea), [sea]);
  const end = useMemo(() => settled(sea), [sea]);
  const free = preview ? sailing.yacht.t >= PREVIEW_FREE_S : chosen;
  const status = useStatus(sea, free, shown, end);

  useFrameLoop(running, (dt) => {
    if (preview && sailing.yacht.t > PREVIEW_END_S) setSailing(setOff(sea));
    else setSailing(sail(sea, free, sailing, dt));
  });
  const restart = () => {
    setFree(false);
    setSailing(setOff(sea));
  };

  // A check case's "Set it up": its waves, its brake and its wheel, let go in the locked yacht's roll.
  useCheckSetting("shipgyro", (setting) => {
    if (preview) return false;
    const next: Sea = {
      height_m: settingNumber(setting, "height_m", sea.height_m),
      period_s: settingNumber(setting, "period_s", sea.period_s),
      brake_nms: settingNumber(setting, "brake_nms", sea.brake_nms),
      spin_rpm: settingNumber(setting, "spin_rpm", sea.spin_rpm),
    };
    setSea(next);
    setFree(setting.wheel === "free");
    setSailing(setOff(next));
    return true;
  });

  const scene = <SceneView sea={sea} yacht={sailing.yacht} free={free} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.shipgyro.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button size="sm" variant={free ? "secondary" : "default"} onClick={() => setFree(!free)}>
            {free ? p("play.lock") : p("play.let_go")}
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
            <TraceChart track={sailing.track} />
            <figcaption className="text-center text-caption text-muted">{p("trace.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ShipgyroSliders sea={sea} onChange={(next) => setSea({ ...sea, ...next })} />
          <ShipgyroTiles shown={shown} end={end} />
        </div>
      </div>
    </WidgetCard>
  );
}
