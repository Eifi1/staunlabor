import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BasaltcolumnsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BasaltcolumnsComputed, BasaltcolumnsModel, BasaltcolumnsTrick } from "./basaltcolumns-sections";
import { ColumnView, CornerChart, GroundView } from "./basaltcolumns-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/basaltcolumns";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  front,
  MATERIALS,
  MOST_SEED,
  MOST_STRIAE,
  pattern,
  PIECES,
  piecesAt,
  WIDTHS_M,
  type Front,
  type Material,
  type Pattern,
  type Setup,
} from "./simulate/basaltcolumns";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The column pulled out at the start: a piece near the middle with six neighbours. */
const FIRST_COLUMN = 10;
/** Advances a second on the page: the whole climb takes thirteen seconds. */
const PACE = 10;
/** How long the preview shows the top, s. */
const PREVIEW_HOLD_S = 3;
/** Lengths are shown in m, cm and days for lava, in mm and hours for starch. */
const UNITS = {
  lava: { width: "cm", perM: 100, height: "m", heightPerM: 1, time: "days", perDay: 1 },
  starch: { width: "mm", perM: 1000, height: "mm", heightPerM: 1000, time: "hours", perDay: 24 },
} as const;
/** The width a material starts with, m. */
const FIRST_WIDTH_M: Readonly<Record<Material, number>> = { lava: 0.5, starch: 0.002 };
/** The widest numbers of the sentences that run with the climb. */
const WIDE = { height: "00.00", corners: "0.0", six: "00" };
const ROOM: Room = { at: "experiments.basaltcolumns.play.status", widest: { lava: WIDE, starch: WIDE } };

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "width_m" | "striae" | "seed") => settingNumber(setting, key, current[key]);
  return {
    material: MATERIALS.find((name) => name === setting.material) ?? current.material,
    width_m: n("width_m"),
    striae: n("striae"),
    seed: n("seed"),
  };
}

/**
 * Why lava cracks into six corners (`experiments.basaltcolumns`): the cracks from above, climbing from the ground through the rock, and one
 * column pulled out, from the browser port (`simulate/basaltcolumns.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function BasaltcolumnsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.basaltcolumns as BasaltcolumnsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="basaltcolumns"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.basaltcolumns.at.task")}</p>
          <p>{t("experiments.basaltcolumns.at.page")}</p>
        </>
      }
      whatHappens={<BasaltcolumnsModel />}
      computed={<BasaltcolumnsComputed />}
      sweetSpot={<BasaltcolumnsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BasaltcolumnsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cracks climb and bend from rectangles to six corners, again and again, for the overview. */
export function BasaltcolumnsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.basaltcolumns as BasaltcolumnsRequest | undefined;
  return start ? <BasaltcolumnsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The climb's clock: advance after advance to the top, on the overview again and again. */
