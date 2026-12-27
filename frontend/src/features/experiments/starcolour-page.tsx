import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { StarcolourRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/starcolour";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  RADIUS_SUN,
  REAL,
  REAL_NAMES,
  SUN_K,
  TEMPERATURE_K,
  type RealName,
  type Star,
  type StarFigures,
} from "./simulate/starcolour";
import { SIDE } from "./stage";
import { StarcolourComputed, StarcolourModel, StarcolourTrick } from "./starcolour-sections";
import { MapView, StarView } from "./starcolour-views";
import { useExperimentsDefaults } from "./use-experiments";

const [COOLEST, HOTTEST] = TEMPERATURE_K;
/** The preview's way from the coolest star to the hottest and back, s, and where it stands still. */
const PREVIEW_S = 16;
const STILL_S = 2;
/** Closer to the Sun's light than this counts as the same. */
const ALIKE = 0.005;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isReal = (name: string): name is RealName => name in REAL;
/** The real star with this temperature and size, or the reader's own. */
const nameOf = (star: Star): RealName | "own" =>
  REAL_NAMES.find(
    (name) => REAL[name].temperature_k === star.temperature_k && REAL[name].radius_sun === star.radius_sun,
  ) ?? "own";
/** Three digits that count, for a quantity over many powers of ten. */
const digitsFor = (value: number) => clamp(2 - Math.floor(Math.log10(value)), [0, 9]);

/**
 * Blue stars are the hot ones (`experiments.starcolour`): a star of any temperature and size, its colour, its light and its place
 * among ten real ones; from the browser port (`simulate/starcolour.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function StarcolourPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.starcolour as StarcolourRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Star | null>(null);
  const star = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="starcolour"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.starcolour.at.sky")}</p>
          <p>{t("experiments.starcolour.at.turn")}</p>
        </>
      }
      whatHappens={<StarcolourModel />}
      computed={<StarcolourComputed />}
      sweetSpot={<StarcolourTrick />}
    >
      {defaults.isPending || !star ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StarcolourPlay star={star} onStar={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** A star growing hotter and cooler, its colour and its curve with it, for the overview. */
export function StarcolourPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.starcolour ? <StarcolourLoop paused={paused} /> : <PreviewPending />;
}

function StarcolourLoop({ paused = false }: { paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(paused ? STILL_S : 0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const way = (2 * (clock % PREVIEW_S)) / PREVIEW_S;
  const share = way > 1 ? 2 - way : way;
  const temperature_k = clamp(COOLEST * (HOTTEST / COOLEST) ** share, TEMPERATURE_K);
  const shown = useMemo(() => figures({ temperature_k, radius_sun: 1 }), [temperature_k]);
  return <StarView temperature={temperature_k} shown={shown} />;
}

/** What the star is, how its colour stands to the Sun's, and how much light the whole of it sends. */
function useStatus(star: Star, shown: StarFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.starcolour.play.status.${key}`, values);
  const name = nameOf(star);
  const what = s("star", {
    name: t(`experiments.starcolour.stars.${name}`),
    kelvin: formatNumber(star.temperature_k, 0, locale),
    word: t(`experiments.starcolour.words.${shown.word}`),
  });
  if (name === "sun") return `${what} ${s("sun")}`;
  const hotter = star.temperature_k > SUN_K;
  const cooler = star.temperature_k < SUN_K;
  const light = shown.luminosity_sun;
  const times = formatSig(light, locale, 3);
  const heat = s(hotter ? "hotter" : cooler ? "cooler" : "same");
  if (Math.abs(light - 1) < ALIKE) return `${what} ${heat} ${s("alike")}`;
  const whole = cooler && light > 1 ? "large" : hotter && light < 1 ? "small" : "plain";
  return `${what} ${heat} ${s(whole, { times })}`;
}

/** The star chosen or set by hand, what it is, and the figures. */
function StarControls({ star, shown, onStar }: { star: Star; shown: StarFigures; onStar: (next: Star) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.starcolour.play.${key}`);
  const locale = useLocale();
  const status = useStatus(star, shown);
  const name = nameOf(star);
  // The tile's index is the formula's; a real star's own differs, at the hot and the cool end by a good deal.
  const measured =
    name === "own"
      ? undefined
      : t("experiments.starcolour.play.index_measured", { index: formatNumber(REAL[name].index, 2, locale) });
  return (
    <>
      <Select
        label={p("star")}
        value={name}
        onChange={(e) => {
          const picked = e.target.value;
          if (!isReal(picked)) return;
          onStar({ temperature_k: REAL[picked].temperature_k, radius_sun: REAL[picked].radius_sun });
        }}
      >
        {REAL_NAMES.map((real) => (
          <option key={real} value={real}>
            {t(`experiments.starcolour.stars.${real}`)}
          </option>
        ))}
        {name === "own" && <option value="own">{t("experiments.starcolour.stars.own")}</option>}
      </Select>
      <SliderField
        label={p("temperature")}
        unit="K"
        log
        value={star.temperature_k}
        min={COOLEST}
        max={HOTTEST}
        step={1}
        digits={0}
        marks={[SUN_K]}
        hint={p("temperature_hint")}
        onChange={(v) => onStar({ ...star, temperature_k: clamp(Math.round(v), TEMPERATURE_K) })}
      />
      <SliderField
        label={p("radius")}
        unit="R☉"
        log
        value={star.radius_sun}
        min={RADIUS_SUN[0]}
        max={RADIUS_SUN[1]}
        step={0.001}
        digits={digitsFor(star.radius_sun)}
        marks={[1]}
        hint={p("radius_hint")}
        onChange={(v) => onStar({ ...star, radius_sun: Number(clamp(v, RADIUS_SUN).toPrecision(3)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "index", label: p("index_tile"), value: shown.index, digits: 2, note: measured },
          { key: "blue", label: p("blue_tile"), value: shown.blue_sun, digits: 2 },
          { key: "surface", label: p("surface_tile"), value: shown.surface_sun, digits: digitsFor(shown.surface_sun) },
          {
            key: "light",
            label: p("light_tile"),
            value: shown.luminosity_sun,
            digits: digitsFor(shown.luminosity_sun),
          },
          { key: "peak", label: p("peak_tile"), value: shown.peak_nm, digits: 0, unit: "nm" },
        ]}
      />
    </>
  );
}

function StarcolourPlay({ star, onStar }: { star: Star; onStar: (next: Star) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(star), [star]);
  const p = (key: string) => t(`experiments.starcolour.play.${key}`);

  // A check case's "Set it up": its star.
  useCheckSetting("starcolour", (setting) => {
    onStar({
      temperature_k: settingNumber(setting, "temperature_k", star.temperature_k),
      radius_sun: settingNumber(setting, "radius_sun", star.radius_sun),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            <StarView temperature={star.temperature_k} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <MapView star={star} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("map_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StarControls star={star} shown={shown} onStar={onStar} />
        </div>
      </div>
    </WidgetCard>
  );
}
