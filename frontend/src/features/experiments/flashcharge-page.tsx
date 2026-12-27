import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlashchargeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flashcharge";
import { ExhibitFrame } from "./exhibit-frame";
import { FlashchargeComputed, FlashchargeModel, FlashchargeTrick } from "./flashcharge-sections";
import { CameraView, ChargeChart } from "./flashcharge-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAPACITANCES_UF,
  POWERS_W,
  TUBES_OHM,
  VOLTS,
  WAITS_S,
  figures,
  type Flash,
  type FlashFigures,
} from "./simulate/flashcharge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How a flash is drawn, in seconds: it brightens gently, stays and fades. No second one is let off meanwhile, so the
 *  picture never flashes faster than once in these seconds. */
const GLOW = { rise_s: 0.2, stay_s: 0.6, end_s: 1.6 } as const;
/** Under this many seconds from the end the capacitor counts as full: a rounding, no wait. */
const NO_WAIT_S = 1e-9;
/** Apertures short of a full flash from which the page says that it came too early. */
const NOTABLE_STOPS = -0.05;
/** The preview starts so many seconds before its first flash. */
const PREVIEW_LEAD_S = 1.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** From empty to full, within what a wait may be. */
const waitFor = (flash: Flash) => clamp(figures({ ...flash, waited_s: 0 }).full_s, WAITS_S);

/** How bright a flash is drawn `age` seconds after it was let off, 0 to 1. */
function glowAt(age: number): number {
  if (age < GLOW.rise_s) return age / GLOW.rise_s;
  if (age < GLOW.stay_s) return 1;
  return Math.max(0, (GLOW.end_s - age) / (GLOW.end_s - GLOW.stay_s));
}

/** The flash a check case asks for, over the reader's; the wait no longer than it takes. */
function flashFrom(current: Flash, setting: CheckSetting): Flash {
  const n = (key: keyof Flash) => settingNumber(setting, key, current[key]);
  return {
    capacitance_uf: n("capacitance_uf"),
    volts: n("volts"),
    power_w: n("power_w"),
    tube_ohm: n("tube_ohm"),
    waited_s: n("waited_s"),
  };
}

/**
 * Saving up for a flash (`experiments.flashcharge`): a camera's capacitor fills for seconds and empties in a fraction of
 * a millisecond, from the browser port (`simulate/flashcharge.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function FlashchargePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flashcharge as FlashchargeRequest | undefined) ?? null;
  const [chosen, setFlash] = useState<Flash | null>(null);
  const flash = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="flashcharge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flashcharge.at.camera")}</p>
          <p>{t("experiments.flashcharge.at.page")}</p>
        </>
      }
      whatHappens={<FlashchargeModel />}
      computed={<FlashchargeComputed />}
      sweetSpot={<FlashchargeTrick />}
    >
      {defaults.isPending || !flash ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlashchargePlay flash={flash} onFlash={setFlash} />
      )}
    </ExhibitFrame>
  );
}

/** The capacitor filling and letting go, again and again, for the overview. */
export function FlashchargePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flashcharge as FlashchargeRequest | undefined;
  return start ? <FlashchargeLoop flash={start} paused={paused} /> : <PreviewPending />;
}

/** The preview: it opens shortly before the flash, and after each one fills anew. */
function FlashchargeLoop({ flash, paused = false }: { flash: Flash } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const full = waitFor(flash);
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const waited_s = (full - PREVIEW_LEAD_S + clock) % full;
  const glow = clock < PREVIEW_LEAD_S ? 0 : glowAt(waited_s);
  return <CameraView flash={flash} shown={figures({ ...flash, waited_s })} glow={glow} />;
}

