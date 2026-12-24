import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { log10Value, logAxis } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { LeidenfrostRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/leidenfrost";
import { ExhibitFrame } from "./exhibit-frame";
import {
  LeidenfrostBuild,
  LeidenfrostComputed,
  LeidenfrostModel,
  LeidenfrostTrick,
  PLATE_MAX_C,
  PLATE_MIN_C,
} from "./leidenfrost-sections";
import { DropView, mm, um } from "./leidenfrost-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, dropped, filmM, floats, lifetimeS, type Falling, type Hotplate } from "./simulate/leidenfrost";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, as at the exhibit, and two quicker: a floating drop lives minutes. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview lets a drop fall on the page's plate at twenty times real time,
 *  and a new one this long after the last is gone, s. */
const PREVIEW_SPEED = 20;
const PREVIEW_HOLD_S = 1.5;

const LIFE_HUE = 0;
/** The lifetime chart's decades, pinned: 0.03 s to 3000 s holds every drop and
 *  plate the sliders reach (0.06 to 510 s), and leaves the top decade free, so
 *  the point's label and "you are here" do not stand on each other at the peak. */
const LIFE_DECADES: [number, number] = [-1.5, 3.5];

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
      checks={CHECKS}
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
