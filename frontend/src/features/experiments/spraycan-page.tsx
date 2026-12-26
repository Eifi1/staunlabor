import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpraycanRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spraycan";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  END_S,
  figures,
  FILL_G,
  FLOW_G_S,
  moment,
  rewarmMin,
  ROOM_C,
  run,
  type Can,
  type GasName,
  type Sample,
  type SpraycanFigures,
  type Tap,
} from "./simulate/spraycan";
import { SpraycanComputed, SpraycanModel, SpraycanTrick } from "./spraycan-sections";
import { CanView, CoolingChart, plain } from "./spraycan-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Four seconds of spraying a second. */
const PACE = 4;
/** Where the clock stands for a reader who asked for reduced motion. */
const STANDS_S = 30;
/** As near to the boiling point as this, °C, the can hardly blows any more. */
const NEAR_C = 0.1;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));
const canOf = ({ gas, tap, fill_g, flow_g_s, room_c }: SpraycanRequest): Can => ({
  gas,
  tap,
  fill_g,
  flow_g_s,
  room_c,
});

/** The can a check case asks for, over the reader's. */
function canFrom(current: Can, setting: CheckSetting): Can {
  const n = (key: "fill_g" | "flow_g_s" | "room_c") => settingNumber(setting, key, current[key]);
  const { gas, tap } = setting;
  return {
    gas: gas === "butane" || gas === "isobutane" || gas === "r134a" ? gas : current.gas,
    tap: tap === "vapour" || tap === "liquid" ? tap : current.tap,
    fill_g: n("fill_g"),
    flow_g_s: n("flow_g_s"),
    room_c: n("room_c"),
  };
}

/**
 * A spray can growing cold (`experiments.spraycan`): what leaves has to evaporate first, and the heat for it comes out of the can,
 * from the browser port (`simulate/spraycan.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SpraycanPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.spraycan as SpraycanRequest | undefined;
  const start = useMemo(() => (request ? canOf(request) : null), [request]);
  return (
    <ExhibitFrame
      exhibit="spraycan"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spraycan.at.can")}</p>
          <p>{t("experiments.spraycan.at.play")}</p>
        </>
      }
      whatHappens={<SpraycanModel />}
      computed={<SpraycanComputed />}
      sweetSpot={<SpraycanTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpraycanPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The can spraying itself cold, again and again, for the overview. */
