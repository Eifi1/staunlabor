import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CouetteComputed, CouetteModel, CouetteTrick } from "./couette-sections";
import { FrontView, GapView, PlaneView } from "./couette-views";
import { CHECKS } from "./checks/couette";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  RPM,
  boundary,
  figures,
  mode,
  nodalRadiusM,
  radiusRatio,
  reynolds,
  type CouetteFigures,
  type Cylinders,
} from "./simulate/couette";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The page's start, as the defaults carry it: the cylinders, and both cylinders' turns a minute. */
type CouetteStart = Cylinders & { inner_rpm: number; outer_rpm: number };

/** Everything the reader sets: the inner cylinder's radius (the cylinders), and both speeds. */
interface Setup {
  cylinders: Cylinders;
  inner_rpm: number;
  outer_rpm: number;
}

/** The inner cylinder's radius on its slider, m: a gap half the glass's radius to a hundredth of it. */
const RADIUS = { lowest: 0.025, highest: 0.0495 } as const;
/** The speed sliders reach this many times the onset with the outer cylinder still. */
const DIAL_REACH = 3;
/** Points on the onset's line across the plane, the outer still among them. */
const LINE_POINTS = 17;
/** The preview's inner cylinder: above the onset, the rings standing. */
const PREVIEW_INNER_RPM = 3.0;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: CouetteStart): Setup {
  const { inner_radius_m, outer_radius_m, height_m, viscosity_m2_s } = start;
  return {
    cylinders: { inner_radius_m, outer_radius_m, height_m, viscosity_m2_s },
    inner_rpm: start.inner_rpm,
    outer_rpm: start.outer_rpm,
  };
}

/** The speed sliders' end, turns a minute: `DIAL_REACH` times the onset with
 *  the outer still, rounded up to two figures. */
function dialRpm(cylinders: Cylinders): number {
  const rpm = DIAL_REACH * figures(cylinders, 0, 0).onset_rpm;
  const digits = 1 - Math.floor(Math.log10(rpm));
  const scale = 10 ** digits;
  return Number((Math.ceil(rpm * scale) / scale).toFixed(Math.max(0, digits)));
}

/** The setup a check case asks for: its inner cylinder, its outer speed, the
 *  inner's speed or the onset's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const cylinders = {
    ...current.cylinders,
    inner_radius_m: settingNumber(setting, "inner_radius_m", current.cylinders.inner_radius_m),
  };
  const outer = settingNumber(setting, "outer_rpm", current.outer_rpm);
  const inner =
    setting.inner === "onset"
      ? figures(cylinders, 0, outer).onset_rpm
      : settingNumber(setting, "inner_rpm", current.inner_rpm);
  return { cylinders, inner_rpm: inner, outer_rpm: outer };
}

/**
 * Vortices in the gap (`experiments.couette`): two cylinders with water
 * between, both turned by the reader; Couette's flow, Rayleigh's criterion and
 * the onset of Taylor's rings from the browser port (`simulate/couette.ts`,
 * held to the engine by `simulate.test.ts`). No route: the cylinders come with
 * the defaults.
 */
