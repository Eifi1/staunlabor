import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CraterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CraterComputed, CraterModel, CraterTrick } from "./crater-sections";
import { CraterView, FILM_S, lengthText, WidthChart } from "./crater-views";
import { CHECKS } from "./checks/crater";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, GROUNDS, STUFFS, type CraterFigures, type Ground, type Impact, type Stuff } from "./simulate/crater";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's bounds: across in m, the speed in km/s, the slant in degrees. */
const ACROSS_M = { lowest: 30, highest: 20_000 } as const;
const SPEED_KM_S = { lowest: 5, highest: 72 } as const;
const ANGLE_DEG = { lowest: 15, highest: 90 } as const;
/** Three real craters as the rule's authors reckon them through (their Table 6), the speed at the ground. */
const LIKE = {
  arizona: { stuff: "iron", diameter_m: 40, speed_km_s: 10, angle_deg: 45, ground: "sediment" },
  ries: { stuff: "stone", diameter_m: 1750, speed_km_s: 20, angle_deg: 45, ground: "crystalline" },
  chicxulub: { stuff: "stone", diameter_m: 18_000, speed_km_s: 20, angle_deg: 45, ground: "crystalline" },
} as const satisfies Record<string, Impact>;
type LikeName = keyof typeof LIKE;
const LIKE_NAMES = Object.keys(LIKE) as LikeName[];
const STUFF_NAMES = Object.keys(STUFFS) as Stuff[];
const GROUND_NAMES = Object.keys(GROUNDS) as Ground[];
/** The preview holds the crater so long before a stone comes again, s. */
const PREVIEW_HOLDS_S = 3;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Two figures of a number that is known no better. */
const roughly = (v: number) => Number(v.toPrecision(2));

const same = (a: Impact, b: Impact) =>
  a.stuff === b.stuff &&
  a.ground === b.ground &&
  a.diameter_m === b.diameter_m &&
  a.speed_km_s === b.speed_km_s &&
  a.angle_deg === b.angle_deg;

/** The impact a check case asks for, over the reader's. */
function impactFrom(current: Impact, setting: CheckSetting): Impact {
  return {
    stuff: STUFF_NAMES.find((name) => name === setting.stuff) ?? current.stuff,
    ground: GROUND_NAMES.find((name) => name === setting.ground) ?? current.ground,
    diameter_m: settingNumber(setting, "diameter_m", current.diameter_m),
    speed_km_s: settingNumber(setting, "speed_km_s", current.speed_km_s),
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
  };
}

/**
 * A crater far bigger than its stone (`experiments.crater`): a body from space, the hole it
 * opens and the crater that stays, from the browser port (`simulate/crater.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CraterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.crater as CraterRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="crater"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crater.at.stone")}</p>
          <p>{t("experiments.crater.at.play")}</p>
          <p>{t("experiments.crater.at.rule")}</p>
        </>
      }
      whatHappens={<CraterModel />}
      computed={<CraterComputed />}
      sweetSpot={<CraterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CraterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The crater, then the stone that leaves it, again and again, for the overview. */
export function CraterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const impact = defaults.data?.crater as CraterRequest | undefined;
  if (!impact) return <PreviewPending />;
  const into = clock % (PREVIEW_HOLDS_S + FILM_S);
  const at = into < PREVIEW_HOLDS_S ? FILM_S : into - PREVIEW_HOLDS_S;
  return <CraterView impact={impact} shown={figures(impact)} at={at} />;
}

/** What the reader is told: how wide the crater is, how well that is known, its shape, and whether such a
 *  body gets here at all. */
function statusOf(p: Say, impact: Impact, shown: CraterFigures, locale: string): string {
  const lines = [
    p("status.wide", {
      body: lengthText(impact.diameter_m, locale, 3),
      crater: lengthText(shown.crater_m, locale),
      times: formatNumber(shown.times, shown.times < 9.95 ? 1 : 0, locale),
    }),
    p("status.range", { least: lengthText(shown.least_m, locale), most: lengthText(shown.most_m, locale) }),
    p(shown.caved_in ? "status.caved" : "status.bowl"),
  ];
  if (shown.breaks) lines.push(p("status.breaks"));
  return lines.join(" ");
}

