import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ScalingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/scaling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ScalingComputed, ScalingModel, ScalingTrick } from "./scaling-sections";
import { AnimalView, FireView, digitsFor } from "./scaling-views";
import {
  BUILDS,
  ELEPHANT_KG,
  MOST_KG,
  MOUSE_KG,
  UPRIGHT_KG,
  figures,
  fit,
  type Animal,
  type Build,
  type ScalingFigures,
} from "./simulate/scaling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The safety slider's ends: Biewener's 2 to 4. */
const SAFETY = { lowest: 2, highest: 4 } as const;
/** The preview grows the mouse to the elephant in this many seconds, then holds. */
const PREVIEW_GROW_S = 5;
const PREVIEW_HOLD_S = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Just past a breaking mass, so the bones are seen to break there. */
const past = (kg: number) => Math.min(MOST_KG, kg * 1.001);
const isBuild = (v: unknown): v is Build => typeof v === "string" && (BUILDS as readonly string[]).includes(v);

/** A case's "Set it up": its mass, build and safety, the rest kept. */
function setupFrom(current: Animal, asked: CheckSetting): Animal {
  return {
    mass_kg: clamp(settingNumber(asked, "mass_kg", current.mass_kg), MOUSE_KG, MOST_KG),
    build: isBuild(asked.build) ? asked.build : current.build,
    safety: clamp(settingNumber(asked, "safety", current.safety), 1, 10),
  };
}

/**
 * Why the elephant has thick legs (`experiments.scaling`): Kleiber's mouse made
 * as heavy as an elephant in four builds, the load on its leg bones running,
 * its fire at rest and its pulse. Every number is the port's
 * (`simulate/scaling.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing is held: "Until it breaks" sets
 * the question's answer, and the gauge shows it as the slider moves.
 */
export function ScalingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.scaling as ScalingRequest | undefined) ?? null;
  const [chosen, setAnimal] = useState<Animal | null>(null);
  const animal = chosen ?? start;
  useCheckSetting("scaling", (asked: CheckSetting) => {
    if (!animal) return false;
    setAnimal(setupFrom(animal, asked));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="scaling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.scaling.at.stand")}</p>
          <p>{t("experiments.scaling.at.here")}</p>
          <p>{t("experiments.scaling.at.try")}</p>
        </>
      }
      whatHappens={<ScalingModel />}
      computed={<ScalingComputed />}
      sweetSpot={<ScalingTrick animal={animal} />}
    >
      {defaults.isPending || !animal ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ScalingPlay animal={animal} onAnimal={setAnimal} />
      )}
    </ExhibitFrame>
  );
}

