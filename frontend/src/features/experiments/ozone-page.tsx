import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OzoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ozone";
import { ExhibitFrame } from "./exhibit-frame";
import { OzoneComputed, OzoneModel, OzoneTrick } from "./ozone-sections";
import { ProfileView, SceneView, shareText } from "./ozone-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHLORINE_1993,
  CHLORINE_2020,
  CHLORINE_PPB,
  LAYERS,
  SUN_DEG,
  balance,
  figures,
  step,
  type Air,
  type ShieldFigures,
  type Sky,
} from "./simulate/ozone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const AIRS: readonly Air[] = ["real", "oxygen"];
const YEAR = 365.25;
/** Days that pass in a second, and the longest step that keeps the light within a step the same. */
const PACE: Readonly<Record<Air, { day_s: number; step: number }>> = {
  real: { day_s: 5, step: 0.1 },
  oxygen: { day_s: 2 * YEAR, step: 3 },
};
/** Of its balance: the shield counts as grown. Oxygen alone creeps up for centuries and stops at `LONGEST` days. */
const GROWN = 0.995;
const LONGEST = 60 * YEAR;
/** The preview grows its shield so many days, then begins again. */
const PREVIEW_DAYS = 40;
/** A frame that hung longer than this moves the clock no further, in seconds. */
const LONG_FRAME = 0.25;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** A column on its way: its ozone and the days since there was none. */
interface Growing {
  ozone: number[];
  days: number;
}

const none = (): Growing => ({ ozone: Array.from({ length: LAYERS }, () => 0), days: 0 });

/** The column `days` later, in steps short enough for the light to keep up. */
function grow(sky: Sky, from: Growing, days: number): Growing {
  const steps = Math.max(1, Math.ceil(days / PACE[sky.air].step));
  let ozone = from.ozone;
  for (let k = 0; k < steps; k += 1) ozone = step(sky, ozone, days / steps);
  return { ozone, days: from.days + days };
}

/** The sky a check case asks for, over the reader's. */
function skyFrom(current: Sky, setting: CheckSetting): Sky {
  return {
    air: AIRS.find((air) => air === setting.air) ?? current.air,
    chlorine_ppb: settingNumber(setting, "chlorine_ppb", current.chlorine_ppb),
    sun_deg: settingNumber(setting, "sun_deg", current.sun_deg),
  };
}

