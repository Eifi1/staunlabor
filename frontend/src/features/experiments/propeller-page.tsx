import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PropellerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/propeller";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { PropellerComputed, PropellerModel, PropellerTrick } from "./propeller-sections";
import { dotsPerSecond, powerText, StreamView } from "./propeller-views";
import { figures, type Propeller, type PropellerFigures } from "./simulate/propeller";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Medium = "air" | "water";
const MEDIA: readonly Medium[] = ["air", "water"];
/** kg/m³: air at sea level, sea water; and the sliders' fastest travel in each, m/s. */
const DENSITY: Record<Medium, number> = { air: 1.225, water: 1025 };
const FASTEST: Record<Medium, number> = { air: 60, water: 15 };
const DIAMETER_M = { lowest: 0.3, highest: 12 } as const;
const THRUST_N = { lowest: 50, highest: 3000 } as const;
/** From this speed of the jet on, m/s, air gives way so much that the page says the model is rough. */
const ROUGH_M_S = 100;
/** With this much of the power still needed, four times the disc brings next to nothing. */
const SPENT = 0.99;
/** From this share on, per cent, whole numbers would read 100 and leave no rest: words instead. */
const NEARLY_ALL = 99.5;
/** The preview: this many seconds with each disc. */
const PREVIEW_S = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mediumOf = (propeller: Propeller): Medium => (propeller.density > 100 ? "water" : "air");

/** The propeller a check case asks for, over the reader's. */
function propellerFrom(current: Propeller, setting: CheckSetting): Propeller {
  const n = (key: keyof Propeller) => settingNumber(setting, key, current[key]);
  return {
    diameter_m: n("diameter_m"),
    thrust_n: n("thrust_n"),
    speed_m_s: n("speed_m_s"),
    density: n("density"),
  };
}

/**
 * The propeller as a disc (`experiments.propeller`): the reader changes the disc, the thrust, the speed of travel and the medium, from the
 * browser port (`simulate/propeller.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PropellerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.propeller as PropellerRequest | undefined) ?? null;
  const [chosen, setPropeller] = useState<Propeller | null>(null);
  const propeller = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="propeller"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.propeller.at.scales")}</p>
          <p>{t("experiments.propeller.at.page")}</p>
        </>
      }
      whatHappens={<PropellerModel />}
      computed={<PropellerComputed />}
      sweetSpot={<PropellerTrick start={start} />}
    >
      {defaults.isPending || !propeller ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PropellerPlay propeller={propeller} onPropeller={setPropeller} onRestart={() => setPropeller(null)} />
      )}
    </ExhibitFrame>
  );
}

/** The page's disc and four times it by turns, at the same thrust, for the overview. */
export function PropellerPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.propeller as PropellerRequest | undefined;
  return start ? <PropellerTurns start={start} paused={paused} /> : <PreviewPending />;
}

function PropellerTurns({ start, paused }: { start: Propeller; paused: boolean }) {
  const [at, setAt] = useState({ time: 0, phase: 0 });
  const large = at.time >= PREVIEW_S;
  const propeller = large ? { ...start, diameter_m: 2 * start.diameter_m } : start;
  const shown = figures(propeller);
  useFrameLoop(!paused, (dt) =>
    setAt((now) => ({
      time: (now.time + dt) % (2 * PREVIEW_S),
      phase: (now.phase + dt * dotsPerSecond(shown)) % 1,
    })),
  );
  return <StreamView propeller={propeller} shown={shown} phase={at.phase} />;
}

/** What the thrust costs, in words, by the figures as they are written. */
function useStatus(propeller: Propeller, shown: PropellerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, o?: Record<string, string>) => t(`experiments.propeller.play.status.${key}`, o);
  const power = powerText(shown.power_w, locale);
  const four = powerText(shown.fourfold_w, locale);
  const lines: string[] = [];
  if (propeller.speed_m_s === 0) {
    lines.push(say("rest", { power, four }));
  } else {
    const speed = formatNumber(propeller.speed_m_s, 1, locale);
    lines.push(
      shown.useful_pct >= NEARLY_ALL
        ? say("nearly_all", { speed, power })
        : say("moving", { speed, power, useful: formatNumber(shown.useful_pct, 0, locale) }),
    );
    lines.push(shown.fourfold_w > SPENT * shown.power_w ? say("spent") : say("fourfold", { four }));
  }
  if (mediumOf(propeller) === "air" && shown.jet_m_s > ROUGH_M_S) lines.push(say("rough"));
  return lines.join(" ");
}