function CraterReadings({ shown }: { shown: CraterFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crater.play.${key}`);
  const across = (m: number): Pick<Tile, "value" | "digits" | "unit"> => {
    const value = m >= 1e5 ? Number(m.toPrecision(3)) : roughly(m);
    if (value < 1000) return { value, digits: 0, unit: "m" };
    return { value: value / 1000, digits: value < 10_000 ? 1 : 0, unit: "km" };
  };
  /** A great number in its own unit, or in one a thousand or a million times larger. */
  const inUnits = (
    v: number,
    larger: number,
    small: string,
    large: string,
  ): Pick<Tile, "value" | "digits" | "unit"> => {
    const [value, unit] = v < larger ? [v, small] : [v / larger, large];
    return { value: roughly(value), digits: value < 9.95 ? 1 : 0, unit };
  };
  return (
    <Figures
      tiles={[
        { key: "crater", label: p("crater"), ...across(shown.crater_m) },
        { key: "first", label: p("first"), ...across(shown.first_m) },
        { key: "depth", label: p("depth"), ...across(shown.depth_m) },
        { key: "energy", label: p("energy"), ...inUnits(shown.megatons, 1000, p("mt"), p("gt")) },
        { key: "tnt", label: p("tnt"), value: shown.tnt_times, digits: 0 },
        { key: "years", label: p("years"), ...inUnits(shown.years, 1e6, p("a"), p("ma")), note: p("years_note") },
      ]}
    />
  );
}

/** A real crater to begin with, what strikes and what it strikes, over the views. */
function CraterChoices({ impact, onImpact }: { impact: Impact; onImpact: (next: Impact) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crater.play.${key}`);
  return (
    <>
      <ToggleGroup<LikeName | "">
        label={p("like")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={LIKE_NAMES.find((name) => same(LIKE[name], impact)) ?? ""}
        onChange={(name) => name && onImpact(LIKE[name])}
        options={LIKE_NAMES.map((name) => ({ value: name, label: p(`likes.${name}`) }))}
      />
      <ToggleGroup<Stuff>
        label={p("stuff")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={impact.stuff}
        onChange={(stuff) => onImpact({ ...impact, stuff })}
        options={STUFF_NAMES.map((name) => ({ value: name, label: p(`stuffs.${name}`) }))}
      />
      <ToggleGroup<Ground>
        label={p("ground")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={impact.ground}
        onChange={(ground) => onImpact({ ...impact, ground })}
        options={GROUND_NAMES.map((name) => ({ value: name, label: p(`grounds.${name}`) }))}
      />
    </>
  );
}

/** Size, speed and slant, beside the views. */
function CraterSliders({ impact, onImpact }: { impact: Impact; onImpact: (next: Impact) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crater.play.${key}`);
  return (
    <>
      <SliderField
        label={p("across")}
        unit="m"
        value={impact.diameter_m}
        min={ACROSS_M.lowest}
        max={ACROSS_M.highest}
        step={1}
        digits={0}
        log
        marks={LIKE_NAMES.map((name) => LIKE[name].diameter_m)}
        hint={p("across_hint")}
        onChange={(v) => onImpact({ ...impact, diameter_m: clamp(v, ACROSS_M.lowest, ACROSS_M.highest) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={impact.speed_km_s}
        min={SPEED_KM_S.lowest}
        max={SPEED_KM_S.highest}
        step={0.1}
        digits={1}
        marks={[10, 20]}
        hint={p("speed_hint")}
        onChange={(v) => onImpact({ ...impact, speed_km_s: clamp(v, SPEED_KM_S.lowest, SPEED_KM_S.highest) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={impact.angle_deg}
        min={ANGLE_DEG.lowest}
        max={ANGLE_DEG.highest}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("angle_hint")}
        onChange={(v) => onImpact({ ...impact, angle_deg: clamp(v, ANGLE_DEG.lowest, ANGLE_DEG.highest) })}
      />
    </>
  );
}

function CraterPlay({ start }: { start: Impact }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [impact, setImpact] = useState(start);
  // Seconds into the film; at its end the crater stands as it stays, which is how the page opens.
  const [at, setAt] = useState(FILM_S);
  const falling = at < FILM_S;
  const shown = figures(impact);

  useFrameLoop(falling, (dt) => setAt((s) => Math.min(FILM_S, s + dt)));

  /** Another stone: its crater at once, no film left running for the one before. */
  const change = (next: Impact) => {
    setAt(FILM_S);
    setImpact(next);
  };

  // A check case's "Set it up": its whole impact.
  useCheckSetting("crater", (setting) => {
    change(impactFrom(impact, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.crater.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={() => setAt(falling ? FILM_S : 0)}>
          {p(falling ? "skip" : "strike")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CraterChoices impact={impact} onImpact={change} />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {statusOf(p, impact, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CraterView impact={impact} shown={shown} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WidthChart impact={impact} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.crater.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CraterSliders impact={impact} onImpact={change} />
          <CraterReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
