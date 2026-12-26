import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MousefallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mousefall";
import { ExhibitFrame } from "./exhibit-frame";
import { MousefallComputed, MousefallModel, MousefallTrick } from "./mousefall-sections";
import { FallView, SpeedChart } from "./mousefall-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEIGHT_M,
  HORSE_KG,
  MASS_KG,
  MOUSE_KG,
  NEAR,
  SPREAD,
  type Drop,
  type MousefallFigures,
} from "./simulate/mousefall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The longest a fall is drawn, seconds: a longer one is hurried by a whole factor. */
const LONGEST_S = 9;
/** How long all stand on the ground before they fall again, seconds. */
const REST_S = 2.5;
/** Where a fall stands that is not running, as a share of the one without air: all four still on their way, far apart. */
const STANDS_AT = 0.85;
/** The two heights worth trying: ten floors of 3 m, and Haldane's thousand yards. */
const FLOORS_M = 30;
const SHAFT_M = 914;
/** The overview's fall: deep enough that the mouse is left behind. */
const PREVIEW_M = 100;
/** Below this share of its end speed the air has hardly slowed a body yet. */
const EARLY = 0.5;
const KMH = 3.6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Falling from the tenth floor (`experiments.mousefall`): a mouse, the reader's own body and a horse let go together, and a
 * ball without air, from the browser port (`simulate/mousefall.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function MousefallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mousefall as MousefallRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="mousefall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mousefall.at.haldane")}</p>
          <p>{t("experiments.mousefall.at.you")}</p>
        </>
      }
      whatHappens={<MousefallModel />}
      computed={<MousefallComputed />}
      sweetSpot={<MousefallTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MousefallPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A deeper fall again and again, for the overview. */
export function MousefallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mousefall as MousefallRequest | undefined;
  return start ? (
    <MousefallPlay start={{ ...start, height_m: PREVIEW_M }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function MousefallSliders({ drop, onChange }: { drop: Drop; onChange: (next: Partial<Drop>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mousefall.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={drop.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={1}
        digits={0}
        log
        marks={[FLOORS_M, SHAFT_M]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: Math.round(clamp(v, HEIGHT_M)) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={drop.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={0.001}
        digits={3}
        log
        marks={[MOUSE_KG, HORSE_KG]}
        hint={p("mass_hint")}
        readoutClassName="w-40"
        onChange={(v) => onChange({ mass_kg: clamp(v, MASS_KG) })}
      />
      <SliderField
        label={p("spread")}
        unit="×"
        value={drop.spread}
        min={SPREAD[0]}
        max={SPREAD[1]}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("spread_hint")}
        onChange={(v) => onChange({ spread: clamp(v, SPREAD) })}
      />
    </>
  );
}

/** Which sentence holds for the reader's body: as good as at its end speed, on the way there, or hardly slowed. */
function statusKind({ own, bare_m_s }: MousefallFigures): string {
  const share = own.landing_m_s / own.end_m_s;
  if (share >= NEAR) return "limit";
  if (share >= EARLY) return "halfway";
  return Math.round(KMH * own.landing_m_s) === Math.round(KMH * bare_m_s) ? "bare" : "early";
}

/** The landing of the reader's body, and what each kilogram of the three brings to the ground. */
function MousefallTiles({ shown }: { shown: MousefallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.mousefall.play.${key}`, values);
  const energy = (who: "mouse" | "own" | "horse") => ({
    key: `energy_${who}`,
    label: p(`energy_${who}`),
    value: shown[who].energy_j_kg,
    digits: 0,
    unit: "J/kg",
    note: p("as_from", { m: formatNumber(shown[who].as_from_m, 1, locale) }),
  });
  const { own } = shown;
  return (
    <Figures
      tiles={[
        { key: "landing", label: p("landing"), value: KMH * own.landing_m_s, digits: 0, unit: "km/h" },
        { key: "end", label: p("end"), value: KMH * own.end_m_s, digits: 0, unit: "km/h" },
        { key: "near", label: p("near"), value: own.near_m, digits: 0, unit: "m" },
        { key: "time", label: p("time"), value: own.time_s, digits: 1, unit: "s" },
        energy("mouse"),
        energy("own"),
        energy("horse"),
        { key: "bare", label: p("bare"), value: KMH * shown.bare_m_s, digits: 0, unit: "km/h" },
      ]}
    />
  );
}

function MousefallPlay({ start, preview = false, paused = false }: { start: MousefallRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [drop, setDrop] = useState<Drop>(start);
  const shown = useMemo(() => figures(drop), [drop]);
  const slowest = Math.max(shown.mouse.time_s, shown.own.time_s, shown.horse.time_s);
  const hurry = Math.max(1, Math.ceil(slowest / LONGEST_S));
  // Null while nothing has run: the four then stand on their way, as in a still preview and for a reader who asked for
  // reduced motion.
  const [clock, setClock] = useState<number | null>(() => ((preview ? paused : !startsRunning()) ? null : 0));
  const now = clock === null ? STANDS_AT * shown.bare_s : Math.min(clock, slowest);

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const from = was ?? STANDS_AT * shown.bare_s;
      return from >= slowest + REST_S * hurry ? 0 : from + dt * hurry;
    }),
  );

  /** A new fall is seen from the top; while nothing runs, it stands on its way. */
  const change = (next: Partial<Drop>) => {
    setDrop({ ...drop, ...next });
    setClock(running ? 0 : null);
  };

  // A check case's "Set it up": its fall.
  useCheckSetting("mousefall", (setting) => {
    if (preview) return false;
    change({
      height_m: settingNumber(setting, "height_m", drop.height_m),
      mass_kg: settingNumber(setting, "mass_kg", drop.mass_kg),
      spread: settingNumber(setting, "spread", drop.spread),
    });
    return true;
  });

  const scene = <FallView shown={shown} height={drop.height_m} now={now} hurry={hurry} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.mousefall.${key}`);
  const kmh = (v: number) => formatNumber(KMH * v, 0, locale);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => change({ height_m: FLOORS_M })}>
            {p("play.floors")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ height_m: SHAFT_M })}>
            {p("play.shaft")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart shown={shown} height={drop.height_m} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MousefallSliders drop={drop} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.mousefall.play.status.${statusKind(shown)}`, {
              v: kmh(shown.own.landing_m_s),
              end: kmh(shown.own.end_m_s),
              bare: kmh(shown.bare_m_s),
              near: formatNumber(shown.own.near_m, 0, locale),
            })}
          </p>
          <MousefallTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
