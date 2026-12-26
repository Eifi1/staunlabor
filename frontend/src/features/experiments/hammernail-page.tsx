import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HammernailRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hammernail";
import { ExhibitFrame } from "./exhibit-frame";
import { HammernailComputed, HammernailModel, HammernailTrick } from "./hammernail-sections";
import { ForceChart, SceneView } from "./hammernail-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, HAMMER_KG, PATH_M, PUSH_N, strike, type HammernailFigures, type Swing } from "./simulate/hammernail";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** All blows are drawn in about so long, seconds, each in no more and no less than so long. */
const ALL_S = 16;
const BLOW_S: readonly [number, number] = [0.5, 1.6];
/** How long the nail stands at its depth before it all begins again, seconds. */
const REST_S = 2.5;
/** So many blows are done in a picture that does not run. */
const STANDS_AFTER = 3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Why one strikes and does not press (`experiments.hammernail`): a nail struck, one pressed with the same push and one with a
 * person's weight, from the browser port (`simulate/hammernail.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function HammernailPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hammernail as HammernailRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="hammernail"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hammernail.at.nails")}</p>
          <p>{t("experiments.hammernail.at.you")}</p>
        </>
      }
      whatHappens={<HammernailModel />}
      computed={<HammernailComputed />}
      sweetSpot={<HammernailTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HammernailPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The nail driven in again and again, for the overview. */
export function HammernailPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hammernail as HammernailRequest | undefined;
  return start ? <HammernailPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function HammernailSliders({ swing, onChange }: { swing: Swing; onChange: (next: Partial<Swing>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hammernail.play.${key}`);
  return (
    <>
      <SliderField
        label={p("push")}
        unit="N"
        value={swing.push_n}
        min={PUSH_N[0]}
        max={PUSH_N[1]}
        step={1}
        digits={1}
        hint={p("push_hint")}
        onChange={(v) => onChange({ push_n: clamp(v, PUSH_N) })}
      />
      <SliderField
        label={p("path")}
        unit="cm"
        value={100 * swing.path_m}
        min={100 * PATH_M[0]}
        max={100 * PATH_M[1]}
        step={1}
        digits={0}
        hint={p("path_hint")}
        onChange={(v) => onChange({ path_m: clamp(Math.round(v) / 100, PATH_M) })}
      />
      <SliderField
        label={p("hammer")}
        unit="kg"
        value={swing.hammer_kg}
        min={HAMMER_KG[0]}
        max={HAMMER_KG[1]}
        step={0.01}
        digits={2}
        log
        hint={p("hammer_hint")}
        onChange={(v) => onChange({ hammer_kg: clamp(v, HAMMER_KG) })}
      />
    </>
  );
}

/** What holds for every blow, and how the blow last struck went; before the first one, how that will go. */
function HammernailTiles({ swing, shown, done }: { swing: Swing; shown: HammernailFigures; done: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = Math.max(1, done);
  const blow = strike(swing, number);
  const p = (key: string) => t(`experiments.hammernail.play.${key}`);
  const its = (key: string) =>
    t(`experiments.hammernail.play.${key}`, { n: formatNumber(number, 0, locale) } as Record<string, string>);
  return (
    <Figures
      tiles={[
        { key: "energy", label: p("energy"), value: shown.energy_j, digits: 1, unit: "J" },
        { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
        { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
        { key: "pressed", label: p("pressed"), value: shown.pressed_mm, digits: 1, unit: "mm" },
        { key: "advance", label: its("advance"), value: blow.to_mm - blow.from_mm, digits: 1, unit: "mm" },
        { key: "mean", label: its("mean"), value: blow.mean_n, digits: 0, unit: "N" },
        { key: "peak", label: its("peak"), value: blow.peak_n, digits: 0, unit: "N" },
        {
          key: "lasts",
          label: its("lasts"),
          value: blow.lasts_ms,
          digits: blow.lasts_ms < 1 ? 2 : 1,
          unit: "ms",
        },
      ]}
    />
  );
}

function HammernailPlay({ start, preview = false, paused = false }: { start: HammernailRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [swing, setSwing] = useState<Swing>(start);
  const shown = useMemo(() => figures(swing), [swing]);
  const { blows } = shown;
  const blowS = clamp(ALL_S / blows, BLOW_S);
  // The blows struck, and the part of the one under way. A picture that does not run stands after a few of them.
  const [struck, setStruck] = useState(() =>
    (preview ? paused : !startsRunning()) ? Math.min(STANDS_AFTER, blows) : 0,
  );
  const done = Math.min(Math.floor(struck), blows);

  useFrameLoop(running, (dt) => setStruck((was) => (was >= blows + REST_S / blowS ? 0 : was + dt / blowS)));

  /** To a number of blows, and no further by itself. */
  const standAfter = (n: number) => {
    setRunning(false);
    setStruck(n);
  };

  /** A new swing begins with a new nail; while nothing runs, it stands after a few blows. */
  const change = (next: Partial<Swing>) => {
    const changed = { ...swing, ...next };
    setSwing(changed);
    setStruck(running ? 0 : Math.min(STANDS_AFTER, figures(changed).blows));
  };

  // A check case's "Set it up": its swing, stopped after the blow it speaks of.
  useCheckSetting("hammernail", (setting) => {
    if (preview) return false;
    const changed = {
      push_n: settingNumber(setting, "push_n", swing.push_n),
      path_m: settingNumber(setting, "path_m", swing.path_m),
      hammer_kg: settingNumber(setting, "hammer_kg", swing.hammer_kg),
    };
    setSwing(changed);
    standAfter(Math.min(settingNumber(setting, "after", STANDS_AFTER), figures(changed).blows));
    return true;
  });

  const scene = <SceneView swing={swing} shown={shown} struck={struck} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.hammernail.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setStruck(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" disabled={done === blows} onClick={() => standAfter(done + 1)}>
            {p("play.once")}
          </Button>
          <Button variant="secondary" size="sm" disabled={struck === 0} onClick={() => standAfter(0)}>
            {p("play.fresh")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForceChart swing={swing} shown={shown} done={done} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HammernailSliders swing={swing} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.hammernail.play.status.${blows === 1 ? "one" : "more"}`, {
              n: formatNumber(blows, 0, locale),
              push: formatNumber(swing.push_n, Number.isInteger(swing.push_n) ? 0 : 1, locale),
              pressed: formatNumber(shown.pressed_mm, 1, locale),
              goal: formatNumber(shown.goal_n, 0, locale),
              gain: formatNumber(shown.goal_n / swing.push_n, 0, locale),
            })}
          </p>
          <HammernailTiles swing={swing} shown={shown} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
