import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { AsteroidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { AsteroidComputed, AsteroidModel, AsteroidTrick } from "./asteroid-sections";
import { FILM_S, lateText, SceneView, ShiftChart } from "./asteroid-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/asteroid";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BETA, DART_KG, EARTH_KM, figures, type AsteroidFigures, type Nudge } from "./simulate/asteroid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's bounds: years ahead, the probe in kg, the asteroid in m, β. */
const YEARS = { lowest: 1, highest: 50 } as const;
const PROBE_KG = { lowest: 100, highest: 10_000 } as const;
const SIZE_M = { lowest: 50, highest: 1000 } as const;
const BETAS = { lowest: 1, highest: 6 } as const;
/** DART's hit ten years ahead, the same 32 years ahead, and a heavier probe ten years ahead. */
const LIKE = {
  late: { years: 10, probe_kg: DART_KG, size_m: 150, beta: BETA },
  early: { years: 32, probe_kg: DART_KG, size_m: 150, beta: BETA },
  heavy: { years: 10, probe_kg: 1900, size_m: 150, beta: BETA },
} as const satisfies Record<string, Nudge>;
type LikeName = keyof typeof LIKE;
const LIKE_NAMES = Object.keys(LIKE) as LikeName[];
/** The preview holds the finished picture so long before the asteroid comes again, s. */
const PREVIEW_HOLDS_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const same = (a: Nudge, b: Nudge) =>
  a.years === b.years && a.probe_kg === b.probe_kg && a.size_m === b.size_m && a.beta === b.beta;

/** The nudge a check case asks for, over the reader's. */
function nudgeFrom(current: Nudge, setting: CheckSetting): Nudge {
  return {
    years: settingNumber(setting, "years", current.years),
    probe_kg: settingNumber(setting, "probe_kg", current.probe_kg),
    size_m: settingNumber(setting, "size_m", current.size_m),
    beta: settingNumber(setting, "beta", current.beta),
  };
}

/**
 * A nudge, years ahead (`experiments.asteroid`): a probe hits an asteroid on its way to the earth,
 * and the years make a miss of it or do not, from the browser port (`simulate/asteroid.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AsteroidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.asteroid as AsteroidRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="asteroid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.asteroid.at.rock")}</p>
          <p>{t("experiments.asteroid.at.play")}</p>
          <p>{t("experiments.asteroid.at.real")}</p>
        </>
      }
      whatHappens={<AsteroidModel />}
      computed={<AsteroidComputed />}
      sweetSpot={<AsteroidTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AsteroidPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The asteroid past the earth, then coming again and again, for the overview: hit 32 years ahead. */
export function AsteroidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const start = defaults.data?.asteroid as AsteroidRequest | undefined;
  if (!start) return <PreviewPending />;
  const into = clock % (PREVIEW_HOLDS_S + FILM_S);
  const at = into < PREVIEW_HOLDS_S ? FILM_S : into - PREVIEW_HOLDS_S;
  return <SceneView shown={figures({ ...start, years: LIKE.early.years })} at={at} />;
}

/** What the reader is told: hit or miss, by how much, what would be enough, and whether the rock holds. */
function useStatus(shown: AsteroidFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o: Record<string, string>) => t(`experiments.asteroid.play.status.${key}`, o);
  const late = lateText(shown.late_s, locale, t);
  const lines = [
    shown.misses
      ? p("misses", { late, above: formatSig(shown.nearest_km - EARTH_KM, locale, 2) })
      : p("hits", {
          late,
          enough: lateText((shown.late_s * shown.needed_km) / shown.aside_km, locale, t),
          years: formatSig(Math.ceil(shown.enough_years), locale, shown.enough_years < 1000 ? 3 : 2),
        }),
  ];
  if (shown.shatters) lines.push(p("shatters", { energy: formatSig(shown.energy_j_kg, locale, 2) }));
  return lines.join(" ");
}

/** Two figures of a number, with as many decimals as they need. */
function roughly(v: number): Pick<Tile, "value" | "digits"> {
  return { value: Number(v.toPrecision(2)), digits: Math.max(0, 1 - Math.floor(Math.log10(v))) };
}

/** The same, rounded up: a least mass rounded down would, set on the slider, still be a hit. */
function roundedUp(v: number): Pick<Tile, "value" | "digits"> {
  const step = 10 ** (Math.floor(Math.log10(v)) - 1);
  return roughly(Math.ceil(v / step) * step);
}

