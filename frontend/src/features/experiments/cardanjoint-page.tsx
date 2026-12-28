import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CardanjointRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures as Tiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CardanjointComputed, CardanjointModel, CardanjointTrick } from "./cardanjoint-sections";
import { ShaftsView, SpeedChart } from "./cardanjoint-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cardanjoint";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_BEND_DEG, type Figures, type Setup } from "./simulate/cardanjoint";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One turn of the drive takes this long on the page, s, whatever its real speed. */
const TURN_S = 6;
/** Where the drive stands as the page opens, turns: the middle shaft well ahead, for a reader who sees it at rest. */
const START_TURNS = 0.13;

/** The sliders, in the order they stand in. */
const SLIDERS = [
  { key: "first_deg", unit: "°", lowest: 0, highest: MOST_BEND_DEG, step: 1, marks: [40] },
  { key: "second_deg", unit: "°", lowest: 0, highest: MOST_BEND_DEG, step: 1, marks: [40] },
  { key: "twist_deg", unit: "°", lowest: 0, highest: 90, step: 1, marks: [] },
  { key: "rpm", unit: "1/min", lowest: 100, highest: 3000, step: 100, marks: [1000] },
] as const;

/** The buttons: what each sets over the page's start; the drive's speed stays the reader's. */
const STARTS: readonly (readonly [string, Partial<Setup>])[] = [
  ["pair", {}],
  ["single", { second_deg: 0 }],
  ["crossed", { twist_deg: 90 }],
  ["unequal", { second_deg: 30 }],
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The shafts a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, s[key]);
  return { first_deg: n("first_deg"), second_deg: n("second_deg"), twist_deg: n("twist_deg"), rpm: n("rpm") };
}

/** How the middle and the last shaft turn: evenly, as far as whole turns a minute show, or between which speeds. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: Figures,
  locale: string,
) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.cardanjoint.play.status.${key}`, values);
  const even = n(setup.rpm);
  /** The key's ending: truly even, even as far as whole turns a minute show, or not. */
  const how = (low: number, high: number) => {
    if (n(low) !== even || n(high) !== even) return "varies";
    return high - low < 1e-6 ? "even" : "nearly";
  };
  const middle = say(`middle_${how(shown.middle_low, shown.middle_high)}`, {
    rpm: even,
    low: n(shown.middle_low),
    high: n(shown.middle_high),
  });
  const last = say(`last_${how(shown.last_low, shown.last_high)}`, {
    rpm: even,
    low: n(shown.last_low),
    high: n(shown.last_high),
    like: n(shown.like_deg, 1),
  });
  return `${middle} ${last}`;
}

/**
 * The joint that jerks (`experiments.cardanjoint`): three shafts and two universal joints, the first shaft turned evenly, from the browser
 * port (`simulate/cardanjoint.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CardanjointPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cardanjoint as CardanjointRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cardanjoint"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cardanjoint.at.shafts")}</p>
          <p>{t("experiments.cardanjoint.at.watch")}</p>
        </>
      }
      whatHappens={<CardanjointModel />}
      computed={<CardanjointComputed />}
      sweetSpot={<CardanjointTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CardanjointPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The three shafts turning, for the overview. */
export function CardanjointPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cardanjoint as CardanjointRequest | undefined;
  return start ? <CardanjointPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The sliders, what they lead to, and the figures, in the column beside the views. */
function CardanjointControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(setup), [setup]);
  const p = (key: string) => t(`experiments.cardanjoint.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      {SLIDERS.map(({ key, unit, lowest, highest, step, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          value={setup[key]}
          min={lowest}
          max={highest}
          step={step}
          digits={0}
          marks={[...marks]}
          readoutClassName={key === "rpm" ? "w-36" : undefined}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, lowest, highest) })}
        />
      ))}
      {/* Not a `StatusLine`: only the reader's hand changes it. Its longest text's lines are kept free, or the figures below would jump. */}
      <p className="min-h-[5lh] lg:min-h-[2lh] 2xl:min-h-[5lh] text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Tiles
        tiles={[
          tile("middle_low", shown.middle_low, 0, "1/min"),
          tile("middle_high", shown.middle_high, 0, "1/min"),
          tile("last_low", shown.last_low, 0, "1/min"),
          tile("last_high", shown.last_high, 0, "1/min"),
          tile("middle_lead_deg", shown.middle_lead_deg, 1, "°"),
          tile("last_lead_deg", shown.last_lead_deg, 1, "°"),
          tile("like_deg", shown.like_deg, 1, "°"),
          tile("middle_rad_s2", shown.middle_rad_s2, 0, "rad/s²"),
        ]}
      />
    </>
  );
}

function CardanjointPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turns, setTurns] = useState(START_TURNS);

  useFrameLoop(running, (dt) => setTurns((now) => now + dt / TURN_S));

  // A check case's "Set it up": its bends, forks and speed.
  useCheckSetting("cardanjoint", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <ShaftsView setup={setup} turns={turns} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.cardanjoint.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={turns !== START_TURNS} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {STARTS.map(([key, over]) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              onClick={() => onSetup({ ...start, ...over, rpm: setup.rpm })}
            >
              {p(`starts.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { seconds: String(TURN_S) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart setup={setup} turns={turns} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cardanjoint.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CardanjointControls setup={setup} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
