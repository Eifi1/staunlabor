import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AdaptivemirrorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AdaptivemirrorComputed, AdaptivemirrorModel, AdaptivemirrorTrick } from "./adaptivemirror-sections";
import { PushersChart, TelescopeView } from "./adaptivemirror-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/adaptivemirror";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOUNDS,
  LEAST_STREHL,
  figures,
  waves,
  type AdaptiveFigures,
  type Bounded,
  type Setup,
} from "./simulate/adaptivemirror";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slower than nature the air is shown: else the stars would flicker too fast to be looked at. */
const SLOWER = 40;
/** The pictures drawn a second: a star is some 600,000 multiplications, and a phone should not get warm on it. */
const PICTURES_S = 20;

/** The sliders: which setting, its unit, how many of the unit one of it is, its step and its digits. */
const SLIDERS = [
  { of: "across", unit: "", per: 1, step: 1, digits: 0, log: false },
  { of: "rate_hz", unit: "/s", per: 1, step: 10, digits: 0, log: true },
  { of: "fried_m", unit: "cm", per: 100, step: 1, digits: 0, log: false },
  { of: "wind_m_s", unit: "m/s", per: 1, step: 1, digits: 0, log: false },
  { of: "diameter_m", unit: "m", per: 1, step: 0.1, digits: 1, log: false },
] as const;

/** Mirrors worth a look: the large telescope's, one with few pushers, one that is slow. */
const MIRRORS = [
  { key: "large", across: 39, rate_hz: 1000 },
  { key: "few", across: 10, rate_hz: 1000 },
  { key: "slow", across: 39, rate_hz: 100 },
] as const;

/**
 * The mirror that wobbles (`experiments.adaptivemirror`): the air bends a star's light, and a mirror with pushers behind it
 * bends it back many times a second; the star is drawn with the mirror held still and at work, from the browser port
 * (`simulate/adaptivemirror.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AdaptivemirrorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.adaptivemirror as AdaptivemirrorRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="adaptivemirror"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.adaptivemirror.at.air")}</p>
          <p>{t("experiments.adaptivemirror.at.mirror")}</p>
          <p>{t("experiments.adaptivemirror.at.you")}</p>
        </>
      }
      whatHappens={<AdaptivemirrorModel />}
      computed={<AdaptivemirrorComputed />}
      sweetSpot={<AdaptivemirrorTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AdaptivemirrorPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's telescope at work, for the overview. */
export function AdaptivemirrorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.adaptivemirror as AdaptivemirrorRequest | undefined;
  return start ? <AdaptivemirrorPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** How sharp the star is and what is missing most, in words, and the numbers of this mirror under this air. */
function MirrorReadout({ shown }: { shown: AdaptiveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.adaptivemirror.play.${key}`, o);
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const least = percent(LEAST_STREHL);
  const under = p("under", { n: least });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {shown.strehl === null ? p("status.blurred", { n: least }) : p("status.sharp", { n: percent(shown.strehl) })}{" "}
        {p(shown.fine >= shown.lag ? "status.fine" : "status.lag")}
      </p>
      <Figures
        tiles={[
          {
            key: "strehl",
            label: p("strehl"),
            value: shown.strehl === null ? null : 100 * shown.strehl,
            digits: 0,
            unit: "%",
            note: shown.strehl === null ? under : undefined,
          },
          {
            key: "visible",
            label: p("visible"),
            value: shown.visible === null ? null : 100 * shown.visible,
            digits: 0,
            unit: "%",
            note: shown.visible === null ? under : undefined,
          },
          { key: "pushers", label: p("pushers"), value: shown.pushers, digits: 0 },
          { key: "gap", label: p("gap"), value: 100 * shown.gap_m, digits: 0, unit: "cm" },
          { key: "calm", label: p("calm"), value: 100 * shown.calm_m, digits: 0, unit: "cm" },
          { key: "late", label: p("late"), value: 1000 * shown.late_s, digits: 0, unit: "ms" },
          { key: "steady", label: p("steady"), value: 1000 * shown.steady_s, digits: 0, unit: "ms" },
          { key: "bent", label: p("bent"), value: shown.bent_nm, digits: 0, unit: "nm" },
          { key: "left", label: p("left"), value: shown.left_nm, digits: 0, unit: "nm" },
          { key: "blurred", label: p("blurred"), value: shown.blurred_arcsec, digits: 2, unit: "″" },
          { key: "best", label: p("best"), value: shown.sharp_arcsec, digits: 3, unit: "″" },
        ]}
      />
    </>
  );
}

/** The mirror and the air the reader sets. */
function MirrorControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.adaptivemirror.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ of, unit, per, step, digits, log }) => {
        const [low, high] = BOUNDS[of];
        const settle = (v: number) => Math.min(high, Math.max(low, v / per));
        return (
          <SliderField
            key={of}
            label={p(of)}
            unit={unit}
            value={setup[of] * per}
            min={low * per}
            max={high * per}
            step={step}
            digits={digits}
            log={log}
            hint={p(`${of}_hint`)}
            onChange={(v) => onSetup({ [of]: of === "across" ? Math.round(settle(v)) : settle(v) })}
          />
        );
      })}
    </>
  );
}

function AdaptivemirrorPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const air = useMemo(() => waves(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": the whole telescope and its air.
  useCheckSetting("adaptivemirror", (setting) => {
    if (preview || !onSetup) return false;
    const n = (key: Bounded) => settingNumber(setting, key, setup[key]);
    onSetup({
      diameter_m: n("diameter_m"),
      fried_m: n("fried_m"),
      wind_m_s: n("wind_m_s"),
      across: Math.round(n("across")),
      rate_hz: n("rate_hz"),
    });
    return true;
  });

  const moment = Math.floor(clock * PICTURES_S) / PICTURES_S / SLOWER;
  const scene = <TelescopeView setup={setup} air={air} moment={moment} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.adaptivemirror.play.${key}`, o);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={p("mirrors")}>
            {MIRRORS.map(({ key, ...mirror }) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => change(mirror)}>
                {p(key)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { n: String(SLOWER) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PushersChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.adaptivemirror.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MirrorReadout shown={shown} />
          <MirrorControls setup={setup} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
