import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { RetainingwallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/retainingwall";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RetainingwallComputed, RetainingwallModel, RetainingwallTrick } from "./retainingwall-sections";
import { FactorChart, factorText, SceneView, useWallWords, type Failure } from "./retainingwall-views";
import {
  DENSITY,
  figures,
  FOOT_M,
  FRICTION_DEG,
  GRIP,
  HEIGHT_M,
  HOLES_M,
  moment,
  type Moment,
  type Setup,
  type WallFigures,
} from "./simulate/retainingwall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Whether the water can leave through holes near the foot. */
type Holes = "closed" | "open";

/** How fast the water comes in the drawing, m a second, and how much of its rise the wall's fall takes: for the eye alone. */
const RISE_M_S = 0.3;
const FALL_M = 0.2;
/** Where the preview starts, m of water, the wall on its way out; and how long it stands so before the rain begins anew. */
const PREVIEW_M = 0.9;
const REST_M = 0.6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The wall and the soil a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    height_m: n("height_m"),
    foot_m: n("foot_m"),
    friction_deg: n("friction_deg"),
    density: n("density"),
    grip: n("grip"),
  };
}

/** The wall once so much water has come, m: what of it stands there, and whether and how the wall gave way. */
interface Stand {
  now: Moment;
  failure: Failure | null;
  slip: number;
  /** Water runs out of the holes. */
  flows: boolean;
  /** Where the clock stops, m. */
  end: number;
}

function standAt(setup: Setup, f: WallFigures, holes: Holes, come: number): Stand {
  const limit = holes === "open" ? HOLES_M : setup.height_m;
  const breaks = f.critical_m !== null && f.critical_m <= limit ? f.critical_m : null;
  const gone = breaks !== null && come >= breaks;
  const now = moment(setup, gone ? breaks : Math.min(come, limit));
  return {
    now,
    failure: gone ? (now.slide <= now.tip ? "slide" : "tip") : null,
    slip: gone ? (breaks === 0 ? 1 : clamp((come - breaks) / FALL_M, [0, 1])) : 0,
    flows: !gone && holes === "open" && come > HOLES_M,
    end: breaks === null ? setup.height_m : breaks === 0 ? 0 : breaks + FALL_M,
  };
}

/**
 * The wall against the slope (`experiments.retainingwall`): the push of soil and water on a wall that holds by its weight, from the
 * browser port (`simulate/retainingwall.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RetainingwallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.retainingwall as RetainingwallRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="retainingwall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.retainingwall.at.wall")}</p>
          <p>{t("experiments.retainingwall.at.page")}</p>
          <p>{t("experiments.retainingwall.at.no_guide")}</p>
        </>
      }
      whatHappens={<RetainingwallModel />}
      computed={<RetainingwallComputed />}
      sweetSpot={<RetainingwallTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RetainingwallPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The water that rises behind the wall until it gives way, again and again, for the overview. */
export function RetainingwallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = defaults.data?.retainingwall as RetainingwallRequest | undefined;
  const [come, setCome] = useState(PREVIEW_M);
  const f = useMemo(() => (setup ? figures(setup) : null), [setup]);
  const end = setup && f ? standAt(setup, f, "closed", 0).end : 0;
  useFrameLoop(!paused, (dt) => setCome((c) => (c > end + REST_M ? 0 : c + dt * RISE_M_S)));
  if (!setup || !f) return <PreviewPending />;
  const stand = standAt(setup, f, "closed", come);
  return <SceneView setup={setup} share={f.share} holes={false} raining={stand.failure === null} {...stand} />;
}

/** What the reader is told: how surely the wall holds with this much water, or how it gave way. */
function useStatus({ now, failure, flows }: Stand, f: WallFigures): string {
  const { say, locale } = useWallWords();
  if (f.critical_m === 0) return say(`play.status.weak_${now.slide <= now.tip ? "slide" : "tip"}`);
  const level = formatNumber(now.level_m, 2, locale);
  if (failure !== null) return say(`play.status.gave_${failure}`, { level });
  const holds = say("play.status.holds", { level, factor: factorText(Math.min(now.slide, now.tip), locale) });
  if (flows) return `${holds} ${say("play.status.drained")}`;
  return f.critical_m === null ? `${holds} ${say("play.status.even_full")}` : holds;
}

