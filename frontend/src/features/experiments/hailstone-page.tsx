import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HailstoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hailstone";
import { ExhibitFrame } from "./exhibit-frame";
import { HailstoneComputed, HailstoneModel, HailstoneTrick } from "./hailstone-sections";
import { EnergyChart, FALL_M, FallView, digitsFor, energyText, speedText, widthText } from "./hailstone-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DRAG, STONE_CM, figures, type Hail, type HailFigures } from "./simulate/hailstone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's seconds in a second of the reader's: four times slower than the fall. */
const FILM_S = 0.25;
/** The preview's stones, wide enough for a dent one sees, and how long it then stands, in the film's seconds. */
const PREVIEW = { stone_cm: 8, other_cm: 4, rest_s: 0.75 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A width to the slider's half centimetre: two widths that differ then also read differently. */
const width = (v: number) => clamp(Math.round(2 * v) / 2, STONE_CM);

/**
 * The hailstone and the dent (`experiments.hailstone`): two balls of ice on a sheet of aluminium, from the browser port
 * (`simulate/hailstone.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HailstonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hailstone as HailstoneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hailstone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hailstone.at.stones")}</p>
          <p>{t("experiments.hailstone.at.play")}</p>
        </>
      }
      whatHappens={<HailstoneModel />}
      computed={<HailstoneComputed />}
      sweetSpot={<HailstoneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HailstonePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A large stone and one half as wide, again and again, for the overview. */
export function HailstonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hailstone as HailstoneRequest | undefined;
  return start ? (
    <HailstonePlay
      start={{ ...start, stone_cm: PREVIEW.stone_cm, other_cm: PREVIEW.other_cm }}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

/** How many times as much: whole from a hundred on, else three telling figures and no naught at the end. */
function timesText(value: number, locale: string): string {
  const digits = value < 100 ? digitsFor(value, 3) : 0;
  const least = [0, 1, 2].find((d) => Math.abs(Number(value.toFixed(d)) - value) < 1e-9);
  return formatNumber(value, Math.min(digits, least ?? digits), locale);
}

/** The wider stone against the narrower one, or that both are the same. */
function useStatus(hail: Hail, shown: HailFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  if (hail.stone_cm === hail.other_cm) return t("experiments.hailstone.play.status.same");
  const times = (value: number) => timesText(value, locale);
  return t("experiments.hailstone.play.status.differs", {
    big: widthText(Math.max(hail.stone_cm, hail.other_cm), locale),
    small: widthText(Math.min(hail.stone_cm, hail.other_cm), locale),
    wide: times(shown.times_wide),
    mass: times(shown.times_mass),
    speed: times(shown.times_speed),
    energy: times(shown.times_energy),
  });
}

function HailstoneSliders({ hail, onHail }: { hail: Hail; onHail: (next: Hail) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hailstone.play.${key}`);
  return (
    <>
      <SliderField
        label={p("stone")}
        unit="cm"
        value={hail.stone_cm}
        min={STONE_CM[0]}
        max={STONE_CM[1]}
        step={0.5}
        digits={1}
        hint={p("stone_hint")}
        onChange={(v) => onHail({ ...hail, stone_cm: width(v) })}
      />
      <SliderField
        label={p("other")}
        unit="cm"
        value={hail.other_cm}
        min={STONE_CM[0]}
        max={STONE_CM[1]}
        step={0.5}
        digits={1}
        hint={p("other_hint")}
        onChange={(v) => onHail({ ...hail, other_cm: width(v) })}
      />
      <SliderField
        label={p("drag")}
        unit=""
        value={hail.drag}
        min={DRAG[0]}
        max={DRAG[1]}
        step={0.05}
        digits={2}
        hint={p("drag_hint")}
        onChange={(v) => onHail({ ...hail, drag: clamp(v, DRAG) })}
      />
    </>
  );
}

/** The reader's stone as it strikes, the one beside it in the notes. */
function HailstoneTiles({ shown }: { shown: HailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { stone, other } = shown;
  const tile = (key: string, value: number, digits: number, unit: string, beside: string) => ({
    key,
    label: t(`experiments.hailstone.play.${key}`),
    value,
    digits,
    unit,
    note: t("experiments.hailstone.play.beside", { value: beside }),
  });
  const telling = (key: string, mine: number, its: number, unit: string, sig = 3) =>
    tile(key, mine, digitsFor(mine, sig), unit, `${formatNumber(its, digitsFor(its, sig), locale)}\u00a0${unit}`);
  return (
    <Figures
      title={t("experiments.hailstone.play.tiles")}
      tiles={[
        telling("mass", stone.mass_g, other.mass_g, "g"),
        tile("speed", 3.6 * stone.speed_ms, 0, "km/h", speedText(other.speed_ms, locale)),
        telling("momentum", stone.momentum_ns, other.momentum_ns, "N·s"),
        tile("energy", stone.energy_j, digitsFor(stone.energy_j, 3), "J", energyText(other.energy_j, locale)),
        telling("dent", stone.dent_mm, other.dent_mm, "mm", 2),
        telling("nearly", stone.nearly_m, other.nearly_m, "m"),
      ]}
    />
  );
}

function HailstonePlay({ start, preview = false, paused = false }: { start: HailstoneRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [hail, setHail] = useState<Hail>(start);
  const shown = useMemo(() => figures(hail), [hail]);
  const status = useStatus(hail, shown);
  // The slower stone lands last. Until the reader starts the fall, both have landed and their dents show.
  const end = FALL_M / Math.min(shown.stone.speed_ms, shown.other.speed_ms) + 1e-6;
  const [picked, setPicked] = useState<number | null>(null);
  const clock = picked ?? end;
  const done = clock >= end;

  useFrameLoop(running, (dt) => {
    const next = clock + dt * FILM_S;
    if (next < end) setPicked(next);
    else if (preview) setPicked(next < end + PREVIEW.rest_s ? next : 0);
    else {
      setPicked(null);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && done) setPicked(0);
    setRunning(on);
  };
  /** Other stones: the film stops, and they have landed. */
  const change = (next: Hail) => {
    setRunning(false);
    setPicked(null);
    setHail(next);
  };

  useCheckSetting("hailstone", (setting) => {
    if (preview) return false;
    change({
      stone_cm: width(settingNumber(setting, "stone_cm", hail.stone_cm)),
      other_cm: width(settingNumber(setting, "other_cm", hail.other_cm)),
      drag: settingNumber(setting, "drag", hail.drag),
    });
    return true;
  });

  const scene = <FallView hail={hail} shown={shown} clock_s={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.hailstone.${key}`);
  const twice = 2 * hail.other_cm;
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={picked !== null && !done} onRunningChange={go} />
          <RestartButton onClick={() => setPicked(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={twice > STONE_CM[1] || hail.stone_cm === twice}
            onClick={() => change({ ...hail, stone_cm: twice })}
          >
            {p("play.double")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
            <EnergyChart hail={hail} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HailstoneSliders hail={hail} onHail={change} />
          <HailstoneTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
