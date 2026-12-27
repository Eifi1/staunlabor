import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { PhonebooksRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/phonebooks";
import { ExhibitFrame } from "./exhibit-frame";
import { PhonebooksComputed, PhonebooksModel, PhonebooksTrick } from "./phonebooks-sections";
import { SceneView, useBookWords } from "./phonebooks-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  FRICTION,
  GAP_MM,
  SHEETS,
  THICKNESS_MM,
  type BookFigures,
  type Books,
  type Setup,
} from "./simulate/phonebooks";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the books are drawn apart, mm a second. */
const RATE = 30;
/** The preview's round, and how long the books hold at its start, s. */
const PREVIEW_S = 8;
const HOLDS_S = 1.5;
/** Two phone books of 800 pages, on paper taken half as thick. */
const PHONE = { sheets: 400, thickness_mm: 0.05 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const even = (sheets: number) => clamp(2 * Math.round(sheets / 2), SHEETS);

/** The books a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "books">) => settingNumber(setting, key, current[key]);
  return {
    sheets: n("sheets"),
    gap_mm: n("gap_mm"),
    thickness_mm: n("thickness_mm"),
    friction: n("friction"),
    books: setting.books === "thinned" ? "thinned" : "whole",
  };
}

/**
 * Two books that will not part (`experiments.phonebooks`): two books leafed into each other sheet by sheet and pulled at their spines, from
 * the browser port (`simulate/phonebooks.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PhonebooksPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.phonebooks as PhonebooksRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="phonebooks"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.phonebooks.at.books")}</p>
          <p>{t("experiments.phonebooks.at.page")}</p>
        </>
      }
      whatHappens={<PhonebooksModel />}
      computed={<PhonebooksComputed />}
      sweetSpot={<PhonebooksTrick setup={setup} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PhonebooksPlay start={start} setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The books hold a moment and are drawn apart, again and again, for the overview. */
export function PhonebooksPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.phonebooks as PhonebooksRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % PREVIEW_S));
  if (!start) return <PreviewPending />;
  const setup: Setup = { ...start, gap_mm: clamp(start.gap_mm + RATE * Math.max(0, clock - HOLDS_S), GAP_MM) };
  return <SceneView setup={setup} f={figures(setup)} />;
}

/** What the reader is told: the pull that parts the books, or that the paper tears before. */
function useStatus(f: BookFigures, books: Books): string {
  const { say, force, weight } = useBookWords();
  if (f.slide_n === null || f.weight_kg === null) return say("play.status.tears", { strength: force(f.strength_n) });
  const values = { force: force(f.slide_n), weight: weight(f.weight_kg) };
  if (books === "thinned") return say("play.status.thinned", values);
  const holds = say("play.status.holds", values);
  return f.measured ? holds : `${holds} ${say("play.status.beyond")}`;
}

interface SliderProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The gap between spine and overlap, the books, the paper. */
function BookSliders({ setup, onSetup }: SliderProps) {
  const { say } = useBookWords();
  const slider = (
    key: Exclude<keyof Setup, "books">,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={say(`play.${key}`)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={say(`play.${key}_hint`)}
      onChange={(v) => onSetup({ [key]: key === "sheets" ? even(v) : clamp(v, range) })}
    />
  );
  return (
    <>
      {slider("sheets", "", SHEETS, 2, 0)}
      {slider("gap_mm", "mm", GAP_MM, 1, 0)}
      {slider("thickness_mm", "mm", THICKNESS_MM, 0.01, 2)}
      {slider("friction", "", FRICTION, 0.01, 2)}
    </>
  );
}

function BookTiles({ f }: { f: BookFigures }) {
  const { say } = useBookWords();
  const p = (key: string) => say(`play.${key}`);
  const torn = f.tears ? p("torn") : undefined;
  return (
    <Figures
      tiles={[
        {
          key: "weight",
          label: p("weight_tile"),
          value: f.weight_kg,
          digits: (f.weight_kg ?? 1) < 1 ? 2 : 1,
          unit: "kg",
          note: torn,
        },
        { key: "harder", label: p("harder_tile"), value: f.harder, digits: 0, unit: "×", note: torn },
        {
          key: "inner",
          label: p("inner_tile"),
          value: f.inner_n,
          digits: 2,
          unit: "N",
          note: f.tears ? p("inner_full") : undefined,
        },
        { key: "strength", label: p("strength_tile"), value: f.strength_n, digits: 0, unit: "N" },
        {
          key: "alpha",
          label: p("alpha_tile"),
          value: f.alpha,
          digits: 1,
          note: f.measured ? undefined : p("alpha_beyond"),
        },
        { key: "tilt", label: p("tilt_tile"), value: f.tilt_deg, digits: 1, unit: "°" },
        {
          key: "sheets",
          label: p("sheets_tile"),
          value: f.tear_sheets,
          digits: 0,
          note: f.tear_sheets === null ? p("sheets_none") : undefined,
        },
      ]}
    />
  );
}

interface PlayProps {
  start: Setup;
  setup: Setup;
  onSetup: (next: Setup) => void;
}

function PhonebooksPlay({ start, setup, onSetup }: PlayProps) {
  const { say } = useBookWords();
  // The books hold until the reader draws them apart.
  const { running, setRunning } = useRunning({ initially: false });
  // The gap the reader set last: the restart goes back to it.
  const [from, setFrom] = useState(start.gap_mm);
  const f = useMemo(() => figures(setup), [setup]);
  const status = useStatus(f, setup.books);
  const p = (key: string) => say(`play.${key}`);
  const most = GAP_MM[1];
  const over = setup.gap_mm >= most;
  const back = from < most ? from : start.gap_mm;

  useFrameLoop(running && !over && !f.tears, (dt) => {
    const next = Math.min(most, setup.gap_mm + dt * RATE);
    onSetup({ ...setup, gap_mm: next });
    if (next >= most) setRunning(false);
  });

  /** The reader sets something: the run stops, or its next frame would write over it. */
  const set = (next: Partial<Setup>) => {
    setRunning(false);
    if (next.gap_mm !== undefined) setFrom(next.gap_mm);
    onSetup({ ...setup, ...next });
  };
  const run = (on: boolean) => {
    if (on && over) onSetup({ ...setup, gap_mm: back });
    setRunning(on);
  };
  const again = () => {
    onSetup({ ...setup, gap_mm: back });
    setRunning(startsRunning());
  };

  // A check case's "Set it up": its books, at rest.
  useCheckSetting("phonebooks", (setting) => {
    set(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !f.tears}
            started={setup.gap_mm > back && !over}
            disabled={f.tears}
            onRunningChange={run}
          />
          <RestartButton onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
          <ToggleGroup
            label={p("books")}
            labelPlacement="above"
            size="sm"
            value={setup.books}
            onChange={(books: Books) => set({ books })}
            options={[
              { value: "whole", label: p("books_whole") },
              { value: "thinned", label: p("books_thinned") },
            ]}
          />
          <Button size="sm" onClick={() => set(start)}>
            {p("pads")}
          </Button>
          <Button size="sm" onClick={() => set({ ...start, ...PHONE })}>
            {p("phone")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} f={f} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BookSliders setup={setup} onSetup={set} />
          <BookTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
