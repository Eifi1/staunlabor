import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { HeavywaterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heavywater";
import { ExhibitFrame } from "./exhibit-frame";
import { HeavywaterComputed, HeavywaterModel, HeavywaterTrick } from "./heavywater-sections";
import { GlassView, ScaleView } from "./heavywater-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { depthM, figures, MOST_S, type Glass, type HeavywaterFigures } from "./simulate/heavywater";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock runs at half speed: a heavy cube is down within a second. */
const PACE = 0.5;
/** The preview lets go again so long after the cube has arrived, s of the cube's own time. */
const PREVIEW_REST_S = 1.5;

const clampShare = (v: number) => Math.min(100, Math.max(0, v));

const glassOf = ({ cube_pct, glass_pct }: HeavywaterRequest): Glass => ({ cube_pct, glass_pct });

/**
 * The ice cube that sinks (`experiments.heavywater`): a cube with a share of heavy water in a glass with another, from the
 * browser port (`simulate/heavywater.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function HeavywaterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.heavywater as HeavywaterRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="heavywater"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heavywater.at.glass")}</p>
          <p>{t("experiments.heavywater.at.play")}</p>
        </>
      }
      whatHappens={<HeavywaterModel />}
      computed={<HeavywaterComputed />}
      sweetSpot={<HeavywaterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeavywaterPlay start={glassOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The heavy cube going down beside the ordinary one, again and again, for the overview. */
export function HeavywaterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heavywater as HeavywaterRequest | undefined;
  return start ? <HeavywaterPlay start={glassOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The two shares, what becomes of the cube in words, and the figures, beside the views. */
function HeavywaterControls({
  glass,
  onGlass,
  shown,
}: {
  glass: Glass;
  onGlass: (g: Glass) => void;
  shown: HeavywaterFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.heavywater.play.${key}`, o);
  // A share just under a hundred is not rounded up to it: the cube still floats.
  const under = formatNumber(shown.submerged_pct, shown.submerged_pct > 99.9 ? 2 : 1, locale);
  const fate = p(`status.${shown.fate}`, { under, pull: formatSig(shown.pull_g, locale, 2) });
  const never = shown.hover_pct === null && shown.fate === "floats";
  return (
    <>
      <SliderField
        label={p("cube")}
        unit="%"
        value={glass.cube_pct}
        min={0}
        max={100}
        step={0.1}
        digits={1}
        hint={p("cube_hint")}
        onChange={(v) => onGlass({ ...glass, cube_pct: clampShare(v) })}
      />
      <SliderField
        label={p("glass")}
        unit="%"
        value={glass.glass_pct}
        min={0}
        max={100}
        step={0.1}
        digits={1}
        hint={p("glass_hint")}
        onChange={(v) => onGlass({ ...glass, glass_pct: clampShare(v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {never ? `${fate} ${p("status.never")}` : fate}
      </p>
      <Figures
        tiles={[
          { key: "mass", label: p("mass_tile"), value: shown.cube_g, digits: 1, unit: "g" },
          { key: "pull", label: p("pull_tile"), value: shown.pull_g, digits: 3, unit: "g", note: p("pull_note") },
          { key: "hover", label: p("hover_tile"), value: shown.hover_pct, digits: 1, unit: "%" },
          { key: "speed", label: p("speed_tile"), value: shown.speed_m_s * 100, digits: 1, unit: "cm/s" },
          { key: "hdo", label: p("hdo_tile"), value: shown.hdo_pct, digits: 2, unit: "%" },
          { key: "d2o", label: p("d2o_tile"), value: shown.d2o_pct, digits: 2, unit: "%" },
          {
            key: "litres",
            label: p("litres_tile"),
            value: shown.water_l,
            digits: 1,
            unit: "l",
            note: p("litres_note"),
          },
        ]}
      />
    </>
  );
}

function HeavywaterPlay({ start, preview = false, paused = false }: { start: Glass } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [glass, setGlass] = useState(start);
  const [seconds, setSeconds] = useState(0);
  const shown = figures(glass);
  // The clock stops with the cube, or where it all but hangs, after ten seconds.
  const end = Math.min(MOST_S, shown.arrive_s ?? MOST_S);
  const over = seconds >= end;

  useFrameLoop(running, (dt) => {
    const next = seconds + dt * PACE;
    if (preview) {
      setSeconds(next < end + PREVIEW_REST_S ? next : 0);
      return;
    }
    setSeconds(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its two shares, the cube where it comes to rest.
  useCheckSetting("heavywater", (setting) => {
    if (preview) return false;
    setGlass({
      cube_pct: clampShare(settingNumber(setting, "cube_pct", glass.cube_pct)),
      glass_pct: clampShare(settingNumber(setting, "glass_pct", glass.glass_pct)),
    });
    setSeconds(MOST_S);
    setRunning(false);
    return true;
  });

  const scene = <GlassView glass={glass} shown={shown} depth={depthM(glass, Math.min(seconds, MOST_S))} />;
  if (preview) return scene;

  // A new mixture lets the cube go anew; for a reader who asked for reduced motion it lies where it ends.
  const mix = (next: Glass) => {
    const moves = startsRunning();
    setGlass(next);
    setSeconds(moves ? 0 : MOST_S);
    setRunning(moves);
  };
  const p = (key: string) => t(`experiments.heavywater.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The cube has arrived: it is let go anew.
              if (on && over) setSeconds(0);
              setRunning(on);
            }}
            started={seconds > 0 && !over}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ScaleView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heavywater.scale_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HeavywaterControls glass={glass} onGlass={mix} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
