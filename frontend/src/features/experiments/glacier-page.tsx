import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { GlacierRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glacier";
import { ExhibitFrame } from "./exhibit-frame";
import { GlacierComputed, GlacierModel, GlacierTrick } from "./glacier-sections";
import { SideView, TopView } from "./glacier-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, filmYears, MOST_KPA, speedMA, type Glacier, type GlacierFigures } from "./simulate/glacier";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the reader watches, years, and how long that takes on the page, seconds. */
const WATCHES = [5, 50, 500] as const;
type Watch = (typeof WATCHES)[number];
const RUN_S = 10;
/** The preview stands still a while at its end before it starts again. */
const PREVIEW_LOOP = 1.15;
/** The sliders' ends: the thickness in m, the slope and the temperature in degrees, the sliding in per cent. */
const THICK = { lowest: 50, highest: 1000 } as const;
const SLOPE = { lowest: 0.5, highest: 15 } as const;
const COLD = { lowest: -20, highest: 0 } as const;
const SLIDE = { lowest: 0, highest: 80 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Decimals for three figures of a value, at most three. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(v) || 1)), 0, 3);

/** The glacier a check case asks for; what it does not name stays as it is. */
function glacierFrom(current: Glacier, setting: CheckSetting): Glacier {
  const n = (key: Exclude<keyof Glacier, "valley">) => settingNumber(setting, key, current[key]);
  return {
    thickness_m: n("thickness_m"),
    slope_deg: n("slope_deg"),
    temperature_c: n("temperature_c"),
    slide_share: n("slide_share"),
    valley: setting.ground === "valley" ? true : setting.ground === "wide" ? false : current.valley,
  };
}

/** The shortest time to watch in which this glacier's surface comes half its thickness along. */
function watchFor(g: Glacier): Watch {
  return WATCHES.find((years) => speedMA(g, 0) * years >= g.thickness_m / 2) ?? 500;
}

/**
 * The glacier flows (`experiments.glacier`): ice on a slope, cut open along its
 * middle and seen from above, with stakes and stones that show how far it has
 * come, from the browser port (`simulate/glacier.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GlacierPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glacier as GlacierRequest | undefined;
  const [chosen, setChosen] = useState<Glacier | null>(null);
  const glacier = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="glacier"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glacier.at.solid")}</p>
          <p>{t("experiments.glacier.at.stones")}</p>
          <p>{t("experiments.glacier.at.page")}</p>
        </>
      }
      whatHappens={<GlacierModel />}
      computed={<GlacierComputed />}
      sweetSpot={<GlacierTrick />}
    >
      {defaults.isPending || !glacier ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlacierPlay glacier={glacier} onGlacier={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The page's glacier flowing for its five years, again and again, for the overview. */
export function GlacierPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glacier as GlacierRequest | undefined;
  if (!start) return <PreviewPending />;
  return <GlacierPlay glacier={start} preview paused={paused} />;
}

/** What the reader is told: how far the ice has come, what half the thickness
 *  did, and where the glacier is frozen to its bed or too thick for its slope. */
function useStatus(
  g: Glacier,
  shown: GlacierFigures,
  now: { years: string; at: number; out: boolean; running: boolean },
  before: number,
) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.glacier.play.status.${key}`, o);
  const n = (v: number) => formatSig(v, locale, 3);
  const told: string[] = [];
  if (before > 0) told.push(s("half", { now: n(shown.surface_m_a), before: n(before) }));
  if (now.running) {
    // The clock in the drawing counts the years; a line that changed with every
    // frame would leave a screen reader no time to finish it.
    told.push(s("running"));
  } else if (now.at === 0) {
    if (before === 0) told.push(s("start"));
  } else {
    const way = { years: now.years, top: n(shown.surface_m_a * now.at), foot: n(shown.slide_m_a * now.at) };
    told.push(s("moved", way));
    if (now.out) told.push(s("out"));
  }
  if (g.temperature_c < 0) told.push(s("frozen"));
  if (shown.bed_kpa > MOST_KPA) told.push(s("steep", { kpa: formatNumber(shown.bed_kpa, 0, locale) }));
  return told.join(" ");
}

/** What the reader sets of the glacier itself. */
function GlacierSliders({ glacier: g, onGlacier }: { glacier: Glacier; onGlacier: (next: Glacier) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glacier.play.${key}`);
  const frozen = g.temperature_c < 0;
  return (
    <>
      <SliderField
        label={p("thickness")}
        unit="m"
        value={g.thickness_m}
        min={THICK.lowest}
        max={THICK.highest}
        step={10}
        digits={0}
        hint={p("thickness_hint")}
        onChange={(v) => onGlacier({ ...g, thickness_m: clamp(v, THICK.lowest, THICK.highest) })}
      />
      <SliderField
        label={p("slope")}
        unit="°"
        value={g.slope_deg}
        min={SLOPE.lowest}
        max={SLOPE.highest}
        step={0.1}
        digits={1}
        hint={p("slope_hint")}
        onChange={(v) => onGlacier({ ...g, slope_deg: clamp(v, SLOPE.lowest, SLOPE.highest) })}
      />
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={g.temperature_c}
        min={COLD.lowest}
        max={COLD.highest}
        step={1}
        digits={0}
        hint={p("temperature_hint")}
        onChange={(v) => onGlacier({ ...g, temperature_c: clamp(v, COLD.lowest, COLD.highest) })}
      />
      <SliderField
        label={p("slide")}
        unit="%"
        value={frozen ? 0 : 100 * g.slide_share}
        min={SLIDE.lowest}
        max={SLIDE.highest}
        step={1}
        digits={0}
        disabled={frozen}
        hint={p("slide_hint")}
        onChange={(v) => onGlacier({ ...g, slide_share: clamp(v, SLIDE.lowest, SLIDE.highest) / 100 })}
      />
    </>
  );
}

