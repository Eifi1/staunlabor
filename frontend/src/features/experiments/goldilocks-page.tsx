import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GoldilocksRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/goldilocks";
import { ExhibitFrame } from "./exhibit-frame";
import { GoldilocksComputed, GoldilocksModel, GoldilocksTrick } from "./goldilocks-sections";
import { auDigits, SceneView, WarmthView, WaterChart } from "./goldilocks-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALBEDO,
  DISTANCE_AU,
  figures,
  FREEZES_K,
  GREENHOUSE,
  LIGHT_SUNS,
  STAR_K,
  type World,
  type WorldFigures,
} from "./simulate/goldilocks";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SUN = { star_k: 5780, light_suns: 1 } as const;
const AIR = { greenhouse: 1.64, albedo: 0.3 } as const;
const PLANET_KEYS = ["earth", "venus", "mars", "proxima"] as const;
/** Planets to set up: NASA's fact sheets for the three round the Sun; Proxima Centauri b's own air is not known, so it gets
 *  the Earth's. */
const PLANETS: Record<(typeof PLANET_KEYS)[number], World> = {
  earth: { ...SUN, ...AIR, distance_au: 1 },
  venus: { ...SUN, distance_au: 0.723, greenhouse: 112, albedo: 0.77 },
  mars: { ...SUN, distance_au: 1.524, greenhouse: 1.08, albedo: 0.25 },
  proxima: { star_k: 2833, light_suns: 0.001567, distance_au: 0.0485, ...AIR },
};

/** The preview: the planet goes in and out through the zone, from this distance, by this factor, in so many seconds. */
const PREVIEW = { middle: 1.1, factor: 2, seconds: 24 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.goldilocks.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Not too hot, not too cold (`experiments.goldilocks`): a planet moved nearer to its star and farther away, its ground's
 * temperature and the zone where water could be liquid, from the browser port (`simulate/goldilocks.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GoldilocksPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.goldilocks as GoldilocksRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="goldilocks"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.goldilocks.at.sky")}</p>
          <p>{t("experiments.goldilocks.at.try")}</p>
        </>
      }
      whatHappens={<GoldilocksModel />}
      computed={<GoldilocksComputed />}
      sweetSpot={<GoldilocksTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GoldilocksPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The planet going in and out through the zone, for the overview. */
export function GoldilocksPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.goldilocks as GoldilocksRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: World } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const swing = Math.sin((2 * Math.PI * seconds) / PREVIEW.seconds);
  const world = { ...start, distance_au: PREVIEW.middle * PREVIEW.factor ** -swing };
  return <SceneView world={world} shown={figures(world)} />;
}

/** Where the planet stands and what its ground makes of water, in words. */
function useStatus(shown: WorldFigures): string {
  const { p, n } = useWords();
  const celsius = n(shown.ground_k - FREEZES_K, 0);
  return `${p(`place.${shown.place}`)} ${p(`water.${shown.water}`, { celsius })}`;
}

type Change = (change: Partial<World>) => void;

/** The planet: how far away, how strong its greenhouse, how much light it sends back. */
function PlanetSliders({ world, onChange }: { world: World; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="au"
        value={world.distance_au}
        min={DISTANCE_AU[0]}
        max={DISTANCE_AU[1]}
        step={0.01}
        digits={3}
        log
        hint={p("distance_hint")}
        onChange={(v) => onChange({ distance_au: clamp(v, DISTANCE_AU) })}
      />
      <SliderField
        label={p("greenhouse")}
        unit="×"
        value={world.greenhouse}
        min={GREENHOUSE[0]}
        max={GREENHOUSE[1]}
        step={0.01}
        digits={2}
        log
        hint={p("greenhouse_hint")}
        onChange={(v) => onChange({ greenhouse: clamp(v, GREENHOUSE) })}
      />
      <SliderField
        label={p("albedo")}
        unit=""
        value={world.albedo}
        min={ALBEDO[0]}
        max={ALBEDO[1]}
        step={0.01}
        digits={2}
        hint={p("albedo_hint")}
        onChange={(v) => onChange({ albedo: clamp(v, ALBEDO) })}
      />
    </>
  );
}

/** The star: how hot its surface, how much light. */
function StarSliders({ world, onChange }: { world: World; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("star")}
        unit="K"
        value={world.star_k}
        min={STAR_K[0]}
        max={STAR_K[1]}
        step={10}
        digits={0}
        hint={p("star_hint")}
        onChange={(v) => onChange({ star_k: clamp(v, STAR_K) })}
      />
      <SliderField
        label={p("light")}
        unit={p("suns")}
        value={world.light_suns}
        min={LIGHT_SUNS[0]}
        max={LIGHT_SUNS[1]}
        step={0.01}
        digits={4}
        log
        hint={p("light_hint")}
        onChange={(v) => onChange({ light_suns: clamp(v, LIGHT_SUNS) })}
      />
    </>
  );
}

function GoldilocksTiles({ shown }: { shown: WorldFigures }) {
  const { p } = useWords();
  const edge = (key: string, value: number) => ({ key, label: p(key), value, digits: auDigits(value), unit: "au" });
  return (
    <Figures
      tiles={[
        { key: "ground_tile", label: p("ground_tile"), value: shown.ground_k - FREEZES_K, digits: 0, unit: "°C" },
        { key: "bare_tile", label: p("bare_tile"), value: shown.balance_k - FREEZES_K, digits: 0, unit: "°C" },
        { key: "light_tile", label: p("light_tile"), value: 100 * shown.light, digits: 0, unit: "%" },
        { key: "thaw_tile", label: p("thaw_tile"), value: shown.thaw, digits: 2, unit: "×" },
        edge("inner_tile", shown.inner_au),
        edge("outer_tile", shown.outer_au),
      ]}
    />
  );
}

function GoldilocksPlay({ start }: { start: World }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const [world, setWorld] = useState<World>(start);
  const shown = useMemo(() => figures(world), [world]);
  const status = useStatus(shown);
  const change: Change = (next) => setWorld((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its star and its planet.
  useCheckSetting("goldilocks", (setting) => {
    setWorld({
      star_k: settingNumber(setting, "star_k", world.star_k),
      light_suns: settingNumber(setting, "light_suns", world.light_suns),
      distance_au: settingNumber(setting, "distance_au", world.distance_au),
      greenhouse: settingNumber(setting, "greenhouse", world.greenhouse),
      albedo: settingNumber(setting, "albedo", world.albedo),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <div className="flex flex-wrap items-center gap-2">
            {PLANET_KEYS.map((key) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => setWorld(PLANETS[key])}>
                {p(`planets.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView world={world} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WarmthView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.goldilocks.warmth.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WaterChart world={world} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.goldilocks.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PlanetSliders world={world} onChange={change} />
          <StarSliders world={world} onChange={change} />
          <GoldilocksTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
