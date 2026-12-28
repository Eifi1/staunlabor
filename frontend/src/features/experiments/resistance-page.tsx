import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { ResistanceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/resistance";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ResistanceComputed, ResistanceModel, ResistanceTrick } from "./resistance-sections";
import { CountView, GrowthView, KILL, TrayView } from "./resistance-views";
import {
  CULTURES,
  distribution,
  doublingsOf,
  expectedBins,
  figures,
  grow,
  LD_CELLS,
  present,
  START_CELLS,
  survivors,
  tally,
  type ResistanceFigures,
  type Tally,
} from "./simulate/resistance";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.resistance.play.status",
  widest: {
    growing: { g: "00", with: "00" },
  },
};

type Story = ResistanceRequest["story"];

/** The sliders' ends: the rate in thousand-millionths, the cells in millions. */
const RATE_E9 = { lowest: 0.1, highest: 100 } as const;
const CELLS_M = { lowest: 1, highest: 1000 } as const;
/** Doublings a second. */
const PACE = 3;
/** The preview begins at doubling 12 and rests on the counted tray for so many doublings' time. */
const PREVIEW = { from: 12, rest: 9 } as const;
const SEEDS = 2 ** 32;

const clamp = (v: number, ends: { lowest: number; highest: number }) =>
  Math.min(ends.highest, Math.max(ends.lowest, v));

/** The tray a check case asks for, over the reader's. */
function setupFrom(current: ResistanceRequest, setting: CheckSetting): ResistanceRequest {
  return {
    rate: settingNumber(setting, "rate", current.rate),
    cells: settingNumber(setting, "cells", current.cells),
    seed: settingNumber(setting, "seed", current.seed),
    story: setting.story === "drug" ? "drug" : "before",
  };
}

/**
 * The one that is left (`experiments.resistance`): the 87 cultures of Luria and
 * Delbrück's experiment 23, grown from a few bacteria each and then given what
 * kills them; how often a new cell is resistant, how far the cultures grow, the
 * dice and which of the two stories holds are the reader's. From the browser port
 * (`simulate/resistance.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ResistancePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.resistance as ResistanceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="resistance"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.resistance.at.dishes")}</p>
          <p>{t("experiments.resistance.at.stories")}</p>
          <p>{t("experiments.resistance.at.play")}</p>
        </>
      }
      whatHappens={<ResistanceModel />}
      computed={<ResistanceComputed />}
      sweetSpot={<ResistanceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ResistancePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The dishes growing, given the drug and counted, tray after tray, for the overview. */
export function ResistancePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.resistance as ResistanceRequest | undefined;
  return start ? <ResistancePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far the dishes have grown, then who is left. */
function useStatus(setup: ResistanceRequest, clock: number, counts: readonly number[], counted: Tally | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.resistance.play.status.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const all = n(CULTURES);
  if (counted) {
    if (counted.empty === CULTURES) return s("nobody", { all });
    return s(setup.story, { empty: n(counted.empty), all, most: n(counted.most) });
  }
  const grown = { g: n(Math.floor(clock)), cells: formatSig(START_CELLS * 2 ** Math.floor(clock), locale, 2), all };
  if (setup.story === "drug") return s("growing_drug", grown);
  return s("growing", { ...grown, with: n(counts.filter((k) => k > 0).length) });
}

