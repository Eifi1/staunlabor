import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Hand, RotateCcw } from "lucide-react";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/ship";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SpeedToggle } from "./play-controls";
import { type Build, ShipBuild, ShipComputed, ShipModel, ShipTrick } from "./ship-sections";
import { BasinView, deg, folded, rad } from "./ship-views";
import { KEEL_M, MAST_M, STEP_S, figures, rightingArmM, step, type ShipFigures, type Weight } from "./simulate/ship";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The push of "Push": the hull let go at rest this far over, degrees. */
const PUSH_DEG = 10;
/** Arrow keys tilt the held hull by this much, and by the second with Shift, degrees. */
const KEY_DEG = [1, 5] as const;
/** The preview: the weight on the deck, the hull let go 25° over every few seconds. */
const PREVIEW = { heelDeg: 25, everyS: 4 } as const;
/** Upright and still: within this of upright, degrees, and slower than this, rad/s. */
const STILL = { deg: 1, rate: 0.05 } as const;

type Motion = "held" | "upright" | "on_edge" | "loll" | "keel_up" | "capsizing" | "rolling";

function motionOf(f: ShipFigures, phi: number, rate: number, held: boolean): Motion {
  if (held) return "held";
  const heel = Math.abs(deg(folded(phi)));
  const still = Math.abs(rate) < STILL.rate;
  if (heel > 150 && still) return "keel_up";
  if (heel < STILL.deg && still) return f.gm_m > 0 ? "upright" : "on_edge";
  if (f.loll_deg !== null && Math.abs(heel - f.loll_deg) < STILL.deg && still) return "loll";
  if (heel > (f.vanishing_deg ?? 180)) return "capsizing";
  return "rolling";
}

/**
 * The ship that rights itself (`experiments.ship`): a box hull in a basin, its
 * heel stepped by the browser port (`simulate/ship.ts`, held to the engine by
 * `simulate.test.ts`); the reader's hand tilts it and moves its weight up and
 * down. No route.
 */
