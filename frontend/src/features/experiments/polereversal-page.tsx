import { useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PolereversalRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/polereversal";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PolereversalComputed, PolereversalModel, PolereversalTrick } from "./polereversal-sections";
import { DiscsView, reachKm, SeaView } from "./polereversal-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APART,
  course,
  DURATION,
  floorAge,
  north,
  RATE_MM,
  SPAN_MYR,
  story,
  stripes,
  turns,
  type Setup,
} from "./simulate/polereversal";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the page shows: the floor at a ridge, or the two discs. */
type Part = "sea" | "discs";
const PARTS: readonly Part[] = ["sea", "discs"];
/** How long a whole run takes on the page, s: six million years, and the machine's hundred units. */
const RUN_S: Readonly<Record<Part, number>> = { sea: 30, discs: 50 };
/** The preview goes faster and rests at today, s. */
const PREVIEW_RUN_S = 10;
const PREVIEW_HOLD_S = 3;

const ROOM: Room = {
  at: "experiments.polereversal.play.status",
  widest: {
    past_north: { age: "0.00", turns: "00" },
    past_south: { age: "0.00", turns: "00" },
    run_same: { time: "00.0", turns: "00" },
    run_other: { time: "00.0", turns: "00" },
  },
};

/**
 * North was once in the south (`experiments.polereversal`): the sea floor at a ridge that keeps the compass's reversals of six million years,
 * and Rikitake's two discs, whose current reverses by itself, from the browser port (`simulate/polereversal.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PolereversalPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.polereversal as PolereversalRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="polereversal"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.polereversal.at.turned")}</p>
          <p>{t("experiments.polereversal.at.page")}</p>
        </>
      }
      whatHappens={<PolereversalModel />}
      computed={<PolereversalComputed />}
      sweetSpot={<PolereversalTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PolereversalPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The floor growing at the ridge again and again, for the overview. */
export function PolereversalPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.polereversal as PolereversalRequest | undefined;
  return start ? <PolereversalPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** How much of the run has passed, 0 to 1; the page begins with the whole of it, the overview at its start, again and again. */
function useClock(part: Part, { preview = false, paused = false }: PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [at, setAt] = useState(preview ? 0 : 1);
  const rested = useRef(0);
  useFrameLoop(running, (dt) => {
    if (at >= 1) {
      rested.current += dt;
      if (!preview) setRunning(false);
      else if (rested.current >= PREVIEW_HOLD_S) setAt(0);
      return;
    }
    rested.current = 0;
    const next = at + dt / (preview ? PREVIEW_RUN_S : RUN_S[part]);
    // The last step counts as the end, or rounding would leave the clock a hair before it.
    setAt(next > 1 - 1e-9 ? 1 : next);
  });
  return {
    at,
    running,
    /** Runs or stops; from the end it begins anew. */
    run: (on: boolean) => {
      if (on && at >= 1) setAt(0);
      setRunning(on);
    },
    restart: () => setAt(0),
    /** The whole run at once, standing still. */
    whole: () => {
      setRunning(false);
      setAt(1);
    },
  };
}

/** A number typed beyond a slider's end stands at that end: the model holds only between them. */
const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The page's way of writing a number, and its words for the play. */
function useSay() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, values?: Record<string, string>) => t(`experiments.polereversal.play.${key}`, values),
    number: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** Which sentence fits the floor under the ship. */
function floorKind(setup: Setup): string {
  if (setup.ship_km === 0) return "here";
  const age = floorAge(setup);
  if (age > SPAN_MYR) return "older";
  return north(age) ? "north" : "south";
}

/** What a part of the page needs: the setting, how much of the run has passed, and the hand's changes. */
interface PartProps {
  setup: Setup;
  at: number;
  onSetup: (change: Partial<Setup>) => void;
}

/** A part's drawing with its caption, and the column beside it. */
function PartFrame({ view, caption, children }: { view: ReactNode; caption: string; children: ReactNode }) {
  return (
    <>
      <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
        <figure className="space-y-2">
          {view}
          <figcaption className="text-center text-caption text-muted">{caption}</figcaption>
        </figure>
      </div>
      <div className={SIDE.column}>{children}</div>
    </>
  );
}