/** The two sliders, the status and the figures, beside the views. */
function ResistanceControls({
  setup,
  onSetup,
  status,
  shown,
  counted,
}: {
  setup: ResistanceRequest;
  onSetup: (next: ResistanceRequest) => void;
  status: string;
  shown: ResistanceFigures;
  counted: Tally | null;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.resistance.play.${key}`);
  const later = counted ? undefined : p("later");
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="· 10⁻⁹"
        value={setup.rate * 1e9}
        min={RATE_E9.lowest}
        max={RATE_E9.highest}
        step={0.01}
        digits={2}
        log
        marks={[4.58]}
        hint={p("rate_hint")}
        onChange={(v) => onSetup({ ...setup, rate: clamp(v, RATE_E9) / 1e9 })}
      />
      <SliderField
        label={p("cells")}
        unit={p("million")}
        value={setup.cells / 1e6}
        min={CELLS_M.lowest}
        max={CELLS_M.highest}
        step={1}
        digits={0}
        log
        marks={[240]}
        hint={p("cells_hint")}
        onChange={(v) => onSetup({ ...setup, cells: clamp(Math.round(v), CELLS_M) * 1e6 })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "mutations", label: p("mutations_tile"), value: shown.mutations, digits: 2 },
          { key: "mean", label: p("mean_tile"), value: counted?.mean ?? null, digits: 1, note: later },
          { key: "spread", label: p("spread_tile"), value: counted?.spread ?? null, digits: 1, note: later },
          {
            key: "found",
            label: p("found_tile"),
            value: counted?.rate ? counted.rate * 1e9 : null,
            digits: 2,
            unit: "· 10⁻⁹",
            note: counted && counted.rate === null ? p("found_none") : later,
          },
          { key: "both", label: p("both_tile"), value: shown.both * 1e6, digits: 2 },
          { key: "refill", label: p("refill_tile"), value: shown.refill_h, digits: 1, unit: "h" },
        ]}
      />
    </>
  );
}

/** Which story holds, above the views. */
function StoryChoice({ story, onStory }: { story: Story; onStory: (story: Story) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.resistance.play.${key}`);
  return (
    <ToggleGroup
      label={p("story")}
      labelPlacement="above"
      size="sm"
      value={story}
      onChange={onStory}
      options={[
        { value: "before", label: p("story_before") },
        { value: "drug", label: p("story_drug") },
      ]}
    />
  );
}

function ResistancePlay({ start, preview = false, paused = false }: { start: ResistanceRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const { rate, cells, seed, story } = setup;
  const before = story === "before";
  const c = useMemo(() => ({ rate, cells }), [rate, cells]);
  const tray = useMemo(() => grow(c, seed), [c, seed]);
  const left = useMemo(() => survivors(c, tray, before), [c, tray, before]);
  const drug = doublingsOf(c);
  const end = drug + KILL;
  const given = clock >= drug;
  const counts = given ? left : before ? present(tray, clock) : left.map(() => 0);
  const counted = given ? tally(c, left) : null;
  const status = useStatus(setup, clock, counts, counted);

  /** Other dishes, other dice or the other story: from the first doubling again. */
  const change = (next: ResistanceRequest) => {
    setSetup(next);
    setClock(0);
  };

  useFrameLoop(running, (dt) => {
    const next = clock + PACE * dt;
    if (preview && next > end + PREVIEW.rest) {
      setSetup({ ...setup, seed: (seed + 1) % SEEDS });
      setClock(PREVIEW.from);
    } else if (preview || next < end) setClock(next);
    else {
      setClock(end);
      setRunning(false);
    }
  });

  // A check case's "Set it up": its dishes, the drug given and the survivors counted.
  useCheckSetting("resistance", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setSetup(next);
    setClock(doublingsOf(next) + KILL);
    setRunning(false);
    return true;
  });

  const chances = useMemo(() => distribution(c, before), [c, before]);

  const dishes = <TrayView c={c} clock={clock} counts={counts} />;
  if (preview) return dishes;

  const p = (key: string) => t(`experiments.resistance.play.${key}`);
  /** Run from the first doubling again where all is counted. */
  const go = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };
  const toDrug = () => {
    setRunning(false);
    setClock(end);
  };
  const figure = (view: ReactNode, caption: string) => (
    <figure className="space-y-1">
      {view}
      <figcaption className="text-center text-caption text-muted">{p(caption)}</figcaption>
    </figure>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => setSetup({ ...setup, seed: (seed + 1) % SEEDS })}
          />
          <Button variant="secondary" size="sm" onClick={() => change(start)}>
            {p("as_1943")}
          </Button>
          <Button variant="secondary" size="sm" disabled={clock >= end} onClick={toDrug}>
            {p("give")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <StoryChoice story={story} onStory={(next) => setSetup({ ...setup, story: next })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          {figure(dishes, "caption_tray")}
          {figure(<GrowthView c={c} tray={tray} counts={left} clock={clock} before={before} />, "caption_growth")}
          {figure(
            <CountView bins={counted?.bins ?? null} expected={expectedBins(chances)} measured={cells === LD_CELLS} />,
            "caption_count",
          )}
        </div>
        <div className={SIDE.column}>
          <ResistanceControls
            setup={setup}
            onSetup={change}
            status={status}
            shown={figures(c, before, chances)}
            counted={counted}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
