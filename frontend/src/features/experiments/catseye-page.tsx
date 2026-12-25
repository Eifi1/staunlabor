import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CatseyeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CatseyeComputed, CatseyeModel, CatseyeTrick } from "./catseye-sections";
import { ApertureView, CornerView, lengthText, SpotsView } from "./catseye-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/catseye";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { beams, EYE_M, figures, type CatseyeFigures, type Corner, type KindName } from "./simulate/catseye";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the tilt and turn in degrees, the angle error in arc minutes, the distance and the eye in m. */
const TILT = { lowest: 0, highest: 80 } as const;
const TURN = { lowest: 0, highest: 360 } as const;
const ERROR = { lowest: 0, highest: 30 } as const;
const DISTANCE = { lowest: 5, highest: 300 } as const;
const EYE = { lowest: 0, highest: 2.5 } as const;
/** How fast the lamp walks round the axis, ° a second; the preview's own pace. */
const WALK_DEG_S = 40;
/** Within this share of the eye's height the six beams count as reaching it. */
const NEAR = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const KINDS: KindName[] = ["mirrors", "prism", "moon"];

function startOf(start: CatseyeRequest): Corner {
  const { kind, tilt_deg, turn_deg, error_arcmin, distance_m, eye_m } = start;
  return { kind, tilt_deg, turn_deg, error_arcmin, distance_m, eye_m };
}

/** The corner a check case asks for, over the reader's. */
function cornerFrom(current: Corner, setting: CheckSetting): Corner {
  const n = (key: keyof Corner, fallback: number) => settingNumber(setting, key, fallback);
  const kind = KINDS.find((k) => k === setting.kind) ?? current.kind;
  return {
    kind,
    tilt_deg: n("tilt_deg", current.tilt_deg),
    turn_deg: n("turn_deg", current.turn_deg),
    error_arcmin: n("error_arcmin", current.error_arcmin),
    distance_m: n("distance_m", current.distance_m),
    eye_m: n("eye_m", current.eye_m),
  };
}

/**
 * The corner reflector (`experiments.catseye`): three mirrors at right angles,
 * a lamp the reader turns, and where its light comes back, from the browser
 * port (`simulate/catseye.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function CatseyePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.catseye as CatseyeRequest | undefined) ?? null;
  const [chosen, setCorner] = useState<Corner | null>(null);
  const corner = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="catseye"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.catseye.at.mirrors")}</p>
          <p>{t("experiments.catseye.at.lamp")}</p>
          <p>{t("experiments.catseye.at.bicycle")}</p>
        </>
      }
      whatHappens={<CatseyeModel />}
      computed={<CatseyeComputed />}
      sweetSpot={<CatseyeTrick corner={corner} />}
    >
      {defaults.isPending || !corner ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CatseyePlay corner={corner} onCorner={setCorner} />
      )}
    </ExhibitFrame>
  );
}

/** The lamp walking round the corner's axis, its light always coming back, for the overview. */
export function CatseyePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.catseye as CatseyeRequest | undefined;
  return start ? <CatseyePlay corner={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how much comes back, and where. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  corner: Corner,
  shown: CatseyeFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.catseye.play.status.${key}`, values);
  const share = n(100 * shown.efficiency, 1);
  if (shown.efficiency === 0) return s("dark");
  if (!shown.tir) return s("leak", { limit: n(shown.tir_limit_deg ?? 0, 1) });
  if (corner.kind === "moon") {
    return s("moon", { share, airy: lengthText(shown.airy_m, locale), t: n(shown.round_trip_s, 2) });
  }
  const eye = lengthText(corner.eye_m, locale);
  if (shown.ring_m === 0) return s("exact", { share, airy: lengthText(shown.airy_m, locale), eye });
  const ratio = shown.deviation_deg / Math.max(shown.observation_deg, 1e-12);
  const reach = Math.abs(ratio - 1) <= NEAR ? "reach" : ratio < 1 ? "short" : "over";
  return s(reach, { share, ring: lengthText(shown.ring_m, locale), eye, d: n(corner.distance_m, 0) });
}

/** Which corner, above the views. */
function CatseyeChoices({ corner, onCorner }: { corner: Corner; onCorner: (next: Corner) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.catseye.play.kind")}
      labelPlacement="above"
      size="sm"
      value={corner.kind}
      onChange={(v: KindName) => onCorner({ ...corner, kind: v })}
      options={KINDS.map((k) => ({ value: k, label: t(`experiments.catseye.play.kind_${k}`) }))}
    />
  );
}

/** The diffraction spot's width in the unit that suits the corner: mm, cm or km. */
function airyShown(kind: KindName, m: number) {
  if (kind === "moon") return { value: m / 1000, digits: 1, unit: "km" };
  return kind === "prism" ? { value: m * 100, digits: 1, unit: "cm" } : { value: m * 1000, digits: 2, unit: "mm" };
}

/** The figures under the sliders: what comes back, the glass's limit, the beams, the eye, the light's time. */
function CatseyeFiguresTiles({ corner, shown }: { corner: Corner; shown: CatseyeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.catseye.play.${key}`);
  const glass = corner.kind !== "mirrors";
  const moon = corner.kind === "moon";
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share_tile"), value: 100 * shown.efficiency, digits: 1, unit: "%" },
        ...(glass
          ? [
              { key: "inside", label: p("inside_tile"), value: shown.inside_deg, digits: 1, unit: "°" },
              {
                key: "tir",
                label: p("tir_tile"),
                value: shown.tir_limit_deg,
                digits: 1,
                unit: "°",
                note: shown.tir_limit_deg === null ? p("never") : undefined,
              },
            ]
          : []),
        { key: "gamma", label: p("gamma_tile"), value: 60 * shown.deviation_deg, digits: 1, unit: "′" },
        ...(moon
          ? []
          : [
              { key: "eye", label: p("eye_tile"), value: shown.observation_deg, digits: 2, unit: "°" },
              {
                key: "needed",
                label: p("needed_tile"),
                value: shown.needed_arcmin,
                digits: 1,
                unit: "′",
                note: shown.needed_arcmin === null ? p("out_of_reach") : undefined,
              },
            ]),
        { key: "airy", label: p("airy_tile"), ...airyShown(corner.kind, shown.airy_m) },
        moon
          ? { key: "trip", label: p("trip_tile"), value: shown.round_trip_s, digits: 2, unit: "s" }
          : { key: "trip", label: p("trip_tile"), value: shown.round_trip_s * 1e6, digits: 2, unit: "µs" },
      ]}
    />
  );
}

