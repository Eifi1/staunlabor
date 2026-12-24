import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PistonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/piston";
import { ExhibitFrame } from "./exhibit-frame";
import { PistonComputed, PistonModel, PistonTrick } from "./piston-sections";
import { SceneView, TempChart, timeText, type Moment } from "./piston-views";
import { startsRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  SAMPLES,
  SLOWEST_S,
  ZERO_C_K,
  adiabaticK,
  figures,
  ignitionK,
  run,
  share,
  type Piston,
  type PistonFigures,
  type PistonRun,
  type Tinder,
  type Wall,
} from "./simulate/piston";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the piston and the push, and the tinder at its tip. */
interface Setup {
  piston: Piston;
  tinder: Tinder;
}

/** The sliders' ends: the squeeze, the push in ms, the bore in mm, the room in °C. */
const RATIO = { lowest: 2, highest: 30 } as const;
const STROKE_MS = { lowest: 5, highest: 20_000 } as const;
const BORE_MM = { lowest: 4, highest: 20 } as const;
const ROOM_C = { lowest: -20, highest: 40 } as const;
const TINDERS: readonly Tinder[] = ["cotton", "paper", "charcloth"];
/** How long the push is drawn, s: its own time, but no quicker than this and no slower than that. */
const SHOWN_S = { least: 0.8, most: 3 } as const;
/** The preview's push: as fire pistons are built, about 25 to 1 (Wikipedia), again and again. */
const PREVIEW = { ratio: 25, push: 1, loop: 3 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isTinder = (v: unknown): v is Tinder => TINDERS.includes(v as Tinder);
const shownS = (p: Piston) => clamp(p.stroke_s, SHOWN_S.least, SHOWN_S.most);

function startOf(start: PistonRequest): Setup {
  const { bore_m, length_m, ratio, stroke_s, room_k, wall, tinder } = start;
  return { piston: { bore_m, length_m, ratio, stroke_s, room_k, wall }, tinder };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const p = current.piston;
  const wall: Wall = setting.wall === "insulates" ? "insulates" : setting.wall === "cools" ? "cools" : p.wall;
  return {
    piston: {
      bore_m: n("bore_m", p.bore_m),
      length_m: n("length_m", p.length_m),
      ratio: n("ratio", p.ratio),
      stroke_s: n("stroke_s", p.stroke_s),
      room_k: n("room_k", p.room_k),
      wall,
    },
    tinder: isTinder(setting.tinder) ? setting.tinder : current.tinder,
  };
}

/** The moment drawn at `u`, the push's progress (0 to 1 the push, 1 to 2 the hold), or the start. */
function momentAt(p: Piston, r: PistonRun, ignition: number, u: number | null): Moment & { at: number } {
  if (u === null) return { share: 1, temp_k: p.room_k, t_s: 0, lit: false, at: 0 };
  const at = Math.min(2 * SAMPLES, Math.round(u * SAMPLES));
  const caught = r.temp_k.findIndex((k) => k >= ignition);
  return {
    share: share(p, Math.min(1, u) * p.stroke_s),
    temp_k: r.temp_k[at],
    t_s: r.t_s[at],
    lit: caught >= 0 && at >= caught,
    at,
  };
}

/**
 * Fire from air (`experiments.piston`): a fire piston, the air in it squeezed
 * by a push of a chosen speed, from the browser port (`simulate/piston.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function PistonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.piston as PistonRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="piston"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.piston.at.tube")}</p>
          <p>{t("experiments.piston.at.push")}</p>
          <p>{t("experiments.piston.at.question")}</p>
        </>
      }
      whatHappens={<PistonModel />}
      computed={<PistonComputed />}
      sweetSpot={<PistonTrick piston={start ? startOf(start).piston : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PistonPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The piston pushed in to a 25th, again and again, for the overview. */
export function PistonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.piston as PistonRequest | undefined;
  if (!start) return <PreviewPending />;
  const setup = startOf(start);
  return <PistonPlay setup={{ ...setup, piston: { ...setup.piston, ratio: PREVIEW.ratio } }} preview paused={paused} />;
}

/** What the reader is told: how hot the push makes the air, and whether the tinder catches. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: PistonFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return t(`experiments.piston.play.status.${shown.lights ? "lights" : "cold"}`, {
    ratio: n(setup.piston.ratio, 1),
    time: timeText(setup.piston.stroke_s, locale),
    peak: n(shown.peak_k - ZERO_C_K, 0),
    tinder: t(`experiments.piston.play.tinders.${setup.tinder}`),
    ignition: n(shown.ignition_k - ZERO_C_K, 0),
  });
}

/** The tinder and the wall, above the views. */
function PistonChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.piston.play.${key}`);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-1">
      <ToggleGroup
        label={p("tinder")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.tinder}
        onChange={(v: Tinder) => onSetup({ ...setup, tinder: v })}
        options={TINDERS.map((k) => ({ value: k, label: p(`tinders.${k}`) }))}
      />
      <ToggleGroup
        label={p("wall")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.piston.wall}
        onChange={(v: Wall) => onSetup({ ...setup, piston: { ...setup.piston, wall: v } })}
        options={[
          { value: "cools", label: p("wall_cools") },
          { value: "insulates", label: p("wall_insulates") },
        ]}
      />
    </div>
  );
}

/** The figures' tiles: the air's hottest, the pressure, the force, the work, and what the tinder needs. */
function PistonFiguresTiles({ shown }: { shown: PistonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.piston.play.${key}`);
  const slowest = shown.slowest_s;
  return (
    <Figures
      tiles={[
        { key: "peak", label: p("peak"), value: shown.peak_k - ZERO_C_K, digits: 0, unit: "°C" },
        { key: "ideal", label: p("ideal"), value: shown.adiabatic_k - ZERO_C_K, digits: 0, unit: "°C" },
        { key: "pressure", label: p("pressure"), value: shown.end_pa / 1e5, digits: 1, unit: "bar" },
        { key: "force", label: p("force"), value: shown.force_n, digits: 0, unit: "N" },
        { key: "work", label: p("work"), value: shown.work_j, digits: 2, unit: "J" },
        { key: "lost", label: p("lost"), value: shown.lost_j, digits: 2, unit: "J" },
        {
          key: "least",
          label: p("least"),
          value: shown.least_ratio,
          digits: 1,
          note: shown.least_ratio === null ? p("least_never") : undefined,
        },
        {
          key: "slowest",
          label: p("slowest"),
          value: slowest,
          digits: slowest !== null && slowest < 1 ? 2 : 1,
          unit: "s",
          note: slowest === null ? p("slowest_never") : slowest === SLOWEST_S ? p("slowest_always") : undefined,
        },
        { key: "tau", label: p("tau"), value: shown.start_tau_s * 1000, digits: 0, unit: "ms" },
      ]}
    />
  );
}

