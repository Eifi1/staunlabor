import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ComptonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/compton";
import { ComptonComputed, ComptonModel, ComptonTrick } from "./compton-sections";
import { decimals, energyIn, energyText } from "./compton-units";
import { RUN_S, SceneView, ShiftChart, TriangleView } from "./compton-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLES_DEG,
  CARBON_EV,
  LIGHT_M_S,
  WAVES_PM,
  figures,
  type Bounce,
  type ComptonFigures,
} from "./simulate/compton";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The lights the buttons set, by their wavelength, pm: Compton's gamma ray and X-rays, and green light. */
const LIGHTS = { gamma: 2.2, xray: 70.8, green: 550_000 } as const;
type Light = keyof typeof LIGHTS;
/** The preview's bounces, one after the other, and how long it shows each one's end. */
const TOUR: readonly Bounce[] = [
  { wave_pm: LIGHTS.gamma, angle_deg: 90 },
  { wave_pm: LIGHTS.gamma, angle_deg: 45 },
  { wave_pm: LIGHTS.gamma, angle_deg: 140 },
];
const REST_S = 1.6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The bounce a check case asks for, over the reader's. */
const bounceFrom = (current: Bounce, setting: CheckSetting): Bounce => ({
  wave_pm: settingNumber(setting, "wave_pm", current.wave_pm),
  angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
});

/**
 * Light bounces like a ball (`experiments.compton`): a quantum of light hits an electron and goes on with longer waves,
 * from the browser port (`simulate/compton.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function ComptonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.compton as ComptonRequest | undefined) ?? null;
  const [chosen, setBounce] = useState<Bounce | null>(null);
  const bounce = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="compton"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.compton.at.setup")}</p>
          <p>{t("experiments.compton.at.page")}</p>
        </>
      }
      whatHappens={<ComptonModel />}
      computed={<ComptonComputed />}
      sweetSpot={<ComptonTrick />}
    >
      {defaults.isPending || !bounce ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ComptonPlay bounce={bounce} onBounce={setBounce} />
      )}
    </ExhibitFrame>
  );
}

/** A gamma ray, turned another way each time, for the overview. */
export function ComptonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.compton as ComptonRequest | undefined;
  return start ? <ComptonPlay bounce={start} preview paused={paused} /> : <PreviewPending />;
}

/** The light's wavelength and the angle it is turned by. */
function ComptonSliders({ bounce, onBounce }: { bounce: Bounce; onBounce: (next: Bounce) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.compton.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={bounce.angle_deg}
        min={ANGLES_DEG[0]}
        max={ANGLES_DEG[1]}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("angle_hint")}
        onChange={(v) => onBounce({ ...bounce, angle_deg: clamp(v, ANGLES_DEG) })}
      />
      <SliderField
        label={p("wave")}
        unit="pm"
        value={bounce.wave_pm}
        min={WAVES_PM[0]}
        max={WAVES_PM[1]}
        step={0.1}
        digits={bounce.wave_pm < 1000 ? 1 : 0}
        log
        marks={Object.values(LIGHTS)}
        readoutClassName="w-40"
        hint={p("wave_hint")}
        onChange={(v) => onBounce({ ...bounce, wave_pm: clamp(v, WAVES_PM) })}
      />
    </>
  );
}

function ComptonTiles({ shown }: { shown: ComptonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.compton.play.${key}`);
  const energy = (key: string, ev: number, note?: string) => ({ key, label: p(key), ...energyIn(ev), note });
  // Bound in an atom the electron is held: the wave then stays as it is, and these are a free electron's figures.
  const free = shown.outcome === "held" ? p("free_only") : undefined;
  const percent = 100 * shown.longer;
  const speed = (shown.electron_c * LIGHT_M_S) / 1000;
  return (
    <Figures
      tiles={[
        { key: "shift", label: p("shift"), value: shown.shift_pm, digits: 2, unit: "pm", note: free },
        { key: "longer", label: p("longer"), value: percent, digits: decimals(percent), unit: "%", note: free },
        { key: "out", label: p("out"), value: shown.out_pm, digits: 2, unit: "pm", note: free },
        energy("in_ev", shown.in_ev),
        energy("out_ev", shown.out_ev),
        energy("kick_ev", shown.kick_ev, shown.outcome === "held" ? p("too_weak") : undefined),
        {
          key: "electron_deg",
          label: p("electron_deg"),
          value: shown.electron_deg,
          digits: 0,
          unit: "°",
          note: shown.electron_deg === null ? p("untouched") : undefined,
        },
        { key: "speed", label: p("speed"), value: speed, digits: Math.min(2, decimals(speed)), unit: "km/s" },
      ]}
    />
  );
}

/** The wave before the reader's eye: the triangle of the momenta, and how much longer the wave is for every angle. */
function ComptonCharts({ bounce, shown }: { bounce: Bounce; shown: ComptonFigures }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-no-dock>
      <figure className="space-y-1">
        <TriangleView bounce={bounce} shown={shown} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.compton.triangle.caption")}
        </figcaption>
      </figure>
      <figure className="space-y-1">
        <ShiftChart bounce={bounce} shown={shown} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.compton.chart.caption")}
        </figcaption>
      </figure>
    </div>
  );
}

function ComptonPlay({
  bounce: set,
  onBounce,
  preview = false,
  paused = false,
}: { bounce: Bounce; onBounce?: (next: Bounce) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The seconds since the light was sent, none before it; and which bounce of its tour a preview shows.
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [stop, setStop] = useState(0);
  const bounce = preview ? TOUR[stop % TOUR.length] : set;
  const shown = useMemo(() => figures(bounce), [bounce]);
  const over = clock !== null && clock >= RUN_S;

  useFrameLoop(running && clock !== null && (preview || !over), (dt) => {
    if (clock === null) return;
    if (!preview) return setClock(Math.min(RUN_S, clock + dt));
    if (clock + dt < RUN_S + REST_S) return setClock(clock + dt);
    setClock(0);
    setStop(stop + 1);
  });

  /** Any change shows before and after at once again. */
  const change = (next: Bounce) => {
    setRunning(false);
    setClock(null);
    onBounce?.(next);
  };
  /** Sends the light; for a reader who asked for reduced motion straight to its end. */
  const send = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : RUN_S);
    setRunning(moves);
  };

  // A check case's "Set it up": its light and its angle.
  useCheckSetting("compton", (setting) => {
    if (preview || !onBounce) return false;
    change(bounceFrom(bounce, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.compton.play.${key}`);
  const scene = <SceneView bounce={bounce} shown={shown} clock={clock} />;
  if (preview || !onBounce) return scene;

  const light = (Object.keys(LIGHTS) as Light[]).find((key) => LIGHTS[key] === bounce.wave_pm);
  const percent = 100 * shown.longer;
  const status = t(`experiments.compton.play.status.${shown.outcome}`, {
    shift: formatNumber(shown.shift_pm, 2, locale),
    share: formatNumber(percent, decimals(percent), locale),
    energy: energyText(shown.kick_ev, locale),
    needed: energyText(CARBON_EV, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={send}>
            {p("send")}
          </Button>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={(clock ?? 0) > 0}
            disabled={clock === null || over}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("light")}
            labelPlacement="above"
            size="sm"
            value={light ?? ""}
            onChange={(v: string) => change({ ...bounce, wave_pm: LIGHTS[v as Light] })}
            options={(Object.keys(LIGHTS) as Light[]).map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <ComptonCharts bounce={bounce} shown={shown} />
        </div>
        <div className={SIDE.column}>
          <ComptonSliders bounce={bounce} onBounce={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ComptonTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
