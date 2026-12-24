import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/triangles";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LEAST_DISTANCE_M,
  LEAST_LAMP_M,
  MOST_LAMP_M,
  MOST_TILT_DEG,
  MOST_TURN_DEG,
  NAMES,
  cut,
  figures,
  poses,
  rays,
  spreadDeg,
  type Name,
  type Pose,
  type Setup,
  type TrianglesFigures,
  type Vec3,
} from "./simulate/triangles";
import { SIDE } from "./stage";
import { TrianglesComputed, TrianglesModel, TrianglesTrick } from "./triangles-sections";
import { SceneView, WallView } from "./triangles-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the thin triangle tipped from flat to its first pose and back in this many seconds. */
const PREVIEW_SWING_S = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Translate = (key: string, values?: Record<string, string>) => string;

/** The plane set to a pose "Find the pose" names. */
const posed = (setup: Setup, p: Pose): Setup => ({
  ...setup,
  tilt_deg: p.tilt_deg,
  turn_deg: p.turn_deg,
  distance_m: p.distance_m,
});

/** The setup a check case asks for, over the reader's: the lamp, the triangle, and a pose or a plane. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const triangle = (typeof setting.triangle === "string" ? setting.triangle : current.triangle) as Name;
  const lamp = settingNumber(setting, "lamp_m", current.lamp_m);
  const base: Setup = { ...current, triangle, lamp_m: lamp, distance_m: Math.min(current.distance_m, lamp) };
  if (typeof setting.pose === "number") {
    const found = poses(lamp, triangle)[setting.pose];
    return found ? posed(base, found) : base;
  }
  return {
    ...base,
    tilt_deg: settingNumber(setting, "tilt_deg", base.tilt_deg),
    turn_deg: settingNumber(setting, "turn_deg", base.turn_deg),
    distance_m: settingNumber(setting, "distance_m", base.distance_m),
  };
}

/** Where the plane cuts the light to the wall's three corners; null where it misses one. */
function cutPoints(setup: Setup): Vec3[] | null {
  const along = cut(setup);
  const u = rays(setup.lamp_m);
  if (along.some((s) => s === null)) return null;
  return along.map((s, k) => [u[k][0] * s!, u[k][1] * s!, u[k][2] * s!]);
}

/** The line under the views: what the plane cuts from the light, against the held triangle. */
function cutLine(t: Translate, locale: string, f: TrianglesFigures): string {
  const cm = (sides: readonly number[]) => sides.map((x) => formatNumber(100 * x, 1, locale)).join(" · ");
  const missed = f.meets.findIndex((m) => !m);
  if (missed >= 0 || f.cut_m === null) {
    return t("experiments.triangles.play.cut.none", { corner: String(Math.max(missed, 0) + 1) });
  }
  return t("experiments.triangles.play.cut.sides", { cut: cm(f.cut_m), held: cm(f.held_m) });
}

/** What the status line says: covered, missed by how much, or why there is no shadow to measure. */
function statusOf(t: Translate, locale: string, f: TrianglesFigures): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.triangles.play.status.${key}`, values);
  if (f.behind_lamp) return s("behind");
  if (f.past_wall) return s("wall");
  if (f.covers) return s("covers");
  return s("misses", { miss: formatNumber(100 * (f.miss_m ?? 0), 1, locale) });
}

/** The line naming the poses: which one is set, how many there are, or none. */
function posesLine(t: Translate, count: number, at: number | null): string {
  const p = (key: string, values?: Record<string, string>) => t(`experiments.triangles.play.poses.${key}`, values);
  if (count === 0) return p("none");
  if (at === null) return p(count === 1 ? "one" : "some", { n: String(count) });
  return p("at", { k: String(at + 1), n: String(count) });
}

/**
 * One shadow for every triangle (`experiments.triangles`): a point lamp, a wall
 * with equilateral triangles, and a cardboard triangle held in a plane the
 * reader tilts, turns and moves; its shadow, the plane's cut of the light and
 * the poses where it covers, all from the browser port (`simulate/triangles.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing is held back: "Find the pose" sets the page's answer (the
 * rule of 2026-12-15).
 */
export function TrianglesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.triangles as Setup | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="triangles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.triangles.at.lamp")}</p>
          <p>{t("experiments.triangles.at.hold")}</p>
          <p>{t("experiments.triangles.at.any")}</p>
        </>
      }
      whatHappens={<TrianglesModel />}
      computed={<TrianglesComputed />}
      sweetSpot={setup ? <TrianglesTrick lampM={setup.lamp_m} triangle={setup.triangle} /> : null}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrianglesPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The thin triangle tipped from flat into its first pose and back, its shadow growing into the wall's, for the overview. */
