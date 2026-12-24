import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MeteorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/meteor";
import { ExhibitFrame } from "./exhibit-frame";
import { MeteorComputed, MeteorModel, MeteorTrick } from "./meteor-sections";
import { SkyView, WearChart } from "./meteor-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, KINDS, path, STEPS, type Kind, type MeteorFigures, type Meteoroid } from "./simulate/meteor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: across, mm, how fast, km/s, how steep, degrees. */
const DIAMETER_MM = { lowest: 0.2, highest: 1000 } as const;
const SPEED_KM_S = { lowest: 11, highest: 72 } as const;
const ANGLE_DEG = { lowest: 10, highest: 90 } as const;
/** The clock against real time: the choices, the page's start and the preview's. */
const TEMPOS = [0.05, 0.25, 1] as const;
type Tempo = (typeof TEMPOS)[number];
const OPENS_AT: Tempo = 0.25;
const PREVIEW_TEMPO = 0.15;
/** The preview begins with the whole trail and holds it this long, in seconds, before it flies again. */
const PREVIEW_REST_S = 1.5;
/** The clock starts this share of the bright stretch before it. */
const LEAD = 0.15;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

const isKind = (value: unknown): value is Kind => typeof value === "string" && Object.hasOwn(KINDS, value);

/** The body a check case asks for, over the reader's. */
function bodyFrom(current: Meteoroid, setting: CheckSetting): Meteoroid {
  return {
    kind: isKind(setting.kind) ? setting.kind : current.kind,
    diameter_mm: settingNumber(setting, "diameter_mm", current.diameter_mm),
    speed_km_s: settingNumber(setting, "speed_km_s", current.speed_km_s),
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
  };
}

/** A mass in the unit it is read in: mg, g, kg or tonnes. */
function massOf(kg: number): { value: number; digits: number; unit: string } {
  const [value, unit] =
    kg >= 1000 ? [kg / 1000, "t"] : kg >= 1 ? [kg, "kg"] : kg >= 1e-3 ? [kg * 1e3, "g"] : [kg * 1e6, "mg"];
  return { value, digits: value >= 100 ? 0 : value >= 1 ? 1 : 3, unit };
}

/** A length in words: m, cm, mm or µm. */
function lengthOf(m: number, locale: string): string {
  const [value, unit] = m >= 1 ? [m, "m"] : m >= 0.01 ? [m * 100, "cm"] : m >= 1e-3 ? [m * 1e3, "mm"] : [m * 1e6, "µm"];
  return `${formatNumber(value, value < 10 ? 1 : 0, locale)} ${unit}`;
}

/**
 * A crumb that lights up the sky (`experiments.meteor`): a crumb of comet or a stone comes in from space, is braked
 * and worn away by the air and shines, from the browser port (`simulate/meteor.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MeteorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.meteor as MeteorRequest | undefined) ?? null;
  const [chosen, setBody] = useState<Meteoroid | null>(null);
  const body = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="meteor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.meteor.at.crumb")}</p>
          <p>{t("experiments.meteor.at.you")}</p>
        </>
      }
      whatHappens={<MeteorModel />}
      computed={<MeteorComputed />}
      sweetSpot={<MeteorTrick />}
    >
      {defaults.isPending || !body ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MeteorPlay body={body} onBody={setBody} />
      )}
    </ExhibitFrame>
  );
}

/** The page's crumb, its whole trail and then its flight again and again, for the overview. */
export function MeteorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.meteor as MeteorRequest | undefined;
  return start ? <MeteorPlay body={start} preview paused={paused} /> : <PreviewPending />;
}

