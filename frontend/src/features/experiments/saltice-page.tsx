import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SalticeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/saltice";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SalticeComputed, SalticeModel, SalticeTrick } from "./saltice-sections";
import { SceneView } from "./saltice-views";
import { EUTECTIC_C, ICE_C, SALT_G, figures, type Mix, type SaltIceFigures } from "./simulate/saltice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** «+5 g salt», and the heat a run lets in, kJ a second: the page's own, no clock of nature's. */
const SPOON_G = 5;
const RUN_KJ_S = 1.5;
/** The preview: 30 g sprinkled in two seconds, the heat from the third on, and a rest at the end. */
const PREVIEW = { salt_g: 30, sprinkle_s: 2, heat_from_s: 3, seconds: 23 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Why salt melts ice (`experiments.saltice`): salt on a hundred grams of ice, which
 * melts and grows colder, to −21.1 °C and no further. From the browser port
 * (`simulate/saltice.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function SalticePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.saltice as SalticeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="saltice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.saltice.at.glass")}</p>
          <p>{t("experiments.saltice.at.cold")}</p>
          <p>{t("experiments.saltice.at.why")}</p>
        </>
      }
      whatHappens={<SalticeModel />}
      computed={<SalticeComputed />}
      sweetSpot={<SalticeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SalticePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The salt sprinkled, the glass cold, and then its ice melting away, for the overview. */
export function SalticePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.saltice as SalticeRequest | undefined;
  return start ? <SalticeLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SalticeLoop({ start, paused = false }: { start: Mix } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState<number>(PREVIEW.heat_from_s);
  useFrameLoop(running, (dt) => setSeconds((seconds + dt) % PREVIEW.seconds));
  const mix: Mix = {
    ...start,
    salt_g: PREVIEW.salt_g * Math.min(1, seconds / PREVIEW.sprinkle_s),
    heat_kj: RUN_KJ_S * Math.max(0, seconds - PREVIEW.heat_from_s),
  };
  return <SceneView mix={mix} shown={figures(mix)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what lies in the glass and why it goes no further. */
function statusOf(s: Say, mix: Mix, f: SaltIceFigures, locale: string) {
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const now = {
    t: n(f.celsius),
    melted: n(f.melted_g),
    salt: n(mix.salt_g - f.dissolved_g),
    heat: n(f.heat_kj),
    least: n(EUTECTIC_C),
  };
  if (f.stage !== "ice") return s(f.stage, now);
  if (f.celsius < 0) return s("ice_cold", now);
  return s(f.melted_g > 0 ? "ice_melting" : "ice_start", now);
}

/** The salt, the ice's cold, the room's heat, what is seen and the figures, beside the view. */
function SalticeControls({ mix, onMix, shown }: { mix: Mix; onMix: (next: Mix) => void; shown: SaltIceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.saltice.play.${key}`, o);
  const most = Math.ceil(shown.heat_end_kj * 10) / 10;
  /** Half a step short of the end is the end: the line would say 100.0 g melted with ice still in the glass. */
  const heat = (v: number) => (v > shown.heat_end_kj - 0.05 ? most : Math.max(0, v));
  return (
    <>
      <SliderField
        label={p("salt")}
        unit="g"
        value={mix.salt_g}
        min={SALT_G[0]}
        max={SALT_G[1]}
        step={0.5}
        digits={1}
        hint={p("salt_hint")}
        onChange={(v) => onMix({ ...mix, salt_g: clamp(v, ...SALT_G) })}
      />
      <SliderField
        label={p("ice")}
        unit="°C"
        value={mix.ice_c}
        min={ICE_C[0]}
        max={ICE_C[1]}
        step={0.1}
        digits={1}
        hint={p("ice_hint")}
        onChange={(v) => onMix({ ...mix, ice_c: clamp(v, ...ICE_C) })}
      />
      <SliderField
        label={p("heat")}
        unit="kJ"
        value={shown.heat_kj}
        min={0}
        max={most}
        step={0.1}
        digits={1}
        hint={p("heat_hint")}
        onChange={(v) => onMix({ ...mix, heat_kj: heat(v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), mix, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "celsius", label: p("celsius_tile"), value: shown.celsius, digits: 1, unit: "°C" },
          { key: "melted", label: p("melted_tile"), value: shown.melted_g, digits: 1, unit: "g" },
          { key: "dissolved", label: p("dissolved_tile"), value: shown.dissolved_g, digits: 1, unit: "g" },
          { key: "percent", label: p("percent_tile"), value: shown.percent, digits: 1, unit: "%" },
          { key: "melting", label: p("melting_tile"), value: shown.melting_kj, digits: 2, unit: "kJ" },
          { key: "dissolving", label: p("dissolving_tile"), value: shown.dissolving_kj, digits: 2, unit: "kJ" },
        ]}
      />
    </>
  );
}

function SalticePlay({ start }: { start: Mix }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [mix, setMix] = useState<Mix>(start);
  const shown = figures(mix);
  const melted = shown.stage === "gone";

  useFrameLoop(running, (dt) => {
    const heat = mix.heat_kj + dt * RUN_KJ_S;
    setMix({ ...mix, heat_kj: Math.min(heat, shown.heat_end_kj) });
    if (heat >= shown.heat_end_kj) setRunning(false);
  });

  /** By hand: the heat stops coming in. */
  const change = (next: Mix) => {
    setRunning(false);
    setMix(next);
  };

  // A check case's "Set it up": its ice, its salt and the heat let in.
  useCheckSetting("saltice", (setting) => {
    change({
      ice_c: settingNumber(setting, "ice_c", mix.ice_c),
      salt_g: settingNumber(setting, "salt_g", mix.salt_g),
      heat_kj: settingNumber(setting, "heat_kj", mix.heat_kj),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.saltice.play.${key}`);
  /** With all the ice gone, the same glass over again. */
  const run = (on: boolean) => {
    if (on && melted) setMix({ ...mix, heat_kj: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={mix.heat_kj > 0} />
          <RestartButton onClick={() => change(start)} />
          <Button
            size="sm"
            disabled={mix.salt_g >= SALT_G[1]}
            onClick={() => setMix({ ...mix, salt_g: Math.min(SALT_G[1], mix.salt_g + SPOON_G) })}
          >
            {p("spoon")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView mix={mix} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SalticeControls mix={mix} onMix={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