/** The sliders: the lamp's tilt and turn, the angle error, and on the road the distance and the eye. */
function CatseyeControls({
  corner,
  onCorner,
  shown,
}: {
  corner: Corner;
  onCorner: (next: Corner) => void;
  shown: CatseyeFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.catseye.play.${key}`);
  const set = (next: Partial<Corner>) => onCorner({ ...corner, ...next });
  const limit = shown.tir_limit_deg;
  return (
    <>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={corner.tilt_deg}
        min={TILT.lowest}
        max={TILT.highest}
        step={0.5}
        digits={1}
        marks={limit === null ? [20] : [20, Math.round(limit * 10) / 10]}
        hint={p("tilt_hint")}
        onChange={(v) => set({ tilt_deg: clamp(v, TILT.lowest, TILT.highest) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={((corner.turn_deg % 360) + 360) % 360}
        min={TURN.lowest}
        max={TURN.highest}
        step={1}
        digits={0}
        marks={[0, 60, 180]}
        hint={p("turn_hint")}
        onChange={(v) => set({ turn_deg: clamp(v, TURN.lowest, TURN.highest) })}
      />
      <SliderField
        label={p("error")}
        unit="′"
        value={corner.error_arcmin}
        min={ERROR.lowest}
        max={ERROR.highest}
        step={0.1}
        digits={1}
        marks={[0, 12]}
        hint={p("error_hint")}
        onChange={(v) => set({ error_arcmin: clamp(v, ERROR.lowest, ERROR.highest) })}
      />
      {corner.kind !== "moon" && (
        <>
          <SliderField
            label={p("distance")}
            unit="m"
            value={corner.distance_m}
            min={DISTANCE.lowest}
            max={DISTANCE.highest}
            step={1}
            digits={0}
            marks={[50]}
            hint={p("distance_hint")}
            onChange={(v) => set({ distance_m: clamp(v, DISTANCE.lowest, DISTANCE.highest) })}
          />
          <SliderField
            label={p("eye")}
            unit="m"
            value={corner.eye_m}
            min={EYE.lowest}
            max={EYE.highest}
            step={0.05}
            digits={2}
            marks={[Math.round(EYE_M * 100) / 100]}
            hint={p("eye_hint")}
            onChange={(v) => set({ eye_m: clamp(v, EYE.lowest, EYE.highest) })}
          />
        </>
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, corner, shown, locale)}
      </p>
      <CatseyeFiguresTiles corner={corner} shown={shown} />
    </>
  );
}

function CatseyePlay({
  corner,
  onCorner,
  preview = false,
  paused = false,
}: { corner: Corner; onCorner?: (next: Corner) => void } & PreviewMode) {
  const { t } = useTranslation();
  // The lamp stands still until the reader lets it walk: the page's start is the corner as set.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [walked, setWalked] = useState(0);
  const shown = figures(corner);

  useFrameLoop(running, (dt) => {
    if (preview || !onCorner) {
      setWalked((w) => (w + dt * WALK_DEG_S) % 360);
      return;
    }
    onCorner({ ...corner, turn_deg: (corner.turn_deg + dt * WALK_DEG_S) % 360 });
  });

  // A check case's "Set it up": its corner, lamp and error, the lamp standing still.
  useCheckSetting("catseye", (setting) => {
    if (preview || !onCorner) return false;
    setRunning(false);
    onCorner(cornerFrom(corner, setting));
    return true;
  });

  if (preview || !onCorner) return <CornerView corner={{ ...corner, turn_deg: (corner.turn_deg + walked) % 360 }} />;

  const p = (key: string) => t(`experiments.catseye.play.${key}`);
  const needed = shown.needed_arcmin;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={running} />
          <Button variant="secondary" size="sm" onClick={() => onCorner({ ...corner, tilt_deg: 0 })}>
            {p("head_on")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={needed === null || corner.kind === "moon"}
            onClick={() => needed !== null && onCorner({ ...corner, error_arcmin: Math.min(ERROR.highest, needed) })}
          >
            {p("for_eye")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CatseyeChoices corner={corner} onCorner={onCorner} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CornerView corner={corner} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="mx-auto w-full max-w-[15rem] space-y-1 sm:max-w-xs">
              <ApertureView corner={corner} shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("aperture_caption")}</figcaption>
            </figure>
            <figure className="mx-auto w-full max-w-[15rem] space-y-1 sm:max-w-xs">
              <SpotsView corner={corner} shown={shown} beams={beams(corner)} />
              <figcaption className="text-center text-caption text-muted">
                {t(
                  corner.kind === "moon"
                    ? "experiments.catseye.play.spots_moon"
                    : "experiments.catseye.play.spots_caption",
                )}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <CatseyeControls corner={corner} onCorner={onCorner} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
