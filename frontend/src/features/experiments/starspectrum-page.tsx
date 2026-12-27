import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StarspectrumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/starspectrum";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ELECTRON_PA,
  figures,
  LINES,
  NAMES,
  TEMPERATURE_K,
  type Star,
  type StarFigures,
} from "./simulate/starspectrum";
import { SIDE } from "./stage";
import { StarspectrumComputed, StarspectrumModel, StarspectrumTrick } from "./starspectrum-sections";
import { StarSort } from "./starspectrum-sort";
import { ReadyChart, SpectrumView } from "./starspectrum-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The star each letter's button sets, K: inside its class, the Sun for G. */
const CLASS_STARS: Record<string, number> = { O: 40000, B: 20000, A: 9000, F: 6500, G: 5772, K: 4500, M: 3300 };
const LETTERS = Object.keys(CLASS_STARS);

const [COOLEST, HOTTEST] = TEMPERATURE_K;
/** From the coolest star to the hottest in this time, s, every doubling as long. */
const RUN_S = 12;
/** The preview's way up and down again, s, and where it stands still: a star a little hotter than the Sun, with the most lines. */
const PREVIEW_S = 16;
const STILL_S = 2.2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The temperature a share of the way, and the share a temperature stands at. */
const kelvinAt = (share: number) =>
  share >= 1 ? HOTTEST : clamp(COOLEST * (HOTTEST / COOLEST) ** share, TEMPERATURE_K);
const shareAt = (kelvin: number) => Math.log(kelvin / COOLEST) / Math.log(HOTTEST / COOLEST);

/**
 * A star writes what it is made of (`experiments.starspectrum`): one mixture of gases at any temperature, and the dark lines it
 * leaves in the star's light; from the browser port (`simulate/starspectrum.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function StarspectrumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.starspectrum as StarspectrumRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Star | null>(null);
  const star = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="starspectrum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.starspectrum.at.light")}</p>
          <p>{t("experiments.starspectrum.at.turn")}</p>
        </>
      }
      whatHappens={<StarspectrumModel />}
      computed={<StarspectrumComputed />}
      sweetSpot={<StarspectrumTrick star={start} />}
    >
      {defaults.isPending || !star || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <StarspectrumPlay star={star} onStar={setChosen} />
          <StarSort electronPa={start.electron_pa} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** A star growing hotter and cooler, its lines coming and going, for the overview. */
export function StarspectrumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.starspectrum as StarspectrumRequest | undefined;
  return start ? <StarspectrumLoop start={start} paused={paused} /> : <PreviewPending />;
}

function StarspectrumLoop({ start, paused = false }: { start: Star; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(paused ? STILL_S : 0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const way = (2 * (clock % PREVIEW_S)) / PREVIEW_S;
  const temperature_k = kelvinAt(way > 1 ? 2 - way : way);
  const star = useMemo(() => ({ ...start, temperature_k }), [start, temperature_k]);
  const shown = useMemo(() => figures(star), [star]);
  return <SpectrumView star={star} shown={shown} />;
}

/** What the star is, whose lines are to be seen, and who is there all the same. */
function useStatus(star: Star, shown: StarFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.starspectrum.play.status.${key}`, values);
  const list = (names: readonly string[]) =>
    new Intl.ListFormat(locale, { type: "conjunction" }).format(
      names.map((name) => t(`experiments.starspectrum.elements.${name}`)),
    );
  const what = s("star", { kelvin: formatNumber(star.temperature_k, 0, locale), letter: shown.letter });
  if (shown.shown.length === 0) return `${what} ${s("nothing")}`;
  return [
    what,
    s("seen", { seen: list(shown.shown), nm: formatNumber(LINES[shown.darkest].nm, 0, locale) }),
    s("hidden", { hidden: list(NAMES.filter((name) => !shown.shown.includes(name))) }),
  ].join(" ");
}

/** The star's temperature and its gas, what is seen, and the figures. */
function StarControls({
  star,
  shown,
  onStar,
}: {
  star: Star;
  shown: StarFigures;
  onStar: (next: Partial<Star>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.starspectrum.play.${key}`);
  const status = useStatus(star, shown);
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="K"
        log
        value={star.temperature_k}
        min={COOLEST}
        max={HOTTEST}
        step={1}
        digits={0}
        marks={[5772, 9900]}
        hint={p("temperature_hint")}
        onChange={(v) => onStar({ temperature_k: clamp(Math.round(v), TEMPERATURE_K) })}
      />
      <SliderField
        label={p("pressure")}
        unit="Pa"
        log
        value={star.electron_pa}
        min={ELECTRON_PA[0]}
        max={ELECTRON_PA[1]}
        step={0.1}
        digits={1}
        marks={[1.5, 20]}
        hint={p("pressure_hint")}
        onChange={(v) => onStar({ electron_pa: clamp(v, ELECTRON_PA) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "hydrogen", label: p("hydrogen_tile"), value: shown.hydrogen_ready * 1e9, digits: 1 },
          { key: "calcium", label: p("calcium_tile"), value: shown.calcium_ready * 100, digits: 1, unit: "%" },
          { key: "bare", label: p("bare_tile"), value: shown.hydrogen_bare * 100, digits: 1, unit: "%" },
          { key: "best", label: p("best_tile"), value: shown.hydrogen_best_k, digits: 0, unit: "K" },
          { key: "peak", label: p("peak_tile"), value: shown.peak_nm, digits: 0, unit: "nm" },
        ]}
      />
    </>
  );
}

function StarspectrumPlay({ star, onStar }: { star: Star; onStar: (next: Star) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(star), [star]);
  const p = (key: string) => t(`experiments.starspectrum.play.${key}`);

  useFrameLoop(running, (dt) => {
    const share = shareAt(star.temperature_k) + dt / RUN_S;
    onStar({ ...star, temperature_k: kelvinAt(share) });
    if (share >= 1) setRunning(false);
  });

  /** Another star by hand: the heating stops, or its next frame would write over it. */
  const set = (next: Partial<Star>) => {
    setRunning(false);
    onStar({ ...star, ...next });
  };
  const cold = () => set({ temperature_k: COOLEST });
  /** On from this star; from the hottest, once more from the coolest. */
  const go = (on: boolean) => {
    if (on && star.temperature_k >= HOTTEST) onStar({ ...star, temperature_k: COOLEST });
    setRunning(on);
  };

  // A check case's "Set it up": its star, at rest.
  useCheckSetting("starspectrum", (setting) => {
    set({
      temperature_k: settingNumber(setting, "temperature_k", star.temperature_k),
      electron_pa: settingNumber(setting, "electron_pa", star.electron_pa),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={star.temperature_k > COOLEST && star.temperature_k < HOTTEST}
            onRunningChange={go}
          />
          <RestartButton onClick={cold} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("letters")}
            labelPlacement="above"
            size="sm"
            value={shown.letter}
            onChange={(letter: string) => set({ temperature_k: CLASS_STARS[letter] })}
            options={LETTERS.map((letter) => ({ value: letter, label: letter }))}
          />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            <SpectrumView star={star} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ReadyChart star={star} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocus={() => setRunning(false)}>
          <StarControls star={star} shown={shown} onStar={set} />
        </div>
      </div>
    </WidgetCard>
  );
}
