import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IglooRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/igloo";
import { ExhibitFrame } from "./exhibit-frame";
import { IglooComputed, IglooModel, IglooTrick } from "./igloo-sections";
import { SceneView, WallChart, type Left } from "./igloo-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  DENSITY,
  FLOOR_M,
  LAMP_W,
  OUTSIDE_C,
  PEOPLE,
  STEP_DAYS,
  WALL_CM,
  course,
  figures,
  type IglooFigures,
  type Setup,
} from "./simulate/igloo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many days of the wall's pass in a second of the reader's. */
const DAYS_PER_S = 1;
/** What the button's larger fire gives, W. */
const BIG_FIRE_W = LAMP_W[1];
/** The wall is said to have stopped melting this close to the one that holds, cm. */
const SETTLED_CM = 0.05;
/** The densities marked on the slider: packed snow and solid ice, kg/m³. */
const MARKS = [400, DENSITY[1]];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** To a tenth, and never the minus naught that would print as "−0.0". */
const tenth = (v: number) => Math.round(v * 10) / 10 + 0;

/**
 * How snow keeps one warm (`experiments.igloo`): a snow house heated by people
 * and a lamp, and its wall that melts once it gets too warm, from the browser
 * port (`simulate/igloo.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function IglooPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.igloo as IglooRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="igloo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.igloo.at.house")}</p>
          <p>{t("experiments.igloo.at.page")}</p>
        </>
      }
      whatHappens={<IglooModel />}
      computed={<IglooComputed />}
      sweetSpot={<IglooTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IglooPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wall melting under a large fire, again and again, for the overview. */
export function IglooPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.igloo as IglooRequest | undefined;
  return start ? <IglooPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how warm the room is, and whether the wall stays frozen, melts, or has stopped melting. */
function useStatus(now: Setup, shown: IglooFigures & Left, day: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const air = tenth(shown.air_c);
  const values = {
    air: formatNumber(air, 1, locale),
    warmer: formatNumber(shown.air_c - now.outside_c, 1, locale),
    left: formatNumber(shown.left_cm, 1, locale),
  };
  const s = (key: string) => t(`experiments.igloo.play.status.${key}`, values);
  if (shown.heat_w === 0) return s("nobody");
  if (!shown.melts) return s(air < 0 ? "cold" : "warm");
  const over = shown.left_cm - (shown.holds_cm ?? 0);
  return s(day > 0 && over < SETTLED_CM ? "settled" : "melting");
}

function IglooSliders({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.igloo.play.${key}`);
  return (
    <>
      <SliderField
        label={p("lamp")}
        unit="W"
        value={now.lamp_w}
        min={LAMP_W[0]}
        max={LAMP_W[1]}
        step={10}
        digits={0}
        hint={p("lamp_hint")}
        onChange={(v) => onChange({ ...now, lamp_w: clamp(v, LAMP_W) })}
      />
      <SliderField
        label={p("people")}
        unit=""
        value={now.people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ ...now, people: clamp(Math.round(v), PEOPLE) })}
      />
      <SliderField
        label={p("wall")}
        unit="cm"
        value={now.wall_cm}
        min={WALL_CM[0]}
        max={WALL_CM[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ ...now, wall_cm: clamp(v, WALL_CM) })}
      />
      <SliderField
        label={p("outside")}
        unit="°C"
        value={now.outside_c}
        min={OUTSIDE_C[0]}
        max={OUTSIDE_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ ...now, outside_c: clamp(v, OUTSIDE_C) })}
      />
      <SliderField
        label={p("density")}
        unit="kg/m³"
        value={now.density}
        min={DENSITY[0]}
        max={DENSITY[1]}
        step={1}
        digits={0}
        marks={MARKS}
        hint={p("density_hint")}
        onChange={(v) => onChange({ ...now, density: clamp(v, DENSITY) })}
      />
      <SliderField
        label={p("floor")}
        unit="m"
        value={now.floor_m}
        min={FLOOR_M[0]}
        max={FLOOR_M[1]}
        step={0.05}
        digits={2}
        onChange={(v) => onChange({ ...now, floor_m: clamp(v, FLOOR_M) })}
      />
    </>
  );
}

function IglooTiles({ shown }: { shown: IglooFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.igloo.play.${key}`, values ?? {});
  return (
    <Figures
      tiles={[
        {
          key: "heat",
          label: p("heat_tile"),
          value: shown.heat_w,
          digits: 0,
          unit: "W",
          note: p("heat_note", { fat: formatNumber(shown.fat_kg_day, 1, locale) }),
        },
        { key: "loss", label: p("loss_tile"), value: shown.loss_w_k, digits: 1, unit: "W/K", note: p("loss_note") },
        {
          key: "holds",
          label: p("holds_tile"),
          value: shown.holds_cm,
          digits: 1,
          unit: "cm",
          note: p(shown.holds_cm === null ? "holds_all" : "holds_note"),
        },
        { key: "melt", label: p("melt_tile"), value: shown.melt_kg_day, digits: 0, unit: "kg", note: p("melt_note") },
      ]}
    />
  );
}

function IglooPlay({ start, preview = false, paused = false }: { start: IglooRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is a house whose wall holds.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Setup>(() => (preview ? { ...start, lamp_w: BIG_FIRE_W } : { ...start }));
  const [day, setDay] = useState(0);
  const walls = useMemo(() => course(now), [now]);
  const left_cm = walls[Math.min(walls.length - 1, Math.round(day / STEP_DAYS))];
  const shown = useMemo(() => ({ ...figures(now, left_cm), left_cm }), [now, left_cm]);
  const status = useStatus(now, shown, day);

  useFrameLoop(running, (dt) => {
    const next = day + DAYS_PER_S * dt;
    if (next < DAYS) setDay(next);
    else if (preview) setDay(0);
    else {
      setDay(DAYS);
      setRunning(false);
    }
  });

  /** Another house, or another fire: its wall is whole again. */
  const set = (next: Setup, run = false) => {
    setNow(next);
    setDay(0);
    setRunning(run);
  };
  /** Run at the end begins with the whole wall again. */
  const run = (on: boolean) => {
    if (on && day >= DAYS) setDay(0);
    setRunning(on);
  };

  // A check case's "Set it up": its cold, heat and house.
  useCheckSetting("igloo", (setting) => {
    if (preview) return false;
    set({
      outside_c: settingNumber(setting, "outside_c", now.outside_c),
      people: settingNumber(setting, "people", now.people),
      lamp_w: settingNumber(setting, "lamp_w", now.lamp_w),
      wall_cm: settingNumber(setting, "wall_cm", now.wall_cm),
      density: settingNumber(setting, "density", now.density),
      floor_m: settingNumber(setting, "floor_m", now.floor_m),
    });
    return true;
  });

  const scene = <SceneView setup={now} shown={shown} day={day} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.igloo.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => set({ ...now, lamp_w: 0 })}>
            {p("lamp_off")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...now, lamp_w: BIG_FIRE_W }, true)}>
            {p("big_fire")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WallChart setup={now} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.igloo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IglooSliders now={now} onChange={set} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <IglooTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
