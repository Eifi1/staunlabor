import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RubberRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rubber";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RubberComputed, RubberModel, RubberTrick } from "./rubber-sections";
import { HangView, SAME_K, SceneView, courseAt, signedK, stretchNow, type Jump } from "./rubber-views";
import { KELVIN, figures, hangM, quickK, restM, tauS, type Band } from "./simulate/rubber";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the stretch, times the rest length (from about four times natural rubber
 *  crystallises as it is stretched, which the model leaves out); the room and the lamp, °C; the weight, kg. */
const STRETCH = { lowest: 1, highest: 4 } as const;
const ROOM = { lowest: 0, highest: 40 } as const;
const LAMP = { lowest: 0, highest: 80 } as const;
const WEIGHT = { lowest: 0.02, highest: 1.5 } as const;
/** How fast the twin's clock runs against real time. */
const SPEEDS = [1, 10, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The clock stops once the band is this many of its times back at the room's temperature. */
const SETTLED_TAUS = 6;
/** The preview's loop at twenty times: stretched at once, let go at 150 s, again at 400 s. */
const PREVIEW = { speed: 20, release: 150, loop: 400 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The band a check case asks for, over the reader's. */
function bandFrom(current: Band, setting: CheckSetting): Band {
  const n = (key: keyof Band) => settingNumber(setting, key, current[key]);
  return { stretch: n("stretch"), room_c: n("room_c"), weight_kg: n("weight_kg"), lamp_c: n("lamp_c") };
}

/** A quick stretch from rest at `tempK` to `stretch`: its warmth, held at its length. */
function stretched(at: number, tempK: number, stretch: number): Jump {
  const after = quickK(tempK, 1, stretch);
  return { at, tempK: after, stretch, heldM: stretch * restM(after) };
}

/** A quick release of the band held as `jump` left it, from `tempK`. */
function released(at: number, tempK: number, jump: Jump | null): Jump {
  return { at, tempK: quickK(tempK, stretchNow(jump, tempK), 1), stretch: 1, heldM: null };
}

/**
 * The rubber band that warms up (`experiments.rubber`): a band stretched and
 * let go quickly, warming and cooling, and a band with a weight under a lamp,
 * from the browser port (`simulate/rubber.ts`, held to the engine by
 * `simulate.test.ts`). No route: the band comes with the defaults.
 */
export function RubberPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rubber as RubberRequest | undefined) ?? null;
  const [chosen, setBand] = useState<Band | null>(null);
  const [lit, setLit] = useState(false);
  const band = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rubber"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rubber.at.band")}</p>
          <p>{t("experiments.rubber.at.release")}</p>
          <p>{t("experiments.rubber.at.weight")}</p>
        </>
      }
      whatHappens={<RubberModel />}
      computed={<RubberComputed />}
      sweetSpot={<RubberTrick />}
    >
      {defaults.isPending || !band ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RubberStretch band={band} onBand={setBand} onLit={setLit} />
          <RubberWeight band={band} onBand={setBand} lit={lit} onLit={setLit} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's band stretched, held and let go, again and again, for the overview. */
export function RubberPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rubber as RubberRequest | undefined;
  return start ? <RubberStretch band={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told of the band between the hands: held or slack, warmer, colder or as the room. */
function stretchStatus(s: Say, held: boolean, dk: number, tempC: number, locale: string): string {
  const values = { dk: signedK(dk, locale), t: formatNumber(tempC, 2, locale) };
  if (Math.abs(dk) <= SAME_K) return s(held ? "held_room" : "rest", values);
  if (held) return s(dk > 0 ? "held_warm" : "held_cool", values);
  return s(dk < 0 ? "released_cold" : "released_warm", values);
}

/** The band's stretch and the room, what is seen and the figures, beside the band's view. */
function StretchControls({ band, onBand, status }: { band: Band; onBand: (next: Band) => void; status: string }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rubber.play.${key}`);
  const shown = figures(band);
  return (
    <>
      <SliderField
        label={p("stretch")}
        unit="×"
        value={band.stretch}
        min={STRETCH.lowest}
        max={STRETCH.highest}
        step={0.05}
        digits={2}
        marks={[2, 3]}
        hint={p("stretch_hint")}
        onChange={(v) => onBand({ ...band, stretch: clamp(v, STRETCH.lowest, STRETCH.highest) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={band.room_c}
        min={ROOM.lowest}
        max={ROOM.highest}
        step={0.5}
        digits={1}
        marks={[7.8, 20]}
        hint={p("room_hint")}
        onChange={(v) => onBand({ ...band, room_c: clamp(v, ROOM.lowest, ROOM.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "warm", label: p("warm_tile"), value: shown.warm_k, digits: 3, unit: "K" },
          { key: "cold", label: p("cold_tile"), value: shown.cold_k, digits: 3, unit: "K" },
          { key: "chains", label: p("chains_tile"), value: shown.chains_k, digits: 3, unit: "K" },
          { key: "pull", label: p("pull_tile"), value: shown.pull_n, digits: 1, unit: "N" },
          { key: "tau", label: p("tau_tile"), value: shown.tau_s, digits: 0, unit: "s" },
          { key: "tau_rest", label: p("tau_rest_tile"), value: tauS(1), digits: 0, unit: "s" },
        ]}
      />
    </>
  );
}

function RubberStretch({
  band,
  onBand,
  onLit,
  preview = false,
  paused = false,
}: { band: Band; onBand?: (next: Band) => void; onLit?: (lit: boolean) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [jumps, setJumps] = useState<Jump[]>([]);
  const [speed, setSpeed] = useState<Speed>(10);
  const roomK = band.room_c + KELVIN;
  const now = courseAt(jumps, roomK, clock);
  const held = now.jump?.heldM != null;

  useFrameLoop(running, (dt) => {
    if (preview) {
      // The preview's own loop: stretched at its start, let go at 150 s, from rest again at 400 s.
      const next = (clock + dt * PREVIEW.speed) % PREVIEW.loop;
      const first = stretched(0, roomK, band.stretch);
      const course = courseAt([first], roomK, Math.min(next, PREVIEW.release));
      setJumps(next < PREVIEW.release ? [first] : [first, released(PREVIEW.release, course.tempK, first)]);
      setClock(next);
      return;
    }
    const next = clock + dt * speed;
    setClock(next);
    const last = jumps[jumps.length - 1];
    if (!last || next - last.at > SETTLED_TAUS * tauS(last.stretch)) setRunning(false);
  });

  /** Back to the page's start: the band slack at the room's temperature, the clock at naught. */
  const restart = () => {
    setJumps([]);
    setClock(0);
  };
  const stretch = () => {
    setJumps([...jumps, stretched(clock, now.tempK, band.stretch)]);
    setRunning(true);
  };
  const release = () => {
    setJumps([...jumps, released(clock, now.tempK, now.jump)]);
    setRunning(true);
  };
  /** A new room: the band lay in it, so the play starts again from rest there. */
  const change = (next: Band) => {
    if (next.room_c !== band.room_c) restart();
    onBand?.(next);
  };

  // A check case's "Set it up": its band, its room, its weight and lamp (the lamp lit), stretched at once.
  useCheckSetting("rubber", (setting) => {
    if (preview || !onBand) return false;
    const next = bandFrom(band, setting);
    onBand(next);
    onLit?.(true);
    setJumps([stretched(0, next.room_c + KELVIN, next.stretch)]);
    setClock(0);
    setRunning(true);
    return true;
  });

  const scene = <SceneView jumps={jumps} roomK={roomK} clock={clock} />;
  if (preview || !onBand) return scene;

  const p = (key: string) => t(`experiments.rubber.play.${key}`);
  const s: Say = (key, o) => t(`experiments.rubber.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={stretch} disabled={held}>
            {p("stretch_now")}
          </Button>
          <Button variant="secondary" size="sm" onClick={release} disabled={!held}>
            {p("release_now")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StretchControls
            band={band}
            onBand={change}
            status={stretchStatus(s, held, now.tempK - roomK, now.tempK - KELVIN, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the reader is told of the hanging band: as it hangs in the room, or how far the lamp lifted or lowered it. */
function weightStatus(s: Say, band: Band, lit: boolean, locale: string): string {
  const shown = figures(band);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const roomK = band.room_c + KELVIN;
  const pct = n(100 * (hangM(band.weight_kg, roomK) / restM(roomK) - 1), 0);
  if (!lit) return s("dark", { cm: n(100 * hangM(band.weight_kg, roomK), 1), pct });
  const mm = Math.abs(1000 * shown.rise_m);
  const values = { mm: n(mm, mm >= 1 ? 1 : 2), t: n(band.lamp_c, 0), steel: n(1000 * Math.abs(shown.steel_m), 3), pct };
  if (mm < 0.005) return s("same", values);
  return s(shown.rise_m > 0 ? "lifted" : "lowered", values);
}

function RubberWeight({
  band,
  onBand,
  lit,
  onLit,
}: {
  band: Band;
  onBand: (next: Band) => void;
  lit: boolean;
  onLit: (lit: boolean) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.rubber.weight.${key}`);
  const shown = figures(band);
  const cm = (m: number) => m * 100;
  const roomK = band.room_c + KELVIN;
  const lampK = band.lamp_c + KELVIN;
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.sm}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("lamp")}
            labelPlacement="above"
            size="sm"
            value={lit ? "on" : "off"}
            onChange={(v: string) => onLit(v === "on")}
            options={[
              { value: "off", label: p("lamp_off") },
              { value: "on", label: p("lamp_on") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-sm`}>
          <figure className="space-y-2">
            <HangView weightKg={band.weight_kg} roomC={band.room_c} lampC={band.lamp_c} lit={lit} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("weight")}
            unit="kg"
            value={band.weight_kg}
            min={WEIGHT.lowest}
            max={WEIGHT.highest}
            step={0.01}
            digits={2}
            marks={[0.09, 0.6]}
            hint={p("weight_hint")}
            onChange={(v) => onBand({ ...band, weight_kg: clamp(v, WEIGHT.lowest, WEIGHT.highest) })}
          />
          <SliderField
            label={p("lamp_c")}
            unit="°C"
            value={band.lamp_c}
            min={LAMP.lowest}
            max={LAMP.highest}
            step={1}
            digits={0}
            marks={[60]}
            hint={p("lamp_hint")}
            onChange={(v) => onBand({ ...band, lamp_c: clamp(v, LAMP.lowest, LAMP.highest) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {weightStatus((key, o) => t(`experiments.rubber.weight.status.${key}`, o), band, lit, locale)}
          </p>
          <Figures
            tiles={[
              { key: "rise", label: p("rise_tile"), value: 1000 * shown.rise_m, digits: 2, unit: "mm" },
              { key: "room", label: p("room_tile"), value: cm(hangM(band.weight_kg, roomK)), digits: 2, unit: "cm" },
              { key: "lamp", label: p("lamp_tile"), value: cm(hangM(band.weight_kg, lampK)), digits: 2, unit: "cm" },
              { key: "steel", label: p("steel_tile"), value: -1000 * shown.steel_m, digits: 3, unit: "mm" },
              {
                key: "inversion",
                label: p("inversion_tile"),
                value: 100 * (shown.inversion_stretch - 1),
                digits: 1,
                unit: "%",
              },
              { key: "modulus", label: p("modulus_tile"), value: shown.modulus_pa / 1e6, digits: 3, unit: "MPa" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
