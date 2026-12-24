import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { VacuumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vacuum";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BELL_HZ,
  CONTINUUM_R,
  FULL_PA,
  LOWEST_PA,
  figures,
  impedance,
  type BellJar,
  type Mount,
  type VacuumFigures,
} from "./simulate/vacuum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VacuumComputed, VacuumModel, VacuumTrick } from "./vacuum-sections";
import { LevelChart, PAGE_LOWEST_PA, SceneView, distanceText, pressureText } from "./vacuum-views";

/** The pump on the page: the pressure falls to a tenth every this many seconds (a play speed, not a pump's). */
const DECADE_S = 2;
/** How often the hammer strikes a second, as drawn. */
const STRIKES_HZ = 6;
/** The preview's loop in seconds: pumped down from full air, held, then the air let in. */
const PREVIEW = { pump: 12, loop: 15 } as const;
/** The slider's marks: a tenth and a hundredth of full air. */
const MARKS = [FULL_PA / 10, FULL_PA / 100];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The jar a check case asks for, over the reader's. */
function jarFrom(current: BellJar, setting: CheckSetting): BellJar {
  const mount = setting.mount === "stick" ? "stick" : setting.mount === "foam" ? "foam" : current.mount;
  return { pressure_pa: clamp(settingNumber(setting, "pressure_pa", current.pressure_pa), LOWEST_PA, FULL_PA), mount };
}

/** The pressure after pumping `s` seconds from `p`, at the page's play speed, down to the page's lowest. */
const pumped = (p: number, s: number) => Math.max(PAGE_LOWEST_PA, p * 10 ** (-s / DECADE_S));

/** The hammer's swing at a moment of its clock: 0 at the strike, 1 drawn back. */
const swingAt = (t: number) => Math.abs(Math.sin(Math.PI * STRIKES_HZ * t));

/**
 * The bell under the glass (`experiments.vacuum`): an electric bell in a glass
 * jar, the air pumped out, and how loud it still is outside, from the browser
 * port (`simulate/vacuum.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function VacuumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.vacuum as VacuumRequest | undefined) ?? null;
  const [chosen, setJar] = useState<BellJar | null>(null);
  const jar = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="vacuum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vacuum.at.jar")}</p>
          <p>{t("experiments.vacuum.at.boyle")}</p>
          <p>{t("experiments.vacuum.at.here")}</p>
        </>
      }
      whatHappens={<VacuumModel />}
      computed={<VacuumComputed />}
      sweetSpot={<VacuumTrick />}
    >
      {defaults.isPending || !jar ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VacuumPlay jar={jar} onJar={setJar} />
      )}
    </ExhibitFrame>
  );
}

/** The page's jar pumped down and let in again, over and over, for the overview. */
export function VacuumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vacuum as VacuumRequest | undefined;
  return start ? <VacuumPlay jar={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how much quieter and how far off it is heard; the mount's floor; the continuum's end. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: VacuumFigures, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.vacuum.play.status.${key}`, o);
  const r = distanceText(shown.heard_m, locale);
  if (shown.pressure_pa >= FULL_PA) return s("full", { r });
  const values = { p: pressureText(shown.pressure_pa, locale), db: formatNumber(-shown.level_db, 1, locale), r };
  const head = shown.pressure_pa < shown.crossing_pa ? s("floor", values) : s("pumped", values);
  if (shown.rarefaction >= CONTINUUM_R) return head;
  return `${head} ${s("rarefied", { pc: pressureText(shown.continuum_pa, locale) })}`;
}

/** The decimals that show `v` to three figures, from 413 down to 0.000408. */
const threeFigures = (v: number) => Math.max(0, 2 - Math.floor(Math.log10(v)));

/** The free path in the unit it reads best in. */
function freePath(m: number): { value: number; unit: string } {
  if (m < 1e-6) return { value: m * 1e9, unit: "nm" };
  if (m < 1e-3) return { value: m * 1e6, unit: "µm" };
  return { value: m * 1e3, unit: "mm" };
}

/** The air in the jar, the sound, what is seen and the figures, in the column beside the views. */
function VacuumControls({
  jar,
  onJar,
  shown,
  sound,
}: {
  jar: BellJar;
  onJar: (next: BellJar) => void;
  shown: VacuumFigures;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.vacuum.play.${key}`);
  const path = freePath(shown.free_path_m);
  const z = impedance(shown.pressure_pa);
  const heard = shown.heard_m >= 1 ? { value: shown.heard_m, unit: "m" } : { value: 100 * shown.heard_m, unit: "cm" };
  return (
    <>
      <SliderField
        label={p("pressure")}
        unit="Pa"
        value={jar.pressure_pa}
        min={PAGE_LOWEST_PA}
        max={FULL_PA}
        step={1}
        digits={1}
        log
        marks={MARKS}
        readoutClassName="w-36"
        hint={p("pressure_hint")}
        onChange={(v) => onJar({ ...jar, pressure_pa: clamp(v, PAGE_LOWEST_PA, FULL_PA) })}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "level", label: p("level"), value: shown.level_db, digits: 1, unit: "dB" },
          { key: "heard", label: p("heard"), value: heard.value, digits: 1, unit: heard.unit },
          { key: "air", label: p("air"), value: Math.max(shown.air_db, -999), digits: 1, unit: "dB" },
          { key: "mount", label: p("mount_tile"), value: shown.mount_db, digits: 1, unit: "dB" },
          { key: "impedance", label: p("impedance"), value: z, digits: threeFigures(z), unit: "Pa·s/m" },
          { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
          { key: "glass", label: p("glass"), value: shown.glass_loss_db, digits: 1, unit: "dB" },
          { key: "loss", label: p("loss"), value: shown.absorption_db, digits: 2, unit: "dB" },
          { key: "path", label: p("free_path"), value: path.value, digits: 1, unit: path.unit },
          { key: "crossing", label: p("crossing"), value: shown.crossing_pa, digits: 0, unit: "Pa" },
        ]}
      />
    </>
  );
}