/** The ridge: the floor, its speed and the ship. */
function SeaPart({ setup, at, onSetup, onShip }: PartProps & { onShip: (km: number) => void }) {
  const { p, number } = useSay();
  const ago = SPAN_MYR * (1 - at);
  const status =
    ago === 0
      ? p(`status.${floorKind(setup)}`, { age: number(floorAge(setup), 2), span: number(SPAN_MYR, 0) })
      : p(`status.${north(ago) ? "past_north" : "past_south"}`, { age: number(ago, 2), turns: number(turns(ago), 0) });
  const tiles: Tile[] = [
    { key: "centre", label: p("tiles.centre"), value: 2 * stripes(setup)[0].far_km, digits: 1, unit: "km" },
    { key: "grown", label: p("tiles.grown"), value: setup.rate_mm * SPAN_MYR, digits: 0, unit: "km" },
    { key: "turns", label: p("tiles.turns"), value: turns(0), digits: 0 },
  ];
  return (
    <PartFrame view={<SeaView setup={setup} ago={ago} />} caption={p("caption_sea")}>
      <StatusLine room={ROOM}>{status}</StatusLine>
      <SliderField
        label={p("rate")}
        unit={p("rate_unit")}
        readoutClassName="w-36"
        value={setup.rate_mm / 10}
        min={RATE_MM[0] / 10}
        max={RATE_MM[1] / 10}
        step={0.1}
        digits={1}
        hint={p("rate_hint")}
        onChange={(cm) => onSetup({ rate_mm: clamp(Math.round(10 * cm), RATE_MM) })}
      />
      <SliderField
        label={p("ship")}
        unit="km"
        value={setup.ship_km}
        min={0}
        max={reachKm(setup.rate_mm)}
        step={0.5}
        digits={1}
        hint={p("ship_hint")}
        onChange={onShip}
      />
      <Figures tiles={tiles} />
    </PartFrame>
  );
}

/** The two discs: their run and its nudged twin. */
function DiscsPart({ setup, at, onSetup }: PartProps) {
  const { p, number } = useSay();
  const { run, twin, told } = useMemo(() => {
    const one = course(setup);
    const other = course(setup, true);
    return { run: one, twin: other, told: story(setup, one, other) };
  }, [setup]);
  const time = at * DURATION;
  const status = () => {
    if (at < 1) {
      const passed = run.flips.filter((flip) => flip < time).length;
      return p(`status.${passed % 2 ? "run_other" : "run_same"}`, { time: number(time, 1), turns: number(passed, 0) });
    }
    if (told.flips === 0) return p("status.none");
    return p(`status.${told.parted ? "parted" : "shared"}`, {
      turns: number(told.flips, 0),
      time: number(told.parted, 1),
    });
  };
  const tiles: Tile[] = [
    { key: "turns", label: p("tiles.flips"), value: told.flips, digits: 0 },
    { key: "shortest", label: p("tiles.shortest"), value: told.shortest || null, digits: 1 },
    { key: "longest", label: p("tiles.longest"), value: told.longest || null, digits: 1 },
    { key: "balance", label: p("tiles.balance"), value: told.balance, digits: 2 },
  ];
  return (
    <PartFrame view={<DiscsView setup={setup} run={run} twin={twin} at={at} />} caption={p("caption_discs")}>
      <StatusLine room={ROOM}>{status()}</StatusLine>
      <SliderField
        label={p("apart")}
        unit=""
        value={setup.apart}
        min={APART[0]}
        max={APART[1]}
        step={0.25}
        digits={2}
        hint={p("apart_hint")}
        onChange={(apart) => onSetup({ apart: clamp(apart, APART) })}
      />
      <Figures tiles={tiles} />
    </PartFrame>
  );
}

function PolereversalPlay({ start, preview = false, paused = false }: { start: PolereversalRequest } & PreviewMode) {
  const { p } = useSay();
  const [part, setPart] = useState<Part>("sea");
  const [setup, setSetup] = useState<Setup>(start);
  const { at, running, run, restart, whole } = useClock(part, { preview, paused });

  /** The ship stays on the floor that is drawn when a slower ridge brings a finer scale. */
  const change = (next: Partial<Setup>) => {
    const merged = { ...setup, ...next };
    setSetup({ ...merged, ship_km: clamp(merged.ship_km, [0, reachKm(merged.rate_mm)]) });
  };

  // A check case's "Set it up": its part of the page with its numbers, the whole run at once.
  useCheckSetting("polereversal", (setting) => {
    if (preview) return false;
    setPart(setting.part === "discs" ? "discs" : "sea");
    change({
      rate_mm: settingNumber(setting, "rate_mm", setup.rate_mm),
      ship_km: settingNumber(setting, "ship_km", setup.ship_km),
      apart: settingNumber(setting, "apart", setup.apart),
    });
    whole();
    return true;
  });

  if (preview) return <SeaView setup={setup} ago={SPAN_MYR * (1 - at)} />;

  return (
    <WidgetCard
      title={p("title")}
      hint={p(`hint_${part}`)}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && at < 1} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("part")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={part}
            onChange={(next: Part) => {
              whole();
              setPart(next);
            }}
            options={PARTS.map((name) => ({ value: name, label: p(`parts.${name}`) }))}
          />
        </div>
        {part === "sea" ? (
          <SeaPart
            setup={setup}
            at={at}
            onSetup={change}
            onShip={(ship_km) => {
              // The ship sails today: over the floor as it lies now.
              whole();
              change({ ship_km });
            }}
          />
        ) : (
          <DiscsPart setup={setup} at={at} onSetup={change} />
        )}
      </div>
    </WidgetCard>
  );
}
