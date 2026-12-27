import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TapbeadsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tapbeads";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DIAMETER_M,
  HEIGHT_M,
  RIPPLE_M,
  SPEED_M_S,
  WAVE_RADII,
  figures,
  type Mode,
  type Stream,
  type StreamFigures,
} from "./simulate/tapbeads";
import { SIDE } from "./stage";
import { TapbeadsComputed, TapbeadsModel, TapbeadsTrick } from "./tapbeads-sections";
import { GrowthView, StreamView } from "./tapbeads-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The stream is shown so many times slower than it falls. */
const SLOWER = 50;
/** Half of what the magnifier holds, m: how near it goes to the tap and the basin by itself. */
const HALF_GLASS_M = 0.015;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The stream a check case asks for, over the reader's. */
function streamFrom(now: Stream, setting: CheckSetting): Stream {
  const n = (key: keyof Stream, ends: readonly [number, number]) =>
    clamp(settingNumber(setting, key, now[key] as number), ends);
  return {
    diameter_m: n("diameter_m", DIAMETER_M),
    speed_m_s: n("speed_m_s", SPEED_M_S),
    height_m: n("height_m", HEIGHT_M),
    mode: setting.mode === "push" ? "push" : "still",
    wave_radii: n("wave_radii", WAVE_RADII),
    ripple_m: n("ripple_m", RIPPLE_M),
  };
}

/**
 * The jet breaks into drops (`experiments.tapbeads`): a thin stream from a tap, left alone or pushed, and where its necks close, from
 * the browser port (`simulate/tapbeads.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TapbeadsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tapbeads as TapbeadsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="tapbeads"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tapbeads.at.tap")}</p>
          <p>{t("experiments.tapbeads.at.page")}</p>
        </>
      }
      whatHappens={<TapbeadsModel />}
      computed={<TapbeadsComputed />}
      sweetSpot={<TapbeadsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TapbeadsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's stream falling, fifty times slowed, for the overview. */
export function TapbeadsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tapbeads as TapbeadsRequest | undefined;
  return start ? <TapbeadsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether there is a stream at all, whether it gets to the basin whole, and whose ripple broke it. */
function useStatus(stream: Stream, shown: StreamFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tapbeads.play.status.${key}`, values);
  const cm = n(shown.break_m * 100, 1);
  if (shown.kind === "drips") return s("drips");
  if (shown.kind === "whole") return s("whole", { height: n(stream.height_m * 100, 0), cm });
  const drops = { cm, drops: n(shown.drops_per_s, 0), mm: n(shown.drop_m * 1000, 1) };
  if (shown.kind === "pushed") return s("pushed", drops);
  return s(stream.mode === "push" ? "overtaken" : "own", drops);
}

function StreamTiles({ shown }: { shown: StreamFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tapbeads.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "break", label: p("break"), value: shown.break_m * 100, digits: 1, unit: "cm" },
        { key: "after", label: p("after"), value: shown.break_s * 1000, digits: 0, unit: "ms" },
        { key: "width", label: p("width"), value: shown.width_m * 1000, digits: 1, unit: "mm" },
        { key: "drop", label: p("drop"), value: shown.drop_m * 1000, digits: 1, unit: "mm" },
        { key: "rate", label: p("rate"), value: shown.drops_per_s, digits: 0 },
        { key: "wave", label: p("wave_tile"), value: shown.wave, digits: 1, note: p("wave_note") },
        { key: "saved", label: p("saved"), value: shown.saved * 100, digits: 0, unit: "%" },
        { key: "flow", label: p("flow"), value: shown.flow_ml_s, digits: 1, unit: "mL/s" },
      ]}
    />
  );
}

/** The tap's sliders, the push's only while there is one. */
function StreamSliders({ stream, onChange }: { stream: Stream; onChange: (next: Partial<Stream>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tapbeads.play.${key}`);
  return (
    <>
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={stream.diameter_m * 1000}
        min={DIAMETER_M[0] * 1000}
        max={DIAMETER_M[1] * 1000}
        step={0.1}
        digits={1}
        onChange={(mm) => onChange({ diameter_m: clamp(mm / 1000, DIAMETER_M) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={stream.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.05}
        digits={2}
        hint={p("speed_hint")}
        onChange={(next) => onChange({ speed_m_s: clamp(next, SPEED_M_S) })}
      />
      <SliderField
        label={p("height")}
        unit="cm"
        value={stream.height_m * 100}
        min={HEIGHT_M[0] * 100}
        max={HEIGHT_M[1] * 100}
        step={1}
        digits={0}
        onChange={(cm) => onChange({ height_m: clamp(cm / 100, HEIGHT_M) })}
      />
      {stream.mode === "push" && (
        <>
          <SliderField
            label={p("wave")}
            unit=""
            value={stream.wave_radii}
            min={WAVE_RADII[0]}
            max={WAVE_RADII[1]}
            step={0.1}
            digits={1}
            hint={p("wave_hint")}
            onChange={(next) => onChange({ wave_radii: clamp(next, WAVE_RADII) })}
          />
          <SliderField
            label={p("ripple")}
            unit="µm"
            value={stream.ripple_m * 1e6}
            min={RIPPLE_M[0] * 1e6}
            max={RIPPLE_M[1] * 1e6}
            step={0.001}
            digits={3}
            log
            hint={p("ripple_hint")}
            onChange={(um) => onChange({ ripple_m: clamp(um / 1e6, RIPPLE_M) })}
          />
        </>
      )}
    </>
  );
}

function TapbeadsPlay({ start, preview = false, paused = false }: { start: Stream } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [stream, setStream] = useState<Stream>(start);
  /** Where the reader holds the magnifier, m under the tap; null: where the stream breaks. */
  const [held, setHeld] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(stream), [stream]);
  const status = useStatus(stream, shown);
  const look = Math.min(held ?? Math.min(shown.break_m, stream.height_m - HALF_GLASS_M), stream.height_m);

  useFrameLoop(running, (dt) => setClock((seconds) => seconds + dt / SLOWER));

  // A check case's "Set it up": its stream, the magnifier back where it breaks.
  useCheckSetting("tapbeads", (setting) => {
    if (preview) return false;
    setStream(streamFrom(stream, setting));
    setHeld(null);
    return true;
  });

  const view = <StreamView stream={stream} shown={shown} look={look} clock={clock} />;
  if (preview) return view;

  const p = (key: string) => t(`experiments.tapbeads.play.${key}`);
  const change = (next: Partial<Stream>) => setStream((was) => ({ ...was, ...next }));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" disabled={held === null} onClick={() => setHeld(null)}>
            {p("to_break")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            value={stream.mode}
            onChange={(mode: Mode) => change({ mode })}
            options={[
              { value: "still", label: p("mode_still") },
              { value: "push", label: p("mode_push") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <GrowthView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tapbeads.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StreamSliders stream={stream} onChange={change} />
          <SliderField
            label={p("look")}
            unit="cm"
            value={look * 100}
            min={0}
            max={stream.height_m * 100}
            step={0.1}
            digits={1}
            onChange={(cm) => setHeld(clamp(cm / 100, [0, stream.height_m]))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <StreamTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
