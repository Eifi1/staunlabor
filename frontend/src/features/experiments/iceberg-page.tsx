import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { IcebergRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/iceberg";
import { ExhibitFrame } from "./exhibit-frame";
import { IcebergSliders, IcebergTiles } from "./iceberg-controls";
import { IcebergComputed, IcebergModel, IcebergTrick } from "./iceberg-sections";
import {
  endOf,
  FOLLOWED_YEARS,
  HIGHEST,
  setupFrom,
  SLICE,
  sliced,
  startOf,
  sunkOf,
  THINGS,
  undone,
  type Setup,
  type Thing,
} from "./iceberg-setup";
import { BlockView, RiseChart, SheetView, SliceChart } from "./iceberg-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { liftM, rootM, sheetFigures, TODAY_YEARS, topLowerM } from "./simulate/iceberg";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the rest takes to rise on the page, and the land to follow the ice, seconds. */
const RUN_S = { berg: 3, mountain: 6, sheet: 9 } as const;
/** The preview: a slice off the iceberg after a while, its rise, and a rest before it starts again. */
const PREVIEW = { cut: 1.5, loop: 6, slice: 20 } as const;

/**
 * Why mountains have roots (`experiments.iceberg`): an iceberg in the sea, a
 * mountain range on the mantle and the land under an ice sheet, from the browser
 * port (`simulate/iceberg.ts`, held to the engine by `simulate.test.ts`). The
 * reader cuts slices off the top and sees the rest rise. No route: the start
 * comes with the defaults.
 */
export function IcebergPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.iceberg as IcebergRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="iceberg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.iceberg.at.berg")}</p>
          <p>{t("experiments.iceberg.at.airy")}</p>
          <p>{t("experiments.iceberg.at.page")}</p>
        </>
      }
      whatHappens={<IcebergModel />}
      computed={<IcebergComputed />}
      sweetSpot={<IcebergTrick mountain={start?.mountain ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IcebergPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The iceberg losing a slice and rising, again and again, for the overview. */
export function IcebergPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.iceberg as IcebergRequest | undefined;
  if (!start) return <PreviewPending />;
  return <IcebergPlay setup={startOf(start)} preview paused={paused} />;
}

/** The iceberg at this moment of the preview's loop. */
function previewAt(setup: Setup, clock: number): Setup {
  if (clock < PREVIEW.cut) return setup;
  const after = sliced(setup, PREVIEW.slice);
  return { ...after, years: Math.min(endOf(after), ((clock - PREVIEW.cut) * endOf(after)) / RUN_S.berg) };
}

/** Whether something is still on its way: a block to its place of rest, or the land after the ice. */
const onItsWay = (setup: Setup) =>
  (setup.thing === "sheet" ? setup.melted : setup.from !== 0) && setup.years < endOf(setup);

/** The slice would reach down into the sea or the flat land: nothing is left up there to cut. */
const tooLow = (setup: Setup) =>
  setup.thing !== "sheet" && setup[setup.thing].height_m - sunkOf(setup) < SLICE[setup.thing];

/** What the reader is told: how the thing lies, or what the slices, the ice and the years have done. */
function useStatus(setup: Setup, running: boolean) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.iceberg.play.status.${key}`, o);
  const m = (v: number) => formatNumber(v, 0, locale);
  const moving = running && onItsWay(setup);
  if (setup.thing === "sheet") {
    const f = sheetFigures(setup.sheet, setup.years);
    if (!setup.melted) return s("frozen", { ice: m(setup.sheet.ice_m), dent: m(f.dent_m) });
    // The clock in the drawing counts the years; a line that changed with every
    // frame would leave a screen reader no time to finish it.
    if (moving) return s("land_rising");
    const rate = formatNumber(f.rate_mm_a, 1, locale);
    return s("land_at", { years: m(setup.years), risen: m(f.risen_m), left: m(f.left_m), rate });
  }
  const { thing, cut } = setup;
  const block = setup[thing];
  const n = (metres: number) => formatSig(thing === "berg" ? metres : metres / 1000, locale, 3);
  if (moving) return s(setup.from > 0 ? "rising" : "sinking");
  const told: string[] = [];
  if (cut === 0) told.push(s(`rest_${thing}`, { above: n(block.height_m), below: n(rootM(block)) }));
  else {
    const off = Math.abs(cut);
    const way = { slice: n(off), top: n(topLowerM(block, off)), lift: n(liftM(block, off)) };
    told.push(s(`${cut > 0 ? "cut" : "piled"}_${thing}`, way));
  }
  if (tooLow(setup)) told.push(s("too_low"));
  return told.join(" ");
}

/** The clock over the drawing: for the mountain and the land, whose way takes years. */
function useClock(setup: Setup) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.iceberg.scene.${key}`, o);
  const years = formatNumber(Math.round(setup.years / 100) * 100, 0, locale);
  if (setup.thing === "sheet") return setup.melted ? s("since_ice", { years }) : s("ice_age");
  return setup.thing === "mountain" && setup.cut !== 0 ? s("since_slice", { years }) : null;
}

