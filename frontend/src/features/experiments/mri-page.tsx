import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MriRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mri";
import { ExhibitFrame } from "./exhibit-frame";
import { MriComputed, MriModel, MriTrick } from "./mri-sections";
import { PictureView, SceneView } from "./mri-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_TAU_MS,
  LEAST_TR_MS,
  MOST_TAU_MS,
  MOST_TR_MS,
  MOST_UNEVEN_PPM,
  signal,
  TISSUES,
  WINDOW_MS,
  type MriFigures,
  type Scan,
  type Tissue,
} from "./simulate/mri";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.mri.play.status",
  widest: {
    fan: { ms: "00", signal: "0.0" },
    gather: { signal: "0.0" },
  },
};

/** Milliseconds of the model in a second of the page. */
const PACE = 20;
/** The preview: where it starts, the fan on its way back together, and where it begins anew, ms. */
const PREVIEW = { from: 84, until: 130 } as const;
/** Two pictures of the same row: read early and repeated soon, or read late and repeated late. */
const PICTURES = {
  early: { tau_ms: 8, tr_ms: 500 },
  late: { tau_ms: 50, tr_ms: 4000 },
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: MriRequest): Scan {
  const { tissue, uneven_ppm, tau_ms, flip_deg, tr_ms } = start;
  return { tissue, uneven_ppm, tau_ms, flip_deg, tr_ms };
}

/** The scan a check case asks for, over the reader's. */
function scanFrom(current: Scan, setting: CheckSetting): Scan {
  const n = (key: "uneven_ppm" | "tau_ms" | "flip_deg" | "tr_ms") => settingNumber(setting, key, current[key]);
  return {
    tissue: (setting.tissue as Tissue | undefined) ?? current.tissue,
    uneven_ppm: n("uneven_ppm"),
    tau_ms: n("tau_ms"),
    flip_deg: n("flip_deg"),
    tr_ms: n("tr_ms"),
  };
}

/**
 * The echo out of the water (`experiments.mri`): a crowd of arrows tipped by a first pulse, fanned
 * out by an uneven field, called back by a second one, and the row through a head that a
 * scanner reads from the echo, from the browser port (`simulate/mri.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MriPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mri as MriRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="mri"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mri.at.water")}</p>
          <p>{t("experiments.mri.at.echo")}</p>
          <p>{t("experiments.mri.at.you")}</p>
        </>
      }
      whatHappens={<MriModel />}
      computed={<MriComputed />}
      sweetSpot={<MriTrick scan={start ? startOf(start) : null} />}
    >
      {start ? <MriPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The arrows gathering to the echo, again and again, for the overview. */
export function MriPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mri as MriRequest | undefined;
  return start ? <MriPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** A share in per cent: whole ones from ten up, a digit more below. */
function usePercent() {
  const locale = useLocale();
  return (share: number) => formatNumber(100 * share, share < 0.0995 ? 1 : 0, locale);
}

/** What the reader is told: where the arrows are on their way, and how strong the signal is. */
function useStatus(scan: Scan, shown: MriFigures, tMs: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = usePercent();
  const s = (key: string) =>
    t(`experiments.mri.play.status.${key}`, {
      ms: formatNumber(Math.round(tMs), 0, locale),
      echo_ms: formatNumber(shown.echo_ms, 0, locale),
      signal: percent(signal(scan, tMs)),
      there: percent(signal(scan, shown.echo_ms)),
      echo: percent(shown.echo),
      alone: percent(shown.alone),
    });
  if (tMs === 0) return s("start");
  if (scan.uneven_ppm === 0) return s("even");
  if (tMs < scan.tau_ms) return s("fan");
  if (scan.flip_deg === 0) return s("none");
  if (tMs < shown.echo_ms) return s("gather");
  // A weaker second pulse leaves arrows that are no part of the echo and are heard with it.
  return s(scan.flip_deg < 180 ? "done_part" : "done");
}

/** Which tissue is brightest in the picture, in words; two that differ by a hundredth are alike. */
function usePictureLine(scan: Scan, shown: MriFigures): string {
  const { t } = useTranslation();
  if (scan.flip_deg === 0) return t("experiments.mri.play.brightest.none");
  const [first, second] = [...TISSUES].sort((a, b) => shown[b] - shown[a]);
  if (shown[second] > 0.99 * shown[first]) return t("experiments.mri.play.brightest.alike");
  return t(`experiments.mri.play.brightest.${first}`);
}

/** Whose arrows are watched, and two pictures at a press, above the views. */
function MriChoices({ scan, onScan }: { scan: Scan; onScan: (next: Scan) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mri.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("tissue")}
        labelPlacement="above"
        size="sm"
        value={scan.tissue}
        onChange={(tissue: Tissue) => onScan({ ...scan, tissue })}
        options={TISSUES.map((value) => ({ value, label: t(`experiments.mri.tissues.${value}`) }))}
      />
      {(["early", "late"] as const).map((key) => (
        <Button
          key={key}
          variant="secondary"
          size="sm"
          onClick={() => onScan({ ...scan, flip_deg: 180, ...PICTURES[key] })}
        >
          {p(key)}
        </Button>
      ))}
    </div>
  );
}