function useClimb(
  striae: number,
  onStriae: (striae: number) => void,
  { preview = false, paused = false }: PreviewMode,
) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // What of the next advance has passed, or on the overview how long the top has stood, s.
  const [spare, setSpare] = useState(0);
  const done = striae >= MOST_STRIAE;
  useFrameLoop(running, (dt) => {
    const passed = spare + dt;
    if (!done) {
      const steps = Math.floor(passed * PACE);
      setSpare(passed - steps / PACE);
      if (steps > 0) onStriae(Math.min(MOST_STRIAE, striae + steps));
      return;
    }
    if (!preview) {
      setRunning(false);
      return;
    }
    const over = passed > PREVIEW_HOLD_S;
    setSpare(over ? 0 : passed);
    if (over) onStriae(0);
  });
  /** Runs or stops; from the top it begins anew, and a reader who asked for reduced motion gets the top at once. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      onStriae(MOST_STRIAE);
      return;
    }
    if (on && done) onStriae(0);
    setRunning(on);
  };
  return { running, setRunning, run, done };
}

function useStatus(setup: Setup, now: Pattern, climb: Front): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const words: Record<string, string> = {
    height: formatNumber(climb.height_m * UNITS[setup.material].heightPerM, 2, locale),
    corners: formatNumber(now.mean_corners, 1, locale),
    six: String(Math.round(now.six_share * PIECES)),
    pieces: String(PIECES),
  };
  return t(`experiments.basaltcolumns.play.status.${setup.striae === 0 ? "ground" : setup.material}`, words);
}

/** How far the cracks have climbed, how wide the columns are, and what they grow in. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.basaltcolumns.play.${key}`);
  const [least, most] = WIDTHS_M[setup.material];
  const { width, perM } = UNITS[setup.material];
  return (
    <>
      <SliderField
        label={p("striae")}
        unit=""
        value={setup.striae}
        min={0}
        max={MOST_STRIAE}
        step={1}
        digits={0}
        hint={p("striae_hint")}
        onChange={(v) => onChange({ striae: Math.min(MOST_STRIAE, Math.max(0, Math.round(v))) })}
      />
      <SliderField
        label={p("width")}
        unit={width}
        value={setup.width_m * perM}
        min={least * perM}
        max={most * perM}
        step={1}
        digits={setup.material === "lava" ? 0 : 1}
        log
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_m: Math.min(most, Math.max(least, v / perM)) })}
      />
    </>
  );
}

/** The angles near 120°, one advance's height, the cracks' speed and how long they have climbed. */
function BasaltcolumnsTiles({ material, now, climb }: { material: Material; now: Pattern; climb: Front }) {
  const { t } = useTranslation();
  const units = UNITS[material];
  const time = climb.days * units.perDay;
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.basaltcolumns.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("y_share", 100 * now.y_share, 0, "%"),
        tile("stria", climb.stria_m * units.perM, material === "lava" ? 1 : 2, units.width),
        tile("speed", climb.speed_m_s * 86_400 * 100, 1, "cm"),
        tile(units.time, time, time < 10 ? 1 : 0, material === "lava" ? "d" : "h"),
      ]}
    />
  );
}

function BasaltcolumnsPlay({ start, preview = false, paused = false }: { start: BasaltcolumnsRequest } & PreviewMode) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const [chosen, setChosen] = useState(FIRST_COLUMN);
  const { seed, striae } = setup;
  const way = useMemo(() => course(seed), [seed]);
  const patterns = useMemo(() => way.steps.map((_, at) => pattern(piecesAt(way, at))), [way]);
  const pieces = useMemo(() => piecesAt(way, striae), [way, striae]);
  const now = patterns[striae];
  const climb = front(setup);
  const top = front({ ...setup, striae: MOST_STRIAE });
  const status = useStatus(setup, now, climb);
  const { running, setRunning, run, done } = useClimb(striae, (next) => setSetup((was) => ({ ...was, striae: next })), {
    preview,
    paused,
  });

  /** What the reader sets stops the climb, or the next frame would overwrite it. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setSetup((was) => ({ ...was, ...next }));
  };

  useCheckSetting("basaltcolumns", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  if (preview) return <GroundView pieces={pieces} chosen={chosen} />;

  const p = (key: string) => t(`experiments.basaltcolumns.play.${key}`);
  const { height, heightPerM } = UNITS[setup.material];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={striae > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => change({ striae: 0 })} onRunningChange={run} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ striae: 0, seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
          <Button size="sm" variant="secondary" onClick={() => setChosen((chosen + 1) % PIECES)}>
            {p("next_column")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("material")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.material}
            onChange={(material: Material) => change({ material, width_m: FIRST_WIDTH_M[material] })}
            options={MATERIALS.map((name) => ({ value: name, label: p(`materials.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <GroundView pieces={pieces} chosen={chosen} onChoose={setChosen} />
            <figcaption className="text-center text-caption text-muted">{p("caption_ground")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ColumnView
              way={way}
              chosen={chosen}
              striae={striae}
              fullHeight={top.height_m * heightPerM}
              unit={height}
            />
            <figcaption className="text-center text-caption text-muted">
              {p("caption_column")} {setup.material === "starch" && p("caption_starch")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <CornerChart
              corners={patterns.map((each) => each.mean_corners)}
              neighbours={now.mean_neighbours}
              striae={striae}
              widths={top.height_m / setup.width_m}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption_chart")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          {/* The climb moves the first of them: it stands once the reader is in a field, or it would type over him. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Controls setup={setup} onChange={change} />
          </div>
          <BasaltcolumnsTiles material={setup.material} now={now} climb={climb} />
        </div>
      </div>
    </WidgetCard>
  );
}
