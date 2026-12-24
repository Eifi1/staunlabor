import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/window";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BLUE_NM, EYE_GAP_M, MATERIALS, RED_NM, figures, type Pool } from "./simulate/window";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WindowComputed, WindowModel, WindowTrick } from "./window-sections";
import { DEPTH_STEP_M, SectionView, UpView, clamp, colourAt } from "./window-views";

type Material = keyof typeof MATERIALS;
const KINDS: readonly Material[] = ["water", "glass", "diamond"];
/** The rim enlarged: its width and height, px, and how far it reaches inside the blue rim and past the red. */
const STRIP = { width: 240, height: 34, columns: 120, inside_deg: 1.0, past_deg: 0.4 } as const;
const INDEX = { min: 1.1, max: 2.5 } as const;
/** The preview: the eye sinks from 0.5 m to 3.5 m and comes up again in this long, s. */
const PREVIEW_CYCLE_S = 12;

/**
 * The window to the sky (`experiments.window`): a diver's eye under calm
 * water, the sky's rays bent in and the mirror's rays beyond, and the view
 * looking up, from the browser port (`simulate/window.ts`, held to the engine
 * by `simulate.test.ts`). No route: the pool comes with the defaults.
 */
export function WindowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setPool] = useState<Pool | null>(null);
  const pool = built ?? defaults.data?.window ?? null;
  const held = useHeld();
  const change = (next: Pool) => {
    setPool(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="window"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.window.at.dive")}</p>
          <p>{t("experiments.window.at.mirror")}</p>
          <p>{t("experiments.window.at.name")}</p>
        </>
      }
      whatHappens={<WindowModel />}
      computed={<WindowComputed />}
      sweetSpot={pool ? <WindowTrick pool={pool} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !pool ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WindowPlay pool={pool} onPool={change} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The eye sinking and rising: the window on the surface grows and shrinks, its angle the same. */
export function WindowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.window;
  return data ? <WindowPlay pool={data} preview paused={paused} /> : <PreviewPending />;
}

/** The rim enlarged: from inside blue's rim to past red's, coloured as the eye
 *  sees it, the two rims marked in their colours. */
function RimStrip({ pool }: { pool: Pool }) {
  const { t } = useTranslation();
  const f = figures(pool);
  const from = f.blue_rim_deg - STRIP.inside_deg;
  const to = f.red_rim_deg + STRIP.past_deg;
  const x = (deg: number) => ((deg - from) / (to - from)) * STRIP.width;
  const columns = useMemo(() => {
    const span = to - from;
    return Array.from({ length: STRIP.columns }, (_, i) => colourAt(pool, from + (span * (i + 0.5)) / STRIP.columns));
  }, [pool, from, to]);
  const w = STRIP.width / STRIP.columns;
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${STRIP.height}`}
      role="img"
      aria-label={t("experiments.window.strip_view")}
      className="mx-auto w-full max-w-xs rounded border border-subtle"
    >
      {columns.map((colour, i) => (
        <rect key={i} x={i * w} y={0} width={w} height={STRIP.height} fill={colour} shapeRendering="crispEdges" />
      ))}
      {[
        { deg: f.blue_rim_deg, colour: "#4f7dff" },
        { deg: f.red_rim_deg, colour: "#ff4d4d" },
      ].map((m) => (
        <line key={m.colour} x1={x(m.deg)} y1={0} x2={x(m.deg)} y2={8} stroke={m.colour} strokeWidth={2} />
      ))}
    </svg>
  );
}

function WindowPlay({
  pool,
  onPool,
  held,
  preview = false,
  paused = false,
}: { pool: Pool; onPool?: (next: Pool) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [time, setTime] = useState(0);
  // A check case's "Set it up": the case's pool, the eye where the case has it.
  useCheckSetting("window", (setting) => {
    if (preview) return false;
    const bottom = settingNumber(setting, "bottom_m", pool.bottom_m);
    onPool?.({
      eye_m: clamp(settingNumber(setting, "eye_m", pool.eye_m), EYE_GAP_M, bottom - EYE_GAP_M),
      bottom_m: bottom,
      index: settingNumber(setting, "index", pool.index),
      dispersion_nm2: settingNumber(setting, "dispersion_nm2", pool.dispersion_nm2),
    });
    return true;
  });
  // Only a preview runs a clock: the eye sinks and rises.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shown: Pool = preview ? { ...pool, eye_m: 2 - 1.5 * Math.cos((2 * Math.PI * time) / PREVIEW_CYCLE_S) } : pool;
  const views = (
    <div className="view-group grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
      <figure className="space-y-1">
        <SectionView pool={shown} onPool={preview ? undefined : onPool} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.window.play.section_caption")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <UpView pool={shown} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.window.play.up_caption")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview) return views;

  const f = figures(shown);
  const kind = KINDS.find((k) => MATERIALS[k].dispersion_nm2 === shown.dispersion_nm2) ?? null;
  const answer = !(held?.shown ?? true);
  const status = t("experiments.window.play.status", {
    depth: formatNumber(shown.eye_m, 2, locale),
    diameter: formatNumber(f.diameter_m, 2, locale),
    across: formatNumber(f.across_deg, 1, locale),
  });
  return (
    <WidgetCard title={t("experiments.window.play.title")} hint={t("experiments.window.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.window.play.depth")}
            unit="m"
            value={shown.eye_m}
            min={EYE_GAP_M}
            max={shown.bottom_m - EYE_GAP_M}
            step={DEPTH_STEP_M}
            digits={2}
            hint={t("experiments.window.play.depth_hint")}
            onChange={(v) => onPool?.({ ...pool, eye_m: clamp(v, EYE_GAP_M, pool.bottom_m - EYE_GAP_M) })}
          />
          <ToggleGroup
            label={t("experiments.window.play.material")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kind ?? ""}
            onChange={(v: string) => onPool?.({ ...pool, ...MATERIALS[v as Material] })}
            options={KINDS.map((k) => ({ value: k, label: t(`experiments.window.play.materials.${k}`) }))}
          />
          <SliderField
            label={t("experiments.window.play.index")}
            unit=""
            value={shown.index}
            min={INDEX.min}
            max={INDEX.max}
            step={0.001}
            digits={3}
            hint={t("experiments.window.play.index_hint")}
            onChange={(v) => onPool?.({ ...pool, index: clamp(v, INDEX.min, INDEX.max) })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          {views}
          <figure className="space-y-1">
            <RimStrip pool={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.window.play.strip_caption", {
                blue: formatNumber(BLUE_NM, 0, locale),
                red: formatNumber(RED_NM, 0, locale),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {held ? (
            <HeldAnswer held={held}>
              <div className="space-y-1" role="status">
                <p className="text-sm font-medium text-primary">{status}</p>
                <p className="text-sm text-secondary">
                  {t("experiments.window.play.mirror_line", { from: formatNumber(f.mirror_from_m, 1, locale) })}
                </p>
              </div>
            </HeldAnswer>
          ) : null}
          <Figures
            tiles={[
              {
                key: "diameter",
                label: t("experiments.window.figures.diameter"),
                value: f.diameter_m,
                digits: 2,
                unit: "m",
                held: answer,
              },
              {
                key: "across",
                label: t("experiments.window.figures.across"),
                value: f.across_deg,
                digits: 1,
                unit: "°",
                held: answer,
              },
              {
                key: "critical",
                label: t("experiments.window.figures.critical"),
                value: f.critical_deg,
                digits: 1,
                unit: "°",
              },
              {
                key: "low_sky",
                label: t("experiments.window.figures.low_sky"),
                value: f.low_sky_deg,
                digits: 2,
                unit: "°",
              },
              {
                key: "straight_up",
                label: t("experiments.window.figures.straight_up"),
                value: f.straight_up * 100,
                digits: 1,
                unit: "%",
              },
              {
                key: "fringe",
                label: t("experiments.window.figures.fringe"),
                value: f.fringe_deg,
                digits: 2,
                unit: "°",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
