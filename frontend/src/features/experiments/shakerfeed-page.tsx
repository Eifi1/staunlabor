import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShakerfeedRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shakerfeed";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShakerfeedComputed, ShakerfeedModel, ShakerfeedTrick } from "./shakerfeed-sections";
import { BowlView, LensView, PhaseLegend, SCREW_GAP_MM, ShakeChart } from "./shakerfeed-views";
import { figures, mostSwingMm, SLOPE_MAX, steady, type Figures as Shown, type Setup } from "./simulate/shakerfeed";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders in the order they stand in; the swing's end depends on the others (`mostSwingMm`). */
const SLIDERS = [
  { key: "shake_deg", unit: "°", lowest: 0, highest: 60, step: 1, digits: 0 },
  { key: "swing_mm", unit: "mm", lowest: 0.05, highest: 0.5, step: 0.01, digits: 2 },
  { key: "rate_hz", unit: "Hz", lowest: 25, highest: 100, step: 1, digits: 0 },
  { key: "slope_deg", unit: "°", lowest: 0, highest: SLOPE_MAX, step: 0.5, digits: 1 },
  { key: "friction", unit: "", lowest: 0.2, highest: 0.8, step: 0.05, digits: 2 },
] as const;

/** The buttons: the page's first shake, one so wide that the part hops, and one along the track only. */
const SHAKES = {
  slide: (first: Setup): Setup => first,
  hop: (first: Setup): Setup => ({ ...first, swing_mm: 0.5 }),
  along: (first: Setup): Setup => ({ ...first, shake_deg: 0 }),
};
const SHAKE_KEYS = ["slide", "hop", "along"] as const;

/** The lens shows the shake this many times slower than it is. */
const SLOWER = 100;
/** Below this a speed reads as naught, mm/s. */
const NAUGHT = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `setup` with its swing cut to what the other values allow: every flight is over within its shake. */
const allowed = (setup: Setup): Setup => ({ ...setup, swing_mm: Math.min(setup.swing_mm, mostSwingMm(setup)) });

/** The shake a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    slope_deg: n("slope_deg"),
    shake_deg: n("shake_deg"),
    swing_mm: n("swing_mm"),
    rate_hz: n("rate_hz"),
    friction: n("friction"),
  };
}

/** The sentence's key: whether the part gets on, which way, and whether it leaves the track. */
function statusKey(setup: Setup, shown: Shown): string {
  if (Math.abs(shown.speed_mm_s) < NAUGHT) return shown.rest > 0.999 ? "still" : "nowhere";
  if (shown.speed_mm_s < 0) return "down";
  const way = shown.flight > 0 ? "hop" : "slide";
  return setup.slope_deg === 0 ? `${way}_level` : way;
}

/** How steep a track this shake can climb. */
function climbKey(shown: Shown): string {
  if (shown.steepest_deg <= 0) return "none";
  return shown.steepest_deg >= SLOPE_MAX ? "all" : "to";
}

/**
 * Shaken uphill (`experiments.shakerfeed`): a bowl whose spiral track trembles along a slanted line, the screws that climb it, and the same
 * through a lens; from the browser port (`simulate/shakerfeed.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function ShakerfeedPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shakerfeed as ShakerfeedRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  return (
    <ExhibitFrame
      exhibit="shakerfeed"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shakerfeed.at.bowl")}</p>
          <p>{t("experiments.shakerfeed.at.act")}</p>
        </>
      }
      whatHappens={<ShakerfeedModel />}
      computed={<ShakerfeedComputed />}
      sweetSpot={<ShakerfeedTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShakerfeedPlay first={start} setup={chosen ?? start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The screws climbing out of the bowl, for the overview. */
export function ShakerfeedPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shakerfeed as ShakerfeedRequest | undefined;
  return start ? <ShakerfeedPlay first={start} setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The figures with a part that gets nowhere standing still: no "−0.0". */
const settled = (shown: Shown): Shown =>
  Math.abs(shown.speed_mm_s) < NAUGHT ? { ...shown, speed_mm_s: 0, way_mm: 0 } : shown;

/** What comes of the shake in a sentence, the sliders and the figures, in the column beside the views. */
function ShakerfeedControls({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: Shown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.shakerfeed.play.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      {/* Five lines kept free: the sentences differ in length, and the sliders below would jump. */}
      <p role="status" className="min-h-[5lh] text-sm font-medium text-primary">
        {p(`status.${statusKey(setup, shown)}`, { speed: n(Math.abs(shown.speed_mm_s), 1) })}{" "}
        {p(`climb.${climbKey(shown)}`, { deg: n(shown.steepest_deg, 1) })}
      </p>
      {SLIDERS.map(({ key, unit, lowest, highest, step, digits }) => {
        const most = key === "swing_mm" ? shown.most_mm : highest;
        return (
          <SliderField
            key={key}
            label={p(key)}
            hint={p(`${key}_hint`)}
            unit={unit}
            min={lowest}
            max={most}
            step={step}
            digits={digits}
            value={setup[key]}
            onChange={(v) => onSetup(allowed({ ...setup, [key]: clamp(v, lowest, most) }))}
          />
        );
      })}
      <Figures
        tiles={[
          tile("speed", shown.speed_mm_s, 1, "mm/s"),
          tile("way", shown.way_mm, 2, "mm"),
          tile("throw", shown.throw, 2, ""),
          tile("push", shown.push_g, 1, "g"),
          tile("flight", 100 * shown.flight, 0, "%"),
          tile("hop", shown.hop_mm, 2, "mm"),
          tile("least", shown.least_mm, 2, "mm"),
        ]}
      />
    </>
  );
}

function ShakerfeedPlay({
  first,
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { first: Setup; setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const shown = useMemo(() => settled(figures(setup)), [setup]);
  const phases = useMemo(() => steady(setup), [setup]);
  // How far the screws have come in the bowl, mm up to the next one's place; the lens's shake, and the part's way in those before it, mm.
  const [clock, setClock] = useState({ gone: 0, share: 0.3, way: 0 });

  useFrameLoop(running, (dt) => {
    const share = clock.share + (dt * setup.rate_hz) / SLOWER;
    const over = Math.floor(share);
    setClock({
      gone: (clock.gone + dt * shown.speed_mm_s) % SCREW_GAP_MM,
      share: share - over,
      way: clock.way + over * shown.way_mm,
    });
  });

  // A check case's "Set it up": its shake.
  useCheckSetting("shakerfeed", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <BowlView setup={setup} speed={shown.speed_mm_s} goneMm={clock.gone} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.shakerfeed.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SHAKE_KEYS.map((key) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => onSetup(SHAKES[key](first))}>
              {p(`shakes.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <LensView setup={setup} phases={phases} share={clock.share} wayMm={clock.way} />
            <figcaption className="text-center text-caption text-muted">{p("lens_caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ShakeChart setup={setup} phases={phases} share={clock.share} />
            <PhaseLegend />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shakerfeed.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShakerfeedControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