/** The disc, the thrust, the speed, what it costs and the figures, in the column beside the view. */
function PropellerControls({
  propeller,
  onPropeller,
  shown,
}: {
  propeller: Propeller;
  onPropeller: (next: Propeller) => void;
  shown: PropellerFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(propeller, shown);
  const p = (key: string) => t(`experiments.propeller.play.${key}`);
  const slider = (key: keyof Propeller, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: propeller[key],
    onChange: (v: number) => onPropeller({ ...propeller, [key]: clamp(v, range.lowest, range.highest) }),
  });
  const inWatts = (watts: number) =>
    watts < 1000 ? { value: watts, digits: 0, unit: "W" } : { value: watts / 1000, digits: 1, unit: "kW" };
  return (
    <>
      <SliderField {...slider("diameter_m", "m", DIAMETER_M)} log step={0.1} digits={1} marks={[2, 4]} />
      <SliderField {...slider("thrust_n", "N", THRUST_N)} step={10} digits={0} marks={[1000]} />
      <SliderField
        {...slider("speed_m_s", "m/s", { lowest: 0, highest: FASTEST[mediumOf(propeller)] })}
        step={0.5}
        digits={1}
      />
      {/* Room for the longest, or the figures below would jump. */}
      <p role="status" className="min-h-[5lh] text-sm font-medium text-primary">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "power", label: p("tiles.power"), ...inWatts(shown.power_w) },
          { key: "fourfold", label: p("tiles.fourfold"), ...inWatts(shown.fourfold_w) },
          {
            key: "useful",
            label: p("tiles.useful"),
            // Beside "almost all" no plain 100 %: two decimals, rounded down.
            value: shown.useful_pct >= NEARLY_ALL ? Math.floor(100 * shown.useful_pct) / 100 : shown.useful_pct,
            digits: shown.useful_pct >= NEARLY_ALL ? 2 : 0,
            unit: "%",
          },
          { key: "flow", label: p("tiles.flow"), value: shown.flow_kg_s, digits: 1, unit: "kg/s" },
          { key: "area", label: p("tiles.area"), value: shown.area_m2, digits: 2, unit: "m²" },
          {
            key: "density",
            label: p("tiles.density"),
            value: propeller.density,
            digits: mediumOf(propeller) === "air" ? 3 : 0,
            unit: "kg/m³",
          },
        ]}
      />
    </>
  );
}

function PropellerPlay({
  propeller,
  onPropeller,
  onRestart,
}: {
  propeller: Propeller;
  onPropeller: (next: Propeller) => void;
  onRestart: () => void;
}) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [phase, setPhase] = useState(0);
  const shown = figures(propeller);
  useFrameLoop(running, (dt) => setPhase((now) => (now + dt * dotsPerSecond(shown)) % 1));

  // A check case's "Set it up": its whole propeller.
  useCheckSetting("propeller", (setting) => {
    onPropeller(propellerFrom(propeller, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.propeller.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={phase > 0} />
          <Button
            size="sm"
            disabled={2 * propeller.diameter_m > DIAMETER_M.highest}
            onClick={() => onPropeller({ ...propeller, diameter_m: 2 * propeller.diameter_m })}
          >
            {p("enlarge")}
          </Button>
          <RestartButton onClick={onRestart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("medium")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={mediumOf(propeller)}
            onChange={(medium: Medium) =>
              onPropeller({
                ...propeller,
                density: DENSITY[medium],
                speed_m_s: Math.min(propeller.speed_m_s, FASTEST[medium]),
              })
            }
            options={MEDIA.map((medium) => ({ value: medium, label: p(`media.${medium}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <StreamView propeller={propeller} shown={shown} phase={phase} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PropellerControls propeller={propeller} onPropeller={onPropeller} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
