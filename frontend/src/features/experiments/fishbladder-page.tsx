import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FishbladderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fishbladder";
import { ExhibitFrame } from "./exhibit-frame";
import { FishbladderComputed, FishbladderModel, FishbladderTrick } from "./fishbladder-sections";
import { FishView, SizeChart } from "./fishbladder-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { after, DEEPEST_M, figures, type Fish, type FishFigures } from "./simulate/fishbladder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many hours pass in a second: a fish pulled up is in balance again within seconds, one that went down within half a minute. */
const HOURS_PER_S = 2;
const PREVIEW_HOURS_PER_S = 1;
/** The button's depth: from the page's 30 m the bladder doubles on the way there. */
const UP_M = 10;
/** The widest numbers of the sentences that run with the clock. */
const RUNS = { percent: "000", lift: "000", hours: "00.0" };
const ROOM: Room = {
  at: "experiments.fishbladder.play.status",
  widest: { easy: { percent: "000" }, light: RUNS, stranded: RUNS, heavy: RUNS },
};

const metres = (v: number) => Math.min(DEEPEST_M, Math.max(0, v));
/** Hours: tenths while they are few, and never naught while the gas still changes. */
const hoursText = (hours: number, locale: string) => formatNumber(Math.max(0.1, hours), hours < 10 ? 1 : 0, locale);

/** The fish and its bubble of gas: the reader pulls the fish up or down and lets the hours pass, from the browser port
 *  (`simulate/fishbladder.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults. */
export function FishbladderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fishbladder as FishbladderRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="fishbladder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fishbladder.at.fish")}</p>
          <p>{t("experiments.fishbladder.at.page")}</p>
        </>
      }
      whatHappens={<FishbladderModel />}
      computed={<FishbladderComputed />}
      sweetSpot={<FishbladderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FishbladderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fish just pulled up, its bladder shrinking to the right size, again and again, for the overview. */
export function FishbladderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fishbladder as FishbladderRequest | undefined;
  return start ? <FishbladderPlay start={{ ...start, depth_m: UP_M }} preview paused={paused} /> : <PreviewPending />;
}

/** What the bladder does to the fish here, and how long it takes to put right. */
function useStatus(fish: Fish, shown: FishFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const words: Record<string, string> = {
    depth: formatNumber(fish.depth_m, Number.isInteger(fish.depth_m) ? 0 : 1, locale),
    right: formatNumber(shown.right_ml, 0, locale),
    percent: formatNumber(100 * shown.ratio, 0, locale),
    lift: formatNumber(Math.abs(shown.lift_g), 0, locale),
    hours: hoursText(shown.hours, locale),
  };
  return t(`experiments.fishbladder.play.status.${shown.zone}`, words);
}

/** The figures beside the drawing. */
function FishTiles({ shown, clock }: { shown: FishFigures; clock: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.fishbladder.play.tiles.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit: string): Tile => ({
    key,
    label: w(key),
    value,
    digits,
    unit: value === null ? undefined : unit,
  });
  return (
    <Figures
      tiles={[
        tile("pressure", shown.pressure_atm, 1, "atm"),
        tile("size", 100 * shown.ratio, 0, "%"),
        tile("push", shown.lift_n, 2, "N"),
        tile("hours", shown.hours, 1, "h"),
        { ...tile("slow", shown.slow_rise_h, 1, "h"), note: shown.slow_rise_h === null ? w("no_rise") : undefined },
        tile("clock", clock, 1, "h"),
      ]}
    />
  );
}

function FishbladderPlay({ start, preview = false, paused = false }: { start: FishbladderRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [fish, setFish] = useState<Fish>(start);
  const [clock, setClock] = useState(0);
  const shown = figures(fish);
  const status = useStatus(fish, shown);
  const balanced = shown.zone === "balanced";

  useFrameLoop(running, (dt) => {
    if (preview) {
      setFish(balanced ? start : after(fish, dt * PREVIEW_HOURS_PER_S));
      return;
    }
    const passed = Math.min(dt * HOURS_PER_S, shown.hours);
    setClock(clock + passed);
    setFish(after(fish, dt * HOURS_PER_S));
    if (dt * HOURS_PER_S >= shown.hours) setRunning(false);
  });

  /** The fish moved by hand: the gas in it stays, and the hours go on if they run. */
  const moveTo = (depth: number) => setFish({ ...fish, depth_m: metres(depth) });
  /** Another fish, its hours from the start; the clock stops, or the next frame would overwrite what the reader set. */
  const begin = (next: Fish) => {
    setRunning(false);
    setClock(0);
    setFish(next);
  };

  // A check case's "Set it up": its fish, at rest.
  useCheckSetting("fishbladder", (setting) => {
    if (preview) return false;
    begin({
      balance_m: settingNumber(setting, "balance_m", fish.balance_m),
      depth_m: settingNumber(setting, "depth_m", fish.depth_m),
    });
    return true;
  });

  const scene = <FishView fish={fish} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.fishbladder.play.${key}`);
  const slider = { unit: "m", min: 0, max: DEEPEST_M, step: 0.5, digits: 1 };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={clock > 0 && !balanced}
            disabled={balanced}
          />
          <RestartButton onClick={() => begin(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" variant="secondary" onClick={() => moveTo(UP_M)}>
            {p("up")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => moveTo(start.depth_m)}>
            {p("down")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
            <SizeChart
              balances={[fish.balance_m]}
              depth={fish.depth_m}
              label={t("experiments.fishbladder.view_size")}
            />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField {...slider} label={p("depth")} hint={p("depth_hint")} value={fish.depth_m} onChange={moveTo} />
          {/* The hours move this one: they stand once the reader is in the field, or they would type over him. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              {...slider}
              label={p("balance")}
              hint={p("balance_hint")}
              value={fish.balance_m}
              onChange={(v) => begin({ ...fish, balance_m: metres(v) })}
            />
          </div>
          <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={ROOM}>
            {status}
          </StatusLine>
          <FishTiles shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