interface PartProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The wall, the ground under it, and the soil behind it. */
function WallSliders({ setup, onSetup }: PartProps) {
  const { say } = useWallWords();
  const slider = (
    key: keyof Setup,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
    name: string,
  ) => (
    <SliderField
      label={say(`play.${name}`)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={say(`play.${name}_hint`)}
      onChange={(v) => onSetup({ [key]: clamp(v, range) })}
    />
  );
  return (
    <>
      {slider("foot_m", "m", FOOT_M, 0.01, 2, "foot")}
      {slider("height_m", "m", HEIGHT_M, 0.01, 2, "height")}
      {slider("friction_deg", "°", FRICTION_DEG, 1, 0, "friction")}
      {slider("density", "t/m³", DENSITY, 0.1, 1, "density")}
      {slider("grip", "", GRIP, 0.01, 2, "grip")}
    </>
  );
}

function WallTiles({ f }: { f: WallFigures }) {
  const { say } = useWallWords();
  const p = (key: string) => say(`play.${key}`);
  const foot = (key: string, value: number | null) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: 2,
    unit: "m",
    note: value === null ? p("foot_none") : undefined,
  });
  return (
    <Figures
      tiles={[
        { key: "dry", label: p("dry_tile"), value: f.dry_kn, digits: 1, unit: "kN" },
        { key: "full", label: p("full_tile"), value: f.full_kn, digits: 1, unit: "kN" },
        { key: "ratio", label: p("ratio_tile"), value: f.ratio, digits: 2 },
        {
          key: "critical",
          label: p("critical_tile"),
          value: f.critical_m,
          digits: 2,
          unit: "m",
          note: f.critical_m === null ? p("critical_none") : undefined,
        },
        foot("foot_holes", f.foot_holes_m),
        foot("foot_full", f.foot_full_m),
      ]}
    />
  );
}

/** A foot just wide enough for the water to the top, on the slider's step; none where the slider ends before. */
function enough(f: WallFigures): number | null {
  if (f.foot_full_m === null) return null;
  const foot = Math.ceil(f.foot_full_m * 100) / 100;
  return foot <= FOOT_M[1] ? foot : null;
}

function RetainingwallPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { say } = useWallWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [come, setCome] = useState(0);
  const [holes, setHoles] = useState<Holes>("closed");
  const f = useMemo(() => figures(setup), [setup]);
  const stand = standAt(setup, f, holes, come);
  const { end, now } = stand;
  const status = useStatus(stand, f);
  const wide = enough(f);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, come + dt * RISE_M_S);
    setCome(next);
    if (next >= end) setRunning(false);
  });

  /** Another wall or another soil: no water yet, and the clock at rest. */
  const set = (next: Partial<Setup>) => {
    setRunning(false);
    setCome(0);
    onSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its wall and soil, before the first drop, the holes closed.
  useCheckSetting("retainingwall", (setting) => {
    set(setupFrom(setup, setting));
    setHoles("closed");
    return true;
  });

  /** On from where it is; at the end from the wall without water. */
  const go = (on: boolean) => {
    if (on && come >= end) setCome(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={come > 0 && come < end}
            disabled={f.critical_m === 0}
          />
          <RestartButton onClick={() => setCome(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
          <ToggleGroup
            label={p("holes")}
            labelPlacement="above"
            size="sm"
            value={holes}
            onChange={(v: Holes) => {
              setRunning(false);
              setCome(0);
              setHoles(v);
            }}
            options={[
              { value: "closed", label: p("holes_closed") },
              { value: "open", label: p("holes_open") },
            ]}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={wide === null}
            onClick={() => wide !== null && set({ foot_m: wide })}
          >
            {p("enough")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} share={f.share} holes={holes === "open"} raining={running} {...stand} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <FactorChart setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">{say("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types the water is not overtaken by the clock. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("water")}
              unit="m"
              value={now.level_m}
              min={0}
              max={setup.height_m}
              step={0.01}
              digits={2}
              hint={p("water_hint")}
              onChange={(v) => {
                setRunning(false);
                setCome(clamp(v, [0, setup.height_m]));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WallSliders setup={setup} onSetup={set} />
          <WallTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
