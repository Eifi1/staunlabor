import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { BonfireRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BonfireComputed, BonfireModel, BonfireTrick } from "./bonfire-sections";
import { BonfireView, DistanceChart, useBonfireWords } from "./bonfire-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bonfire";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  AIR_C,
  DISTANCE_M,
  figures,
  HEIGHT_M,
  WIDTH_M,
  WIND_M_S,
  type BonfireFigures,
  type Setup,
} from "./simulate/bonfire";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader can put between: nothing, or a board. */
type Between = "free" | "board";
/** What the US housing department has as a guide for people, and where NFPA's table begins with burns, W/m². */
const GUIDE_W_M2 = 1400;
const BURNS_W_M2 = 2500;
/** Gain and loss count as even within half a step of the way's slider, m (and a rounding's width). */
const EVEN_M = 0.0501;
/** The preview's body walks between these, m, there and back once in this time, s. */
const PREVIEW_M = [2, 14] as const;
const PREVIEW_S = 12;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setting a check case asks for, over the reader's; each case stands in the open. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    width_m: settingNumber(setting, "width_m", current.width_m),
    distance_m: settingNumber(setting, "distance_m", current.distance_m),
    height_m: settingNumber(setting, "height_m", current.height_m),
    air_c: settingNumber(setting, "air_c", current.air_c),
    wind_m_s: settingNumber(setting, "wind_m_s", current.wind_m_s),
    board: false,
  };
}

/**
 * Hot in front, cold behind (`experiments.bonfire`): a fire, somebody before it, and what each side of the body gains and loses; from
 * the browser port (`simulate/bonfire.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 * Nothing moves by itself but the overview's preview.
 */
export function BonfirePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bonfire as BonfireRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bonfire"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bonfire.at.fire")}</p>
          <p>{t("experiments.bonfire.at.page")}</p>
        </>
      }
      whatHappens={<BonfireModel />}
      computed={<BonfireComputed />}
      sweetSpot={<BonfireTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BonfirePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Somebody who walks away from the fire and back, for the overview; still, he stands where the page has him. */
export function BonfirePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bonfire as BonfireRequest | undefined;
  const [turn, setTurn] = useState<number | null>(null);
  useFrameLoop(!paused, (dt) => setTurn((at) => ((at ?? 0) + dt / PREVIEW_S) % 1));
  if (!start) return <PreviewPending />;
  const half = (PREVIEW_M[1] - PREVIEW_M[0]) / 2;
  const way = turn === null ? start.distance_m : PREVIEW_M[0] + half * (1 - Math.cos(2 * Math.PI * turn));
  const setup: Setup = { ...start, distance_m: way };
  return <BonfireView setup={setup} f={figures(setup)} />;
}

/** What the reader is told: how front and back stand, and what sources say of so strong a radiation. */
function useStatus(setup: Setup, f: BonfireFigures): string {
  const { say, whole } = useBonfireWords();
  const loss = whole(f.loss_w_m2);
  if (setup.board) return say("play.status.board", { loss });
  const values = { taken: whole(f.taken_w_m2), loss };
  if (f.even_m !== null && Math.abs(setup.distance_m - f.even_m) <= EVEN_M) return say("play.status.even", { loss });
  if (f.front_w_m2 < 0) return say("play.status.cold", values);
  const arrives = whole(f.arrives_w_m2);
  if (f.arrives_w_m2 >= BURNS_W_M2) return say("play.status.burns", { arrives, loss });
  if (f.arrives_w_m2 >= GUIDE_W_M2) return say("play.status.strong", { arrives, loss });
  return say("play.status.warm", { ...values, angle: whole(f.warm_to_deg ?? 0) });
}

interface ControlsProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The fire and the place before it. */
function PlaceSliders({ setup, onSetup }: ControlsProps) {
  const { say } = useBonfireWords();
  const p = (key: string) => say(`play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={0.1}
        digits={1}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ distance_m: clamp(v, DISTANCE_M) })}
      />
      <SliderField
        label={p("width")}
        unit="m"
        value={setup.width_m}
        min={WIDTH_M[0]}
        max={WIDTH_M[1]}
        step={0.1}
        digits={1}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ width_m: clamp(v, WIDTH_M) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.1}
        digits={1}
        hint={p("height_hint")}
        onChange={(v) => onSetup({ height_m: clamp(v, HEIGHT_M) })}
      />
    </>
  );
}

/** The air: how cold, how much wind. */
function AirSliders({ setup, onSetup }: ControlsProps) {
  const { say } = useBonfireWords();
  const p = (key: string) => say(`play.${key}`);
  return (
    <>
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        hint={p("air_hint")}
        onChange={(v) => onSetup({ air_c: clamp(v, AIR_C) })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={setup.wind_m_s}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.1}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onSetup({ wind_m_s: clamp(v, WIND_M_S) })}
      />
    </>
  );
}

/** The sliders, what follows and the figures. */
function BonfireControls({ setup, onSetup, f }: ControlsProps & { f: BonfireFigures }) {
  const { say } = useBonfireWords();
  const status = useStatus(setup, f);
  const p = (key: string) => say(`play.${key}`);
  const flux = { digits: 0, unit: "W/m²" };
  return (
    <>
      <PlaceSliders setup={setup} onSetup={onSetup} />
      <AirSliders setup={setup} onSetup={onSetup} />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "arrives", label: p("arrives_tile"), value: f.arrives_w_m2, ...flux },
          { key: "loss", label: p("loss_tile"), value: f.loss_w_m2, ...flux },
          { key: "turning", label: p("turning_tile"), value: f.turning_w_m2, ...flux },
          {
            key: "even",
            label: p("even_tile"),
            value: f.even_m,
            digits: 1,
            unit: "m",
            note: f.even_m === null ? p("nowhere") : undefined,
          },
          { key: "heat", label: p("heat_tile"), value: f.fire.heat_kw, digits: 0, unit: "kW" },
          { key: "flame", label: p("flame_tile"), value: f.fire.flame_m, digits: 1, unit: "m" },
          { key: "view", label: p("view_tile"), value: 100 * f.view, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function BonfirePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { say } = useBonfireWords();
  const f = useMemo(() => figures(setup), [setup]);
  const p = (key: string) => say(`play.${key}`);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": its fire, place and air.
  useCheckSetting("bonfire", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  // The slider's own step, so that the number beside it is the way that is drawn.
  const even = f.even_m === null ? null : Math.round(10 * f.even_m) / 10;
  const reachable = even !== null && even >= DISTANCE_M[0] && even <= DISTANCE_M[1];
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("between")}
            labelPlacement="above"
            size="sm"
            value={setup.board ? "board" : "free"}
            onChange={(v: Between) => set({ board: v === "board" })}
            options={[
              { value: "free", label: p("free") },
              { value: "board", label: p("board") },
            ]}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={!reachable}
            onClick={() => even !== null && set({ distance_m: even })}
          >
            {p("go_even")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <BonfireView setup={setup} f={f} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <DistanceChart setup={setup} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BonfireControls setup={setup} onSetup={set} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
