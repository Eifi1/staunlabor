import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CameraRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CameraComputed, CameraModel, CameraTrick } from "./camera-sections";
import { LightView, markOf, PictureView, spotDigits, StopChart, timeOf, type Timing } from "./camera-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/camera";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, STOPS, type Camera, type CameraFigures, type Glass, type Shot } from "./simulate/camera";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader sets: the shot, and which time the picture gets. */
interface Setup {
  shot: Shot;
  timing: Timing;
}

/** The sliders' ends, and how far a typed value may go: the engine's bounds. */
const FOCUS_M = { lowest: 0.7, highest: 30, most: 100 } as const;
const BACK_M = { lowest: 2.5, highest: 30, least: 1, most: 100 } as const;
const FOCAL_MM = { lowest: 20, highest: 135 } as const;
/** What the three buttons set, on the large camera. */
const SET = {
  portrait: { glass: "in", focal_mm: 85, stop: 1, focus_m: 2 },
  all_sharp: { glass: "in", focal_mm: 28, stop: 8, focus_m: 1.7 },
  pinhole: { glass: "out", focal_mm: 50, stop: 15 },
} as const;
/** The preview: the hole closes stop by stop and opens again, this many seconds a stop. */
const PREVIEW = { stops: [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2], each: 0.7 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom({ shot, timing }: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    timing,
    shot: {
      camera: setting.camera === "phone" ? "phone" : setting.camera === "large" ? "large" : shot.camera,
      glass: setting.glass === "out" ? "out" : setting.glass === "in" ? "in" : shot.glass,
      focal_mm: n("focal_mm", shot.focal_mm),
      stop: Math.round(n("stop", shot.stop)),
      focus_m: n("focus_m", shot.focus_m),
      back_m: n("back_m", shot.back_m),
      sharp_mm: n("sharp_mm", shot.sharp_mm),
    },
  };
}

/**
 * The camera (`experiments.camera`): a face, somebody in front, somebody behind and lamps far away,
 * taken through a hole with or without glass in it, from the browser port (`simulate/camera.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CameraPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.camera as CameraRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { shot: start, timing: "right" as const } : null);
  return (
    <ExhibitFrame
      exhibit="camera"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.camera.at.camera")}</p>
          <p>{t("experiments.camera.at.do")}</p>
        </>
      }
      whatHappens={<CameraModel />}
      computed={<CameraComputed />}
      sweetSpot={<CameraTrick shot={start ?? null} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CameraPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The portrait, its hole closing and opening again, for the overview. */
export function CameraPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.camera as CameraRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused }: { start: Shot } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (PREVIEW.stops.length * PREVIEW.each)));
  const stop = PREVIEW.stops[Math.floor(clock / PREVIEW.each)] ?? PREVIEW.stops[0];
  const shot = { ...start, stop };
  return <PictureView shot={shot} shown={figures(shot)} timing="right" />;
}

/** What the reader is told without glass: whether a smaller hole would help. */
function openHoleKey({ number, best_number }: CameraFigures): string {
  const stops = 2 * Math.log2(number / (best_number ?? number));
  return Math.abs(stops) <= 1 ? "open_best" : stops < 0 ? "open_wide" : "open_small";
}

/** What the reader is told: what is sharp, and what becomes of the one behind. */
function useStatus(shown: CameraFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.camera.play.status.${key}`, values);
  const mm = (v: number) => formatNumber(v, spotDigits(v), locale);
  const m = (v: number) => formatNumber(v, v < 10 ? 2 : 0, locale);
  const back = shown.spots[2];
  if (shown.near_m === null) return s(openHoleKey(shown), { mm: mm(back.blur_mm) });
  if (shown.airy_mm > shown.sharp_mm) {
    return s("spread", { mm: mm(shown.airy_mm), sharp: formatNumber(shown.sharp_mm, 3, locale) });
  }
  const range =
    shown.far_m === null
      ? s("from", { near: m(shown.near_m) })
      : s("between", { near: m(shown.near_m), far: m(shown.far_m) });
  // The range is by rays alone; where the spreading alone takes the spot over the limit, the status says so.
  if (back.blur_mm <= shown.sharp_mm) return `${range} ${s("back_sharp")}`;
  if (back.ray_mm <= shown.sharp_mm) return `${range} ${s("back_spread", { mm: mm(back.blur_mm) })}`;
  const times = back.blur_mm / shown.sharp_mm;
  return `${range} ${s("back_blurred", { mm: mm(back.blur_mm), times: formatNumber(times, times < 10 ? 1 : 0, locale) })}`;
}

/** The camera, the glass, the time. */
function CameraChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.camera.play.${key}`);
  const { shot } = setup;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("glass")}
        labelPlacement="above"
        size="sm"
        value={shot.glass}
        onChange={(glass: Glass) => onSetup({ ...setup, shot: { ...shot, glass } })}
        options={[
          { value: "in", label: p("glass_in") },
          { value: "out", label: p("glass_out") },
        ]}
      />
      <ToggleGroup
        label={p("camera")}
        labelPlacement="above"
        size="sm"
        value={shot.camera}
        onChange={(camera: Camera) => onSetup({ ...setup, shot: { ...shot, camera } })}
        options={[
          { value: "large", label: p("large") },
          { value: "phone", label: p("phone") },
        ]}
      />
      <ToggleGroup
        label={p("timing")}
        labelPlacement="above"
        size="sm"
        value={setup.timing}
        onChange={(timing: Timing) => onSetup({ ...setup, timing })}
        options={[
          { value: "right", label: p("timing_right") },
          { value: "same", label: p("timing_same") },
        ]}
      />
    </div>
  );
}

