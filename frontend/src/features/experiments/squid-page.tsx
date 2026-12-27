import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SquidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/squid";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AREA_MM2,
  BIAS_UA,
  FIELD_NT,
  figures,
  floorTenth,
  MILLIONTH_NT,
  type Ring,
  type RingFigures,
} from "./simulate/squid";
import { SquidComputed, SquidModel, SquidTrick } from "./squid-sections";
import { RingScene, VoltageChart, WavesView } from "./squid-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.squid.play.status",
  widest: {
    volts: { volts: "00.00", most: "00.0" },
  },
};

/** How fast the field grows and shrinks while it runs, nT a second: on the page, and in the overview. */
const PACE = { page: 0.15, preview: 0.3 } as const;
/** A frame counts for this much at most, s: a tab that slept does not jump. */
const LONGEST_FRAME_S = 0.1;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * Current without a voltage (`experiments.squid`): a superconducting ring with two thin gaps, the field through it that turns the
 * two currents against each other, what the ring carries without a voltage and the voltage above that; from the browser port
 * (`simulate/squid.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SquidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.squid as SquidRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="squid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.squid.at.ring")}</p>
          <p>{t("experiments.squid.at.page")}</p>
          <p>{t("experiments.squid.at.model")}</p>
        </>
      }
      whatHappens={<SquidModel />}
      computed={<SquidComputed />}
      sweetSpot={<SquidTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SquidPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ring as its field grows, for the overview. */
export function SquidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.squid as SquidRequest | undefined;
  return start ? <SquidPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the ring carries the current and there is no voltage, or it cannot and there is one. */
function useStatus(ring: Ring, shown: RingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.squid.play.status.${shown.voltage_uv > 0 ? "volts" : "none"}`, {
    bias: formatNumber(ring.bias_ua, 1, locale),
    most: formatNumber(floorTenth(shown.critical_ua), 1, locale),
    volts: formatNumber(shown.voltage_uv, 2, locale),
  });
}

function RingSliders({
  ring,
  onField,
  onChange,
  onEnterField,
}: {
  ring: Ring;
  onField: (field: number) => void;
  onChange: (next: Partial<Ring>) => void;
  onEnterField: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.squid.play.${key}`);
  return (
    <>
      {/* The field stands still once the reader is in it, or the next frame would undo what is typed. */}
      <div onFocusCapture={onEnterField}>
        <SliderField
          label={p("field")}
          unit="nT"
          value={ring.field_nt}
          min={FIELD_NT[0]}
          max={FIELD_NT[1]}
          step={0.01}
          digits={2}
          hint={p("field_hint")}
          onChange={(v) => onField(clamp(v, FIELD_NT))}
        />
      </div>
      <SliderField
        label={p("bias")}
        unit="µA"
        value={ring.bias_ua}
        min={BIAS_UA[0]}
        max={BIAS_UA[1]}
        step={0.5}
        digits={1}
        marks={[20]}
        hint={p("bias_hint")}
        onChange={(v) => onChange({ bias_ua: Math.round(clamp(v, BIAS_UA) * 10) / 10 })}
      />
      <SliderField
        label={p("area")}
        unit="mm²"
        value={ring.area_mm2}
        min={AREA_MM2[0]}
        max={AREA_MM2[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("area_hint")}
        onChange={(v) => onChange({ area_mm2: clamp(v, AREA_MM2) })}
      />
    </>
  );
}

function RingTiles({ shown }: { shown: RingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.squid.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "voltage", label: p("voltage"), value: shown.voltage_uv, digits: 2, unit: "µV" },
        { key: "step", label: p("step"), value: shown.step_uv, digits: 2, unit: "µV" },
        { key: "critical", label: p("critical"), value: floorTenth(shown.critical_ua), digits: 1, unit: "µA" },
        { key: "frequency", label: p("frequency"), value: shown.frequency_ghz, digits: 1, unit: "GHz" },
        { key: "quanta", label: p("quanta"), value: shown.quanta, digits: 2, unit: "Φ₀" },
        { key: "quantum", label: p("quantum"), value: shown.quantum_nt, digits: 2, unit: "nT" },
      ]}
    />
  );
}

function SquidPlay({ start, preview = false, paused = false }: { start: SquidRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [ring, setRing] = useState<Ring>(start);
  /** Whether the field grows or shrinks while it runs: it turns round at both ends. */
  const [growing, setGrowing] = useState(true);
  const shown = figures(ring);
  const status = useStatus(ring, shown);

  useFrameLoop(running, (dt) => {
    const step = Math.min(LONGEST_FRAME_S, dt) * (preview ? PACE.preview : PACE.page);
    const next = ring.field_nt + (growing ? step : -step);
    if (next >= FIELD_NT[1]) setGrowing(false);
    if (next <= FIELD_NT[0]) setGrowing(true);
    setRing({ ...ring, field_nt: clamp(next, FIELD_NT) });
  });

  // A check case's "Set it up": its ring, at rest.
  useCheckSetting("squid", (setting) => {
    if (preview) return false;
    setRunning(false);
    setRing({
      field_nt: settingNumber(setting, "field_nt", start.field_nt),
      area_mm2: settingNumber(setting, "area_mm2", start.area_mm2),
      bias_ua: settingNumber(setting, "bias_ua", start.bias_ua),
    });
    return true;
  });

  const scene = <RingScene ring={ring} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.squid.${key}`);
  /** The reader's own field: it stands still there. */
  const toField = (field_nt: number) => {
    setRunning(false);
    setRing({ ...ring, field_nt });
  };
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <Button
            variant="secondary"
            size="sm"
            disabled={ring.field_nt >= FIELD_NT[1]}
            onClick={() => toField(clamp(Math.round((ring.field_nt + MILLIONTH_NT) * 1e4) / 1e4, FIELD_NT))}
          >
            {p("play.more")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("scene.caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <WavesView ring={ring} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("waves.caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <VoltageChart ring={ring} label={p("view_voltage")} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <RingSliders
            ring={ring}
            onField={toField}
            onChange={(next) => setRing({ ...ring, ...next })}
            onEnterField={() => setRunning(false)}
          />
          <RingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