/** What the reader is told: how full it is, then what the last flash gave. No figure in it changes while it fills. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: FlashFigures,
  last: FlashFigures | null,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.flashcharge.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const now =
    shown.left_s < NO_WAIT_S
      ? s("full", { e: n(shown.full_j, 1) })
      : shown.stored_j === 0
        ? s("empty", { s: n(shown.full_s, 1) })
        : s("part", { s: n(shown.full_s, 1), e: n(shown.full_j, 1) });
  if (!last) return now;
  const flashed = s("last", { e: n(last.stored_j, 1), ms: n(last.tau_ms, 2), kw: n(last.mean_w / 1000, 1) });
  const early =
    last.stops !== null && last.stops < NOTABLE_STOPS ? ` ${s("early", { pct: n(100 * last.share, 0) })}` : "";
  return `${flashed}${early} ${now}`;
}

/** The wait, the capacitor, its voltage, what fills it, and the lit tube. */
function FlashSliders({ flash, onFlash }: { flash: Flash; onFlash: (next: Flash) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashcharge.play.${key}`);
  const full = waitFor(flash);
  /** Another device: one that was full is full again, else it has been charging as long, or till it is full. */
  const change = (next: Flash) => {
    const wait = waitFor(next);
    onFlash({ ...next, waited_s: full - flash.waited_s < NO_WAIT_S ? wait : Math.min(flash.waited_s, wait) });
  };
  return (
    <>
      <SliderField
        label={p("waited")}
        unit="s"
        value={Math.min(flash.waited_s, full)}
        min={0}
        max={full}
        step={0.1}
        digits={1}
        marks={[full / 2]}
        hint={p("waited_hint")}
        // The track's last step falls short of a full time that is no round number: it counts as full.
        onChange={(v) => onFlash({ ...flash, waited_s: v > full - 0.1 ? full : clamp(v, [0, full]) })}
      />
      <SliderField
        label={p("volts")}
        unit="V"
        value={flash.volts}
        min={VOLTS[0]}
        max={VOLTS[1]}
        step={5}
        digits={0}
        marks={[160, 320]}
        hint={p("volts_hint")}
        onChange={(v) => change({ ...flash, volts: clamp(v, VOLTS) })}
      />
      <SliderField
        label={p("capacitance")}
        unit="µF"
        value={flash.capacitance_uf}
        min={CAPACITANCES_UF[0]}
        max={CAPACITANCES_UF[1]}
        step={1}
        digits={0}
        log
        marks={[160, 930]}
        hint={p("capacitance_hint")}
        onChange={(v) => change({ ...flash, capacitance_uf: clamp(v, CAPACITANCES_UF) })}
      />
      <SliderField
        label={p("power")}
        unit="W"
        value={flash.power_w}
        min={POWERS_W[0]}
        max={POWERS_W[1]}
        step={0.1}
        digits={1}
        log
        marks={[1.2]}
        hint={p("power_hint")}
        onChange={(v) => change({ ...flash, power_w: clamp(v, POWERS_W) })}
      />
      <SliderField
        label={p("tube")}
        unit="Ω"
        value={flash.tube_ohm}
        min={TUBES_OHM[0]}
        max={TUBES_OHM[1]}
        step={0.1}
        digits={1}
        marks={[0.5, 1, 1.5]}
        hint={p("tube_hint")}
        onChange={(v) => change({ ...flash, tube_ohm: clamp(v, TUBES_OHM) })}
      />
    </>
  );
}

/** What is in the capacitor, and what a flash let off now would give. */
function FlashTiles({ shown }: { shown: FlashFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.flashcharge.play.${key}`, o);
  const short = shown.stops !== null && shown.stops < NOTABLE_STOPS;
  return (
    <Figures
      tiles={[
        {
          key: "stored",
          label: p("stored"),
          value: shown.stored_j,
          digits: 1,
          unit: "J",
          note: short ? p("stops", { n: formatNumber(-(shown.stops ?? 0), 1, locale) }) : undefined,
        },
        { key: "volts_now", label: p("volts_now"), value: shown.volts_now, digits: 0, unit: "V" },
        { key: "left", label: p("left"), value: shown.left_s, digits: 1, unit: "s" },
        { key: "tau", label: p("tau"), value: shown.tau_ms, digits: 2, unit: "ms" },
        { key: "tenth", label: p("tenth"), value: shown.tenth_ms, digits: 2, unit: "ms" },
        { key: "mean", label: p("mean"), value: shown.mean_w / 1000, digits: 1, unit: "kW" },
        {
          key: "peak",
          label: p("peak"),
          value: shown.peak_w / 1000,
          digits: 1,
          unit: "kW",
          note: p("amps", { a: formatNumber(shown.peak_a, 0, locale) }),
        },
        { key: "squeeze", label: p("squeeze"), value: shown.squeeze, digits: 0, unit: "×" },
        { key: "cells", label: p("cells"), value: shown.cells, digits: 0 },
        { key: "lamp", label: p("lamp"), value: shown.lamp_s, digits: 2, unit: "s" },
      ]}
    />
  );
}

function FlashchargePlay({ flash, onFlash }: { flash: Flash; onFlash: (next: Flash) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  /** How long ago the last flash was let off, while it is still drawn, and what it gave. */
  const [age, setAge] = useState<number | null>(null);
  const [last, setLast] = useState<FlashFigures | null>(null);
  const shown = useMemo(() => figures(flash), [flash]);
  const isFull = shown.left_s < NO_WAIT_S;

  useFrameLoop(age !== null || (running && !isFull), (dt) => {
    if (age !== null) setAge(age + dt >= GLOW.end_s ? null : age + dt);
    if (running && !isFull) onFlash({ ...flash, waited_s: Math.min(waitFor(flash), flash.waited_s + dt) });
  });

  /** All that is in the capacitor through the tube; then it fills again. */
  const fire = () => {
    setLast(shown);
    setAge(0);
    onFlash({ ...flash, waited_s: 0 });
    setRunning(true);
  };
  /** Another device or another wait: the last flash is no longer of this one. */
  const change = (next: Flash) => {
    setLast(null);
    onFlash(next);
  };
  const wait = (next: Flash) => {
    // A wait set by hand stays set; else it would run on under the reader's finger.
    if (next.waited_s !== flash.waited_s) setRunning(false);
    change(next);
  };

  // A check case's "Set it up": its device, after its wait.
  useCheckSetting("flashcharge", (setting) => {
    setRunning(false);
    setAge(null);
    const next = flashFrom(flash, setting);
    change({ ...next, waited_s: Math.min(next.waited_s, waitFor(next)) });
    return true;
  });

  const p = (key: string) => t(`experiments.flashcharge.play.${key}`);
  const glow = age === null || last === null ? 0 : glowAt(age) * Math.sqrt(last.share);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={age !== null || shown.stored_j === 0} onClick={fire}>
            {p("flash")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={isFull}
            onClick={() => onFlash({ ...flash, waited_s: waitFor(flash) })}
          >
            {p("fill")}
          </Button>
          <RunPauseButton running={running && !isFull} onRunningChange={setRunning} disabled={isFull} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CameraView flash={flash} shown={shown} glow={glow} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ChargeChart flash={flash} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flashcharge.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlashSliders flash={flash} onFlash={wait} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, last, locale)}
          </p>
          <FlashTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