export function TrianglesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.triangles as Setup | undefined;
  return start ? <TrianglesPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The triangle, the plane's tilt, turn and distance, the lamp's distance; the figures. */
function TrianglesControls({
  setup,
  onSetup,
  f,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  f: TrianglesFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.triangles.play.${key}`);
  const side = f.side;
  return (
    <>
      <ToggleGroup
        label={p("triangle")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.triangle}
        onChange={(v: Name) => onSetup({ ...setup, triangle: v })}
        options={NAMES.map((v) => ({ value: v, label: p(`triangles.${v}`) }))}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={-MOST_TILT_DEG}
        max={MOST_TILT_DEG}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("tilt_hint")}
        onChange={(v) => onSetup({ ...setup, tilt_deg: clamp(v, -MOST_TILT_DEG, MOST_TILT_DEG) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={setup.turn_deg}
        min={-MOST_TURN_DEG}
        max={MOST_TURN_DEG}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("turn_hint")}
        onChange={(v) => onSetup({ ...setup, turn_deg: clamp(v, -MOST_TURN_DEG, MOST_TURN_DEG) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={LEAST_DISTANCE_M}
        max={setup.lamp_m}
        step={0.005}
        digits={3}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ ...setup, distance_m: clamp(v, LEAST_DISTANCE_M, setup.lamp_m) })}
      />
      <SliderField
        label={p("lamp")}
        unit="m"
        value={setup.lamp_m}
        min={LEAST_LAMP_M}
        max={MOST_LAMP_M}
        step={0.05}
        digits={2}
        marks={[2]}
        hint={p("lamp_hint")}
        onChange={(v) => {
          const lamp = clamp(v, LEAST_LAMP_M, MOST_LAMP_M);
          onSetup({ ...setup, lamp_m: lamp, distance_m: Math.min(setup.distance_m, lamp) });
        }}
      />
      <Figures
        tiles={[
          { key: "miss", label: p("miss"), value: f.miss_m === null ? null : 100 * f.miss_m, digits: 1, unit: "cm" },
          { key: "theta", label: p("spread"), value: spreadDeg(setup.lamp_m), digits: 1, unit: "°" },
          { key: "mid", label: p("mid"), value: side ? 100 * side.mid_share : null, digits: 1, unit: "%" },
          { key: "cross", label: p("cross"), value: side ? side.cross_wall : null, digits: 3 },
        ]}
      />
    </>
  );
}

function TrianglesPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  useFrameLoop(running && preview, (dt) => setClock((c) => c + dt));
  const found = useMemo(() => poses(setup.lamp_m, setup.triangle), [setup.lamp_m, setup.triangle]);

  // The preview tips the plane from flat into the first pose and back.
  const swing = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_SWING_S)) / 2;
  const first = found[0];
  const shown: Setup =
    preview && first
      ? {
          ...setup,
          tilt_deg: swing * first.tilt_deg,
          turn_deg: swing * first.turn_deg,
          distance_m: setup.distance_m + swing * (first.distance_m - setup.distance_m),
        }
      : setup;
  const f = figures(shown);
  const scene = <SceneView lampM={shown.lamp_m} figures={f} cutPoints={cutPoints(shown)} />;

  /** The reader's own plane: no pose named any more. */
  const set = (next: Setup) => {
    setAt(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": the case's lamp and triangle, held in its pose or its plane.
  useCheckSetting("triangles", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    onSetup(next);
    const k = typeof setting.pose === "number" ? setting.pose : null;
    setAt(k !== null && k < poses(next.lamp_m, next.triangle).length ? k : null);
    return true;
  });

  if (preview || !onSetup) return scene;

  /** "Find the pose": the first, then the next each time. */
  const findPose = () => {
    if (found.length === 0) return setAt(null);
    const k = at === null ? 0 : (at + 1) % found.length;
    onSetup(posed(setup, found[k]));
    setAt(k);
  };

  const p = (key: string) => t(`experiments.triangles.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={findPose}>
            {p("find")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...setup, tilt_deg: 0, turn_deg: 0 })}>
            {p("flat")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The scene sticks on a phone, the wall docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[3fr_2fr]">
              {scene}
              <WallView lampM={setup.lamp_m} figures={f} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <p className="text-sm tabular-nums">{cutLine(t, locale, f)}</p>
          <p className="text-sm">{posesLine(t, found.length, at)}</p>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, f)}
          </p>
        </div>
        <div className={SIDE.column}>
          <TrianglesControls setup={setup} onSetup={set} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
