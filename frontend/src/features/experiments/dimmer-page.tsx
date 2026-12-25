import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DimmerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dimmer";
import { DimmerComputed, DimmerModel, DimmerTrick } from "./dimmer-sections";
import { DialChart, SceneView } from "./dimmer-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLES_DEG,
  EDGES,
  FILAMENT_MS,
  LAGS_MS,
  MAINS_HZ,
  MAINS_V,
  figures,
  type Dimmer,
  type DimmerFigures,
  type Edge,
} from "./simulate/dimmer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The wave is drawn this many times slower than it runs: 20 ms take 4 s, so the lamp swings once in two seconds. */
const SLOWER = 200;
/** Degrees of the wave a drawn second covers. */
const PACE = (360 * MAINS_HZ) / SLOWER;
/** Where in the wave the drawing starts: past the first crest, the lamp lit; the preview's a little earlier. */
const START_PHASE = { page: 120, preview: 30 } as const;
/** The preview's dial: this far to either side of the middle, there and back in so many seconds, starting at 60°. */
const PREVIEW = { swing: 60, loop_s: 12 } as const;
/** Degrees of the half wave to a millisecond. */
const DEG_PER_MS = (360 * MAINS_HZ) / 1000;
/** The lamps the buttons set, by their lag. */
const LAMPS = { filament: FILAMENT_MS, quick: 0 } as const;
type Lamps = keyof typeof LAMPS;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setting a check case asks for, over the reader's. */
function dimmerFrom(current: Dimmer, setting: CheckSetting): Dimmer {
  return {
    blocked_deg: settingNumber(setting, "blocked_deg", current.blocked_deg),
    edge: EDGES.find((edge) => edge === setting.edge) ?? current.edge,
    lag_ms: settingNumber(setting, "lag_ms", current.lag_ms),
  };
}

/** The preview's dial at `clock`. */
function previewBlocked(clock: number): number {
  return 90 + PREVIEW.swing * Math.sin((2 * Math.PI * clock) / PREVIEW.loop_s - Math.PI / 6);
}

/**
 * Light in slices (`experiments.dimmer`): what a dimmer blocks of every half wave and what the lamp makes of the rest,
 * from the browser port (`simulate/dimmer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function DimmerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dimmer as DimmerRequest | undefined) ?? null;
  const [chosen, setDimmer] = useState<Dimmer | null>(null);
  const dimmer = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="dimmer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dimmer.at.knob")}</p>
          <p>{t("experiments.dimmer.at.page")}</p>
        </>
      }
      whatHappens={<DimmerModel />}
      computed={<DimmerComputed />}
      sweetSpot={<DimmerTrick />}
    >
      {defaults.isPending || !dimmer ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DimmerPlay dimmer={dimmer} onDimmer={setDimmer} />
      )}
    </ExhibitFrame>
  );
}

/** The dial turned up and down, for the overview. */
export function DimmerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dimmer as DimmerRequest | undefined;
  return start ? <DimmerPlay dimmer={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how long the switch is open, what gets through, and whether the lamp goes out meanwhile. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  dimmer: Dimmer,
  shown: DimmerFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.dimmer.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.ripple === null) return s("none");
  if (dimmer.blocked_deg === 0) return s("full");
  const cut = s(dimmer.edge, { ms: n(shown.dark_ms, 2), pct: n(100 * shown.share, 1) });
  return dimmer.lag_ms === 0 ? `${cut} ${s("out")}` : `${cut} ${s("swings", { pct: n(100 * shown.ripple, 0) })}`;
}

/** The dial and the light's lag. */
function DimmerSliders({ dimmer, onDimmer }: { dimmer: Dimmer; onDimmer: (next: Dimmer) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dimmer.play.${key}`);
  return (
    <>
      <SliderField
        label={p("blocked")}
        unit="ms"
        value={dimmer.blocked_deg / DEG_PER_MS}
        min={ANGLES_DEG[0] / DEG_PER_MS}
        max={ANGLES_DEG[1] / DEG_PER_MS}
        step={0.05}
        digits={2}
        marks={[2.5, 5, 7.5]}
        hint={p("blocked_hint")}
        onChange={(v) => onDimmer({ ...dimmer, blocked_deg: clamp(v * DEG_PER_MS, ANGLES_DEG) })}
      />
      <SliderField
        label={p("lag")}
        unit="ms"
        value={dimmer.lag_ms}
        min={LAGS_MS[0]}
        max={LAGS_MS[1]}
        step={0.5}
        digits={1}
        marks={[FILAMENT_MS]}
        hint={p("lag_hint")}
        onChange={(v) => onDimmer({ ...dimmer, lag_ms: clamp(v, LAGS_MS) })}
      />
    </>
  );
}

/** What gets through, what the lamp makes of it, and what a resistor would burn. */
function DimmerTiles({ shown }: { shown: DimmerFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dimmer.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
        { key: "lamp", label: p("lamp"), value: shown.lamp_w, digits: 1, unit: "W" },
        { key: "rms", label: p("rms"), value: shown.rms_v, digits: 1, unit: "V", note: p("rms_note") },
        { key: "jump", label: p("jump"), value: shown.jump_v, digits: 0, unit: "V" },
        { key: "light", label: p("light"), value: 100 * shown.light, digits: 0, unit: "%", note: p("light_note") },
        {
          key: "ripple",
          label: p("ripple"),
          value: shown.ripple === null ? null : 100 * shown.ripple,
          digits: 0,
          unit: "%",
          note: p("ripple_note"),
        },
        { key: "resistor", label: p("resistor"), value: shown.resistor_w, digits: 1, unit: "W" },
      ]}
    />
  );
}

function DimmerPlay({
  dimmer,
  onDimmer,
  preview = false,
  paused = false,
}: { dimmer: Dimmer; onDimmer?: (next: Dimmer) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const blocked_deg = preview ? previewBlocked(clock) : dimmer.blocked_deg;
  const now = useMemo(() => ({ ...dimmer, blocked_deg }), [dimmer, blocked_deg]);
  const shown = useMemo(() => figures(now), [now]);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its dial, its edge and its lamp.
  useCheckSetting("dimmer", (setting) => {
    if (preview || !onDimmer) return false;
    onDimmer(dimmerFrom(dimmer, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.dimmer.play.${key}`, o);
  const phase = ((preview ? START_PHASE.preview : START_PHASE.page) + PACE * clock) % 360;
  const scene = <SceneView dimmer={now} shown={shown} phase={phase} />;
  if (preview || !onDimmer) return scene;

  const lamps = (Object.keys(LAMPS) as Lamps[]).find((key) => LAMPS[key] === dimmer.lag_ms);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} grid grid-cols-1 gap-3 sm:grid-cols-2`}>
          <ToggleGroup
            label={p("edge")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={dimmer.edge}
            onChange={(v: string) => onDimmer({ ...dimmer, edge: v as Edge })}
            options={EDGES.map((key) => ({ value: key, label: p(`edge_${key}`) }))}
          />
          <ToggleGroup
            label={p("lamps")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={lamps ?? ""}
            onChange={(v: string) => onDimmer({ ...dimmer, lag_ms: LAMPS[v as Lamps] })}
            options={(Object.keys(LAMPS) as Lamps[]).map((key) => ({ value: key, label: p(`lamps_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { peak: formatNumber(MAINS_V * Math.SQRT2, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DialChart dimmer={dimmer} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dimmer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DimmerSliders dimmer={dimmer} onDimmer={onDimmer} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, dimmer, shown, locale)}
          </p>
          <DimmerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
