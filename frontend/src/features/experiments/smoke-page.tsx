import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Hand } from "lucide-react";
import { Button, Chip, Switch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SmokeExhibitRequest, SmokeFigures } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/smoke";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting } from "./check-setting";
import { CORE_SHARE, SAMPLES_PER_S, flight, type Flight, type Ring } from "./simulate/smoke";
import { dragDepth, release, restingDrum, startPress, stepDrum, type Drum, type Made } from "./smoke-press";
import { SmokeBuild, SmokeComputed, SmokeModel, SmokeTrick } from "./smoke-sections";
import { SmokeView, type Puff } from "./smoke-view";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { STAGE } from "./stage";
import { useExperimentsDefaults, useSmokeFigures } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** How long a ring's flight is drawn, seconds, and how many particles carry its smoke. */
const FLIGHT_S = 6;
const PUFFS = 140;
/** The auto mode's three presses when the server has not yet said its window, seconds. */
const AUTO_FALLBACK: [number, number, number] = [0.1, 0.5, 2.0];

interface Particle {
  side: 1 | -1;
  angle: number;
  /** Distance from its core, as a share of the core's radius; and a drift of its own. */
  reach: number;
  dx: number;
  dy: number;
}

/** The drum and its press (`smoke-press.ts`), and the smoke in flight. */
interface Sim {
  drum: Drum;
  flying: { ring: Ring; flight: Flight; age: number } | null;
  particles: Particle[];
}

interface View {
  depth: number;
  puffs: Puff[];
  ring: { x: number; z: number; radius: number } | null;
}

const freshParticles = (): Particle[] =>
  Array.from({ length: PUFFS }, (_, i) => ({
    side: i % 2 === 0 ? 1 : -1,
    angle: Math.random() * 2 * Math.PI,
    reach: Math.sqrt(Math.random()),
    dx: Math.random() * 2 - 1,
    dy: Math.random() * 2 - 1,
  }));

/**
 * The smoke ring (`experiments.smoke`): press the skin of a drum full of smoke
 * and a ring flies out of its hole — or the smoke swirls apart, or drifts off.
 * The ring is the engine's, computed in the browser from the press as the page
 * samples it (`simulate/smoke.ts`, held by `simulate.test.ts`); the window, the
 * curves and the best press are the server's.
 */