/**
 * The thin shield (`experiments.ozone`): the ozone over the ground, made and unmade by the
 * sun's ultraviolet, and what a trace of chlorine takes of it. From the browser port
 * (`simulate/ozone.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function OzonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ozone as OzoneRequest | undefined) ?? null;
  const [chosen, setSky] = useState<Sky | null>(null);
  const sky = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ozone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ozone.at.thin")}</p>
          <p>{t("experiments.ozone.at.light")}</p>
          <p>{t("experiments.ozone.at.do")}</p>
        </>
      }
      whatHappens={<OzoneModel />}
      computed={<OzoneComputed />}
      sweetSpot={<OzoneTrick />}
    >
      {defaults.isPending || !sky ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OzonePlay sky={sky} onSky={setSky} />
      )}
    </ExhibitFrame>
  );
}

/** The shield grown from nothing, again and again, for the overview. */
export function OzonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ozone as OzoneRequest | undefined;
  return start ? <OzonePlay sky={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far the shield has grown, what comes through, what the chlorine takes. */
function useStatus(sky: Sky, shown: ShieldFigures, growing: Growing | null, goal: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.ozone.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (growing?.days === 0) return s("none");
  const values = { mm: n(shown.mm, 1), uvb: shareText(shown.rays[1], locale) };
  if (growing) {
    const share = n(Math.floor((100 * shown.du) / goal), 0);
    const [key, time] = sky.air === "real" ? ["day", growing.days] : ["year", growing.days / YEAR];
    return s(String(key), { ...values, share, n: n(Math.ceil(Number(time)), 0) });
  }
  if (sky.chlorine_ppb === 0) return s("balance", values);
  const taken = { high: n(shown.taken_40, 0), all: n(shown.taken, 1) };
  return `${s("balance", values)} ${s("chlorine", taken)}`;
}

function useTiles(shown: ShieldFigures): Tile[] {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ozone.play.${key}`);
  const du = t("experiments.ozone.play.mm_note", { du: formatNumber(shown.du, 0, useLocale()) });
  const taken = p("taken_note");
  return [
    { key: "mm", label: p("mm_tile"), value: shown.mm, digits: 2, unit: "mm", note: du },
    { key: "bare", label: p("bare_tile"), value: shown.bare_times, digits: 0, unit: "×", note: p("bare_note") },
    {
      key: "percent",
      label: p("percent_tile"),
      value: shown.per_percent,
      digits: 1,
      unit: "%",
      note: p("percent_note"),
    },
    { key: "made", label: p("made_tile"), value: shown.made_du / 100, digits: 2, unit: "mm" },
    { key: "taken_40", label: p("taken_tile"), value: shown.taken_40, digits: 0, unit: "%", note: taken },
    { key: "taken", label: p("all_tile"), value: shown.taken, digits: 1, unit: "%", note: taken },
    { key: "clo", label: p("clo_tile"), value: shown.clo_day, digits: 0, unit: "O₃" },
    { key: "year", label: p("year_tile"), value: shown.atom_year, digits: 0, unit: "O₃", note: p("year_note") },
  ];
}

/** The chlorine and the sun, what is seen and the figures, in the column beside the views. */
function OzoneControls({
  sky,
  onSky,
  shown,
  status,
}: {
  sky: Sky;
  onSky: (next: Partial<Sky>) => void;
  shown: ShieldFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ozone.play.${key}`);
  return (
    <>
      <SliderField
        label={p("chlorine")}
        unit="ppb"
        value={sky.chlorine_ppb}
        min={CHLORINE_PPB[0]}
        max={CHLORINE_PPB[1]}
        step={0.01}
        digits={2}
        marks={[CHLORINE_2020, CHLORINE_1993]}
        hint={p("chlorine_hint")}
        disabled={sky.air === "oxygen"}
        onChange={(v) => onSky({ chlorine_ppb: clamp(v, CHLORINE_PPB) })}
      />
      <SliderField
        label={p("sun")}
        unit="°"
        value={sky.sun_deg}
        min={SUN_DEG[0]}
        max={SUN_DEG[1]}
        step={1}
        digits={0}
        marks={[30, 60]}
        hint={p("sun_hint")}
        onChange={(v) => onSky({ sun_deg: clamp(v, SUN_DEG) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={useTiles(shown)} />
    </>
  );
}

/** The balances of this air, of it without chlorine, and of oxygen alone. */
function useBalances({ air, chlorine_ppb }: Sky) {
  const settled = useMemo(() => balance({ air, chlorine_ppb, sun_deg: 60 }), [air, chlorine_ppb]);
  const clean = useMemo(() => balance({ air, chlorine_ppb: 0, sun_deg: 60 }), [air]);
  const chapman = useMemo(() => balance({ air: "oxygen", chlorine_ppb: 0, sun_deg: 60 }), []);
  return { settled, clean, chapman };
}

function OzonePlay({
  sky,
  onSky,
  preview = false,
  paused = false,
}: { sky: Sky; onSky?: (next: Sky) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // The balance where null, a preview's still too; the page opens growing, unless the reader wants no motion.
  const [growing, setGrowing] = useState<Growing | null>(() => (!preview && startsRunning() ? none() : null));
  const { settled, clean, chapman } = useBalances(sky);
  const ozone = growing?.ozone ?? settled;
  const shown = figures(sky, settled, clean, ozone);
  const goal = figures(sky, settled, clean).du;
  const status = useStatus(sky, shown, growing, goal);

  useFrameLoop(running, (dt) => {
    // The first frame has no length, and a step of no time is refused.
    if (dt <= 0) return;
    const next = grow(sky, growing ?? none(), Math.min(dt, LONG_FRAME) * PACE[sky.air].day_s);
    if (preview) {
      setGrowing(next.days > PREVIEW_DAYS ? none() : next);
      return;
    }
    const grown = shown.du >= GROWN * goal;
    setGrowing(grown ? null : next);
    if (grown || next.days >= LONGEST) setRunning(false);
  });

  // Oxygen only has no chlorine; the reader's comes back with the other air.
  const kept = useRef(sky.chlorine_ppb);
  const withAir = (next: Sky): Sky => {
    if (next.air === sky.air) return next;
    if (next.air === "real") return { ...next, chlorine_ppb: kept.current };
    kept.current = sky.chlorine_ppb;
    return { ...next, chlorine_ppb: 0 };
  };
  /** Another air is shown in its balance; more or less chlorine changes the column that stands there. */
  const change = (next: Partial<Sky>) => {
    onSky?.(withAir({ ...sky, ...next }));
    if (next.air) rest();
  };
  const rest = () => {
    setGrowing(null);
    setRunning(false);
  };

  // A check case's "Set it up": its sky, in the balance.
  useCheckSetting("ozone", (setting) => {
    if (preview || !onSky) return false;
    if (sky.air === "real") kept.current = sky.chlorine_ppb;
    onSky(skyFrom(sky, setting));
    rest();
    return true;
  });

  const scene = <SceneView sky={sky} ozone={ozone} shown={shown} />;
  if (preview || !onSky) return scene;

  const p = (key: string) => t(`experiments.ozone.play.${key}`);
  /** From nothing again where the shield stands or the years are over. */
  const toggle = (on: boolean) => {
    if (on && (!growing || growing.days >= LONGEST)) setGrowing(none());
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={toggle} started={growing !== null && growing.days > 0} />
          <RestartButton onClick={() => setGrowing(none())} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={rest}>
            {p("balance")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("air")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={sky.air}
            onChange={(air: Air) => change({ air })}
            options={AIRS.map((value) => ({ value, label: p(`airs.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ProfileView ozone={ozone} settled={settled} clean={clean} chapman={chapman} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ozone.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OzoneControls sky={sky} onSky={change} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
