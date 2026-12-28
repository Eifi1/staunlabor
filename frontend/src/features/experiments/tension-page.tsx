import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TensionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tension";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  G,
  LIQUIDS,
  curve,
  figures,
  profile,
  pullN,
  solve,
  type LiquidName,
  type Ring,
  type TensionFigures,
} from "./simulate/tension";
import { SIDE } from "./stage";
import { TensionComputed, TensionModel, TensionTrick } from "./tension-sections";
import { PullChart, SceneView } from "./tension-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the ring's radius and the wire's, mm. */
const RADIUS_MM = { lowest: 4, highest: 50 } as const;
const WIRE_MM = { lowest: 0.05, highest: 0.5 } as const;
/** How fast the ring is drawn up, m a second; points on the chart's curve. */
const RAISE_M_S = 0.001;
const POINTS = 80;
/** The preview's loop: seconds rising, then a second torn. */
const PREVIEW = { rise: 6, rest: 1 } as const;
const NAMES = Object.keys(LIQUIDS) as LiquidName[];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isLiquid = (v: unknown): v is LiquidName => typeof v === "string" && (NAMES as string[]).includes(v);

/** Where the ring is: its height (m), and whether the film has torn. */
interface Lift {
  height: number;
  torn: boolean;
}

/** The ring a check case asks for, over the reader's, and where it puts it. */
function setupFrom(current: Ring, setting: CheckSetting): Ring {
  return {
    radius_m: settingNumber(setting, "radius_m", current.radius_m),
    wire_m: settingNumber(setting, "wire_m", current.wire_m),
    liquid: isLiquid(setting.liquid) ? setting.liquid : current.liquid,
  };
}

