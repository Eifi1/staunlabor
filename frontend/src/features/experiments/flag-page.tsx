import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlagRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flag";
import { ExhibitFrame } from "./exhibit-frame";
import { FlagComputed, FlagModel, FlagTrick } from "./flag-sections";
import { SceneView, ThresholdChart } from "./flag-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LENGTH_CM, MASS_G, SHEETS, WIND_MS, type Flag, type FlagFigures, type Sheet } from "./simulate/flag";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slowed the drawing may run: the first that lets at most one bulge a second pass. */
const SLOWED = [2, 5, 10, 20, 50, 100, 200] as const;
/** The overview's card begins here, s: the paper's bulges have grown. */
const GROWN_S = 0.06;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const isSheet = (v: unknown): v is Sheet => typeof v === "string" && Object.hasOwn(SHEETS, v);

/**
 * The flag in the wind (`experiments.flag`): a sheet held at a pole, a small bulge in it, and what the wind makes of it, from the
 * browser port (`simulate/flag.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FlagPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flag as FlagRequest | undefined) ?? null;
  const [chosen, setFlag] = useState<Flag | null>(null);
  const flag = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="flag"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flag.at.hold")}</p>
          <p>{t("experiments.flag.at.you")}</p>
        </>
      }
      whatHappens={<FlagModel />}
      computed={<FlagComputed />}
      sweetSpot={<FlagTrick />}
    >
      {defaults.isPending || !flag ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlagPlay flag={flag} onFlag={setFlag} />
      )}
    </ExhibitFrame>
  );
}

/** The paper flag flapping, slowed, for the overview. */
export function FlagPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flag as FlagRequest | undefined;
  return start ? <FlagPlay flag={start} preview paused={paused} /> : <PreviewPending />;
}

/** The wind, the flag's length and mass, and what it is made of, which brings its own mass. */
function FlagSliders({ flag, onFlag }: { flag: Flag; onFlag: (next: Partial<Flag>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flag.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={flag.wind_ms}
        min={WIND_MS[0]}
        max={WIND_MS[1]}
        step={0.1}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onFlag({ wind_ms: clamp(v, WIND_MS) })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={flag.length_cm}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={0.1}
        digits={1}
        marks={[16]}
        hint={p("length_hint")}
        onChange={(v) => onFlag({ length_cm: clamp(v, LENGTH_CM) })}
      />
      <SliderField
        label={p("mass")}
        unit="g/m²"
        value={flag.mass_g}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={1}
        digits={0}
        marks={[SHEETS[flag.sheet][1]]}
        hint={p("mass_hint")}
        onChange={(v) => onFlag({ mass_g: clamp(v, MASS_G) })}
      />
      <ToggleGroup
        label={p("sheet")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={flag.sheet}
        onChange={(sheet: Sheet) => onFlag({ sheet, mass_g: SHEETS[sheet][1] })}
        options={(Object.keys(SHEETS) as Sheet[]).map((value) => ({ value, label: p(value) }))}
      />
    </>
  );
}

/** What the wind makes of the bulge, in words and in numbers. */
function FlagReadout({ flag, shown }: { flag: Flag; shown: FlagFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flag.play.${key}`);
  const does = shown.grow > 0 ? "grows" : flag.wind_ms > 0 ? "still" : "calm";
  const doubled = shown.grow > 0 ? (1000 * Math.LN2) / shown.grow : null;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${does}`)}
      </p>
      {flag.sheet === "cotton" && <p className="text-sm text-muted">{p("cloth")}</p>}
      <Figures
        tiles={[
          { key: "threshold", label: p("threshold"), value: shown.threshold_ms, digits: 1, unit: "m/s" },
          { key: "least", label: p("least"), value: shown.least, digits: 2, note: p("least_note") },
          { key: "wave", label: p("wave"), value: shown.wave_ms, digits: 1, unit: "m/s" },
          { key: "beat", label: p("beat"), value: shown.beat_hz, digits: 1 },
          { key: "double", label: p("double"), value: doubled, digits: 0, unit: "ms" },
        ]}
      />
    </>
  );
}

function FlagPlay({
  flag,
  onFlag,
  preview = false,
  paused = false,
}: { flag: Flag; onFlag?: (next: Flag) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(preview ? GROWN_S : 0);
  const shown = useMemo(() => figures(flag), [flag]);
  const fastest = Math.max(shown.beat_hz, shown.sway / (2 * Math.PI));
  const slowed = SLOWED.find((times) => fastest / times <= 1) ?? SLOWED[SLOWED.length - 1];

  useFrameLoop(running, (dt) => setSeconds((now) => now + dt / slowed));

  /** Another flag or wind begins with the small bulge again. */
  const change = (next: Flag) => {
    onFlag?.(next);
    setSeconds(0);
  };

  // A check case's "Set it up": its sheet in its wind, from the small bulge on.
  useCheckSetting("flag", (setting) => {
    if (preview || !onFlag) return false;
    change({
      wind_ms: settingNumber(setting, "wind_ms", flag.wind_ms),
      length_cm: settingNumber(setting, "length_cm", flag.length_cm),
      mass_g: settingNumber(setting, "mass_g", flag.mass_g),
      sheet: isSheet(setting.sheet) ? setting.sheet : flag.sheet,
    });
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView flag={flag} shown={shown} t={seconds} />;
  if (preview || !onFlag) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.flag.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { times: formatNumber(slowed, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ThresholdChart flag={flag} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flag.chart.threshold_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlagSliders flag={flag} onFlag={(next) => change({ ...flag, ...next })} />
          <FlagReadout flag={flag} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