/** What the reader is told: the mouse itself, bones that break, or bones that hold. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  a: Animal,
  f: ScalingFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, o?: Record<string, string>) => t(`experiments.scaling.play.status.${key}`, o);
  const s0 = n(a.safety, 1);
  if (f.ratio < 1.0001) return say("mouse", { s0 });
  if (f.breaks) return say("breaks", { s: n(f.stress, digitsFor(f.stress)), s0 });
  return say(a.build === "needed" ? "needed" : "holds", { s: n(f.stress, 2), left: n(f.safety, 2) });
}

/** The two sliders, the status and the figures, beside the views. */
function ScalingControls({
  animal,
  onAnimal,
  shown,
}: {
  animal: Animal;
  onAnimal: (next: Animal) => void;
  shown: ScalingFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.scaling.play.${key}`);
  const status = statusOf(t, animal, shown, locale);
  return (
    <>
      <SliderField
        label={p("mass")}
        unit="kg"
        value={animal.mass_kg}
        min={MOUSE_KG}
        max={MOST_KG}
        step={0.001}
        digits={digitsFor(animal.mass_kg)}
        log
        marks={[UPRIGHT_KG, ELEPHANT_KG]}
        hint={p("mass_hint")}
        readoutClassName="w-40"
        onChange={(v) => onAnimal({ ...animal, mass_kg: clamp(v, MOUSE_KG, MOST_KG) })}
      />
      <SliderField
        label={p("safety")}
        unit=""
        value={animal.safety}
        min={SAFETY.lowest}
        max={SAFETY.highest}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("safety_hint")}
        onChange={(v) => onAnimal({ ...animal, safety: clamp(v, SAFETY.lowest, SAFETY.highest) })}
      />
      <p className={`text-sm font-medium ${shown.breaks ? "text-danger" : "text-primary"}`} role="status">
        {status}
      </p>
      <ScalingFigureTiles shown={shown} />
    </>
  );
}

function ScalingFigureTiles({ shown }: { shown: ScalingFigures }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.scaling.play.figures.${key}`);
  const kg = shown.breaking_kg;
  return (
    <Figures
      tiles={[
        { key: "ratio", label: f("ratio"), value: shown.ratio, digits: 0 },
        { key: "length", label: f("length"), value: shown.length, digits: 1 },
        { key: "bone", label: f("bone"), value: shown.bone, digits: 1 },
        { key: "stress", label: f("stress"), value: shown.stress, digits: 2 },
        { key: "safety", label: f("safety"), value: shown.safety, digits: 2 },
        { key: "breaking", label: f("breaking"), value: kg, digits: kg === null ? 0 : digitsFor(kg), unit: "kg" },
        { key: "power", label: f("power"), value: shown.power_w, digits: digitsFor(shown.power_w), unit: "W" },
        { key: "per_kg", label: f("per_kg"), value: shown.per_kg_w, digits: digitsFor(shown.per_kg_w), unit: "W/kg" },
        {
          key: "food",
          label: f("food"),
          value: shown.food_kcal_day,
          digits: digitsFor(shown.food_kcal_day),
          unit: "kcal",
        },
        { key: "surface", label: f("surface"), value: shown.surface_w, digits: digitsFor(shown.surface_w), unit: "W" },
        { key: "pulse", label: f("pulse"), value: shown.pulse_per_min, digits: 0, unit: "/min" },
        { key: "beat", label: f("beat"), value: shown.beat_j_per_kg, digits: 2, unit: "J/kg" },
      ]}
    />
  );
}

function ScalingPlay({ animal, onAnimal }: { animal: Animal; onAnimal: (next: Animal) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.scaling.play.${key}`);
  const shown = useMemo(() => figures(animal), [animal]);
  const slope = useMemo(() => fit()[0], []);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onAnimal({ ...animal, mass_kg: MOUSE_KG })}>
            {p("mouse")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onAnimal({ ...animal, mass_kg: ELEPHANT_KG })}>
            {p("elephant")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.breaking_kg === null}
            onClick={() => shown.breaking_kg !== null && onAnimal({ ...animal, mass_kg: past(shown.breaking_kg) })}
          >
            {p("to_break")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("build")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={animal.build}
            onChange={(v: string) => isBuild(v) && onAnimal({ ...animal, build: v })}
            options={BUILDS.map((b) => ({ value: b, label: p(`builds.${b}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-lg space-y-2">
            <AnimalView animal={animal} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FireView animal={animal} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.scaling.chart.caption", { slope: formatNumber(slope, 3, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ScalingControls animal={animal} onAnimal={onAnimal} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The mouse grown to the elephant's mass in five seconds, built like a mouse, its legs breaking; held, and again. */
export function ScalingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.scaling as ScalingRequest | undefined;
  return start ? <ScalingPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function ScalingPreviewPlay({ start, paused }: { start: Animal; paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const span = PREVIEW_GROW_S + PREVIEW_HOLD_S;
  const into = Math.min(1, (time - Math.floor(time / span) * span) / PREVIEW_GROW_S);
  const animal: Animal = { ...start, build: "mouse", mass_kg: MOUSE_KG * (ELEPHANT_KG / MOUSE_KG) ** into };
  return <AnimalView animal={animal} shown={figures(animal)} />;
}
