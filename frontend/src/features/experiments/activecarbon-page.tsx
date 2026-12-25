import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ActivecarbonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ActivecarbonComputed, ActivecarbonModel, ActivecarbonTrick } from "./activecarbon-sections";
import { digitsFor, FilterView } from "./activecarbon-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/activecarbon";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOUNDS, CLEAN_SHARE, figures, SPAN, type Filter, type FilterFigures } from "./simulate/activecarbon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** All the water runs through in this long on the page, s. */
const PLAY_S = 9;
/** Where the page opens, in fillings: the front half-way down, the water still clear. */
const OPENING = 0.5;
/** The preview rests this long on the used-up filter, in fillings. */
const PREVIEW_REST = 0.3;

const clamp = (v: number, [low, high]: [number, number]) => Math.min(high, Math.max(low, v));

/**
 * A football pitch in a spoon (`experiments.activecarbon`): a filter of finely hollowed charcoal, its wall as a football pitch,
 * and the blue water it cleans until the wall is covered, from the browser port (`simulate/activecarbon.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ActivecarbonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.activecarbon as ActivecarbonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="activecarbon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.activecarbon.at.spoon")}</p>
          <p>{t("experiments.activecarbon.at.you")}</p>
        </>
      }
      whatHappens={<ActivecarbonModel />}
      computed={<ActivecarbonComputed />}
      sweetSpot={<ActivecarbonTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CarbonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The filter filling up again and again, for the overview. */
export function ActivecarbonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.activecarbon as ActivecarbonRequest | undefined;
  return start ? <CarbonPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What comes out of this filter, in a sentence. */
function Status({ f }: { f: FilterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o: Record<string, string>) => t(`experiments.activecarbon.play.${key}`, o);
  const short = f.clean_days < 2;
  const lasts = short ? 24 * f.clean_days : f.clean_days;
  const area = formatNumber(f.area_m2, digitsFor(f.area_m2), locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {f.leak >= CLEAN_SHARE
        ? p("status.leak", { area, leak: formatNumber(100 * f.leak, 0, locale) })
        : p("status.clean", {
            area,
            clean: formatNumber(f.clean_l, digitsFor(f.clean_l), locale),
            time: p(short ? "hours" : "days", { n: formatNumber(lasts, 1, locale) }),
          })}
    </p>
  );
}

function Tiles({ f }: { f: FilterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.activecarbon.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "gram", label: p("gram_m2"), value: f.gram_m2, digits: digitsFor(f.gram_m2), unit: "m²" },
        { key: "area", label: p("area_m2"), value: f.area_m2, digits: digitsFor(f.area_m2), unit: "m²" },
        {
          key: "full",
          label: p("full_mg"),
          value: f.full_mg,
          digits: digitsFor(f.full_mg),
          unit: "mg",
          note: p("cover", { cover: formatNumber(100 * f.cover, 0, locale) }),
        },
        { key: "clean", label: p("clean_l"), value: f.clean_l, digits: digitsFor(f.clean_l), unit: "L" },
      ]}
    />
  );
}

function CarbonPlay({ start, preview = false, paused = false }: { start: Filter } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [filter, setFilter] = useState<Filter>(start);
  /** The water that has run, in fillings of the filter; the preview counts on a little, to rest. */
  const [filled, setFilled] = useState<number>(preview ? 0 : OPENING);
  const f = useMemo(() => figures(filter), [filter]);
  const over = filled >= SPAN;
  const fresh = filled === OPENING;

  useFrameLoop(running && (preview || !over), (dt) =>
    setFilled((was) => {
      const next = was + (SPAN * dt) / PLAY_S;
      if (preview) return was > SPAN + PREVIEW_REST ? 0 : next;
      return Math.min(SPAN, next);
    }),
  );

  /** Run: on from here, or with fresh charcoal where the last is used up or none was started yet. */
  const run = (on: boolean) => {
    if (on && (over || fresh)) setFilled(0);
    setRunning(on);
  };

  // A check case's "Set it up": its filter.
  useCheckSetting("activecarbon", (setting) => {
    if (preview) return false;
    setFilter({
      pore_nm: clamp(settingNumber(setting, "pore_nm", filter.pore_nm), BOUNDS.pore_nm),
      carbon_g: clamp(settingNumber(setting, "carbon_g", filter.carbon_g), BOUNDS.carbon_g),
      dye_mg_l: clamp(settingNumber(setting, "dye_mg_l", filter.dye_mg_l), BOUNDS.dye_mg_l),
    });
    return true;
  });

  const scene = <FilterView filter={filter} filled={Math.min(SPAN, filled)} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.activecarbon.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={filled > 0 && !over && !fresh} />
          <RestartButton onClick={() => setFilled(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { limit: formatNumber(100 * CLEAN_SHARE, 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status f={f} />
          <SliderField
            label={p("pore_nm")}
            unit="nm"
            value={filter.pore_nm}
            min={BOUNDS.pore_nm[0]}
            max={BOUNDS.pore_nm[1]}
            step={0.1}
            digits={filter.pore_nm < 10 ? 2 : 0}
            marks={[1, 10, 100]}
            log
            hint={p("pore_nm_hint")}
            onChange={(v) => setFilter({ ...filter, pore_nm: clamp(v, BOUNDS.pore_nm) })}
          />
          <SliderField
            label={p("carbon_g")}
            unit="g"
            value={filter.carbon_g}
            min={BOUNDS.carbon_g[0]}
            max={BOUNDS.carbon_g[1]}
            step={0.5}
            digits={1}
            marks={[6]}
            hint={p("carbon_g_hint")}
            onChange={(v) => setFilter({ ...filter, carbon_g: clamp(v, BOUNDS.carbon_g) })}
          />
          <SliderField
            label={p("dye_mg_l")}
            unit="mg/L"
            value={filter.dye_mg_l}
            min={BOUNDS.dye_mg_l[0]}
            max={BOUNDS.dye_mg_l[1]}
            step={1}
            digits={1}
            marks={[10]}
            log
            hint={p("dye_mg_l_hint")}
            onChange={(v) => setFilter({ ...filter, dye_mg_l: clamp(v, BOUNDS.dye_mg_l) })}
          />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