function VacuumPlay({
  jar,
  onJar,
  preview = false,
  paused = false,
}: { jar: BellJar; onJar?: (next: BellJar) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [motion] = useState(startsRunning);
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  const shownJar = preview
    ? { ...jar, pressure_pa: pumped(FULL_PA, Math.min(clock % PREVIEW.loop, PREVIEW.pump)) }
    : jar;
  const shown = figures(shownJar);
  const tones = useTones(soundOn && !preview, [BELL_HZ], [10 ** (shown.level_db / 20)]);

  // The hammer strikes while motion is allowed; the pump runs while Run is on, to the page's lowest pressure.
  useFrameLoop(preview ? running : motion || running, (dt) => {
    setClock((c) => c + dt);
    if (preview || !running || !onJar) return;
    const next = pumped(jar.pressure_pa, dt);
    onJar({ ...jar, pressure_pa: next });
    if (next <= PAGE_LOWEST_PA) setRunning(false);
  });

  // A check case's "Set it up": its air and mount, the pump stopped.
  useCheckSetting("vacuum", (setting) => {
    if (preview || !onJar) return false;
    setRunning(false);
    onJar(jarFrom(jar, setting));
    return true;
  });

  const swing = motion || preview ? swingAt(clock) : 1;
  const scene = <SceneView jar={shownJar} shown={shown} swing={swing} />;
  if (preview || !onJar) return scene;

  const p = (key: string) => t(`experiments.vacuum.play.${key}`);
  /** Pumping from the page's lowest pressure starts from full air again. */
  const run = (on: boolean) => {
    if (on && jar.pressure_pa <= PAGE_LOWEST_PA) onJar({ ...jar, pressure_pa: FULL_PA });
    setRunning(on);
  };
  const vent = () => {
    setRunning(false);
    onJar({ ...jar, pressure_pa: FULL_PA });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={jar.pressure_pa < FULL_PA} />
          <RestartButton labels={{ restart: p("vent") }} onClick={vent} disabled={jar.pressure_pa >= FULL_PA} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mount")}
            labelPlacement="above"
            size="sm"
            value={jar.mount}
            onChange={(v: Mount) => onJar({ ...jar, mount: v })}
            options={[
              { value: "foam", label: p("mount_foam") },
              { value: "stick", label: p("mount_stick") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LevelChart jar={jar} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vacuum.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <VacuumControls
            jar={jar}
            onJar={onJar}
            shown={shown}
            sound={{ on: soundOn, set: setSound, available: tones.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