/** The push, the piston and the room, the status and the figures, in the column beside the views. */
function PistonControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: PistonFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.piston.play.${key}`);
  const piston = setup.piston;
  const withPiston = (next: Partial<Piston>) => onSetup({ ...setup, piston: { ...piston, ...next } });
  return (
    <>
      <SliderField
        label={p("ratio")}
        unit=""
        value={piston.ratio}
        min={RATIO.lowest}
        max={RATIO.highest}
        step={0.1}
        digits={1}
        marks={[15, 25]}
        hint={p("ratio_hint")}
        onChange={(v) => withPiston({ ratio: clamp(v, RATIO.lowest, RATIO.highest) })}
      />
      <SliderField
        label={p("stroke")}
        unit="ms"
        value={piston.stroke_s * 1000}
        min={STROKE_MS.lowest}
        max={STROKE_MS.highest}
        step={1}
        digits={0}
        log
        marks={[100]}
        hint={p("stroke_hint")}
        onChange={(v) => withPiston({ stroke_s: clamp(v, STROKE_MS.lowest, STROKE_MS.highest) / 1000 })}
      />
      <SliderField
        label={p("bore")}
        unit="mm"
        value={piston.bore_m * 1000}
        min={BORE_MM.lowest}
        max={BORE_MM.highest}
        step={0.5}
        digits={1}
        marks={[6.5, 14]}
        hint={p("bore_hint")}
        onChange={(v) => withPiston({ bore_m: clamp(v, BORE_MM.lowest, BORE_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={piston.room_k - ZERO_C_K}
        min={ROOM_C.lowest}
        max={ROOM_C.highest}
        step={1}
        digits={0}
        marks={[20, 27]}
        hint={p("room_hint")}
        onChange={(v) => withPiston({ room_k: clamp(v, ROOM_C.lowest, ROOM_C.highest) + ZERO_C_K })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <PistonFiguresTiles shown={shown} />
    </>
  );
}

function PistonPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { piston, tinder } = setup;
  const shown = useMemo(() => figures(piston, tinder), [piston, tinder]);
  const pushed = useMemo(() => run(piston), [piston]);
  const ideal = useMemo(() => run({ ...piston, wall: "insulates" }), [piston]);
  const ignition = ignitionK(tinder);
  // The push's progress: null at the start, 0 to 1 the push, 1 to 2 the hold; the
  // preview's clock runs on through a rest after the hold and starts again.
  const [progress, setProgress] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  const moving = preview ? !paused : progress !== null && progress < 2;

  useFrameLoop(moving, (dt) => {
    if (preview) {
      setClock((c) => (c + dt) % PREVIEW.loop);
      return;
    }
    setProgress((u) => (u === null ? null : Math.min(2, u + dt / shownS(piston))));
  });

  /** Any change: the piston out again, the air at the room's temperature. */
  const change = (next: Setup) => {
    setProgress(null);
    onSetup?.(next);
  };
  const push = () => setProgress(startsRunning() ? 0 : 2);
  /** Just as far as the tinder needs at this push: the least squeeze, up to the slider's next tenth. */
  const enough = () => {
    if (shown.least_ratio === null) return;
    const ratio = clamp(Math.ceil(shown.least_ratio * 10) / 10, RATIO.lowest, RATIO.highest);
    change({ ...setup, piston: { ...piston, ratio } });
  };

  // A check case's "Set it up": its piston, push, room, wall and tinder, the piston out.
  useCheckSetting("piston", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const u = preview ? Math.min(2, clock / PREVIEW.push) : progress;
  const moment = momentAt(piston, pushed, ignition, u);
  const scene = <SceneView piston={piston} moment={moment} hottest={adiabaticK(piston)} tinder={tinder} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.piston.play.${key}`);
  const target = shown.least_ratio === null ? null : Math.ceil(shown.least_ratio * 10) / 10;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moving} onClick={push}>
            {p("push")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={target === null || target > RATIO.highest || target === piston.ratio}
            onClick={enough}
          >
            {p("enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <PistonChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TempChart run={pushed} ideal={ideal} ignitionK={ignition} tinder={tinder} at={moment.at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.piston.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PistonControls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
