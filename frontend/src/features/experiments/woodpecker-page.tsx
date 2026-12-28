import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WoodpeckerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/woodpecker";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { moment, outcome, type Outcome, type Peck } from "./simulate/woodpecker";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WoodpeckerComputed, WoodpeckerModel, WoodpeckerTrick } from "./woodpecker-sections";
import { BrainView, PeckView, SlowingChart } from "./woodpecker-views";

const SPEED_MS = { lowest: 1, highest: 10 } as const;
const WOOD_KN_M = { lowest: 4, highest: 52 } as const;
const GIVE_MM = { lowest: 0, highest: 10 } as const;
const BRAIN_MM = { lowest: 15, highest: 160 } as const;
/** The clock runs a thousand times slower than time does: a millisecond a second. It begins this long before the beak touches. */
const MS_PER_S = 1;
const LEAD_MS = 2;
/** The preview stays at the deepest point as long before it begins again, ms. */
const HOLD_MS = 1.5;
/** The buttons' cushion, mm for 100 N: the study's simulated one of 20 kN/m. */
const CUSHION = 5;

/** The buttons: a stiff head, a cushioned one as fast, and a cushioned one so fast that its hole is the stiff one's. */
const HEADS = {
  stiff: (peck: Peck, first: Peck): Peck => ({ ...peck, speed_ms: first.speed_ms, give_mm: 0 }),
  cushion: (peck: Peck, first: Peck): Peck => ({ ...peck, speed_ms: first.speed_ms, give_mm: CUSHION }),
  as_deep: (peck: Peck): Peck => ({
    ...peck,
    speed_ms: outcome({ ...peck, give_mm: CUSHION }).as_deep_ms,
    give_mm: CUSHION,
  }),
};
const HEAD_KEYS = ["stiff", "cushion", "as_deep"] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The blow a check case asks for, over the reader's. */
function setupFrom(current: Peck, setting: CheckSetting): Peck {
  const n = (key: keyof Peck) => settingNumber(setting, key, current[key]);
  return { speed_ms: n("speed_ms"), wood_kn_m: n("wood_kn_m"), give_mm: n("give_mm"), brain_mm: n("brain_mm") };
}

/**
 * No cushion in the woodpecker's head (`experiments.woodpecker`): a beak driven into wood, the head stopped behind it and the pressure in
 * its brain, from the browser port (`simulate/woodpecker.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function WoodpeckerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.woodpecker as WoodpeckerRequest | undefined) ?? null;
  const [chosen, setPeck] = useState<Peck | null>(null);
  return (
    <ExhibitFrame
      exhibit="woodpecker"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.woodpecker.at.bird")}</p>
          <p>{t("experiments.woodpecker.at.brains")}</p>
        </>
      }
      whatHappens={<WoodpeckerModel />}
      computed={<WoodpeckerComputed />}
      sweetSpot={<WoodpeckerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WoodpeckerPlay first={start} peck={chosen ?? start} onPeck={setPeck} />
      )}
    </ExhibitFrame>
  );
}

/** The head driven into the wood, again and again, a thousand times slowed, for the overview. */
export function WoodpeckerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.woodpecker as WoodpeckerRequest | undefined;
  return start ? <WoodpeckerPlay first={start} peck={start} preview paused={paused} /> : <PreviewPending />;
}

/** The blow's sliders, what comes of it in a sentence and the figures, in the column beside the views. */
function WoodpeckerControls({ peck, onPeck, shown }: { peck: Peck; onPeck: (next: Peck) => void; shown: Outcome }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.woodpecker.play.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const slider = (key: keyof Peck, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: peck[key],
    onChange: (v: number) => onPeck({ ...peck, [key]: clamp(v, range.lowest, range.highest) }),
  });
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  const values: Record<string, string> = {
    stop: n(shown.stop_ms, 1),
    slowing: n(shown.slowing_g, 0),
    brain: n(peck.brain_mm, 0),
    share: n(100 * shown.share, 0),
    human: n(100 * shown.human_share, 0),
    depth: n(shown.depth_mm, 1),
    stiff: n(outcome({ ...peck, give_mm: 0 }).depth_mm, 1),
  };
  return (
    <>
      <SliderField {...slider("speed_ms", "m/s", SPEED_MS)} step={0.1} digits={2} marks={[3.8]} />
      {/* Wider than the others: the unit left the number no room for its decimal. */}
      <SliderField
        {...slider("give_mm", p("give_unit"), GIVE_MM)}
        step={0.5}
        digits={1}
        marks={[CUSHION]}
        readoutClassName="w-44"
      />
      <SliderField {...slider("brain_mm", "mm", BRAIN_MM)} step={1} digits={0} marks={[23, 33, 151]} />
      <SliderField {...slider("wood_kn_m", "kN/m", WOOD_KN_M)} step={1} digits={0} marks={[13]} />
      {/* Five lines kept free: the sentences differ in length, and the figures below would jump. */}
      <p role="status" className="min-h-[5lh] text-sm font-medium text-primary">
        {t(`experiments.woodpecker.play.status.${peck.give_mm > 0 ? "cushion" : "stiff"}`, values)}
      </p>
      <Figures
        tiles={[
          tile("slowing", shown.slowing_g, 0, "g"),
          tile("force", shown.force_n, 0, "N"),
          tile("depth", shown.depth_mm, 1, "mm"),
          tile("squeeze", shown.squeeze_mm, 1, "mm"),
          tile("wood_share", 100 * shown.wood_share, 0, "%"),
          tile("pressure", shown.pressure_kpa, 0, "kPa"),
          tile("longest", shown.longest_mm, 0, "mm"),
        ]}
      />
    </>
  );
}

function WoodpeckerPlay({
  first,
  peck,
  onPeck,
  preview = false,
  paused = false,
}: { first: Peck; peck: Peck; onPeck?: (next: Peck) => void } & PreviewMode) {
  const { t } = useTranslation();
  const shown = outcome(peck);
  const end = shown.stop_ms;
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // Without a clock: the beak at its deepest, so that a slider shows at once what it does.
  const [clock, setClock] = useState<number | null>(preview ? -LEAD_MS : null);
  const at = Math.min(clock ?? end, end);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? -LEAD_MS) + dt * MS_PER_S;
    if (preview) {
      setClock(next >= end + HOLD_MS ? -LEAD_MS : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(next >= end ? null : next);
  });

  /** A blow, from before the beak touches; for a reader who asked for reduced motion it stays at the deepest point. */
  const strike = () => {
    const moves = startsRunning();
    setClock(moves ? -LEAD_MS : null);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && clock === null) strike();
    else setRunning(next);
  };
  const change = (next: Peck) => {
    setRunning(false);
    setClock(null);
    onPeck?.(next);
  };

  // A check case's "Set it up": its blow.
  useCheckSetting("woodpecker", (setting) => {
    if (preview || !onPeck) return false;
    change(setupFrom(peck, setting));
    return true;
  });

  const now = moment(peck, at);
  const scene = <PeckView peck={peck} now={now} clock={at} />;
  if (preview || !onPeck) return scene;

  const p = (key: string) => t(`experiments.woodpecker.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={strike}>
            {p("strike")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {HEAD_KEYS.map((key) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => change(HEADS[key](peck, first))}>
              {p(`heads.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <BrainView peck={peck} shown={shown} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("brains_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SlowingChart peck={peck} clock={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.woodpecker.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WoodpeckerControls peck={peck} onPeck={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
