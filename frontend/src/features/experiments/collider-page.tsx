import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { ColliderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/collider";
import { ColliderComputed, ColliderModel, ColliderTrick } from "./collider-sections";
import { HitView, LadderView, energyParts, energyText } from "./collider-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BEAM_GEV, MADE_GEV, beamFor, figures, type CollisionFigures, type Setup, type Way } from "./simulate/collider";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds a collision takes on the drawing, and the preview rests on its end. */
const PACE = { hit: 2.4, rest: 2.6 } as const;
/** Two machines' beams, GeV: the Bevatron's and the LHC's. */
const MACHINES = { bevatron: 6.2, lhc: 6800 } as const;

/** A beam as the slider has it: four digits, within its ends. */
const beamOf = (gev: number) => Number(Math.min(BEAM_GEV[1], Math.max(BEAM_GEV[0], gev)).toPrecision(4));
/** The decimals a number has as it stands. */
const decimals = (value: number) => String(value).split(".")[1]?.length ?? 0;

/**
 * Head-on counts for more (`experiments.collider`): a fast proton meets one at rest, or one as fast that comes the other way, and what
 * each collision leaves for making new particles, from the browser port (`simulate/collider.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ColliderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.collider as ColliderRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="collider"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.collider.at.protons")}</p>
          <p>{t("experiments.collider.at.page")}</p>
        </>
      }
      whatHappens={<ColliderModel />}
      computed={<ColliderComputed />}
      sweetSpot={<ColliderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ColliderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One collision after another, head-on and with a proton at rest by turns, for the overview. */
export function ColliderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.collider as ColliderRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [{ setup, clock }, setPlay] = useState<{ setup: Setup; clock: number }>({
    setup: { ...start, way: "headon" },
    clock: 0,
  });
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => {
    const next = clock + dt / PACE.hit;
    const over = next > 1 + PACE.rest / PACE.hit;
    const way: Way = setup.way === "headon" ? "resting" : "headon";
    setPlay(over ? { setup: { ...setup, way }, clock: 0 } : { setup, clock: next });
  });
  return <HitView setup={setup} shown={shown} clock={Math.min(1, clock)} />;
}

/** What the reader is told: how much is free, and the heaviest of the five it is enough for. */
function useStatus(setup: Setup, shown: CollisionFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const heaviest = Object.keys(MADE_GEV)[shown.made - 1] ?? "none";
  const free = t(`experiments.collider.play.status.${setup.way}`, {
    beam: energyText(setup.beam_gev, locale),
    free: energyText(shown.free_gev, locale),
  });
  return `${free} ${t(`experiments.collider.play.enough.${heaviest}`)}`;
}

function ColliderTiles({ setup, shown }: { setup: Setup; shown: CollisionFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.collider.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "free", label: p("free_tile"), ...energyParts(shown.free_gev) },
        {
          key: "share",
          label: p("share_tile"),
          value: shown.share_pct,
          digits: shown.share_pct < 99.95 ? 1 : 0,
          unit: "%",
        },
        { key: "rival", label: p(`rival_tile_${setup.way}`), ...energyParts(shown.rival_gev) },
        { key: "half", label: p("half_tile"), value: shown.half_deg, digits: shown.half_deg < 10 ? 1 : 0, unit: "°" },
      ]}
    />
  );
}

function ColliderControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.collider.play.${key}`);
  const beam = (gev: number) => () => onChange({ beam_gev: beamOf(gev) });
  return (
    <>
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way: Way) => onChange({ way })}
        options={[
          { value: "resting", label: p("way_resting") },
          { value: "headon", label: p("way_headon") },
        ]}
      />
      <SliderField
        label={p("beam")}
        unit="GeV"
        value={setup.beam_gev}
        min={BEAM_GEV[0]}
        max={BEAM_GEV[1]}
        step={1}
        digits={decimals(setup.beam_gev)}
        readoutClassName="w-36"
        log
        hint={p("beam_hint")}
        onChange={(v) => onChange({ beam_gev: beamOf(v) })}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={beam(MACHINES.bevatron)}>
          {p("bevatron")}
        </Button>
        <Button variant="secondary" size="sm" onClick={beam(MACHINES.lhc)}>
          {p("lhc")}
        </Button>
        {/* Up to the next whole GeV: a little short would not do. */}
        <Button
          variant="secondary"
          size="sm"
          onClick={beam(
            setup.way === "headon" ? beamFor("headon", MADE_GEV.higgs) : Math.ceil(beamFor("resting", MADE_GEV.higgs)),
          )}
        >
          {p("higgs")}
        </Button>
      </div>
    </>
  );
}

function ColliderPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.collider.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // The page opens on a collision done, so that the slider at once shows what it does.
  const [clock, setClock] = useState(1);
  const shown = useMemo(() => figures(setup), [setup]);
  const says = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = Math.min(1, clock + dt / PACE.hit);
    setClock(next);
    if (next >= 1) setRunning(false);
  });

  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": the collision done.
  useCheckSetting("collider", (setting) => {
    setRunning(false);
    change({
      way: setting.way === "headon" ? "headon" : "resting",
      beam_gev: beamOf(settingNumber(setting, "beam_gev", setup.beam_gev)),
    });
    setClock(1);
    return true;
  });

  /** Lets the protons fly, from the start once they have met; for a reader who asked for reduced motion the collision is done at once. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(1);
      return;
    }
    if (on && clock >= 1) setClock(0);
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < 1} onRunningChange={run} />
          {/* For reduced motion the protons wait at their start until Run shows the collision done. */}
          <RestartButton onClick={() => setClock(0)} onRunningChange={(on) => setRunning(on && startsRunning())} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <HitView setup={setup} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.collider.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <LadderView way={setup.way} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.collider.ladder.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <ColliderControls setup={setup} onChange={change} />
          <ColliderTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
