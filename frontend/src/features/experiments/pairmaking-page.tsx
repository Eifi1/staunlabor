import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PairmakingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pairmaking";
import { ExhibitFrame } from "./exhibit-frame";
import { PairmakingComputed, PairmakingModel, PairmakingTrick } from "./pairmaking-sections";
import { AccountView, ChamberView, energyText, METAL_NAMES, PairsChart, radiusText } from "./pairmaking-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIELD_T,
  figures,
  PHOTON_MEV,
  SHARE_PCT,
  type Flyer,
  type MetalName,
  type PairFigures,
  type Setup,
} from "./simulate/pairmaking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NBSP = "\u00a0";
/** How long photon and pair fly on the page, and how long the whole picture then stands in the preview, seconds. */
const FLIGHT_S = 3;
const REST_S = 1.5;
/** What the preview shows after the page's start, one after the other. */
const TOUR: readonly Partial<Setup>[] = [{}, { photon_mev: 6, share_pct: 35, field_t: 0.2 }, { photon_mev: 1.5 }];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "photon_mev" | "share_pct" | "field_t") => settingNumber(setting, key, current[key]);
  return {
    photon_mev: clamp(n("photon_mev"), PHOTON_MEV),
    share_pct: clamp(n("share_pct"), SHARE_PCT),
    field_t: clamp(n("field_t"), FIELD_T),
    metal: METAL_NAMES.find((name) => name === setting.metal) ?? current.metal,
  };
}

/**
 * Matter out of light (`experiments.pairmaking`): a gamma photon vanishes beside a nucleus, and an electron and a positron fly on, from the browser
 * port (`simulate/pairmaking.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PairmakingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pairmaking as PairmakingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pairmaking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pairmaking.at.chamber")}</p>
          <p>{t("experiments.pairmaking.at.play")}</p>
        </>
      }
      whatHappens={<PairmakingModel />}
      computed={<PairmakingComputed />}
      sweetSpot={<PairmakingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PairmakingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Three photons one after the other, each turning into a pair, again and again, for the overview. */
export function PairmakingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pairmaking as PairmakingRequest | undefined;
  return start ? <PairmakingTour start={start} paused={paused} /> : <PreviewPending />;
}

function PairmakingTour({ start, paused }: { start: PairmakingRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  // From the moment the photon reaches the metal: something is to be seen at once.
  const [clock, setClock] = useState(FLIGHT_S / 3);
  const each = FLIGHT_S + REST_S;
  const leg = Math.floor(clock / each) % TOUR.length;
  const setup = useMemo<Setup>(() => ({ ...start, ...TOUR[leg] }), [start, leg]);
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (TOUR.length * each)));
  return <ChamberView setup={setup} shown={shown} share={Math.min(1, (clock % each) / FLIGHT_S)} />;
}

/** What becomes of the photon, or what it lacks. */
function useStatus(setup: Setup, shown: PairFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.pairmaking.play.status.${shown.pair ? "pair" : "none"}`, {
    photon: energyText(setup.photon_mev, locale),
    motion: energyText(Math.abs(shown.motion_mev), locale),
  });
}

function PairmakingSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pairmaking.play.${key}`);
  return (
    <>
      <SliderField
        label={p("photon")}
        unit="MeV"
        value={setup.photon_mev}
        min={PHOTON_MEV[0]}
        max={PHOTON_MEV[1]}
        step={0.001}
        digits={3}
        log
        marks={[1.022, 2.614]}
        hint={p("photon_hint")}
        onChange={(v) => onSetup({ ...setup, photon_mev: clamp(v, PHOTON_MEV) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share_pct}
        min={SHARE_PCT[0]}
        max={SHARE_PCT[1]}
        step={1}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onSetup({ ...setup, share_pct: clamp(v, SHARE_PCT) })}
      />
      <SliderField
        label={p("field")}
        unit="T"
        value={setup.field_t}
        min={FIELD_T[0]}
        max={FIELD_T[1]}
        step={0.001}
        digits={3}
        hint={p("field_hint")}
        onChange={(v) => onSetup({ ...setup, field_t: clamp(v, FIELD_T) })}
      />
    </>
  );
}

/** The two particles, the nucleus, and how often it comes to that. */
function PairmakingTiles({ shown }: { shown: PairFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.pairmaking.play.${key}`, values);
  const { pair } = shown;
  const flyer = (key: "positron" | "electron", of: Flyer | undefined) => ({
    key,
    label: p(key),
    value: of?.kinetic_mev ?? null,
    digits: 3,
    unit: "MeV",
    note: of && p("radius", { radius: radiusText(of.radius_cm, locale) }),
  });
  const rare = pair !== null && shown.pairs_in_1000 < 0.05;
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        flyer("positron", pair?.positron),
        flyer("electron", pair?.electron),
        {
          key: "nucleus",
          label: p("nucleus"),
          value: pair?.nucleus_momentum ?? null,
          digits: 3,
          unit: "MeV/c",
          note: pair
            ? p("nucleus_energy", { energy: `${formatNumber(pair.nucleus_ev, 3, locale)}${NBSP}eV` })
            : undefined,
        },
        {
          key: "pairs",
          label: p("pairs"),
          value: shown.pairs_in_1000,
          digits: 1,
          note: rare ? p("rare") : p("others", { others: formatNumber(shown.other_in_1000, 0, locale) }),
        },
        { key: "barn", label: p("barn"), value: shown.barn, digits: 3, unit: "barn" },
        { key: "wave", label: p("wave"), value: shown.wavelength_pm, digits: 3, unit: "pm" },
      ]}
    />
  );
}

function PairmakingPlay({ start }: { start: PairmakingRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // Until the reader sends a photon off, and once it has flown, the whole picture stands.
  const [clock, setClock] = useState<number | null>(null);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt;
    // A frame still under way when the flight ends finds no clock: it must not begin another flight.
    if (next < FLIGHT_S) setClock((now) => (now === null ? null : next));
    else {
      setClock(null);
      setRunning(false);
    }
  });
  /** Starts or stops; a reader who asked for reduced motion keeps the whole picture. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) return;
    if (on && clock === null) setClock(0);
    setRunning(on);
  };
  /** Another photon, metal or field: the flight ends, its whole picture stands. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    setSetup(next);
  };

  useCheckSetting("pairmaking", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.pairmaking.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null} onRunningChange={go} />
          <RestartButton onClick={() => setClock(startsRunning() ? 0 : null)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.metal")}
            labelPlacement="above"
            size="sm"
            value={setup.metal}
            onChange={(metal: MetalName) => change({ ...setup, metal })}
            options={METAL_NAMES.map((metal) => ({ value: metal, label: p(`metals.${metal}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <ChamberView setup={setup} shown={shown} share={clock === null ? 1 : clock / FLIGHT_S} />
            <figcaption className="text-center text-caption text-muted">{p("scene.caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <AccountView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("account.caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <PairsChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PairmakingSliders setup={setup} onSetup={change} />
          <PairmakingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