export function CouettePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.couette as CouetteStart | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="couette"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.couette.at.cylinders")}</p>
          <p>{t("experiments.couette.at.turn")}</p>
          <p>{t("experiments.couette.at.outer")}</p>
        </>
      }
      whatHappens={<CouetteModel />}
      computed={<CouetteComputed />}
      sweetSpot={<CouetteTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CouettePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The cylinders turning with their rings standing, for the overview. */
export function CouettePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.couette as CouetteStart | undefined;
  return start ? (
    <CouettePlay setup={{ ...startOf(start), inner_rpm: PREVIEW_INNER_RPM }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: the inner cylinder still, Rayleigh's line, below the onset or the rings. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  f: CouetteFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const p = (key: string, values: Record<string, string>) => t(`experiments.couette.play.status.${key}`, values);
  if (setup.inner_rpm === 0) return p("inner_still", {});
  const values = { inner: n(setup.inner_rpm, 2), onset: n(f.onset_rpm, 2), line: n(f.radius_ratio ** 2, 2) };
  if (f.rayleigh_stable) return p("rayleigh", values);
  if (!f.rings) return p("below", values);
  return p("rings", { ...values, count: n(Math.round(f.rings_in_height), 0), ring: n(f.ring_m * 1000, 1) });
}

/** The speeds, the inner cylinder's radius, what is seen and the figures, in the column beside the views. */
function CouetteControls({
  setup,
  onSetup,
  shown,
  dial,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: CouetteFigures;
  dial: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.couette.play.${key}`);
  const rayleighOuter = shown.radius_ratio ** 2 * setup.inner_rpm;
  return (
    <>
      <SliderField
        label={p("inner")}
        unit={p("rpm_unit")}
        value={setup.inner_rpm}
        min={0}
        max={dial}
        step={0.01}
        digits={2}
        marks={shown.onset_rpm <= dial ? [shown.onset_rpm] : []}
        hint={p("inner_hint")}
        onChange={(v) => onSetup({ ...setup, inner_rpm: clamp(v, 0, dial) })}
      />
      <SliderField
        label={p("outer")}
        unit={p("rpm_unit")}
        value={setup.outer_rpm}
        min={-dial}
        max={dial}
        step={0.01}
        digits={2}
        marks={[0, ...(rayleighOuter <= dial ? [rayleighOuter] : [])]}
        hint={p("outer_hint")}
        onChange={(v) => onSetup({ ...setup, outer_rpm: clamp(v, -dial, dial) })}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={setup.cylinders.inner_radius_m * 100}
        min={RADIUS.lowest * 100}
        max={RADIUS.highest * 100}
        step={0.05}
        digits={2}
        marks={[4]}
        hint={p("radius_hint")}
        onChange={(v) =>
          onSetup({
            ...setup,
            cylinders: { ...setup.cylinders, inner_radius_m: clamp(v / 100, RADIUS.lowest, RADIUS.highest) },
          })
        }
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "re1", label: p("re_inner"), value: shown.re_inner, digits: 1 },
          { key: "re2", label: p("re_outer"), value: shown.re_outer, digits: 1 },
          { key: "onset", label: p("onset_rpm"), value: shown.onset_rpm, digits: 2, unit: p("rpm_unit") },
          { key: "ring", label: p("ring"), value: shown.ring_m * 1000, digits: 1, unit: "mm" },
          { key: "count", label: p("count"), value: shown.rings ? Math.round(shown.rings_in_height) : 0, digits: 0 },
          { key: "eta", label: p("eta"), value: shown.radius_ratio, digits: 2 },
        ]}
      />
    </>
  );
}

/** The plane's frame and its line for the cylinders: the speed sliders' reach as Reynolds numbers, the onset across it. */
function usePlane(cylinders: Cylinders, dial: number) {
  return useMemo(() => {
    const span = { x: reynolds(cylinders, 0, dial)[1], y: reynolds(cylinders, dial, 0)[0] };
    const outers = Array.from({ length: LINE_POINTS }, (_, i) => -span.x + (2 * span.x * i) / (LINE_POINTS - 1));
    const onsets = boundary(radiusRatio(cylinders), outers);
    return { span, line: onsets.map((o, i) => ({ re_outer: outers[i], re_inner: o.re_inner })) };
  }, [cylinders, dial]);
}

function CouettePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { cylinders, inner_rpm: inner, outer_rpm: outer } = setup;
  const shown = useMemo(() => figures(cylinders, inner, outer), [cylinders, inner, outer]);
  const dial = useMemo(() => dialRpm(cylinders), [cylinders]);
  const eta = shown.radius_ratio;
  const onset = useMemo(
    () => ({ re_inner: shown.onset_re, wavenumber: shown.wavenumber }),
    [shown.onset_re, shown.wavenumber],
  );
  const shape = useMemo(() => mode(eta, shown.re_outer, onset), [eta, shown.re_outer, onset]);
  const plane = usePlane(cylinders, dial);

  // A check case's "Set it up": its inner cylinder, its outer speed, the inner's or the onset's.
  useCheckSetting("couette", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const front = (
    <FrontView
      cylinders={cylinders}
      innerAngle={inner * RPM * clock}
      outerAngle={outer * RPM * clock}
      ringM={shown.rings ? shown.ring_m : null}
    />
  );
  if (preview || !onSetup) return front;

  const p = (key: string) => t(`experiments.couette.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, inner_rpm: shown.onset_rpm })}>
            {p("to_onset")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, outer_rpm: inner })}>
            {p("along")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The front sticks on a phone, the cut docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              {front}
              <GapView
                cylinders={cylinders}
                innerRpm={inner}
                outerRpm={outer}
                shape={shape}
                onset={onset}
                rings={shown.rings}
                nodalM={nodalRadiusM(cylinders, inner, outer)}
              />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PlaneView
              eta={eta}
              span={plane.span}
              line={plane.line}
              point={{ re_outer: shown.re_outer, re_inner: shown.re_inner }}
              rings={shown.rings}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.couette.plane.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CouetteControls setup={setup} onSetup={onSetup} shown={shown} dial={dial} />
        </div>
      </div>
    </WidgetCard>
  );
}
