import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, RestartButton, RunPauseButton, formatPowerOfTen, useFrameLoop } from "@eifi1/ui-kit";
import { log10Value, logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { LeidenfrostRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  SPREAD,
  advance,
  dropped,
  figures,
  filmM,
  floats,
  lifetimeS,
  undersideFluxWM2,
  type Falling,
  type Hotplate,
} from "./simulate/leidenfrost";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, as at the exhibit, and two quicker: a floating drop lives minutes. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview lets a drop fall on the page's plate at twenty times real time,
 *  and a new one this long after the last is gone, s. */
const PREVIEW_SPEED = 20;
const PREVIEW_HOLD_S = 1.5;

/** The plate's knob and the chart's span, °C: just above boiling to well above the point. */
const PLATE_MIN_C = 105;
const PLATE_MAX_C = 400;

const LIFE_HUE = 0;
/** The lifetime chart's decades, pinned: 0.03 s to 3000 s holds every drop and
 *  plate the sliders reach (0.06 to 510 s), and leaves the top decade free, so
 *  the point's label and "you are here" do not stand on each other at the peak. */
const LIFE_DECADES: [number, number] = [-1.5, 3.5];
const FLUX_HUE = 4;

/** The side view: millimetres to the drawing's units, the plate's top, and how
 *  much taller than it is the vapour film is drawn (it is a few hundredths of a
 *  millimetre). */
const VIEW = { width: 420, height: 220, perMm: 25, plateTop: 172, plateBottom: 200, film: 10 } as const;
const WATER = "#7fb8e0";
const WATER_LINE = "#3f7fae";
const STEAM = "#b9c3cc";

/** The plate's colour by its temperature: steel at boiling, a dull red glow at 400 °C. */
function plateColour(c: number): string {
  const f = Math.min(1, Math.max(0, (c - 100) / 300));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * f);
  return `rgb(${mix(138, 178)}, ${mix(144, 70)}, ${mix(153, 58)})`;
}

const mm = (m: number) => m * 1000;
const um = (m: number) => m * 1e6;

/** The build a check case's setting asks for, the rest as `h`. */
function hotplateOf(h: Hotplate, setting: CheckSetting): Hotplate {
  return {
    leidenfrost_c: settingNumber(setting, "leidenfrost_c", h.leidenfrost_c),
    radius_m: settingNumber(setting, "radius_m", h.radius_m),
  };
}

/**
 * The dancing drop (`experiments.leidenfrost`): a plate whose temperature the
 * reader sets and a drop let fall on it, floating on its vapour or boiling on
 * the metal, stepped by the browser port (`simulate/leidenfrost.ts`, held to
 * the engine by `simulate.test.ts`). No route: the plate's point, the drop and
 * the plate's start come with the defaults.
 */
