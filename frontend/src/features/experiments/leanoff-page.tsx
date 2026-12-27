import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LeanoffRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/leanoff";
import { ExhibitFrame } from "./exhibit-frame";
import { LeanoffComputed, LeanoffModel, LeanoffTrick } from "./leanoff-sections";
import { BendView, LeanChart } from "./leanoff-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, GRIP, type LeanFigures, type Setup } from "./simulate/leanoff";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const SPEED = { lowest: 20, highest: 200 } as const;
const RADIUS = { lowest: 10, highest: 200 } as const;
const SHIFT = { lowest: -10, highest: 30 } as const;
const TYRE = { lowest: 0, highest: 31 } as const;
const HEIGHT = { lowest: 0.5, highest: 0.8 } as const;
/** The three ways to sit, cm to the inside of the bend. */
const SEATS: Readonly<Record<string, number>> = { outside: -10, inline: 0, inside: 15 };
/** How long the rider takes from one to another, s. */
const SLIDE_S = 0.8;
/** Closer to the bike's plane than this, cm, he sits in line with it. */
const IN_LINE_CM = 0.5;
/** The preview's rider slides off and back in this many seconds. */
const PREVIEW_S = 6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Number(v.toFixed(1));

/** The rider on his way from one seat to another, for `t` seconds already. */
interface Slide {
  from: number;
  to: number;
  t: number;
}

/** What a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    speed_kmh: settingNumber(setting, "speed_kmh", now.speed_kmh),
    radius_m: settingNumber(setting, "radius_m", now.radius_m),
    shift_cm: settingNumber(setting, "shift_cm", now.shift_cm),
    tyre_cm: settingNumber(setting, "tyre_cm", now.tyre_cm),
    height_m: settingNumber(setting, "height_m", now.height_m),
  };
}

/**
 * Leaning out of the bend (`experiments.leanoff`): a motorbike in a steady bend, how far it leans, what its tyres' width
 * adds and what a rider who hangs off takes back, from the browser port (`simulate/leanoff.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LeanoffPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leanoff as LeanoffRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="leanoff"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.leanoff.at.bend")}</p>
          <p>{t("experiments.leanoff.at.here")}</p>
        </>
      }
      whatHappens={<LeanoffModel />}
      computed={<LeanoffComputed />}
      sweetSpot={<LeanoffTrick start={start ?? null} shifts={SEATS} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeanoffPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The rider sliding off to the inside and back, for the overview. */
export function LeanoffPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leanoff as LeanoffRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const setup = { ...start, shift_cm: (SEATS.inside * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_S))) / 2 };
  return <BendView setup={setup} shown={figures(setup)} />;
}

/** Which of the page's sentences holds. */
function verdict(setup: Setup, shown: LeanFigures): string {
  if (setup.speed_kmh > shown.hold_kmh) return "slides";
  if (Math.abs(setup.shift_cm) < IN_LINE_CM) {
    return tenth(shown.inline_deg) === tenth(shown.ideal_deg) ? "even" : "inline";
  }
  if (setup.shift_cm < 0) return "outside";
  return tenth(shown.lean_deg) < 0 ? "away" : "inside";
}

function Status({ setup, shown }: { setup: Setup; shown: LeanFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const lean = tenth(shown.lean_deg);
  const inline = tenth(shown.inline_deg);
  const values: Record<string, string> = {
    lean: n(Math.abs(lean)),
    inline: n(inline),
    line: n(shown.ideal_deg),
    // Of the figures as they are shown, so that the sentence adds up.
    apart: n(Math.abs(inline - lean)),
    added: n(inline - tenth(shown.ideal_deg)),
    needs: n(shown.grip_needed, 2),
    grip: n(GRIP),
    kmh: n(shown.ridden_kmh, 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.leanoff.play.status.${verdict(setup, shown)}`, values)}
    </p>
  );
}

function BendSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.leanoff.play.${key}`);
  return (
    <>
      <SliderField
        label={p("shift")}
        unit="cm"
        value={setup.shift_cm}
        min={SHIFT.lowest}
        max={SHIFT.highest}
        step={0.5}
        digits={1}
        marks={[0, SEATS.inside]}
        hint={p("shift_hint")}
        onChange={(v) => onChange({ shift_cm: clamp(v, SHIFT.lowest, SHIFT.highest) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_kmh: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
      <SliderField
        label={p("radius")}
        unit="m"
        value={setup.radius_m}
        min={RADIUS.lowest}
        max={RADIUS.highest}
        step={1}
        digits={0}
        marks={[70]}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_m: clamp(v, RADIUS.lowest, RADIUS.highest) })}
      />
      <SliderField
        label={p("tyre")}
        unit="cm"
        value={setup.tyre_cm}
        min={TYRE.lowest}
        max={TYRE.highest}
        step={0.5}
        digits={1}
        marks={[16]}
        hint={p("tyre_hint")}
        onChange={(v) => onChange({ tyre_cm: clamp(v, TYRE.lowest, TYRE.highest) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        min={HEIGHT.lowest}
        max={HEIGHT.highest}
        step={0.01}
        digits={2}
        marks={[0.6]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT.lowest, HEIGHT.highest) })}
      />
    </>
  );
}

function LeanTiles({ setup, shown }: { setup: Setup; shown: LeanFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.leanoff.play.${key}`);
  const capped = setup.shift_cm > 0 && shown.faster_kmh >= shown.hold_kmh;
  return (
    <Figures
      tiles={[
        { key: "lean", label: p("lean"), value: shown.lean_deg, digits: 1, unit: "°" },
        { key: "inline", label: p("inline_lean"), value: shown.inline_deg, digits: 1, unit: "°" },
        {
          key: "faster",
          label: p("faster"),
          value: shown.faster_kmh,
          digits: 0,
          unit: "km/h",
          note: capped ? p("faster_note") : undefined,
        },
        { key: "grip", label: p("grip"), value: shown.grip_needed, digits: 2, note: p("grip_note") },
        { key: "hold", label: p("hold"), value: shown.hold_kmh, digits: 0, unit: "km/h" },
      ]}
    />
  );
}

function LeanoffPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.leanoff.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [slide, setSlide] = useState<Slide | null>(null);
  const shown = useMemo(() => figures(setup), [setup]);

  // A slider moved or a number typed ends the slide: the rider stays where the reader puts him.
  const change = (some: Partial<Setup>) => {
    setSlide(null);
    setSetup((was) => ({ ...was, ...some }));
  };
  const sit = (seat: string) => {
    const to = SEATS[seat];
    if (prefersReducedMotion(false)) change({ shift_cm: to });
    else setSlide({ from: setup.shift_cm, to, t: 0 });
  };

  useFrameLoop(slide !== null, (dt) => {
    if (!slide) return;
    const now = slide.t + dt;
    if (now >= SLIDE_S) {
      change({ shift_cm: slide.to });
      return;
    }
    const share = (1 - Math.cos((Math.PI * now) / SLIDE_S)) / 2;
    setSlide({ ...slide, t: now });
    setSetup((was) => ({ ...was, shift_cm: slide.from + share * (slide.to - slide.from) }));
  });

  // A check case's "Set it up": its bend, tyre, height and rider.
  useCheckSetting("leanoff", (setting) => {
    setSlide(null);
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  const target = slide ? slide.to : setup.shift_cm;
  const seat = Object.keys(SEATS).find((key) => SEATS[key] === target) ?? "";
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("seat")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={seat}
            onChange={sit}
            options={Object.keys(SEATS).map((key) => ({ value: key, label: p(`seats.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <BendView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LeanChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leanoff.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          <BendSliders setup={setup} onChange={change} />
          <LeanTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
