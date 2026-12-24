import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quantumdot";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { QuantumdotComputed, QuantumdotModel, QuantumdotTrick } from "./quantumdot-sections";
import { BoxView, SceneView, SHOWN } from "./quantumdot-views";
import { CATALOGUE, figures, type Grain, type QuantumdotFigures } from "./simulate/quantumdot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the picture's grain grows, nm a second: the picture's, in the flask it takes far longer. */
const GROWS_NM_PER_S = 0.6;
/** A preview's grain, once grown, waits so long before it starts again, as growth, nm. */
const REST_NM = 1.2;
/** Up to so much too high the box counts as nearly right, eV. */
const NEARLY_EV = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The catalogue's vials as sizes to choose: the middle of each range, nm, to the slider's step. */
const VIALS = CATALOGUE.map(([, from, to]) => Math.round((from + to) * 10) / 20);

/**
 * The colour comes from the size (`experiments.quantumdot`): grains of one stuff,
 * cadmium selenide, two to seven and a half nanometres across. The reader sets the
 * size or lets the grain grow; the vial takes the colour that was measured for that
 * size, and beside it stands what a box with an electron in it says. From the browser
 * port (`simulate/quantumdot.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function QuantumdotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.quantumdot as Grain | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="quantumdot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quantumdot.at.vials")}</p>
          <p>{t("experiments.quantumdot.at.play")}</p>
          <p>{t("experiments.quantumdot.at.real")}</p>
        </>
      }
      whatHappens={<QuantumdotModel />}
      computed={<QuantumdotComputed />}
      sweetSpot={<QuantumdotTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QuantumdotPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The grain growing from blue to red, over and over, for the overview. */
export function QuantumdotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quantumdot as Grain | undefined;
  if (!start) return <PreviewPending />;
  return <QuantumdotPlay start={start} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the size's colour, and how well the box does. */
function statusOf(s: Say, grain: Grain, shown: QuantumdotFigures, locale: string) {
  const ev = (v: number) => formatNumber(v, 2, locale);
  const glow = s(`status.${shown.colour}`, {
    size: formatNumber(grain.size_nm, 2, locale),
    nm: formatNumber(shown.wavelength_nm, 0, locale),
  });
  const box = s(shown.over_ev < NEARLY_EV ? "status.near" : "status.over", {
    box: ev(shown.box_ev),
    quantum: ev(shown.quantum_ev),
  });
  return `${glow} ${box}`;
}

/** What is seen in words, and the figures. */
function QuantumdotReadings({ grain, shown }: { grain: Grain; shown: QuantumdotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.quantumdot.play.${key}`, o);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(p, grain, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "colour", label: p("wavelength_tile"), value: shown.wavelength_nm, digits: 0, unit: "nm" },
          { key: "quantum", label: p("quantum_tile"), value: shown.quantum_ev, digits: 2, unit: "eV" },
          {
            key: "box",
            label: p("box_tile"),
            value: shown.box_ev,
            digits: 2,
            unit: "eV",
            note: p("box_note", { nm: formatNumber(shown.box_nm, 0, locale) }),
          },
          { key: "atoms", label: p("atoms_tile"), value: shown.atoms, digits: 0 },
        ]}
      />
    </>
  );
}

function QuantumdotPlay({ start, preview = false, paused = false }: { start: Grain } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [size, setSize] = useState(start.size_nm);
  const grain: Grain = { size_nm: clamp(size, SHOWN.least, SHOWN.most) };
  const shown = figures(grain);
  const grown = size >= SHOWN.most;

  useFrameLoop(running, (dt) => {
    const next = size + dt * GROWS_NM_PER_S;
    if (preview) return setSize(next > SHOWN.most + REST_NM ? SHOWN.least : next);
    setSize(Math.min(next, SHOWN.most));
    if (next >= SHOWN.most) setRunning(false);
  });

  /** A size of the reader's own: the growing stops there. */
  const choose = (next: number) => {
    setRunning(false);
    setSize(clamp(next, SHOWN.least, SHOWN.most));
  };

  // A check case's "Set it up": its size.
  useCheckSetting("quantumdot", (setting) => {
    if (preview) return false;
    choose(settingNumber(setting, "size_nm", size));
    return true;
  });

  const scene = <SceneView grain={grain} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.quantumdot.play.${key}`);
  const vial = VIALS.find((middle) => Math.abs(middle - grain.size_nm) < 1e-6);
  /** Run: a grown grain starts small again. */
  const run = (on: boolean) => {
    if (on && grown) setSize(SHOWN.least);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={!running && size > SHOWN.least && !grown} />
          <RestartButton onClick={() => setSize(SHOWN.least)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<string>
            label={p("vial")}
            labelPlacement="above"
            size="sm"
            value={vial === undefined ? "" : String(vial)}
            onChange={(chosen) => chosen && choose(Number(chosen))}
            options={VIALS.map((middle) => ({ value: String(middle), label: formatNumber(middle, 2, locale) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BoxView grain={grain} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.quantumdot.box.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("size")}
            unit="nm"
            value={grain.size_nm}
            min={SHOWN.least}
            max={SHOWN.most}
            step={0.05}
            digits={2}
            marks={VIALS}
            hint={p("size_hint")}
            onChange={choose}
          />
          <QuantumdotReadings grain={grain} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