/** What it is made of, how big, how fast and how steep. */
function BodyControls({ body, onBody }: { body: Meteoroid; onBody: (next: Partial<Meteoroid>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.meteor.play.${key}`);
  const across = body.diameter_mm;
  return (
    <>
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={across}
        min={DIAMETER_MM.lowest}
        max={DIAMETER_MM.highest}
        step={1}
        digits={across >= 100 ? 0 : across >= 10 ? 1 : 2}
        log
        marks={[1, 10, 100]}
        hint={p("diameter_hint")}
        onChange={(v) => onBody({ diameter_mm: clamp(v, DIAMETER_MM) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={body.speed_km_s}
        min={SPEED_KM_S.lowest}
        max={SPEED_KM_S.highest}
        step={1}
        digits={0}
        marks={[59]}
        hint={p("speed_hint")}
        onChange={(v) => onBody({ speed_km_s: clamp(v, SPEED_KM_S) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={body.angle_deg}
        min={ANGLE_DEG.lowest}
        max={ANGLE_DEG.highest}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("angle_hint")}
        onChange={(v) => onBody({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
    </>
  );
}

/** What is seen in words, how the air strikes, and the numbers of this body. */
function BodyReadout({ shown }: { shown: MeteorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.meteor.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const left = 100 * shown.end_mass_left;
  const mass = massOf(shown.mass_kg);
  // Rounded first, so that a light just brighter than naught is not written "−0.0".
  const magnitude = Math.round(shown.peak_magnitude * 10) / 10 || 0;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${shown.sight}`, { magnitude: n(magnitude, 1) })}{" "}
        {shown.burnt
          ? p("status.burnt", { km: n(shown.end_m / 1000, 0) })
          : p("status.dark", { km: n(shown.end_m / 1000, 0), left: n(left, left < 10 ? 1 : 0) })}
      </p>
      <p className="text-sm">{p(`flow.${shown.flow}`, { way: lengthOf(shown.mean_path_m, locale) })}</p>
      <Figures
        tiles={[
          { key: "peak", label: p("peak"), value: shown.peak_m / 1000, digits: 0, unit: "km" },
          { key: "end", label: p("end"), value: shown.end_m / 1000, digits: 0, unit: "km" },
          { key: "seconds", label: p("seconds"), value: shown.stretch.seconds, digits: 1, unit: "s" },
          { key: "magnitude", label: p("magnitude"), value: magnitude, digits: 1 },
          { key: "mass", label: p("mass"), ...mass },
          { key: "slowed", label: p("slowed"), value: shown.end_m_s / 1000, digits: 1, unit: "km/s" },
        ]}
      />
    </>
  );
}

function MeteorPlay({
  body,
  onBody,
  preview = false,
  paused = false,
}: { body: Meteoroid; onBody?: (next: Meteoroid) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [tempo, setTempo] = useState<Tempo>(OPENS_AT);
  /** Seconds since the clock's start; `null` is the end, with the whole trail, as the page opens. */
  const [clock, setClock] = useState<number | null>(null);
  const [rested, setRested] = useState(0);
  const way = useMemo(() => path(body), [body]);
  const shown = useMemo(() => figures(body), [body]);
  const start = Math.max(0, shown.stretch.start_s - LEAD * shown.stretch.seconds);
  const lasts = way.time_s[STEPS] - start;
  const time = start + (clock ?? lasts);

  useFrameLoop(running, (dt) => {
    if (clock === null) {
      // Only the preview rests here: the page's clock stops at the end.
      setRested(rested + dt);
      if (rested + dt < PREVIEW_REST_S) return;
      setRested(0);
      setClock(0);
      return;
    }
    const next = clock + dt * (preview ? PREVIEW_TEMPO : tempo);
    setClock(next < lasts ? next : null);
    if (next >= lasts && !preview) setRunning(false);
  });

  /** Another body: its whole trail at once. */
  const show = (next: Meteoroid) => {
    setRunning(false);
    setClock(null);
    onBody?.(next);
  };

  // A check case's "Set it up": its body, with the whole trail.
  useCheckSetting("meteor", (setting) => {
    if (preview || !onBody) return false;
    show(bodyFrom(body, setting));
    return true;
  });

  const scene = <SkyView way={way} shown={shown} angleDeg={body.angle_deg} time={time} />;
  if (preview || !onBody) return scene;

  const p = (key: string) => t(`experiments.meteor.play.${key}`);
  const change = (next: Partial<Meteoroid>) => show({ ...body, ...next });
  /** From the start again where the light is out. */
  const run = (on: boolean) => {
    if (on && clock === null) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={body.kind}
            onChange={(kind: Kind) => change({ kind })}
            options={(["comet", "carbon", "stone"] as const).map((kind) => ({
              value: kind,
              label: p(`kinds.${kind}`),
            }))}
          />
          <SpeedToggle speeds={TEMPOS} value={tempo} onChange={setTempo} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WearChart way={way} shown={shown} time={time} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.meteor.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BodyReadout shown={shown} />
          <BodyControls body={body} onBody={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
