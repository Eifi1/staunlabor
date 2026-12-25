import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DrainingVesselRequest } from "@/shared/types";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/vessel";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, filled, jetRange, outflow, type Draining, type DrainingVessel } from "./simulate/vessel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VesselBuild, VesselComputed, VesselModel, VesselTrick } from "./vessel-sections";
import { VesselView } from "./vessel-views";

/** Real time, as at the exhibit, and two quicker: the tube takes a minute. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];

/** The preview pulls every plug at once, lets the tube run down to its lowest
 *  hole this much faster than real time, holds it there and fills it again. */
const PREVIEW_SPEED = 8;
const PREVIEW_HOLD_S = 1.5;

/** The holes' heights in centimetres, as the page names them. */
const cm = (m: number) => Math.round(m * 100);

/**
 * The draining vessel (`experiments.vessel`): a tube of water whose plugs the
 * reader pulls and puts back, its level stepped by the browser port
 * (`simulate/vessel.ts`, held to the engine by `simulate.test.ts`) and its
 * jets thrown at Torricelli's speed. No route.
 */
/** The build a check case's setting asks for, the rest as `vessel`. */
function vesselOf(vessel: DrainingVessel, setting: CheckSetting): DrainingVessel {
  return {
    ...vessel,
    diameter_m: settingNumber(setting, "diameter_m", vessel.diameter_m),
    fill_m: settingNumber(setting, "fill_m", vessel.fill_m),
    hole_diameter_m: settingNumber(setting, "hole_diameter_m", vessel.hole_diameter_m),
    discharge: settingNumber(setting, "discharge", vessel.discharge),
    stand_m: settingNumber(setting, "stand_m", vessel.stand_m),
  };
}

export function VesselPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<DrainingVesselRequest | null>(null);
  const vessel = build ?? defaults.data?.vessel ?? null;
  // A check case's "Set it up": the build here, which fills the tube anew; the
  // play, built anew for it or already on it, pulls the case's plugs.
  useTakeCheckRequest("vessel", vessel, (setting, current) => {
    const next = vesselOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="vessel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vessel.at.build")}</p>
          <p>{t("experiments.vessel.at.drain")}</p>
          <p>{t("experiments.vessel.at.origin")}</p>
        </>
      }
      whatHappens={<VesselModel />}
      computed={<VesselComputed />}
      sweetSpot={
        vessel ? <VesselTrick vessel={vessel} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !vessel ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new build is a new filling: every plug back in. */}
          <VesselPlay key={JSON.stringify(vessel)} vessel={vessel} />
          <VesselBuild vessel={vessel} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The tube filled, every plug pulled, run down and filled again. */
export function VesselPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const vessel = defaults.data?.vessel;
  return vessel ? <VesselPlay vessel={vessel} preview paused={paused} /> : <PreviewPending />;
}

interface Sim {
  state: Draining;
  clock: number;
  started: boolean;
  /** When the depth over the lowest hole fell past half, once it has. */
  halvedS: number | null;
  /** The preview's wait at the bottom before it fills again. */
  heldS: number;
}

function VesselPlay({ vessel, preview = false, paused = false }: { vessel: DrainingVessel } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const closed = vessel.holes_m.map(() => false);
  const sim = useRef<Sim>({ state: filled(vessel), clock: 0, started: false, halvedS: null, heldS: 0 });
  const [opened, setOpened] = useState<boolean[]>(() => (preview ? vessel.holes_m.map(() => true) : closed));
  const plugs = useRef<boolean[]>(opened);
  const [view, setView] = useState({
    level: vessel.fill_m,
    clock: 0,
    halvedS: null as number | null,
    started: false,
  });
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const lowest = vessel.holes_m[0];
  const half = lowest + (vessel.fill_m - lowest) / 2;

  const show = () =>
    setView({
      level: sim.current.state.level_m,
      clock: sim.current.clock,
      halvedS: sim.current.halvedS,
      started: sim.current.started,
    });
  const setPlugs = (next: boolean[]) => {
    plugs.current = next;
    setOpened(next);
  };
  const refill = () => {
    sim.current = { state: filled(vessel), clock: 0, started: false, halvedS: null, heldS: 0 };
    show();
  };

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (preview) s.started = true;
    if (!s.started) return;
    if (preview && s.state.level_m <= lowest) {
      s.heldS += dt;
      if (s.heldS > PREVIEW_HOLD_S) refill();
      return;
    }
    s.clock += dt * speed;
    s.state = advance(vessel, s.state, plugs.current, s.clock);
    if (s.halvedS === null && s.state.level_m <= half) s.halvedS = s.clock;
    show();
  });

  // The case's run: the tube full, the case's plugs pulled, the clock from naught.
  useCheckSetting("vessel", (setting) => {
    if (preview || !sameBuild(vesselOf(vessel, setting), vessel)) return false;
    refill();
    setPlugs(vessel.holes_m.map((_, i) => setting.open === "all" || i === 0));
    sim.current.started = true;
    show();
    setRunning(true);
    return true;
  });

  // A plug pulled or put back: the first one pulled starts the clock.
  const toggle = (hole: number) => {
    setPlugs(plugs.current.map((o, i) => (i === hole ? !o : o)));
    sim.current.started = true;
    show();
    setRunning(true);
  };

  const views = (
    <VesselView vessel={vessel} level={view.level} opened={opened} onToggle={preview ? undefined : toggle} />
  );
  if (preview) return views;

  const flow = outflow(vessel, view.level, opened);
  const farthest = Math.max(0, ...vessel.holes_m.map((y, i) => (opened[i] ? jetRange(vessel, view.level, y) : 0)));
  return (
    <WidgetCard
      title={t("experiments.vessel.play.title")}
      hint={t("experiments.vessel.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onRunningChange={setRunning}
            onClick={() => {
              setPlugs(closed);
              refill();
            }}
            labels={{ restart: t("experiments.vessel.play.refill") }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vessel.play.caption", {
                diameter: formatNumber(vessel.diameter_m * 100, 0, locale),
                hole: formatNumber(vessel.hole_diameter_m * 1000, 1, locale),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <div className="space-y-2">
            <p className="text-sm text-secondary">{t("experiments.vessel.play.plugs")}</p>
            <div className="flex flex-wrap gap-2">
              {[...vessel.holes_m.keys()].reverse().map((i) => (
                <Button
                  key={i}
                  size="sm"
                  variant={opened[i] ? "accent" : "secondary"}
                  aria-pressed={opened[i]}
                  onClick={() => toggle(i)}
                >
                  {t("experiments.vessel.play.hole", { height: cm(vessel.holes_m[i]) })}
                </Button>
              ))}
            </div>
          </div>
          {!view.started && (
            <p className="text-sm text-secondary" role="status">
              {t("experiments.vessel.play.full", { fill: cm(vessel.fill_m) })}
            </p>
          )}
          <Figures
            tiles={[
              { key: "time", label: t("experiments.vessel.play.time"), value: view.clock, digits: 1, unit: "s" },
              {
                key: "level",
                label: t("experiments.vessel.play.level"),
                value: view.level * 100,
                digits: 1,
                unit: "cm",
              },
              { key: "flow", label: t("experiments.vessel.play.flow"), value: flow, digits: 2, unit: "l/min" },
              { key: "jet", label: t("experiments.vessel.play.jet"), value: farthest, digits: 2, unit: "m" },
              {
                key: "halved",
                label: t("experiments.vessel.play.halved", { height: formatNumber(half * 100, 1, locale) }),
                value: view.halvedS,
                digits: 1,
                unit: "s",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