/** The hole, the focus, the one behind and the focal length. */
function CameraSliders({ shot, onShot }: { shot: Shot; onShot: (change: Partial<Shot>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.camera.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("stop")}
        unit=""
        value={shot.stop}
        min={STOPS[0]}
        max={STOPS[1]}
        step={1}
        digits={0}
        hint={p("stop_hint", { mark: markOf(shot.stop, locale) })}
        onChange={(v) => onShot({ stop: Math.round(clamp(v, STOPS[0], STOPS[1])) })}
      />
      <SliderField
        label={p("focus")}
        unit="m"
        value={shot.focus_m}
        min={FOCUS_M.lowest}
        max={FOCUS_M.highest}
        step={0.1}
        digits={2}
        log
        disabled={shot.glass === "out"}
        hint={p("focus_hint")}
        onChange={(v) => onShot({ focus_m: clamp(v, FOCUS_M.lowest, FOCUS_M.most) })}
      />
      <SliderField
        label={p("back")}
        unit="m"
        value={shot.back_m}
        min={BACK_M.lowest}
        max={BACK_M.highest}
        step={0.1}
        digits={1}
        log
        onChange={(v) => onShot({ back_m: clamp(v, BACK_M.least, BACK_M.most) })}
      />
      <SliderField
        label={p("focal")}
        unit="mm"
        value={shot.focal_mm}
        min={FOCAL_MM.lowest}
        max={FOCAL_MM.highest}
        step={1}
        digits={0}
        marks={[28, 50, 85]}
        hint={p(shot.camera === "phone" ? "focal_phone_hint" : "focal_hint")}
        onChange={(v) => onShot({ focal_mm: clamp(v, FOCAL_MM.lowest, FOCAL_MM.highest) })}
      />
    </>
  );
}

function CameraTiles({ shot, shown }: { shot: Shot; shown: CameraFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.camera.play.${key}`, o);
  const back = shown.spots[2].blur_mm;
  const phone = shot.camera === "phone";
  return (
    <Figures
      tiles={[
        {
          key: "hole",
          label: p("hole_tile"),
          value: shown.hole_mm,
          digits: shown.hole_mm < 1 ? 2 : 1,
          unit: "mm",
          note: markOf(shot.stop, locale),
        },
        {
          key: "spot",
          label: p("spot_tile"),
          value: back,
          digits: spotDigits(back),
          unit: "mm",
          note: p("spot_note", { mm: formatNumber(shown.sharp_mm, 3, locale) }),
        },
        {
          key: "best",
          label: p("best_tile"),
          value: shown.best_number,
          digits: shown.best_number !== null && shown.best_number < 10 ? 1 : 0,
          note:
            shown.best_mm === null
              ? p("best_none")
              : p("best_note", { mm: formatNumber(shown.best_mm, spotDigits(shown.best_mm), locale) }),
        },
        {
          key: "time",
          label: p("time_tile"),
          value: shown.time_s,
          digits: shown.time_s < 1 ? 3 : 0,
          unit: "s",
          note: p("time_note", { time: timeOf(shot.stop, shown.time_s, locale) }),
        },
        ...(phone && shot.glass === "in"
          ? [
              {
                key: "equal",
                label: p("equal_tile"),
                value: shown.equal_number,
                digits: shown.equal_number < 10 ? 1 : 0,
                note: p("equal_note"),
              },
            ]
          : []),
      ]}
    />
  );
}

function CameraPlay({ setup, start, onSetup }: { setup: Setup; start: Shot; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { shot, timing } = setup;
  const shown = useMemo(() => figures(shot), [shot]);
  const status = useStatus(shown);

  // A check case's "Set it up": its camera, its hole, its distances and what counts as sharp.
  useCheckSetting("camera", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const change = (part: Partial<Shot>) => onSetup({ ...setup, shot: { ...shot, ...part } });
  const p = (key: string) => t(`experiments.camera.play.${key}`);
  const preset = (key: keyof typeof SET) => (
    <Button
      key={key}
      variant="secondary"
      size="sm"
      onClick={() => onSetup({ ...setup, shot: { ...start, ...SET[key] } })}
    >
      {p(key)}
    </Button>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {preset("portrait")}
          {preset("all_sharp")}
          {preset("pinhole")}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <CameraChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PictureView shot={shot} shown={shown} timing={timing} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <LightView shot={shot} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.camera.light.${shot.glass === "in" ? "caption" : "caption_open"}`)}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <StopChart shot={shot} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.camera.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CameraSliders shot={shot} onShot={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CameraTiles shot={shot} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