/**
 * The ring the water holds (`experiments.tension`): du Noüy's ring drawn out of
 * a liquid, the film hanging from it, its pull and where it tears, from the
 * browser port (`simulate/tension.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function TensionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tension as TensionRequest | undefined) ?? null;
  const [chosen, setRing] = useState<Ring | null>(null);
  const ring = chosen ?? start;
  const trick = useMemo(() => {
    if (!start) return null;
    const sol = solve(start);
    return { curve: curve(sol, POINTS), figures: figures(sol) };
  }, [start]);
  return (
    <ExhibitFrame
      exhibit="tension"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tension.at.ring")}</p>
          <p>{t("experiments.tension.at.film")}</p>
          <p>{t("experiments.tension.at.measure")}</p>
        </>
      }
      whatHappens={<TensionModel />}
      computed={<TensionComputed />}
      sweetSpot={<TensionTrick curve={trick?.curve ?? null} figures={trick?.figures ?? null} />}
    >
      {defaults.isPending || !ring ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TensionPlay ring={ring} onRing={setRing} />
      )}
    </ExhibitFrame>
  );
}

/** The page's ring drawn up out of water until the film tears, again and again, for the overview. */
export function TensionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tension as TensionRequest | undefined;
  return start ? <TensionPlay ring={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: where the ring is and what the film pulls, or where it tore. */
function statusOf(s: Say, lift: Lift, pull: number, shown: TensionFigures, top: boolean, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const mn = (f: number) => n(f * 1000, 2);
  if (lift.torn) return s("torn", { h: n(shown.tear_m * 1000, 2), pull: mn(shown.tear_n), weight: mn(shown.weight_n) });
  if (top) {
    const more = n(100 * (shown.greatest_n / shown.ideal_n - 1), 1);
    return s("greatest", { pull: mn(shown.greatest_n), more, h: n(shown.greatest_m * 1000, 2) });
  }
  if (lift.height <= 0) return s("start", { lift: mn(Math.max(0, -pull)) });
  return s("rising", { h: n(lift.height * 1000, 2), pull: mn(pull), g: n((pull / G) * 1000, 2) });
}

/** The liquid, the ring and the wire, the height, what is seen and the figures, beside the views. */
function TensionControls({
  ring,
  onRing,
  lift,
  onLift,
  shown,
  pull,
  top,
}: {
  ring: Ring;
  onRing: (next: Ring) => void;
  lift: Lift;
  onLift: (next: Lift) => void;
  shown: TensionFigures;
  pull: number;
  top: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.tension.play.${key}`, o);
  const mn = (f: number) => f * 1000;
  return (
    <>
      <SliderField
        label={p("height")}
        unit="mm"
        value={lift.height * 1000}
        min={-ring.wire_m * 1000}
        max={shown.tear_m * 1000}
        step={0.01}
        digits={2}
        hint={p("height_hint")}
        onChange={(v) => onLift({ height: clamp(v / 1000, -ring.wire_m, shown.tear_m), torn: false })}
      />
      <SliderField
        label={p("radius")}
        unit="mm"
        value={ring.radius_m * 1000}
        min={RADIUS_MM.lowest}
        max={RADIUS_MM.highest}
        step={0.1}
        digits={1}
        marks={[9.6]}
        hint={p("radius_hint")}
        onChange={(v) => onRing({ ...ring, radius_m: clamp(v, RADIUS_MM.lowest, RADIUS_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("wire")}
        unit="mm"
        value={ring.wire_m * 1000}
        min={WIRE_MM.lowest}
        max={WIRE_MM.highest}
        step={0.005}
        digits={3}
        marks={[0.18]}
        hint={p("wire_hint")}
        onChange={(v) => onRing({ ...ring, wire_m: clamp(v, WIRE_MM.lowest, WIRE_MM.highest) / 1000 })}
      />
      <StatusLine>
        {statusOf((key, o) => t(`experiments.tension.play.status.${key}`, o), lift, pull, shown, top, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "pull", label: p("pull_tile"), value: lift.torn ? 0 : mn(pull), digits: 2, unit: "mN" },
          { key: "greatest", label: p("greatest_tile"), value: mn(shown.greatest_n), digits: 2, unit: "mN" },
          { key: "ideal", label: p("ideal_tile"), value: mn(shown.ideal_n), digits: 2, unit: "mN" },
          { key: "factor", label: p("factor_tile"), value: shown.factor, digits: 3 },
          {
            key: "zw",
            label: p("zw_tile"),
            value: shown.zw_factor,
            digits: 3,
            note: shown.zw_factor === null ? p("zw_none") : undefined,
          },
          { key: "top", label: p("top_tile"), value: shown.greatest_m * 1000, digits: 2, unit: "mm" },
          { key: "tear", label: p("tear_tile"), value: shown.tear_m * 1000, digits: 2, unit: "mm" },
          { key: "tension", label: p("tension_tile"), value: mn(shown.tension_n_m), digits: 2, unit: "mN/m" },
          { key: "capillary", label: p("capillary_tile"), value: shown.capillary_m * 1000, digits: 2, unit: "mm" },
          { key: "weight", label: p("weight_tile"), value: mn(shown.weight_n), digits: 2, unit: "mN" },
        ]}
      />
    </>
  );
}

function TensionPlay({
  ring,
  onRing,
  preview = false,
  paused = false,
}: { ring: Ring; onRing?: (next: Ring) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [lift, setLift] = useState<Lift>({ height: -ring.wire_m, torn: false });
  const [top, setTop] = useState(false);
  const [clock, setClock] = useState(0);
  const sol = useMemo(() => solve(ring), [ring]);
  const shown = useMemo(() => figures(sol), [sol]);
  const line = useMemo(() => curve(sol, POINTS), [sol]);
  const span = shown.tear_m + ring.wire_m;
  const phase = clock % (PREVIEW.rise + PREVIEW.rest);
  const now: Lift = preview
    ? { height: -ring.wire_m + span * Math.min(1, phase / PREVIEW.rise), torn: phase > PREVIEW.rise }
    : { height: clamp(lift.height, -ring.wire_m, shown.tear_m), torn: lift.torn };
  const pull = now.torn ? 0 : pullN(sol, now.height);
  const surfaces = useMemo(() => (now.torn ? null : profile(sol, now.height)), [sol, now.height, now.torn]);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    // Torn on an earlier frame: the run ends. The height itself is updated from the
    // last one, so frames the browser runs before the page draws again all count.
    if (lift.torn) {
      setRunning(false);
      return;
    }
    setLift((l) => {
      if (l.torn) return l;
      const next = l.height + RAISE_M_S * dt;
      return next >= shown.tear_m ? { height: shown.tear_m, torn: true } : { height: next, torn: false };
    });
  });

  /** Back to the start: the wire just under the level, the film whole. */
  const restart = () => {
    setLift({ height: -ring.wire_m, torn: false });
    setTop(false);
  };
  /** Any other ring: the film whole again, the ring where it was if the film still reaches. */
  const change = (next: Ring) => {
    setTop(false);
    setLift((l) => ({ height: Math.max(l.height, -next.wire_m), torn: false }));
    onRing?.(next);
  };
  const moveTo = (next: Lift) => {
    setTop(false);
    setLift(next);
  };

  // A check case's "Set it up": its ring and liquid, at the start or at the greatest pull.
  useCheckSetting("tension", (setting) => {
    if (preview || !onRing) return false;
    const next = setupFrom(ring, setting);
    setRunning(false);
    onRing(next);
    const greatest = setting.height === "greatest";
    setLift({ height: greatest ? figures(solve(next)).greatest_m : -next.wire_m, torn: false });
    setTop(greatest);
    return true;
  });

  const scene = (
    <SceneView ring={ring} figures={shown} height={now.height} profile={surfaces} reading={shown.weight_n + pull} />
  );
  if (preview || !onRing) return scene;

  const p = (key: string) => t(`experiments.tension.play.${key}`);
  const run = (on: boolean) => {
    if (on && lift.torn) restart();
    setTop(false);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={lift.height > -ring.wire_m} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRunning(false);
              setLift({ height: shown.greatest_m, torn: false });
              setTop(true);
            }}
          >
            {p("to_greatest")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Select
            label={p("liquid")}
            value={ring.liquid}
            onChange={(e) => isLiquid(e.target.value) && change({ ...ring, liquid: e.target.value })}
          >
            {NAMES.map((name) => (
              <option key={name} value={name}>
                {p(`liquids.${name}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PullChart curve={line} figures={shown} height={now.height} pull={pull} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tension.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TensionControls ring={ring} onRing={change} lift={now} onLift={moveTo} shown={shown} pull={pull} top={top} />
        </div>
      </div>
    </WidgetCard>
  );
}