function AsteroidReadings({ shown }: { shown: AsteroidFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.asteroid.play.${key}`);
  const years = Math.ceil(shown.enough_years);
  return (
    <Figures
      tiles={[
        { key: "push", label: p("push"), ...roughly(shown.push_mm_s), unit: "mm/s" },
        { key: "yearly", label: p("yearly"), ...roughly(shown.yearly_km), unit: "km" },
        { key: "behind", label: p("behind"), ...roughly(shown.behind_km), unit: "km" },
        {
          key: "enough_years",
          label: p("enough_years"),
          value: years < 1000 ? years : Number(years.toPrecision(2)),
          digits: 0,
          unit: p("years_unit"),
        },
        {
          key: "enough_kg",
          label: p("enough_kg"),
          ...roundedUp(shown.enough_kg),
          unit: "kg",
          note: p("enough_kg_note"),
        },
        { key: "energy", label: p("energy"), ...roughly(shown.energy_j_kg), unit: "J/kg" },
      ]}
    />
  );
}

/** When, how heavy, how big and how strongly the thrown-out rock helps, beside the views. */
function AsteroidSliders({ nudge, onNudge }: { nudge: Nudge; onNudge: (next: Nudge) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.asteroid.play.${key}`);
  return (
    <>
      <SliderField
        label={p("years")}
        unit={p("years_unit")}
        value={nudge.years}
        min={YEARS.lowest}
        max={YEARS.highest}
        step={1}
        digits={0}
        hint={p("years_hint")}
        onChange={(v) => onNudge({ ...nudge, years: Math.round(clamp(v, YEARS.lowest, YEARS.highest)) })}
      />
      <SliderField
        label={p("probe")}
        unit="kg"
        value={nudge.probe_kg}
        min={PROBE_KG.lowest}
        max={PROBE_KG.highest}
        step={1}
        digits={0}
        log
        marks={[DART_KG]}
        hint={p("probe_hint")}
        onChange={(v) => onNudge({ ...nudge, probe_kg: clamp(v, PROBE_KG.lowest, PROBE_KG.highest) })}
      />
      <SliderField
        label={p("size")}
        unit="m"
        value={nudge.size_m}
        min={SIZE_M.lowest}
        max={SIZE_M.highest}
        step={1}
        digits={0}
        log
        marks={[LIKE.late.size_m]}
        hint={p("size_hint")}
        onChange={(v) => onNudge({ ...nudge, size_m: clamp(v, SIZE_M.lowest, SIZE_M.highest) })}
      />
      <SliderField
        label={p("beta")}
        unit=""
        value={nudge.beta}
        min={BETAS.lowest}
        max={BETAS.highest}
        step={0.1}
        digits={1}
        marks={[BETA]}
        hint={p("beta_hint")}
        onChange={(v) => onNudge({ ...nudge, beta: clamp(v, BETAS.lowest, BETAS.highest) })}
      />
    </>
  );
}

function AsteroidPlay({ start }: { start: Nudge }) {
  const { t } = useTranslation();
  const [nudge, setNudge] = useState(start);
  // Seconds into the film; the page opens at its end, the asteroid where its way leads.
  const [at, setAt] = useState(FILM_S);
  const coming = at < FILM_S;
  const shown = figures(nudge);
  const status = useStatus(shown);

  useFrameLoop(coming, (dt) => setAt((s) => Math.min(FILM_S, s + dt)));

  /** Another nudge: where it leads at once, no film left running for the one before. */
  const change = (next: Nudge) => {
    setAt(FILM_S);
    setNudge(next);
  };

  // A check case's "Set it up": its whole nudge.
  useCheckSetting("asteroid", (setting) => {
    change(nudgeFrom(nudge, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.asteroid.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={() => setAt(coming ? FILM_S : 0)}>
          {p(coming ? "skip" : "arrive")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<LikeName | "">
            label={p("like")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={LIKE_NAMES.find((name) => same(LIKE[name], nudge)) ?? ""}
            onChange={(name) => name && change(LIKE[name])}
            options={LIKE_NAMES.map((name) => ({ value: name, label: p(`likes.${name}`) }))}
          />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView shown={shown} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShiftChart nudge={nudge} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.asteroid.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AsteroidSliders nudge={nudge} onNudge={change} />
          <AsteroidReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