function GlacierTiles({ shown }: { shown: GlacierFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glacier.play.${key}`);
  const tile = (key: string, value: number, unit: string, digits = digitsFor(value)) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("surface", shown.surface_m_a, p("per_year")),
        tile("day", shown.day_cm, "cm"),
        tile("creep", shown.creep_m_a, p("per_year")),
        tile("slides", shown.slide_m_a, p("per_year")),
        tile("halfway", shown.half_m_a, p("per_year")),
        tile("km", shown.km_years, p("years")),
        tile("bed", shown.bed_kpa, "kPa", 0),
        tile("tough", shown.bed_pa_s / 1e12, "10¹² Pa·s"),
      ]}
    />
  );
}

/** Where the ice lies and how long one watches it. */
function GlacierChoices({
  glacier: g,
  onGlacier,
  watch,
  onWatch,
}: {
  glacier: Glacier;
  onGlacier: (next: Glacier) => void;
  watch: Watch;
  onWatch: (next: Watch) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, number>) => t(`experiments.glacier.play.${key}`, o);
  return (
    <div className={`${SIDE.top} flex flex-wrap gap-4`}>
      <ToggleGroup
        label={p("ground")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={g.valley ? "valley" : "wide"}
        onChange={(v: string) => onGlacier({ ...g, valley: v === "valley" })}
        options={[
          { value: "valley", label: p("ground_valley") },
          { value: "wide", label: p("ground_wide") },
        ]}
      />
      <ToggleGroup
        label={p("watch")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(watch)}
        onChange={(v: string) => onWatch(WATCHES.find((years) => String(years) === v) ?? watch)}
        options={WATCHES.map((years) => ({ value: String(years), label: p("watch_years", { years }) }))}
      />
    </div>
  );
}

function GlacierPlay({
  glacier: g,
  onGlacier,
  preview = false,
  paused = false,
}: { glacier: Glacier; onGlacier?: (next: Glacier) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [watch, setWatch] = useState<Watch>(5);
  /** The years gone by; the preview's run on past the end and start again. */
  const [clock, setClock] = useState(0);
  /** The surface's speed before "Half as thick" was pressed, m a year; 0 when it was not the last thing done. */
  const [before, setBefore] = useState(0);
  const film = filmYears(g, watch);
  const years = Math.min(clock, film);

  useFrameLoop(running, (dt) => {
    const next = years + (dt * watch) / RUN_S;
    if (preview) {
      setClock((clock + (dt * watch) / RUN_S) % (PREVIEW_LOOP * film));
      return;
    }
    setClock(Math.min(film, next));
    if (next >= film) setRunning(false);
  });

  // A check case's "Set it up": its glacier, at the end of the time it needs to show itself.
  useCheckSetting("glacier", (setting) => {
    if (preview || !onGlacier) return false;
    const next = glacierFrom(g, setting);
    onGlacier(next);
    setBefore(0);
    setWatch(watchFor(next));
    setClock(watchFor(next));
    setRunning(false);
    return true;
  });

  const shown = figures(g);
  const told = formatNumber(years, watch === 5 ? 1 : 0, locale);
  const status = useStatus(g, shown, { years: told, at: years, out: years >= film && film < watch, running }, before);
  const scene = <SideView glacier={g} years={years} clock={t("experiments.glacier.scene.clock", { years: told })} />;
  if (preview || !onGlacier) return scene;

  const p = (key: string) => t(`experiments.glacier.play.${key}`);
  /** Run from the start again where the time is up. */
  const go = (on: boolean) => {
    if (on && years >= film) setClock(0);
    setRunning(on);
  };
  const change = (next: Glacier) => {
    setBefore(0);
    onGlacier(next);
  };
  const halve = () => {
    onGlacier({ ...g, thickness_m: g.thickness_m / 2 });
    setBefore(shown.surface_m_a);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={years > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button size="sm" disabled={g.thickness_m / 2 < THICK.lowest} onClick={halve}>
            {p("halve")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <GlacierChoices
          glacier={g}
          onGlacier={change}
          watch={watch}
          onWatch={(next) => {
            setWatch(next);
            setClock(0);
          }}
        />
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption_side")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <TopView glacier={g} years={years} />
            <figcaption className="text-center text-caption text-muted">
              {p(g.valley ? "caption_valley" : "caption_wide")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GlacierSliders glacier={g} onGlacier={change} />
          <GlacierTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
