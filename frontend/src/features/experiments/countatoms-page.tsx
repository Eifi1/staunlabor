import { useState } from "react";
import { useTranslation } from "react-i18next";
import { superscriptNumber, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { CountatomsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/countatoms";
import { CountatomsComputed, CountatomsModel, CountatomsTrick } from "./countatoms-sections";
import { BallView, KnownDigits } from "./countatoms-views";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ZOOM, figures, type Setup } from "./simulate/countatoms";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the ball, mm; how far its diameter, nm, and the box's edge, fm, may be off. */
const DIAMETER = { min: 20, max: 120, step: 0.1 } as const;
const DIAMETER_OFF = { min: 0.1, max: 100_000 } as const;
const SPACING_OFF = { min: 0.001, max: 10_000 } as const;
const DEPTH = { min: ZOOM[0], max: ZOOM[1], step: 0.1 } as const;
/** So many powers of ten a second the picture zooms in. */
const RATE = 1;
/** Fewer boxes than this across the picture, and the reader has seen the atoms: the count comes out. */
const SEEN = 7;
/** Fewer than this, and the rows of atoms show. */
const ROWS = 110;
/** What the researchers wanted for their whole measurement: 2 parts in 10⁸. */
const GOAL = 2e-8;

/** The preview: faster in, then the crystal for a while. */
const PREVIEW = { rate: 2, rest_s: 3 } as const;

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

type Change = (next: (before: Setup) => Setup) => void;

/**
 * How one counts atoms (`experiments.countatoms`): from the ball to its atoms, their number and how much of it is known, from the
 * browser port (`simulate/countatoms.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CountatomsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.countatoms as CountatomsRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="countatoms"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.countatoms.at.ball")}</p>
          <p>{t("experiments.countatoms.at.zoom")}</p>
        </>
      }
      whatHappens={<CountatomsModel />}
      computed={<CountatomsComputed />}
      sweetSpot={<CountatomsTrick />}
    >
      {defaults.isPending || !start || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CountatomsPlay setup={setup} onChange={(next) => setChosen((before) => next(before ?? start))} />
      )}
    </ExhibitFrame>
  );
}

/** From the ball to its atoms, over and over, for the overview. */
export function CountatomsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.countatoms as CountatomsRequest | undefined;
  return start ? <CountatomsLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CountatomsLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const round = ZOOM[1] / PREVIEW.rate + PREVIEW.rest_s;
  return <BallView setup={{ ...start, zoom: Math.min(ZOOM[1], (clock % round) * PREVIEW.rate) }} />;
}

/** Whoever is in the zoom's field stops the run (`onHold`), or the next frame would write over what he types. */
function CountatomsSliders({
  setup,
  change,
  onHold,
}: {
  setup: Setup;
  change: (part: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.countatoms.play.${key}`);
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("zoom")}
          unit=""
          value={setup.zoom}
          {...DEPTH}
          digits={1}
          hint={p("zoom_hint")}
          onChange={(v) => change({ zoom: clamp(v, DEPTH) })}
        />
      </div>
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={setup.diameter_mm}
        {...DIAMETER}
        digits={1}
        hint={p("diameter_hint")}
        onChange={(v) => change({ diameter_mm: clamp(v, DIAMETER) })}
      />
      <SliderField
        label={p("diameter_off")}
        unit="nm"
        value={setup.diameter_off_nm}
        {...DIAMETER_OFF}
        step={0.1}
        log
        digits={1}
        hint={p("diameter_off_hint")}
        onChange={(v) => change({ diameter_off_nm: clamp(v, DIAMETER_OFF) })}
      />
      <SliderField
        label={p("spacing_off")}
        unit="fm"
        value={setup.spacing_off_fm}
        {...SPACING_OFF}
        step={0.001}
        log
        digits={3}
        hint={p("spacing_off_hint")}
        onChange={(v) => change({ spacing_off_fm: clamp(v, SPACING_OFF) })}
      />
    </>
  );
}

/** The ball's figures; the two that answer the page's question are held back until the atoms were seen. */
function CountatomsTiles({ setup, held }: { setup: Setup; held: Held }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.countatoms.play.${key}`);
  const shown = figures(setup);
  const power = (exponent: number) => `·10${superscriptNumber(exponent)}`;
  return (
    <Figures
      tiles={[
        { key: "volume", label: p("volume"), value: shown.volume_cm3, digits: 3, unit: "cm³" },
        { key: "mass", label: p("mass"), value: shown.mass_g, digits: 3, unit: "g" },
        { key: "boxes", label: p("boxes"), value: shown.boxes / 1e24, digits: 3, unit: power(24) },
        { key: "atoms", label: p("atoms"), value: shown.atoms / 1e25, digits: 3, unit: power(25), held: !held.shown },
        {
          key: "kilogram",
          label: p("per_kg"),
          value: shown.atoms_per_kg / 1e25,
          digits: 3,
          unit: power(25),
          held: !held.shown,
        },
        { key: "avogadro", label: p("avogadro"), value: shown.avogadro_e23, digits: 7, unit: power(23) },
      ]}
    />
  );
}

/** Where the picture stands, until the atoms are seen; then how well their number is known, and what spoils it most. */
function CountatomsStatus({ setup, held }: { setup: Setup; held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const counted =
    shown.part <= GOAL ? "goal" : shown.diameter_part >= shown.spacing_part ? "diameter_most" : "spacing_most";
  const key = held.shown ? counted : shown.boxes_across > ROWS ? "smooth" : "rows";
  const values: Record<string, string> = { parts: formatSig(1 / shown.part, locale, 2) };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.countatoms.play.status.${key}`, values)}
    </p>
  );
}

function CountatomsPlay({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.countatoms.play.${key}`);
  const held = useHeld();
  const { running, setRunning } = useRunning({ initially: false });
  const there = setup.zoom >= ZOOM[1];

  const zoomTo = (zoom: number) => {
    onChange((before) => ({ ...before, zoom }));
    if (figures({ ...setup, zoom }).boxes_across < SEEN) held.show();
  };
  useFrameLoop(running && !there, (dt) => zoomTo(Math.min(ZOOM[1], setup.zoom + RATE * dt)));

  const change = (part: Partial<Setup>) => {
    if (part.zoom === undefined) {
      onChange((before) => ({ ...before, ...part }));
      return;
    }
    // Or the next frame would write over it.
    setRunning(false);
    zoomTo(part.zoom);
  };

  // A check case's "Set it up": the ball and its two readings; each is about the count, so it comes out.
  useCheckSetting("countatoms", (setting) => {
    change({
      diameter_mm: settingNumber(setting, "diameter_mm", setup.diameter_mm),
      diameter_off_nm: settingNumber(setting, "diameter_off_nm", setup.diameter_off_nm),
      spacing_off_fm: settingNumber(setting, "spacing_off_fm", setup.spacing_off_fm),
    });
    held.show();
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={running && !there}
          started={!there && setup.zoom > 0}
          onRunningChange={(on) => {
            // From the atoms it goes back to the whole ball and in again.
            if (on && there) zoomTo(0);
            setRunning(on);
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BallView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CountatomsStatus setup={setup} held={held} />
          <HeldAnswer held={held}>
            <KnownDigits setup={setup} />
          </HeldAnswer>
          <CountatomsSliders setup={setup} change={change} onHold={() => setRunning(false)} />
          <CountatomsTiles setup={setup} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}