export function SmokePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<SmokeExhibitRequest | null>(null);
  const exhibit = build ?? defaults.data?.smoke ?? null;
  const figures = useSmokeFigures(exhibit);

  return (
    <ExhibitFrame
      exhibit="smoke"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.smoke.at.drum")}</p>
          <p>{t("experiments.smoke.at.press")}</p>
        </>
      }
      whatHappens={<SmokeModel />}
      computed={<SmokeComputed />}
      sweetSpot={<SmokeTrick figures={figures.data ?? null} exhibit={exhibit} />}
    >
      {defaults.isPending || !exhibit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SmokePlay exhibit={exhibit} figures={figures.data ?? null} onExhibit={setBuild} />
          <SmokeBuild exhibit={exhibit} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's auto mode alone, for the overview's previews
 *  (`preview-mode.tsx`): too fast, just right, too slow, over and over. */
export function SmokePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const exhibit = defaults.data?.smoke ?? null;
  const figures = useSmokeFigures(exhibit);
  return exhibit ? (
    <SmokePlay exhibit={exhibit} figures={figures.data ?? null} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The latest ring's verdict and figures; none before the first press. */
function RingReadings({ ring }: { ring: Ring | null }) {
  const { t } = useTranslation();
  const verdict = ring?.verdict ?? "none";
  return (
    <>
      <Chip tone={verdict === "ring" ? "success" : verdict === "none" ? "neutral" : "danger"}>
        {t(`experiments.smoke.play.verdict.${verdict}`)}
      </Chip>
      <Figures
        tiles={[
          {
            key: "last",
            label: t("experiments.smoke.play.last"),
            value: ring?.duration_s ?? null,
            digits: 2,
            unit: "s",
          },
          {
            key: "jet",
            label: t("experiments.smoke.play.jet"),
            value: ring?.peak_jet_m_s ?? null,
            digits: 1,
            unit: "m/s",
          },
          { key: "re", label: t("experiments.smoke.play.reynolds"), value: ring?.reynolds ?? null, digits: 0 },
          {
            key: "speed",
            label: t("experiments.smoke.play.speed"),
            value: ring?.speed_m_s ?? null,
            digits: 2,
            unit: "m/s",
          },
          {
            key: "force",
            label: t("experiments.smoke.play.force"),
            value: ring?.peak_force_n ?? null,
            digits: 0,
            unit: "N",
          },
        ]}
      />
    </>
  );
}

function SmokePlay({
  exhibit,
  figures,
  preview = false,
  paused = false,
  onExhibit,
}: {
  exhibit: SmokeExhibitRequest;
  figures: SmokeFigures | null;
  onExhibit?: (next: SmokeExhibitRequest) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const stroke = exhibit.drum.stroke_m;
  const [duration, setDuration] = useState(0.5);
  const [depth, setDepth] = useState(stroke);
  const [auto, setAuto] = useState(preview);
  const { running, setRunning } = useRunning({ preview, paused });
  const [ring, setRing] = useState<Ring | null>(null);
  const [initial] = useState<Sim>(() => ({ drum: restingDrum(), flying: null, particles: freshParticles() }));
  const sim = useRef<Sim>(initial);
  const [view, setView] = useState<View>({ depth: 0, puffs: [], ring: null });
  const svg = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{ y0: number } | null>(null);
  const autoPresses: [number, number, number] =
    figures?.fastest_s && figures.slowest_s && figures.best_s
      ? [figures.fastest_s / 2, figures.best_s, figures.slowest_s * 1.5]
      : AUTO_FALLBACK;
  // A check case's "Set it up" takes the whole case here: the press is this
  // card's, the drum the build's. The reader presses.
  useCheckSetting("smoke", (setting) => {
    if (preview) return false;
    const drum = exhibit.drum;
    const next = {
      ...drum,
      diameter_m: settingNumber(setting, "diameter_m", drum.diameter_m),
      hole_m: settingNumber(setting, "hole_m", drum.hole_m),
      ring_m: settingNumber(setting, "ring_m", drum.ring_m),
      stroke_m: settingNumber(setting, "stroke_m", drum.stroke_m),
    };
    setAuto(false);
    setDuration(settingNumber(setting, "duration", duration));
    setDepth(settingNumber(setting, "depth", depth));
    if (!sameBuild(next, drum)) onExhibit?.({ ...exhibit, drum: next });
    return true;
  });
  /** A ring let go of: shown, and, unless no ring came of it, flying off with
   *  fresh smoke. */
  const fly = (made: Made | null) => {
    if (!made) return;
    setRing(made.ring);
    if (made.ring.verdict === "none") return;
    sim.current.flying = { ring: made.ring, flight: flight(made.exhibit, made.ring, FLIGHT_S), age: 0 };
    sim.current.particles = freshParticles();
  };

  const press = (source: "drag" | "button", now: number, pressDuration: number, depthM: number) => {
    // A press is the reader asking to see a ring: paused (reduced motion), it starts the clock.
    setRunning(true);
    startPress(sim.current.drum, source, now, pressDuration, depthM, exhibit);
  };

  // The presses keep time in seconds on the frames' clock (`performance.now()`),
  // which a drag's start reads too.
  useFrameLoop(running, (dt, ms) => {
    const current = sim.current;
    fly(stepDrum(current.drum, ms / 1000, dt, { on: auto, presses: autoPresses, exhibit }));
    if (current.flying) current.flying.age += dt;
    setView(viewOf(current, dt));
  });

  /** The pointer's height in the drawing, metres. */
  const pointerY = (event: ReactPointerEvent<SVGSVGElement>): number | null => {
    const point = svg.current ? svgPoint(svg.current, event.clientX, event.clientY) : null;
    return point ? -point[1] : null;
  };
  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const y = pointerY(event);
    if (y === null || sim.current.drum.press) return;
    setAuto(false);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { y0: y };
    press("drag", performance.now() / 1000, 0, 0);
  };
  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const y = pointerY(event);
    if (y === null) return;
    sim.current.drum.depth = dragDepth(drag.current.y0, y, stroke);
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    fly(release(sim.current.drum));
  };

  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (preview) return <SmokeView drum={exhibit.drum} pressM={view.depth} puffs={view.puffs} ring={view.ring} />;
  return (
    <WidgetCard
      title={t("experiments.smoke.play.title")}
      hint={t(auto ? "experiments.smoke.play.hint_auto" : "experiments.smoke.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onRunningChange={setRunning}
            onClick={() => {
              sim.current.flying = null;
              sim.current.drum.press = null;
              sim.current.drum.depth = 0;
              setRing(null);
            }}
          />
        </>
      }
    >
      <div className={`view-group grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_18rem] ${STAGE.withSide}`}>
        <SmokeView
          drum={exhibit.drum}
          pressM={view.depth}
          puffs={view.puffs}
          ring={view.ring}
          svgRef={svg}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        />
        <div className="space-y-4">
          <SliderField
            label={t("experiments.smoke.play.duration")}
            unit="s"
            value={duration}
            min={0.05}
            max={3}
            step={0.05}
            digits={2}
            onChange={setDuration}
          />
          <SliderField
            label={t("experiments.smoke.play.depth")}
            unit="cm"
            value={Math.min(depth, stroke) * 100}
            min={1}
            max={stroke * 100}
            step={0.5}
            digits={1}
            onChange={(v) => setDepth(v / 100)}
          />
          <Button
            variant="accent"
            size="sm"
            onClick={() => {
              if (sim.current.drum.press) return;
              setAuto(false);
              press("button", performance.now() / 1000, duration, Math.min(depth, stroke));
            }}
          >
            <Hand className="size-4" aria-hidden />
            {t("experiments.smoke.play.press")}
          </Button>
          <p className="text-caption text-muted">{t("experiments.smoke.play.drag")}</p>
          <Switch
            label={t("experiments.smoke.play.auto")}
            description={t("experiments.smoke.play.auto_hint", {
              fast: n(autoPresses[0], 2),
              best: n(autoPresses[1], 2),
              slow: n(autoPresses[2], 1),
            })}
            checked={auto}
            onCheckedChange={(on) => {
              setAuto(on);
              if (on) setRunning(true);
              sim.current.drum.autoAt = 0;
              sim.current.drum.autoNext = 0;
            }}
          />
          <RingReadings ring={ring} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The smoke where the flight has it: a ring's two cores swirling, a turbulent
 *  ring's smoke spreading out of them, or a puff drifting off and thinning. */
function viewOf(current: Sim, dt: number): View {
  const flying = current.flying;
  if (!flying) return { depth: current.drum.depth, puffs: [], ring: null };
  const { flight: f, ring, age } = flying;
  const i = Math.min(f.t.length - 1, Math.floor(age * SAMPLES_PER_S));
  const x = f.x_m[i];
  const z = f.z_m[i];
  const radius = f.radius_m[i];
  const core = CORE_SHARE * radius;
  const spin = (ring.speed_m_s / Math.max(core, 1e-3)) * 0.15;
  const fade = Math.max(0, 1 - age / FLIGHT_S);
  const puffs = current.particles.map((p) => {
    p.angle += spin * dt * (p.side === 1 ? -1 : 1);
    if (ring.verdict === "too_slow") {
      const spread = 0.06 + 0.25 * age;
      return {
        x: x + p.side * radius * 0.5 + p.dx * spread,
        y: z + p.dy * spread + 0.08 * age,
        opacity: 0.5 * Math.max(0, 1 - age / 2.5),
      };
    }
    const spread = ring.verdict === "too_fast" ? 0.35 * age : 0;
    return {
      x: x + p.side * radius + p.reach * core * Math.cos(p.angle) + p.dx * spread,
      y: z + p.reach * core * Math.sin(p.angle) + p.dy * spread,
      opacity: (ring.verdict === "too_fast" ? 0.6 * Math.max(0, 1 - age / 1.2) : 0.7) * fade,
    };
  });
  return {
    depth: current.drum.depth,
    puffs,
    ring: ring.verdict === "ring" && age < FLIGHT_S ? { x, z, radius } : null,
  };
}
