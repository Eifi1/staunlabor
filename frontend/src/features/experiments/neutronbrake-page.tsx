import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NeutronbrakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/neutronbrake";
import { ExhibitFrame } from "./exhibit-frame";
import { NeutronbrakeComputed, NeutronbrakeModel, NeutronbrakeTrick } from "./neutronbrake-sections";
import { HitView, JourneyChart, energyText, threeDigits } from "./neutronbrake-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_SEED,
  NUCLEI,
  OFFSET,
  bounce,
  figures,
  journey,
  type NeutronFigures,
  type Nucleus,
  type Setup,
  type Way,
} from "./simulate/neutronbrake";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds a hit takes on the drawing, and the preview rests at the end of a way. */
const PACE = { hit: 1.8, rest: 3 } as const;

const NAMES = Object.keys(NUCLEI) as Nucleus[];
const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** Which hit a clock in hits is at, from 0, and how far into it: a whole number is the end of a hit, not the next one's start. */
const hitAt = (clock: number) => {
  const index = Math.max(0, Math.ceil(clock) - 1);
  return { index, phase: clock - index };
};
/** The hits done: one counts from the touch on, halfway. */
const hitsDone = (clock: number) => Math.floor(clock + 0.5);

/**
 * The neutron's brake (`experiments.neutronbrake`): a fast neutron bounces off one nucleus after another, by chance or aimed, until it
 * is as slow as the warmth around it, from the browser port (`simulate/neutronbrake.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function NeutronbrakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neutronbrake as NeutronbrakeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="neutronbrake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.neutronbrake.at.neutron")}</p>
          <p>{t("experiments.neutronbrake.at.page")}</p>
        </>
      }
      whatHappens={<NeutronbrakeModel />}
      computed={<NeutronbrakeComputed />}
      sweetSpot={<NeutronbrakeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NeutronbrakePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One neutron after another braked by hydrogen, each drawn anew, for the overview. */
export function NeutronbrakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neutronbrake as NeutronbrakeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [{ setup, clock }, setPlay] = useState({ setup: start, clock: 0 });
  const energies = useMemo(() => journey(setup), [setup]);
  const total = energies.length - 1;
  useFrameLoop(running, (dt) => {
    const next = clock + dt / PACE.hit;
    const over = next > total + PACE.rest / PACE.hit;
    setPlay(over ? { setup: { ...setup, seed: (setup.seed + 1) % MOST_SEED }, clock: 0 } : { setup, clock: next });
  });
  return <HitView setup={setup} energies={energies} {...hitAt(Math.min(total, clock))} />;
}

/** What the reader is told: how many hits, and what they have left of the neutron's energy and speed. */
function useStatus(shown: NeutronFigures, startSpeed: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.neutronbrake.play.status.${shown.state}`, {
    hits: formatNumber(shown.hits, 0, locale),
    total: formatNumber(shown.total, 0, locale),
    energy: energyText(shown.energy_ev, locale),
    speed: threeDigits(shown.speed_km_s, locale),
    share: threeDigits((100 * shown.speed_km_s) / startSpeed, locale),
  });
}

function NeutronbrakeTiles({ setup, shown }: { setup: Setup; shown: NeutronFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neutronbrake.play.${key}`);
  const aimed = setup.way === "aimed";
  const loss = 100 * (aimed ? 1 - bounce(NUCLEI[setup.nucleus], setup.offset).kept : shown.mean_loss);
  return (
    <Figures
      tiles={[
        {
          key: "loss",
          label: p(aimed ? "loss_aimed_tile" : "loss_tile"),
          value: loss,
          digits: loss < 10 ? 2 : 0,
          unit: "%",
        },
        { key: "total", label: p("total_tile"), value: shown.total, digits: 0, unit: "" },
        // What chance gives; an aimed way has no average.
        { key: "mean", label: p("mean_tile"), value: shown.mean_hits, digits: 1, unit: "", held: aimed },
      ]}
    />
  );
}