/** The buttons of the thing afloat: a slice off or on, or the ice gone and today. */
function IcebergActions({ setup, onSetup, onRun }: { setup: Setup; onSetup: (s: Setup) => void; onRun: () => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceberg.play.${key}`);
  const act = (next: Setup) => {
    onSetup(next);
    onRun();
  };
  if (setup.thing === "sheet") {
    return (
      <Button size="sm" onClick={() => act({ ...setup, melted: true, years: 0 })}>
        {p("melt")}
      </Button>
    );
  }
  const { thing } = setup;
  const slice = SLICE[thing];
  const full = setup[thing].height_m + topLowerM(setup[thing], slice) > HIGHEST[thing];
  return (
    <>
      <Button
        size="sm"
        disabled={tooLow(setup)}
        aria-label={p(`off_${thing}`)}
        onClick={() => act(sliced(setup, slice))}
      >
        {p(`off_${thing}_short`)}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={full}
        aria-label={p(`on_${thing}`)}
        onClick={() => act(sliced(setup, -slice))}
      >
        {p(`on_${thing}_short`)}
      </Button>
    </>
  );
}

/** What floats: the iceberg, the mountain, the land under the ice. */
function ThingChoice({ thing, onThing }: { thing: Thing; onThing: (next: Thing) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceberg.play.${key}`);
  return (
    <div className={SIDE.top}>
      <ToggleGroup
        label={p("thing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={thing}
        onChange={(v: string) => onThing(THINGS.find((one) => one === v) ?? thing)}
        options={THINGS.map((one) => ({ value: one, label: p(`thing_${one}`) }))}
      />
    </div>
  );
}

/** The thing afloat, and beside it what the slices or the years do to it. */
function IcebergViews({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const clock = useClock(setup);
  const caption = (key: string) => (
    <figcaption className="text-center text-caption text-muted">{t(`experiments.iceberg.play.${key}`)}</figcaption>
  );
  const { thing, cut } = setup;
  if (thing === "sheet") {
    return (
      <>
        <figure className="space-y-2">
          <SheetView
            sheet={setup.sheet}
            left={sheetFigures(setup.sheet, setup.melted ? setup.years : 0).left_m}
            melted={setup.melted}
            clock={clock ?? ""}
          />
          {caption("caption_sheet")}
        </figure>
        <figure className="mx-auto w-full max-w-md space-y-2">
          <RiseChart
            sheet={setup.sheet}
            years={setup.melted ? setup.years : null}
            span={FOLLOWED_YEARS}
            today={TODAY_YEARS}
          />
          {caption("caption_rise")}
        </figure>
      </>
    );
  }
  const shown = { block: setup[thing], berg: thing === "berg", cut, sunk: sunkOf(setup) };
  return (
    <>
      <figure className="space-y-2">
        <BlockView {...shown} clock={clock} />
        {caption(`caption_${thing}`)}
      </figure>
      <figure className="mx-auto w-full max-w-md space-y-2">
        <SliceChart {...shown} />
        {caption("caption_slices")}
      </figure>
    </>
  );
}

function IcebergPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const end = endOf(setup);

  useFrameLoop(running && (preview || onItsWay(setup)), (dt) => {
    if (preview) {
      setClock((clock + dt) % PREVIEW.loop);
      return;
    }
    const years = Math.min(end, setup.years + (dt * end) / RUN_S[setup.thing]);
    onSetup?.({ ...setup, years });
    if (years >= end) setRunning(false);
  });

  // A check case's "Set it up": its thing, at the end of its slice's rise or in its year.
  useCheckSetting("iceberg", (setting) => {
    if (preview || !onSetup) return false;
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const status = useStatus(setup, running);
  if (preview || !onSetup) {
    const now = previewAt(setup, clock);
    return <BlockView block={now.berg} berg cut={now.cut} sunk={sunkOf(now)} clock={null} />;
  }

  const p = (key: string) => t(`experiments.iceberg.play.${key}`);
  const still = setup.thing === "sheet" ? !setup.melted : setup.from === 0;
  /** Run at the end shows the last rise once more. */
  const go = (on: boolean) => {
    if (on && setup.years >= end) onSetup({ ...setup, years: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IcebergActions setup={setup} onSetup={onSetup} onRun={() => setRunning(true)} />
          {setup.thing === "sheet" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setRunning(false);
                onSetup({ ...setup, melted: true, years: TODAY_YEARS });
              }}
            >
              {p("today")}
            </Button>
          )}
          <RunPauseButton running={running} onRunningChange={go} started={setup.years > 0} disabled={still} />
          <RestartButton
            labels={{ restart: p("undo") }}
            disabled={setup.thing === "sheet" ? !setup.melted : setup.cut === 0}
            onClick={() => {
              setRunning(false);
              onSetup(undone(setup));
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <ThingChoice
          thing={setup.thing}
          onThing={(thing) => {
            setRunning(false);
            onSetup({ ...undone(setup), thing });
          }}
        />
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <IcebergViews setup={setup} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <IcebergSliders
            setup={setup}
            onSetup={(next) => {
              if (setup.thing !== "sheet") setRunning(false);
              onSetup(next);
            }}
          />
          <IcebergTiles setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
