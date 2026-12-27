import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/condensate";
import { CondensateComputed, CondensateModel, CondensateTrick } from "./condensate-sections";
import { SceneView, ShareChart, sharePercent } from "./condensate-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ATOMS, figures, onsetNk, TEMPERATURE_NK, TRAP_HZ, type Gas, type GasFigures } from "./simulate/condensate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.condensate.play.status",
  widest: {
    cloud: { ground: "00" },
    some: { share: "00" },
    most: { nk: "000", share: "00.0", ordinary: "000" },
  },
};

/** The cooling: the temperature falls by this share of itself a second, down to this share of the onset's. */
const COOLS = 0.22;
const COLD = 0.1;
/** The preview shows the coldest gas so long, s, and begins again. */
const HOLDS = 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** Where the cooling of this gas ends, nK. */
const coldest = (gas: Gas) => clamp(COLD * onsetNk(gas.atoms, gas.trap_hz), TEMPERATURE_NK);
/** The gas as far above its own onset as the page's is at the start. */
const heated = (gas: Gas, start: Gas): Gas => ({
  ...gas,
  temperature_nk: clamp(
    (start.temperature_nk * onsetNk(gas.atoms, gas.trap_hz)) / onsetNk(start.atoms, start.trap_hz),
    TEMPERATURE_NK,
  ),
});
/** The gas after `seconds` more of cooling. */
const cooled = (gas: Gas, seconds: number): Gas => ({
  ...gas,
  temperature_nk: Math.max(coldest(gas), gas.temperature_nk * Math.exp(-COOLS * seconds)),
});

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * When all atoms do the same (`experiments.condensate`): a trapped gas is cooled, and below the
 * onset a peak grows out of the hill of its speeds, the atoms that share the lowest state. From the
 * browser port (`simulate/condensate.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function CondensatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.condensate ?? null;
  return (
    <ExhibitFrame
      exhibit="condensate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.condensate.at.cloud")}</p>
          <p>{t("experiments.condensate.at.cool")}</p>
        </>
      }
      whatHappens={<CondensateModel />}
      computed={<CondensateComputed />}
      sweetSpot={<CondensateTrick gas={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CondensatePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The gas cooling until the peak stands, again and again, for the overview. */
export function CondensatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const start = defaults.data.condensate;
  const lasts = Math.log(start.temperature_nk / coldest(start)) / COOLS;
  const gas = cooled(start, clock % (lasts + HOLDS));
  return <SceneView gas={gas} shown={figures(gas)} />;
}

/** What the reader is told: how many atoms share the lowest state, and once it is most, how many ordinary ones would. */
function statusOf(p: Say, gas: Gas, shown: GasFigures, locale: string): string {
  const nk = formatNumber(gas.temperature_nk, 0, locale);
  if (shown.share < 0.01) return p("status.cloud", { nk, ground: formatSig(shown.ground, locale, 2) });
  const share = sharePercent(shown.share, locale);
  if (shown.share < 0.5) return p("status.some", { nk, share });
  return p("status.most", {
    nk,
    share,
    ordinary: formatSig(shown.ordinary, locale, 2),
    atoms: formatNumber(gas.atoms, 0, locale),
  });
}

function CondensateReadings({ shown }: { shown: GasFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.condensate.play.${key}`);
  const digits = (atoms: number) => (atoms < 100 ? 1 : 0);
  return (
    <Figures
      tiles={[
        { key: "onset", label: p("onset"), value: shown.onset_nk, digits: 0, unit: "nK" },
        { key: "ground", label: p("ground"), value: shown.ground, digits: digits(shown.ground) },
        { key: "ordinary", label: p("ordinary"), value: shown.ordinary, digits: digits(shown.ordinary) },
        { key: "wave", label: p("wave"), value: shown.wave_um, digits: 2, unit: "µm" },
      ]}
    />
  );
}

function CondensateSliders({ gas, shown, onGas }: { gas: Gas; shown: GasFigures; onGas: (next: Gas) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.condensate.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="nK"
        value={gas.temperature_nk}
        min={TEMPERATURE_NK[0]}
        max={TEMPERATURE_NK[1]}
        step={1}
        digits={0}
        log
        marks={[shown.onset_nk]}
        hint={p("temperature_hint")}
        onChange={(v) => onGas({ ...gas, temperature_nk: clamp(v, TEMPERATURE_NK) })}
      />
      <SliderField
        label={p("atoms")}
        unit=""
        value={gas.atoms}
        min={ATOMS[0]}
        max={ATOMS[1]}
        step={1}
        digits={0}
        log
        hint={p("atoms_hint")}
        onChange={(v) => onGas({ ...gas, atoms: clamp(Math.round(v), ATOMS) })}
      />
      <SliderField
        label={p("trap")}
        unit="Hz"
        value={gas.trap_hz}
        min={TRAP_HZ[0]}
        max={TRAP_HZ[1]}
        step={1}
        digits={0}
        hint={p("trap_hint")}
        onChange={(v) => onGas({ ...gas, trap_hz: clamp(v, TRAP_HZ) })}
      />
    </>
  );
}

function CondensatePlay({ start }: { start: Gas }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [gas, setGas] = useState(start);
  const shown = figures(gas);
  const cold = gas.temperature_nk <= coldest(gas);
  const cooling = running && !cold;

  useFrameLoop(cooling, (dt) => setGas((g) => cooled(g, dt)));

  // The reader's own setting stops the cooling.
  const set = (next: Gas) => {
    setRunning(false);
    setGas(next);
  };
  const again = () => setGas((g) => heated(g, start));

  // A check case's "Set it up": its atoms, its trap and its temperature.
  useCheckSetting("condensate", (setting) => {
    set({
      atoms: settingNumber(setting, "atoms", gas.atoms),
      trap_hz: settingNumber(setting, "trap_hz", gas.trap_hz),
      temperature_nk: settingNumber(setting, "temperature_nk", gas.temperature_nk),
    });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.condensate.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={cooling}
            onRunningChange={(on) => {
              if (on && cold) again();
              setRunning(on);
            }}
            started={gas.temperature_nk !== start.temperature_nk}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView gas={gas} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart gas={gas} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.condensate.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CondensateSliders gas={gas} shown={shown} onGas={set} />
          <StatusLine room={ROOM} className="min-h-16 text-sm font-medium text-primary">
            {statusOf(p, gas, shown, locale)}
          </StatusLine>
          <CondensateReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
