import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AntibodyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AntibodyComputed, AntibodyModel, AntibodyTrick } from "./antibody-sections";
import { GrowthChart, SceneView } from "./antibody-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/antibody";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  cell,
  clone,
  CUTS,
  DIVISION_H,
  figures,
  firstFit,
  fitsAmong,
  lock,
  MEMORY,
  MOST_CELLS,
  NEEDED,
  noneChance,
  type AntibodyFigures,
  type Setup,
} from "./simulate/antibody";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.antibody.play.status",
  widest: {
    search: { cells: "00'000", share: "00.0" },
    growing: { copies: "000'000" },
  },
};

/** All the keys there are, drawn in this many seconds; the clone's days a second; how often the drawing takes a new cell. */
const KEYS_S = 5;
const DAYS_A_SECOND = 1;
const LOOKS_A_SECOND = 2;
/** A press on the larger button draws this many cells. */
const MANY = 100_000;
/** The overview shows the search from here on, and rests this long on the finished clone. */
const PREVIEW = { from: 30_000, rest_s: 2 } as const;

const clamp = (v: number, [lo, hi]: number[]) => Math.min(hi, Math.max(lo, v));

/** How far the visitor is: the cells drawn, and the days since the fitting one met the germ. */
interface Progress {
  cells: number;
  days: number;
}
const NOTHING: Progress = { cells: 0, days: 0 };

const setupOf = ({ cuts, division_h, needed, memory }: AntibodyRequest): Setup => ({
  cuts,
  division_h,
  needed,
  memory,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    cuts: Math.round(settingNumber(setting, "cuts", current.cuts)),
    division_h: settingNumber(setting, "division_h", current.division_h),
    needed: settingNumber(setting, "needed", current.needed),
    memory: settingNumber(setting, "memory", current.memory),
  };
}

/**
 * Billions of keys in the blood (`experiments.antibody`): a germ, cells that each carry a key cut at random, and the
 * copies made of the first that fits, from the browser port (`simulate/antibody.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AntibodyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antibody as AntibodyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="antibody"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.antibody.at.antibody")}</p>
          <p>{t("experiments.antibody.at.cells")}</p>
          <p>{t("experiments.antibody.at.page")}</p>
        </>
      }
      whatHappens={<AntibodyModel />}
      computed={<AntibodyComputed />}
      sweetSpot={<AntibodyTrick />}
    >
      {start ? <AntibodyPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The search and the clone, again and again, for the overview. */
export function AntibodyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antibody as AntibodyRequest | undefined;
  return start ? <AntibodyPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What has happened so far: no cell yet, none that fits, the clone growing, enough. */
