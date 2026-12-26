import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeavywallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heavywall";
import { ExhibitFrame } from "./exhibit-frame";
import { HeavywallComputed, HeavywallModel, HeavywallTrick } from "./heavywall-sections";
import { PitchChart, WallView, crestStep } from "./heavywall-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FALLS_DB,
  GAP_MM,
  MASS_KG_M2,
  SLIT_MM,
  TONE_HZ,
  figures,
  type HeavywallFigures,
  type Setup,
} from "./simulate/heavywall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many gaps between two crests drawn the waves move on in a second, and where they stand at first: in sight for low tones too. */
const PACE = 0.5;
const FIRST_PHASE = 0.6;
/** Two leaves are told to be better or worse than one from this difference on, dB. */
const TELLS_DB = 0.5;
/** A swing smaller than this has no tile, nm. */
const LEAST_NM = 0.0001;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Twice as heavy, six decibels quieter (`experiments.heavywall`): a tone falls on a wall between two rooms, and the page says what
 * gets through a heavy one, one with a slit and one in two leaves, from the browser port (`simulate/heavywall.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HeavywallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heavywall as HeavywallRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="heavywall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heavywall.at.wall")}</p>
          <p>{t("experiments.heavywall.at.page")}</p>
        </>
      }
      whatHappens={<HeavywallModel />}
      computed={<HeavywallComputed />}
      sweetSpot={<HeavywallTrick setup={setup ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeavywallPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The wall with a slit of a millimetre, for the overview: pale crests through it, strong ones out of the slit. */
export function HeavywallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heavywall as HeavywallRequest | undefined;
  return start ? <HeavywallPlay setup={{ ...start, slit_mm: 1 }} preview paused={paused} /> : <PreviewPending />;
}

/** What is left behind the wall, and what decides it: the slit, or how two leaves do beside one. */
function useStatus(setup: Setup, shown: HeavywallFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const db = (value: number) => formatNumber(value, 1, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.heavywall.play.status.${key}`, values);
  const first = shown.behind_db < 0 ? s("silent") : s("left", { behind: db(shown.behind_db), loss: db(shown.loss_db) });
  if (shown.by_slit > 0.5) {
    return `${first} ${shown.wall_db > FALLS_DB ? s("slit_most") : s("slit", { wall: db(shown.wall_db) })}`;
  }
  if (setup.leaves === 1) return first;
  const more = shown.loss_db - shown.single_db;
  const key = more > TELLS_DB ? "better" : more < -TELLS_DB ? "worse" : "same";
  return `${first} ${s(key, { single: db(shown.single_db) })}`;
}

function HeavywallSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heavywall.play.${key}`);
  return (
    <>
      <SliderField
        label={p("mass")}
        unit="kg/m²"
        value={setup.mass_kg_m2}
        min={MASS_KG_M2[0]}
        max={MASS_KG_M2[1]}
        step={1}
        digits={1}
        log
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg_m2: clamp(v, MASS_KG_M2) })}
      />
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setup.tone_hz}
        min={TONE_HZ[0]}
        max={TONE_HZ[1]}
        step={1}
        digits={0}
        log
        hint={p("tone_hint")}
        onChange={(v) => onChange({ tone_hz: clamp(v, TONE_HZ) })}
      />
      <SliderField
        label={p("slit")}
        unit="mm"
        value={setup.slit_mm}
        min={SLIT_MM[0]}
        max={SLIT_MM[1]}
        step={0.05}
        digits={2}
        hint={p("slit_hint")}
        onChange={(v) => onChange({ slit_mm: clamp(v, SLIT_MM) })}
      />
      {setup.leaves === 2 && (
        <SliderField
          label={p("gap")}
          unit="mm"
          value={setup.gap_mm}
          min={GAP_MM[0]}
          max={GAP_MM[1]}
          step={1}
          digits={0}
          log
          hint={p("gap_hint")}
          onChange={(v) => onChange({ gap_mm: clamp(v, GAP_MM) })}
        />
      )}
    </>
  );
}

function HeavywallTiles({ shown }: { shown: HeavywallFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heavywall.play.${key}`);
  const most = shown.loss_db > FALLS_DB;
  const tiles: Tile[] = [
    {
      key: "loss",
      label: p(most ? "loss_most_tile" : "loss_tile"),
      value: most ? FALLS_DB : shown.loss_db,
      digits: most ? 0 : 1,
      unit: "dB",
    },
    // Never "−0.0": with a slit the second half of the mass changes next to nothing.
    {
      key: "gain",
      label: p("gain_tile"),
      value: Math.abs(shown.gain_db) < 0.05 ? 0 : shown.gain_db,
      digits: 1,
      unit: "dB",
    },
  ];
  if (shown.limit_db !== null) {
    tiles.push({ key: "limit", label: p("limit_tile"), value: shown.limit_db, digits: 1, unit: "dB" });
  }
  if (shown.resonance_hz !== null) {
    tiles.push({ key: "resonance", label: p("resonance_tile"), value: shown.resonance_hz, digits: 0, unit: "Hz" });
  }
  if (shown.swing_nm >= LEAST_NM) {
    const digits = shown.swing_nm >= 10 ? 0 : shown.swing_nm >= 0.1 ? 2 : 4;
    tiles.push({ key: "swing", label: p("swing_tile"), value: shown.swing_nm, digits, unit: "nm" });
  }
  tiles.push({ key: "concrete", label: p("concrete_tile"), value: shown.concrete_mm, digits: 0, unit: "mm" });
  return <Figures title={p("tiles")} tiles={tiles} />;
}

function HeavywallPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [phase, setPhase] = useState(FIRST_PHASE);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup?.({ ...setup, ...next });

  useFrameLoop(running, (dt) => setPhase((now) => (now + PACE * dt) % 1));

  // A check case's "Set it up": the wall, its slit and the tone.
  useCheckSetting("heavywall", (setting) => {
    if (preview) return false;
    change({
      mass_kg_m2: settingNumber(setting, "mass_kg_m2", setup.mass_kg_m2),
      leaves: settingNumber(setting, "leaves", setup.leaves),
      gap_mm: settingNumber(setting, "gap_mm", setup.gap_mm),
      slit_mm: settingNumber(setting, "slit_mm", setup.slit_mm),
      tone_hz: settingNumber(setting, "tone_hz", setup.tone_hz),
    });
    return true;
  });

  const scene = <WallView setup={setup} shown={shown} phase={phase} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.heavywall.play.${key}`, values);
  const step = crestStep(setup.tone_hz);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={phase !== FIRST_PHASE} />
          <Button
            size="sm"
            variant="secondary"
            disabled={2 * setup.mass_kg_m2 > MASS_KG_M2[1]}
            onClick={() => change({ mass_kg_m2: 2 * setup.mass_kg_m2 })}
          >
            {p("twice")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("leaves")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={`${setup.leaves}`}
            onChange={(v: string) => change({ leaves: v === "2" ? 2 : 1 })}
            options={["1", "2"].map((value) => ({ value, label: p(`leaves_${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {step === 1 ? p("caption") : `${p("caption")} ${p("caption_some", { step: `${step}` })}`}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PitchChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heavywall.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HeavywallSliders setup={setup} onChange={change} />
          <HeavywallTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