export function SpraycanPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spraycan as SpraycanRequest | undefined;
  return start ? <SpraycanPlay start={canOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: still warm, no liquid left, liquid leaving, as cold as it gets, cold enough for frost, or colder. */
function useStatus(can: Can, now: Sample, found: SpraycanFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.spraycan.play.status.${key}`, o);
  const one = (v: number) => formatNumber(plain(v, 1), 1, locale);
  const drop = one(can.room_c - now.t_c);
  if (now.s === 0) return s("shut");
  if (found.dry_s !== null && now.s >= found.dry_s) return s("dry", { at: one(now.s), value: one(now.t_c) });
  if (can.tap === "liquid") return s("liquid", { drop });
  if (now.t_c - found.boiling_c < NEAR_C) return s("floor", { boiling: one(found.boiling_c) });
  return s(plain(now.t_c, 1) <= 0 ? "frost" : "colder", { value: one(now.t_c), drop });
}

function tilesOf(p: (key: string) => string, can: Can, now: Sample, found: SpraycanFigures): Tile[] {
  const half = rewarmMin(can, now);
  return [
    { key: "evaporated", label: p("evaporated_tile"), value: now.evaporated_g, digits: 1, unit: "g" },
    { key: "heat", label: p("heat_tile"), value: now.heat_kj, digits: 2, unit: "kJ" },
    { key: "latent", label: p("latent_tile"), value: found.latent_j_g, digits: 0, unit: "J/g" },
    {
      key: "frost",
      label: p("frost_tile"),
      value: found.frost_s,
      digits: 1,
      unit: "s",
      note: found.frost_s === null ? p("never") : undefined,
    },
    { key: "boiling", label: p("boiling_tile"), value: found.boiling_c, digits: 1, unit: "°C" },
    {
      key: "half",
      label: p("half_tile"),
      value: half,
      digits: 1,
      unit: "min",
      note: half === null ? p("warm") : undefined,
    },
  ];
}

/** The can's filling, the valve and the room, what comes of it in words, and the figures. */
function SpraycanControls({
  can,
  now,
  found,
  onCan,
}: {
  can: Can;
  now: Sample;
  found: SpraycanFigures;
  onCan: (next: Can) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spraycan.play.${key}`);
  const status = useStatus(can, now, found);
  return (
    <>
      <SliderField
        label={p("fill")}
        unit="g"
        value={can.fill_g}
        min={FILL_G[0]}
        max={FILL_G[1]}
        step={1}
        digits={0}
        hint={p("fill_hint")}
        onChange={(v) => onCan({ ...can, fill_g: within(...FILL_G, v) })}
      />
      <SliderField
        label={p("flow")}
        unit="g/s"
        value={can.flow_g_s}
        min={FLOW_G_S[0]}
        max={FLOW_G_S[1]}
        step={0.1}
        digits={1}
        hint={p("flow_hint")}
        onChange={(v) => onCan({ ...can, flow_g_s: within(...FLOW_G_S, v) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={can.room_c}
        min={ROOM_C[0]}
        max={ROOM_C[1]}
        step={0.1}
        digits={1}
        hint={p("room_hint")}
        onChange={(v) => onCan({ ...can, room_c: within(...ROOM_C, v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, can, now, found)} />
    </>
  );
}

/** What leaves the can, and the propellant in it. */
function SpraycanChoices({ can, onCan }: { can: Can; onCan: (next: Can) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spraycan.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("tap")}
        labelPlacement="above"
        size="sm"
        value={can.tap}
        onChange={(tap: Tap) => onCan({ ...can, tap })}
        options={[
          { value: "vapour", label: p("vapour") },
          { value: "liquid", label: p("liquid") },
        ]}
      />
      <ToggleGroup
        label={p("gas")}
        labelPlacement="above"
        size="sm"
        value={can.gas}
        onChange={(gas: GasName) => onCan({ ...can, gas })}
        options={[
          { value: "butane", label: p("butane") },
          { value: "isobutane", label: p("isobutane") },
          { value: "r134a", label: p("r134a") },
        ]}
      />
    </>
  );
}

function SpraycanPlay({ start, preview = false, paused = false }: { start: Can } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [can, setCan] = useState(start);
  const [seconds, setSeconds] = useState(() => (preview || startsRunning() ? 0 : STANDS_S));
  const samples = useMemo(() => run(can), [can]);
  const found = useMemo(() => figures(can, samples), [can, samples]);
  // Once the liquid is gone there is nothing more to follow.
  const endS = found.dry_s ?? END_S;

  useFrameLoop(running, (dt) => {
    const next = seconds + dt * PACE;
    if (preview) {
      setSeconds(next < endS ? next : 0);
      return;
    }
    setSeconds(Math.min(next, endS));
    if (next >= endS) setRunning(false);
  });

  // A check case's "Set it up": its can, at the moment the case is about.
  useCheckSetting("spraycan", (setting) => {
    if (preview) return false;
    setCan(canFrom(can, setting));
    setSeconds(within(0, END_S, settingNumber(setting, "clock_s", 0)));
    setRunning(false);
    return true;
  });

  const now = moment(samples, seconds);
  const scene = <CanView can={can} now={now} boilingC={found.boiling_c} />;
  if (preview) return scene;

  // Another can is sprayed from the start.
  const change = (next: Can) => {
    const moves = startsRunning();
    setCan(next);
    setSeconds(moves ? 0 : STANDS_S);
    setRunning(moves);
  };
  const p = (key: string) => t(`experiments.spraycan.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The minute is over: a new can.
              if (on && seconds >= endS) setSeconds(0);
              setRunning(on);
            }}
            started={seconds > 0}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpraycanChoices can={can} onCan={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CoolingChart samples={samples} now={now} boilingC={found.boiling_c} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spraycan.chart.cooling_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpraycanControls can={can} now={now} found={found} onCan={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