export function LeidenfrostPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.leidenfrost;
  const [built, setBuilt] = useState<Hotplate | null>(null);
  const hotplate: Hotplate | null =
    built ?? (data ? { leidenfrost_c: data.leidenfrost_c, radius_m: data.radius_m } : null);
  // A check case's "Set it up": the build here; the play, built anew for it or
  // already on it, sets the plate and lets a drop fall.
  useTakeCheckRequest("leidenfrost", hotplate, (setting, current) => {
    const next = hotplateOf(current, setting);
    if (!sameBuild(next, current)) setBuilt(next);
  });
  return (
    <ExhibitFrame
      exhibit="leidenfrost"
      atTheExhibit={
        <>
          <p>{t("experiments.leidenfrost.at.plate")}</p>
          <p>{t("experiments.leidenfrost.at.drop")}</p>
        </>
      }
      whatHappens={<LeidenfrostModel />}
      computed={<LeidenfrostComputed />}
      sweetSpot={
        hotplate ? (
          <LeidenfrostTrick hotplate={hotplate} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !hotplate || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new build is a new drop. */}
          <LeidenfrostPlay key={JSON.stringify(hotplate)} hotplate={hotplate} start={data} />
          <LeidenfrostBuild hotplate={hotplate} onChange={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's plate and drop at twenty times real time, a new drop after each. */
export function LeidenfrostPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.leidenfrost;
  return data ? (
    <LeidenfrostPlay
      hotplate={{ leidenfrost_c: data.leidenfrost_c, radius_m: data.radius_m }}
      start={data}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

/**
 * The plate from the side and the drop on it: floating, a ball over a film of
 * vapour drawn ten times as thick as it is, skittering; touching, a flat pool
 * that boils, bubbles in it and steam above. Gone, the plate alone.
 */
function DropView({
  hotplate,
  plateC,
  radiusM,
  hanging,
  gone,
  wobble,
}: {
  hotplate: Hotplate;
  plateC: number;
  radiusM: number;
  /** Not yet let fall: the drop hangs at the dropper's tip. */
  hanging: boolean;
  gone: boolean;
  /** Seconds of the drawing's own clock: the skitter and the bubbles. */
  wobble: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const floating = floats(hotplate, plateC);
  const r = mm(radiusM) * VIEW.perMm;
  const mid = VIEW.width / 2;
  const top = VIEW.plateTop;
  const label = hanging
    ? t("experiments.leidenfrost.view_hanging", { plate: formatNumber(plateC, 0, locale) })
    : gone
      ? t("experiments.leidenfrost.view_gone", { plate: formatNumber(plateC, 0, locale) })
      : floating
        ? t("experiments.leidenfrost.view_floating", {
            plate: formatNumber(plateC, 0, locale),
            film: formatNumber(um(filmM(plateC, radiusM)), 0, locale),
          })
        : t("experiments.leidenfrost.view_touching", { plate: formatNumber(plateC, 0, locale) });
  // The skitter: two slow sways and a quick tremble, the wider the hotter.
  const sway = Math.min(1, (plateC - hotplate.leidenfrost_c + 40) / 160) * 30;
  const x =
    mid + sway * (0.7 * Math.sin(1.3 * wobble) + 0.3 * Math.sin(3.1 * wobble + 1)) + 1.5 * Math.sin(23 * wobble);
  const film = mm(radiusM > 0 ? filmM(plateC, radiusM) : 0) * VIEW.perMm * VIEW.film;
  const wisps = [-1, 0, 1];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} select-none`}
    >
      {/* The plate and the heat under it. */}
      <rect
        x={10}
        y={top}
        width={VIEW.width - 20}
        height={VIEW.plateBottom - top}
        rx={3}
        fill={plateColour(plateC)}
        stroke="currentColor"
      />
      <rect x={30} y={VIEW.plateBottom} width={VIEW.width - 60} height={8} fill="currentColor" opacity={0.2} />
      {/* The dropper over the plate, and the drop at its tip until it is let fall. */}
      <rect x={mid - 6} y={0} width={12} height={22} fill="currentColor" opacity={0.35} />
      {hanging && <circle cx={mid} cy={22 + r} r={r} fill={WATER} stroke={WATER_LINE} strokeWidth={1.5} />}
      {!hanging && !gone && floating && r > 0 && (
        <g>
          {/* The vapour film, drawn ten times as thick: the drop rides on it. */}
          <rect x={x - r * 0.8} y={top - film} width={r * 1.6} height={Math.max(1, film)} fill={STEAM} opacity={0.8} />
          <circle cx={x} cy={top - film - r} r={r} fill={WATER} stroke={WATER_LINE} strokeWidth={1.5} />
          <ellipse
            cx={x - r * 0.35}
            cy={top - film - r * 1.4}
            rx={r * 0.22}
            ry={r * 0.12}
            fill="#ffffff"
            opacity={0.6}
          />
          {wisps.map((k) => (
            <path
              key={k}
              d={`M ${x + k * r * 0.5} ${top - film - 2 * r - 4} q 6 -10 0 -20 q -6 -10 0 -20`}
              fill="none"
              stroke={STEAM}
              strokeWidth={2}
              opacity={0.35 + 0.15 * Math.sin(2 * wobble + k)}
            />
          ))}
        </g>
      )}
      {!hanging && !gone && !floating && r > 0 && (
        <g>
          {/* The drop spread into a pool on the metal, boiling. */}
          <ellipse
            cx={mid}
            cy={top - Math.max(2, r * 0.15)}
            rx={SPREAD * r}
            ry={Math.max(2, r * 0.15)}
            fill={WATER}
            stroke={WATER_LINE}
          />
          {[-0.6, -0.2, 0.25, 0.55].map((k, i) => (
            <circle
              key={k}
              cx={mid + k * SPREAD * r}
              cy={top - Math.max(2, r * 0.15) + 1}
              r={1.5 + Math.abs(Math.sin(9 * wobble + i)) * 2}
              fill="#ffffff"
              opacity={0.7}
            />
          ))}
          {[-2, -1, 0, 1, 2].map((k) => (
            <path
              key={k}
              d={`M ${mid + k * SPREAD * r * 0.35} ${top - 2 * r * 0.15 - 4} q 8 -14 0 -28 q -8 -14 0 -28`}
              fill="none"
              stroke={STEAM}
              strokeWidth={2.5}
              opacity={0.5 + 0.2 * Math.sin(5 * wobble + k)}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

interface Sim {
  /** Whether the drop has been let fall: until then the clock waits. */
  fallen: boolean;
  falling: Falling;
  clock: number;
  /** The drawing's own seconds, for the skitter. */
  wobble: number;
  /** The preview's wait after the drop is gone. */
  heldS: number;
}

function LeidenfrostPlay({
  hotplate,
  start,
  preview = false,
  paused = false,
}: { hotplate: Hotplate; start: LeidenfrostRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [plateC, setPlateC] = useState(start.plate_c);
  const plate = useRef(start.plate_c);
  const sim = useRef<Sim>({ fallen: preview, falling: dropped(hotplate), clock: 0, wobble: 0, heldS: 0 });
  const [view, setView] = useState({ radius_m: hotplate.radius_m, clock: 0, gone_s: null as number | null, wobble: 0 });
  // The drop hangs at the dropper until the reader lets it fall; the preview's falls at once.
  const [fallen, setFallen] = useState(preview);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? PREVIEW_SPEED : speedHere;

  const show = () =>
    setView({
      radius_m: sim.current.falling.radius_m,
      clock: sim.current.clock,
      gone_s: sim.current.falling.gone_s,
      wobble: sim.current.wobble,
    });
  const fall = () => {
    sim.current = { fallen: true, falling: dropped(hotplate), clock: 0, wobble: sim.current.wobble, heldS: 0 };
    setFallen(true);
    show();
  };
  const turn = (c: number) => {
    plate.current = c;
    setPlateC(c);
  };

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (!s.fallen) return;
    s.wobble += dt;
    if (s.falling.gone_s !== null) {
      // Gone: the page's clock stops; the preview lets the next drop fall.
      if (!preview) {
        setRunning(false);
        return;
      }
      s.heldS += dt;
      if (s.heldS > PREVIEW_HOLD_S) fall();
      return;
    }
    s.clock += dt * speed;
    s.falling = advance(hotplate, s.falling, plate.current, s.clock);
    // The clock stops where the drop went.
    if (s.falling.gone_s !== null) s.clock = s.falling.gone_s;
    show();
  });

  // The case's plate, and a drop let fall on it.
  useCheckSetting("leidenfrost", (setting) => {
    if (preview || !sameBuild(hotplateOf(hotplate, setting), hotplate)) return false;
    turn(settingNumber(setting, "plate_c", plate.current));
    fall();
    setRunning(true);
    return true;
  });

  const rows = useMemo(
    () =>
      Array.from({ length: PLATE_MAX_C - PLATE_MIN_C + 1 }, (_, k) => {
        const c = PLATE_MIN_C + k;
        return { c, life: log10Value(lifetimeS(hotplate, c)) };
      }),
    [hotplate],
  );

  const gone = view.gone_s !== null;
  const drawing = (
    <DropView
      hotplate={hotplate}
      plateC={plateC}
      radiusM={view.radius_m}
      hanging={!fallen}
      gone={gone}
      wobble={view.wobble}
    />
  );
  if (preview) return drawing;

  const floating = floats(hotplate, plateC);
  const life = lifetimeS(hotplate, plateC);
  const status = gone
    ? t("experiments.leidenfrost.play.gone", { time: formatNumber(view.gone_s ?? 0, 1, locale) })
    : floating
      ? t("experiments.leidenfrost.play.floating", {
          film: formatNumber(um(filmM(plateC, view.radius_m)), 0, locale),
          life: formatNumber(life, 0, locale),
        })
      : t("experiments.leidenfrost.play.touching", { life: formatNumber(life, 2, locale) });
  const lifeSeries = [{ key: "life", label: t("experiments.leidenfrost.chart.lifetime"), color: hue(LIFE_HUE) }];
  return (
    <WidgetCard
      title={t("experiments.leidenfrost.play.title")}
      hint={t("experiments.leidenfrost.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            labels={{ restart: t("experiments.leidenfrost.play.drop") }}
            onClick={() => {
              fall();
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.leidenfrost.play.plate")}
            unit="°C"
            value={plateC}
            min={PLATE_MIN_C}
            max={PLATE_MAX_C}
            step={1}
            digits={0}
            hint={t("experiments.leidenfrost.play.plate_hint", {
              point: formatNumber(hotplate.leidenfrost_c, 0, locale),
            })}
            onChange={(v) => turn(Math.min(PLATE_MAX_C, Math.max(PLATE_MIN_C, v)))}
          />
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {drawing}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leidenfrost.play.caption", {
                radius: formatNumber(mm(hotplate.radius_m), 1, locale),
              })}
            </figcaption>
          </figure>
          <p className="text-sm text-secondary">{t("experiments.leidenfrost.chart.lifetime_hint")}</p>
          <SeriesChart
            rows={rows}
            series={lifeSeries}
            axes={[
              logAxis({
                id: "y",
                title: `${t("experiments.leidenfrost.chart.lifetime")} (s)`,
                locale: locale,
                domain: LIFE_DECADES,
              }),
            ]}
            x={{
              key: "c",
              title: `${t("experiments.leidenfrost.chart.plate")} (°C)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[{ axis: "x", value: hotplate.leidenfrost_c, label: t("experiments.leidenfrost.chart.point") }]}
            // The rows hold log₁₀ of the lifetime; the tooltip says the lifetime.
            valueFormat={(v) => `${formatSig(10 ** v, locale, 3)} s`}
            markers={[
              {
                key: "here",
                x: plateC,
                y: Math.log10(life),
                label: t("experiments.leidenfrost.chart.here"),
              },
            ]}
            animationMs={0}
          />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {fallen ? status : t("experiments.leidenfrost.play.ready")}
          </p>
          <Figures
            tiles={[
              {
                key: "time",
                label: t("experiments.leidenfrost.figures.time"),
                value: view.clock,
                digits: 1,
                unit: "s",
              },
              {
                key: "radius",
                label: t("experiments.leidenfrost.figures.radius"),
                value: mm(view.radius_m),
                digits: 2,
                unit: "mm",
              },
              {
                key: "film",
                label: t("experiments.leidenfrost.figures.film"),
                value: floating && !gone ? um(filmM(plateC, view.radius_m)) : null,
                digits: 0,
                unit: "µm",
              },
              {
                key: "life",
                label: t("experiments.leidenfrost.figures.life"),
                value: life,
                digits: life < 10 ? 2 : 0,
                unit: "s",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function LeidenfrostBuild({ hotplate, onChange }: { hotplate: Hotplate; onChange: (next: Hotplate) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(hotplate, hotplate.leidenfrost_c);
  return (
    <WidgetCard title={t("experiments.leidenfrost.change.title")} hint={t("experiments.leidenfrost.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.leidenfrost.change.radius")}
          unit="mm"
          value={mm(hotplate.radius_m)}
          min={0.5}
          max={2.5}
          step={0.1}
          digits={1}
          hint={t("experiments.leidenfrost.change.radius_hint")}
          onChange={(v) => onChange({ ...hotplate, radius_m: Math.min(2.5, Math.max(0.5, v)) / 1000 })}
        />
        <SliderField
          label={t("experiments.leidenfrost.change.point")}
          unit="°C"
          value={hotplate.leidenfrost_c}
          min={150}
          max={300}
          step={1}
          digits={0}
          hint={t("experiments.leidenfrost.change.point_hint")}
          onChange={(v) => onChange({ ...hotplate, leidenfrost_c: Math.min(300, Math.max(150, v)) })}
        />
      </div>
      <Figures
        title={t("experiments.leidenfrost.change.at_point", {
          point: formatNumber(hotplate.leidenfrost_c, 0, locale),
        })}
        tiles={[
          {
            key: "peak",
            label: t("experiments.leidenfrost.change.peak"),
            value: shown.peak_s,
            digits: 0,
            unit: "s",
          },
          {
            key: "touching",
            label: t("experiments.leidenfrost.change.touching"),
            value: shown.touching_s,
            digits: 2,
            unit: "s",
          },
          {
            key: "film",
            label: t("experiments.leidenfrost.change.film"),
            value: shown.film_m === null ? null : um(shown.film_m),
            digits: 0,
            unit: "µm",
          },
        ]}
      />
      <p className="text-sm text-secondary">
        {t("experiments.leidenfrost.change.ratio", { times: formatNumber(shown.peak_s / shown.touching_s, 0, locale) })}
      </p>
    </WidgetCard>
  );
}

function LeidenfrostModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.leidenfrost.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.leidenfrost.model.intro")}</p>
      <Equation
        tex={String.raw`J = \frac{q}{L} = \frac{k\,\Delta T}{L\,e}`}
        reads={t("experiments.leidenfrost.model.flux")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "kg/(m²·s)" },
          { tex: "q", meaning: s("q"), unit: "W/m²" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
          { tex: "e", meaning: s("e"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`e^4 = \frac{9\,\mu\,k\,\Delta T\,r}{8\,\rho_v\,L\,\rho_w\,g}`}
        reads={t("experiments.leidenfrost.model.film")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\rho_v`, meaning: s("rho_v"), unit: "kg/m³" },
          { tex: String.raw`\rho_w`, meaning: s("rho_w"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dr}{dt} = -\frac{k\,\Delta T}{\rho_w\,L}\left(\frac{1}{4e} + \frac{1}{r}\right)`}
        reads={t("experiments.leidenfrost.model.shrink")}
        symbols={[{ tex: "t", meaning: s("t"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`\frac{dr}{dt} = -\frac{s^2\,h\,\Delta T}{4\,\rho_w\,L}`}
        reads={t("experiments.leidenfrost.model.touch")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
        ]}
      />
    </>
  );
}

function LeidenfrostComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.leidenfrost.computed.${key}`);
  const s = (key: string) => t(`experiments.leidenfrost.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\tau = \int_0^{r_0} \frac{dr}{\left|dr/dt\right|}`}
        reads={c("lifetime")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`E = \frac{k\,\mu\,\Delta T}{\gamma\,\rho_v\,\ell_c\,L}, \qquad e^4 = \tfrac{9}{8}\,E\,\ell_c^3\,r, \qquad \ell_c = \sqrt{\frac{\gamma}{\rho_w\,g}}`}
        reads={c("number")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: String.raw`\ell_c`, meaning: s("lc"), unit: "m" },
        ]}
      />
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("compare")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The heat into the drop's underside over the plate's temperature: the
 *  boiling curve's fall at the point, which the lifetime mirrors. */
function LeidenfrostTrick({ hotplate }: { hotplate: Hotplate }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: PLATE_MAX_C - PLATE_MIN_C + 1 }, (_, k) => {
        const c = PLATE_MIN_C + k;
        // In kW/m²: the decades' labels stay narrow beside the axis's title.
        return { c, flux: log10Value(undersideFluxWM2(hotplate, c, hotplate.radius_m) / 1000) };
      }),
    [hotplate],
  );
  const shown = figures(hotplate, hotplate.leidenfrost_c);
  return (
    <>
      <p>{t("experiments.leidenfrost.sweet.jump")}</p>
      <p>
        {t("experiments.leidenfrost.sweet.flux", {
          number: formatPowerOfTen(shown.evaporation_number, { locale }),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.leidenfrost.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "flux", label: t("experiments.leidenfrost.chart.flux"), color: hue(FLUX_HUE) }]}
        axes={[logAxis({ id: "y", title: `${t("experiments.leidenfrost.chart.flux")} (kW/m²)`, locale: locale })]}
        x={{
          key: "c",
          title: `${t("experiments.leidenfrost.chart.plate")} (°C)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ axis: "x", value: hotplate.leidenfrost_c, label: t("experiments.leidenfrost.chart.point") }]}
        valueFormat={(v) => `${formatSig(10 ** v, locale, 3)} kW/m²`}
        animationMs={0}
      />
    </>
  );
}