export function ShipPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ship;
  const [build, setBuild] = useState<Build | null>(null);
  const [heightHere, setHeight] = useState<number | null>(null);
  const shown: Build | null =
    build ?? (data ? { hull: data.hull, weightKg: data.weight.mass_kg, damping: data.damping_per_s } : null);
  const height = heightHere ?? data?.weight.height_m ?? null;
  // A check case's "Set it up": the beam, the weight and the damping here;
  // the play, built anew for them or already on them, sets the weight's
  // height and the heel it lets go at.
  useTakeCheckRequest("ship", shown, (setting, current) => {
    const beam = settingNumber(setting, "beam_m", current.hull.beam_m);
    const kg = settingNumber(setting, "weight_kg", current.weightKg);
    const damping = settingNumber(setting, "damping_per_s", current.damping);
    if (beam !== current.hull.beam_m || kg !== current.weightKg || damping !== current.damping) {
      setBuild({ hull: { ...current.hull, beam_m: beam }, weightKg: kg, damping });
    }
  });
  const weight = shown && height !== null ? { mass_kg: shown.weightKg, height_m: height } : null;
  return (
    <ExhibitFrame
      exhibit="ship"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ship.at.basin")}</p>
          <p>{t("experiments.ship.at.low")}</p>
          <p>{t("experiments.ship.at.high")}</p>
        </>
      }
      whatHappens={<ShipModel />}
      computed={<ShipComputed />}
      sweetSpot={
        shown && weight ? (
          <ShipTrick hull={shown.hull} weightKg={shown.weightKg} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !shown || !weight ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new hull, weight or damping starts again upright. */}
          <ShipPlay key={JSON.stringify(shown)} build={shown} height={weight.height_m} onHeight={(h) => setHeight(h)} />
          <ShipBuild build={shown} weight={weight} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The hull let go over and over, rocking back upright. */
export function ShipPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ship;
  return data ? (
    <ShipPlay
      build={{ hull: data.hull, weightKg: data.weight.mass_kg, damping: data.damping_per_s }}
      height={data.weight.height_m}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

function ShipPlay({
  build,
  height,
  onHeight,
  preview = false,
  paused = false,
}: { build: Build; height: number; onHeight?: (height: number) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { hull, weightKg, damping } = build;
  const weight: Weight = { mass_kg: weightKg, height_m: height };
  const f = useMemo(() => figures(hull, { mass_kg: weightKg, height_m: height }), [hull, weightKg, height]);
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const startPhi = preview ? rad(PREVIEW.heelDeg) : 0;
  const sim = useRef({ phi: startPhi, rate: 0, owed: 0, clock: 0, held: false });
  const [frame, setFrame] = useState({ phi: startPhi, rate: 0, held: false });
  // The weight as the hand last set it, for the frame loop, which may run
  // before React has drawn the new height.
  const latest = useRef(weight);
  useLayoutEffect(() => {
    latest.current = { mass_kg: weightKg, height_m: height };
  }, [weightKg, height]);

  // A case's heel, once the page's build and weight are the case's.
  useCheckSetting("ship", (setting) => {
    if (preview) return false;
    if (
      settingNumber(setting, "beam_m", hull.beam_m) !== hull.beam_m ||
      settingNumber(setting, "weight_kg", weightKg) !== weightKg ||
      settingNumber(setting, "damping_per_s", damping) !== damping
    ) {
      return false;
    }
    const raised = settingNumber(setting, "weight_m", height);
    onHeight?.(raised);
    latest.current = { mass_kg: weightKg, height_m: raised };
    const phi = rad(settingNumber(setting, "heel_deg", 0));
    sim.current = { phi, rate: 0, owed: 0, clock: 0, held: false };
    setFrame({ phi, rate: 0, held: false });
    setRunning(true);
    return true;
  });

  useFrameLoop(running, (dt) => {
    const m = sim.current;
    if (m.held) return;
    m.owed += (dt * speed) / STEP_S;
    const steps = Math.floor(m.owed);
    m.owed -= steps;
    for (let k = 0; k < steps; k++) {
      [m.phi, m.rate] = step(hull, latest.current, damping, m.phi, m.rate);
      m.clock += STEP_S;
      if (preview && m.clock >= PREVIEW.everyS) {
        m.clock = 0;
        m.phi = rad(PREVIEW.heelDeg);
        m.rate = 0;
      }
    }
    setFrame({ phi: m.phi, rate: m.rate, held: false });
  });

  const view = <BasinView hull={hull} weight={weight} phi={frame.phi} />;
  if (preview) return view;

  const hold = (phi: number) => {
    sim.current = { ...sim.current, phi, rate: 0, owed: 0, held: true };
    setFrame({ phi, rate: 0, held: true });
  };
  const letGo = () => {
    sim.current = { ...sim.current, held: false };
    setFrame({ phi: sim.current.phi, rate: 0, held: false });
    setRunning(true);
  };
  const push = () => {
    sim.current = { ...sim.current, phi: rad(PUSH_DEG), rate: 0, owed: 0, held: false };
    setFrame({ phi: rad(PUSH_DEG), rate: 0, held: false });
    setRunning(true);
  };
  const upright = () => {
    sim.current = { ...sim.current, phi: 0, rate: 0, owed: 0, held: false };
    setFrame({ phi: 0, rate: 0, held: false });
  };
  const key = (e: KeyboardEvent<SVGElement>) => {
    const by = rad(KEY_DEG[e.shiftKey ? 1 : 0]);
    if (e.key === "ArrowRight" || e.key === "ArrowUp") hold(sim.current.phi + by);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") hold(sim.current.phi - by);
    else return;
    e.preventDefault();
  };
  const motion = motionOf(f, frame.phi, frame.rate, frame.held);
  return (
    <WidgetCard
      title={t("experiments.ship.play.title")}
      hint={t("experiments.ship.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={push}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.ship.play.push")}
          </Button>
          <IconAction
            icon={RotateCcw}
            label={t("experiments.ship.play.upright")}
            variant="secondary"
            onClick={upright}
          />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.ship.play.weight")}
            unit="cm"
            value={height * 100}
            min={KEEL_M * 100}
            max={MAST_M * 100}
            step={0.5}
            digits={1}
            hint={t("experiments.ship.play.weight_hint")}
            onChange={(cm) => onHeight?.(Math.round(cm * 10) / 1000)}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <BasinView hull={hull} weight={weight} phi={frame.phi} onTilt={hold} onLetGo={letGo} onKey={key} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ship.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p
            className={`text-sm font-medium ${motion === "upright" ? "text-primary" : "text-secondary"}`}
            role="status"
          >
            {t(`experiments.ship.play.motion.${motion}`)}
          </p>
          <Figures
            tiles={[
              {
                key: "heel",
                label: t("experiments.ship.play.heel"),
                value: deg(folded(frame.phi)),
                digits: 0,
                unit: "°",
              },
              {
                key: "arm",
                label: t("experiments.ship.play.arm"),
                value: rightingArmM(hull, weight, frame.phi) * 100,
                digits: 1,
                unit: "cm",
              },
              { key: "gm", label: t("experiments.ship.play.gm"), value: f.gm_m * 100, digits: 1, unit: "cm" },
              {
                key: "period",
                label: t("experiments.ship.play.period"),
                value: f.period_s,
                digits: 2,
                unit: "s",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