/** The choice of the nucleus, and of chance or an aim. */
function NeutronbrakeChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neutronbrake.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("nucleus")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.nucleus}
        onChange={(v: string) => onChange({ nucleus: NAMES.find((name) => name === v) ?? setup.nucleus })}
        options={NAMES.map((name) => ({ value: name, label: p(`nuclei.${name}`) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        value={setup.way}
        onChange={(way: Way) => onChange({ way })}
        options={[
          { value: "chance", label: p("way_chance") },
          { value: "aimed", label: p("way_aimed") },
        ]}
      />
      {setup.way === "aimed" && (
        <SliderField
          label={p("offset")}
          unit=""
          value={setup.offset}
          min={OFFSET[0]}
          max={OFFSET[1]}
          step={0.05}
          digits={2}
          hint={p("offset_hint")}
          onChange={(v) => onChange({ offset: clamp(v, OFFSET) })}
        />
      )}
    </>
  );
}

/** A case's setting taken over, where it names what the page has. */
function setupOf(setting: CheckSetting, now: Setup): Setup {
  return {
    nucleus: NAMES.find((name) => name === setting.nucleus) ?? now.nucleus,
    way: setting.way === "aimed" ? "aimed" : "chance",
    offset: settingNumber(setting, "offset", now.offset),
    seed: settingNumber(setting, "seed", now.seed),
    hits: settingNumber(setting, "hits", 0),
  };
}

function NeutronbrakePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.neutronbrake.play.${key}`);
  // Waits for Run, the neutron still on its way to the first nucleus.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(start.hits);
  const energies = useMemo(() => journey(setup), [setup]);
  const total = energies.length - 1;
  const shown = useMemo(() => figures({ ...setup, hits: hitsDone(clock) }, energies), [setup, energies, clock]);
  const first = useMemo(() => figures({ ...setup, hits: 0 }, energies), [setup, energies]);
  const says = useStatus(shown, first.speed_km_s);

  useFrameLoop(running, (dt) => {
    const next = Math.min(total, clock + dt / PACE.hit);
    setClock(next);
    if (next >= total) setRunning(false);
  });

  /** The clock set by hand: it stands. */
  const stand = (at: number) => {
    setRunning(false);
    setClock(at);
  };
  /** Another nucleus, aim or draw: a new neutron, from its start. */
  const change = (next: Partial<Setup>) => {
    stand(0);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up".
  useCheckSetting("neutronbrake", (setting) => {
    const next = setupOf(setting, setup);
    change({ ...next, hits: 0 });
    setClock(next.hits);
    return true;
  });

  /** Lets the hits go on, from the start once all are done; one whole hit at a time for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    const from = clock >= total ? 0 : clock;
    if (on && !startsRunning()) {
      stand(Math.floor(from) + 1);
      return;
    }
    if (on) setClock(from);
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < total} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            disabled={setup.way === "aimed"}
            onClick={() => change({ seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
          <Button variant="secondary" size="sm" onClick={() => stand(total)}>
            {p("end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <HitView setup={setup} energies={energies} {...hitAt(clock)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.neutronbrake.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <JourneyChart setup={setup} energies={energies} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.neutronbrake.journey.${setup.way === "aimed" ? "caption_aimed" : "caption"}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <NeutronbrakeChoices setup={setup} onChange={change} />
          <StatusLine
            room={{
              at: "experiments.neutronbrake.play.status",
              widest: {
                flying: {
                  hits: formatNumber(total, 0, locale),
                  energy: formatNumber(0.0888, 4, locale),
                  speed: threeDigits(first.speed_km_s, locale),
                  share: formatNumber(0.0888, 4, locale),
                },
              },
            }}
          >
            {says}
          </StatusLine>
          {/* A number typed while the clock runs would be overwritten by the next frame: the clock stops. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("hits")}
              unit=""
              value={shown.hits}
              min={0}
              max={total}
              step={1}
              digits={0}
              hint={p("hits_hint")}
              onChange={(v) => stand(clamp(Math.round(v), [0, total]))}
            />
          </div>
          <NeutronbrakeTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