/** The sliders: the moment, the second pulse, the field, the repetition. */
function MriSliders({
  scan,
  onScan,
  tMs,
  onTime,
}: {
  scan: Scan;
  onScan: (next: Scan) => void;
  tMs: number;
  onTime: (ms: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mri.play.${key}`);
  return (
    <>
      <SliderField
        label={p("time")}
        unit="ms"
        value={tMs}
        min={0}
        max={WINDOW_MS}
        step={1}
        digits={0}
        marks={[scan.tau_ms, 2 * scan.tau_ms]}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, 0, WINDOW_MS))}
      />
      <SliderField
        label={p("tau")}
        unit="ms"
        value={scan.tau_ms}
        min={LEAST_TAU_MS}
        max={MOST_TAU_MS}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("tau_hint")}
        onChange={(v) => onScan({ ...scan, tau_ms: clamp(v, LEAST_TAU_MS, MOST_TAU_MS) })}
      />
      <SliderField
        label={p("flip")}
        unit="°"
        value={scan.flip_deg}
        min={0}
        max={180}
        step={5}
        digits={0}
        marks={[90]}
        hint={p("flip_hint")}
        onChange={(v) => onScan({ ...scan, flip_deg: clamp(v, 0, 180) })}
      />
      <SliderField
        label={p("uneven")}
        unit="ppm"
        value={scan.uneven_ppm}
        min={0}
        max={MOST_UNEVEN_PPM}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("uneven_hint")}
        onChange={(v) => onScan({ ...scan, uneven_ppm: clamp(v, 0, MOST_UNEVEN_PPM) })}
      />
      <SliderField
        label={p("repeat")}
        unit="ms"
        value={scan.tr_ms}
        min={LEAST_TR_MS}
        max={MOST_TR_MS}
        step={100}
        digits={0}
        marks={[500, 4000]}
        hint={p("repeat_hint")}
        onChange={(v) => onScan({ ...scan, tr_ms: clamp(v, LEAST_TR_MS, MOST_TR_MS) })}
      />
    </>
  );
}

/** The figures under the sliders: the echo, then the three tissues in the picture. */
function MriFigureTiles({ shown }: { shown: MriFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mri.play.${key}`);
  const percent = (key: string, share: number) => ({
    key,
    label: p(`tiles.${key}`),
    value: 100 * share,
    digits: 1,
    unit: "%",
  });
  return (
    <Figures
      tiles={[
        percent("echo", shown.echo),
        percent("alone", shown.alone),
        {
          key: "fanned",
          label: p("tiles.fanned"),
          value: shown.fanned_ms,
          digits: 1,
          unit: "ms",
          note: shown.fanned_ms === null ? p("never") : undefined,
        },
        ...TISSUES.map((tissue) => percent(tissue, shown[tissue])),
      ]}
    />
  );
}

function MriPlay({ start, preview = false, paused = false }: { start: MriRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [scan, setScan] = useState<Scan>(() => startOf(start));
  const [tMs, setTime] = useState<number>(preview ? PREVIEW.from : 0);
  const shown = useMemo(() => figures(scan), [scan]);
  const status = useStatus(scan, shown, tMs);
  const line = usePictureLine(scan, shown);
  const over = tMs >= WINDOW_MS;

  useFrameLoop(running && !over, (dt) => {
    const next = tMs + dt * PACE;
    setTime(preview && next > PREVIEW.until ? 0 : Math.min(WINDOW_MS, next));
  });

  // A check case's "Set it up": its scan, held at the case's moment.
  useCheckSetting("mri", (setting) => {
    if (preview) return false;
    setRunning(false);
    setScan(scanFrom(scan, setting));
    setTime(settingNumber(setting, "t_ms", tMs));
    return true;
  });

  const scene = <SceneView scan={scan} shown={shown} tMs={tMs} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.mri.play.${key}`);
  /** The second pulse now: from this moment on the arrows run back together. */
  const call = () => {
    // A second pulse that turns nothing would call no echo: then the full turn.
    setScan({ ...scan, tau_ms: Math.round(tMs), flip_deg: scan.flip_deg || 180 });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setTime(0);
              setRunning(on);
            }}
            started={tMs > 0 && !over}
          />
          <RestartButton onClick={() => setTime(0)} onRunningChange={setRunning} />
          <Button size="sm" disabled={tMs < LEAST_TAU_MS || Math.round(tMs) >= scan.tau_ms} onClick={call}>
            {p("call")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MriChoices scan={scan} onScan={setScan} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-2xl space-y-1">
            <PictureView scan={scan} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mri.picture.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MriSliders
            scan={scan}
            onScan={setScan}
            tMs={tMs}
            onTime={(ms) => {
              setRunning(false);
              setTime(ms);
            }}
          />
          <StatusLine room={ROOM}>{status}</StatusLine>
          <p className="text-sm text-muted">{line}</p>
          <MriFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