function useStatus(progress: Progress, first: number | null, setup: Setup, shown: AntibodyFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const { cells, days } = progress;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.antibody.play.status.${key}`, values);
  if (cells === 0) return s("none", { keys: n(shown.keys) });
  if (first === null || cells < first) {
    return s("search", { cells: n(cells), share: n(100 * (1 - noneChance(setup.cuts, cells)), 1) });
  }
  if (days < shown.first_days) {
    return s("growing", { first: n(first), days: n(days, 1), copies: n(Math.floor(clone(setup, 1, days))) });
  }
  return s("enough", { first: n(first), days: n(days, 1), needed: n(setup.needed), second: n(shown.second_days, 1) });
}

/** The key's cuts, the division, how many are enough, and how many wait at the second meeting. */
function AntibodyControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antibody.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cuts")}
        unit=""
        value={setup.cuts}
        min={CUTS[0]}
        max={CUTS[1]}
        step={1}
        digits={0}
        marks={[5]}
        hint={p("cuts_hint")}
        onChange={(v) => onSetup({ ...setup, cuts: Math.round(clamp(v, CUTS)) })}
      />
      <SliderField
        label={p("division")}
        unit="h"
        value={setup.division_h}
        min={DIVISION_H[0]}
        max={DIVISION_H[1]}
        step={0.5}
        digits={1}
        marks={[4, 8]}
        hint={p("division_hint")}
        onChange={(v) => onSetup({ ...setup, division_h: clamp(v, DIVISION_H) })}
      />
      <SliderField
        label={p("needed")}
        unit=""
        value={setup.needed}
        min={NEEDED[0]}
        max={NEEDED[1]}
        step={1}
        digits={0}
        log
        hint={p("needed_hint")}
        readoutClassName="w-40"
        onChange={(v) => onSetup({ ...setup, needed: Math.round(clamp(v, NEEDED)) })}
      />
      <SliderField
        label={p("memory")}
        unit=""
        value={setup.memory}
        min={MEMORY[0]}
        max={MEMORY[1]}
        step={1}
        digits={0}
        log
        hint={p("memory_hint")}
        onChange={(v) => onSetup({ ...setup, memory: Math.round(clamp(v, MEMORY)) })}
      />
    </>
  );
}

/** What the chance and the doubling give, and how many of the cells drawn so far fit. */
function AntibodyTiles({ shown, fits, share }: { shown: AntibodyFigures; fits: number; share: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antibody.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "keys", label: p("keys"), value: shown.keys, digits: 0 },
        { key: "fits", label: p("fits"), value: fits, digits: 0 },
        { key: "share", label: p("share"), value: 100 * share, digits: 1, unit: "%" },
        { key: "half", label: p("half"), value: shown.half_cells, digits: 0 },
        { key: "sure", label: p("sure"), value: shown.sure_cells, digits: 0 },
        { key: "blood", label: p("blood"), value: shown.blood_fits, digits: 0 },
        { key: "first", label: p("first"), value: shown.first_days, digits: 1, unit: "d" },
        { key: "second", label: p("second"), value: shown.second_days, digits: 1, unit: "d" },
        { key: "saved", label: p("saved"), value: shown.saved_days, digits: 1, unit: "d" },
      ]}
    />
  );
}

/** The cell the drawing shows: the one that fits once it is found; while the search runs only a few a second, so the
 *  picture does not flicker; else the last one drawn. */
function lookedAt(cells: number, first: number | null, searching: boolean, keys: number): number {
  if (first !== null && cells >= first) return first;
  if (!searching) return cells;
  const step = keys / KEYS_S / LOOKS_A_SECOND;
  return Math.min(cells, Math.max(1, Math.floor(cells / step) * step));
}

function AntibodyPlay({ start, preview = false, paused = false }: { start: AntibodyRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(setupOf(start));
  const [germ, setGerm] = useState(start.germ);
  const [progress, setProgress] = useState<Progress>(preview ? { cells: PREVIEW.from, days: 0 } : NOTHING);
  const [rest, setRest] = useState(0);

  const { cuts } = setup;
  const { cells, days } = progress;
  const shown = useMemo(() => figures(setup), [setup]);
  const wanted = useMemo(() => lock(cuts, germ), [cuts, germ]);
  const first = useMemo(() => firstFit(cuts, germ), [cuts, germ]);
  const found = first !== null && cells >= first;
  // Before the first that fits there is none: the search is not counted again at every frame.
  const fits = useMemo(() => (found ? fitsAmong(cuts, germ, cells) : 0), [found, cuts, germ, cells]);
  const over = found ? days >= shown.first_days : cells >= MOST_CELLS;
  const status = useStatus(progress, first, setup, shown);

  useFrameLoop(running && (preview || !over), (dt) => {
    if (over) {
      // Only the overview goes on: it rests on the finished clone, then searches anew.
      if (rest + dt < PREVIEW.rest_s) setRest(rest + dt);
      else {
        setRest(0);
        setProgress({ cells: PREVIEW.from, days: 0 });
      }
    } else if (found) {
      setProgress({ cells, days: Math.min(shown.first_days, days + dt * DAYS_A_SECOND) });
    } else {
      const next = cells + Math.max(1, Math.round((dt * shown.keys) / KEYS_S));
      setProgress({ cells: Math.min(first ?? MOST_CELLS, next), days: 0 });
    }
  });

  const more = (count: number) => setProgress({ cells: Math.min(MOST_CELLS, cells + count), days });
  /** Another germ, with cells of its own. */
  const another = () => {
    setGerm(germ + 1);
    setProgress(NOTHING);
  };
  /** Keys with more or fewer cuts are other keys: the search begins anew. Another clock keeps the clone, up to its end. */
  const change = (next: Setup) => {
    setSetup(next);
    setProgress(next.cuts === cuts ? { cells, days: Math.min(days, figures(next).first_days) } : NOTHING);
  };

  // A check case's "Set it up": its keys, clock and numbers, the page's first germ, its cells and days.
  useCheckSetting("antibody", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setGerm(start.germ);
    setRunning(false);
    setProgress({ cells: Math.round(settingNumber(setting, "cells", 0)), days: settingNumber(setting, "days", 0) });
    return true;
  });

  const number = lookedAt(cells, first, running, shown.keys);
  const copies = found ? (over ? setup.needed : clone(setup, 1, days)) : 0;
  const looked = useMemo(() => (number > 0 ? cell(cuts, germ, number) : null), [cuts, germ, number]);
  const scene = <SceneView lock={wanted} shown={looked} number={number} copies={copies} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.antibody.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setProgress(NOTHING);
              setRunning(on);
            }}
            started={cells > 0 && !over}
          />
          <RestartButton onClick={() => setProgress(NOTHING)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={cells >= MOST_CELLS}
            aria-label={p("one")}
            onClick={() => more(1)}
          >
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={cells >= MOST_CELLS}
            aria-label={p("many")}
            onClick={() => more(MANY)}
          >
            +{formatNumber(MANY, 0, locale)}
          </Button>
          <IconAction icon={Shuffle} label={p("another")} variant="secondary" onClick={another} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GrowthChart setup={setup} shown={shown} days={found ? days : null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.antibody.growth.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <SliderField
            label={p("days")}
            unit="d"
            value={days}
            min={0}
            max={shown.first_days}
            step={0.1}
            digits={1}
            disabled={!found}
            hint={p("days_hint")}
            onChange={(v) => {
              setRunning(false);
              // The track's last step may fall short of the end: there it counts as reached.
              setProgress({ cells, days: v > shown.first_days - 0.1 ? shown.first_days : Math.max(0, v) });
            }}
          />
          <AntibodyControls setup={setup} onSetup={change} />
          <AntibodyTiles shown={shown} fits={fits} share={1 - noneChance(cuts, cells)} />
        </div>
      </div>
    </WidgetCard>
  );
}
