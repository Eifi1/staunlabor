import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { FourColoursRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fourcolours";
import { ExhibitFrame } from "./exhibit-frame";
import { Brushes, FourColoursColumn } from "./fourcolours-column";
import { MapView, type Names } from "./fourcolours-map";
import { FourColoursComputed, FourColoursModel, FourColoursTrick } from "./fourcolours-sections";
import {
  advanced,
  atEnd,
  begun,
  mapped,
  setupFrom,
  sheetOf,
  startOf,
  touched,
  wipe,
  type Setup,
} from "./fourcolours-state";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CANTONS, MAPS, type MapName } from "./simulate/fourcolours";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Running, a step every so many seconds; the preview rests at the end for some of them. */
const BEAT_S = 0.45;
const PREVIEW_BEAT_S = 0.25;
const PREVIEW_HOLD = 12;
/** The seeds the shuffle goes through. */
const SEEDS = 10_000;

/** The cantons by name; the countries of the other maps by number. */
function useNames(map: MapName): Names {
  const { t } = useTranslation();
  return useCallback(
    (country) =>
      map === "swiss"
        ? { name: t(`experiments.fourcolours.cantons.${CANTONS[country]}`), short: CANTONS[country] }
        : { name: t("experiments.fourcolours.country", { n: String(country + 1) }), short: String(country + 1) },
    [t, map],
  );
}

/**
 * Four colours are enough (`experiments.fourcolours`): a map the reader paints
 * so that no two neighbours share a colour, or has painted, by a rule without a
 * second look or by a search that takes back, from the browser port
 * (`simulate/fourcolours.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function FourColoursPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fourcolours as FourColoursRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const opening = useMemo(() => (start ? startOf(start) : null), [start]);
  const setup = chosen ?? opening;
  return (
    <ExhibitFrame
      exhibit="fourcolours"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fourcolours.at.map")}</p>
          <p>{t("experiments.fourcolours.at.page")}</p>
          <p>{t("experiments.fourcolours.at.history")}</p>
        </>
      }
      whatHappens={<FourColoursModel />}
      computed={<FourColoursComputed />}
      sweetSpot={<FourColoursTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MapPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Switzerland painted in the order that needs no second look, over and over, for the overview. */
export function FourColoursPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fourcolours as FourColoursRequest | undefined;
  return start ? <PreviewMap start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewMap({ start, paused }: { start: FourColoursRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const setup = useMemo(() => begun({ ...startOf(start), way: "peeled" }), [start]);
  const sheet = useMemo(() => sheetOf(start), [start]);
  const names = useNames(start.name);
  const steps = Math.floor(clock / PREVIEW_BEAT_S) % (setup.painted.length + PREVIEW_HOLD);
  return <MapView sheet={sheet} colours={advanced(setup, steps).painted} names={names} net={false} />;
}

function MapPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fourcolours.play.${key}`);
  const { name, countries, seed } = setup;
  const sheet = useMemo(() => sheetOf({ name, countries, seed, colours: 4 }), [name, countries, seed]);
  const names = useNames(name);
  const [net, setNet] = useState(false);
  const [waited, setWaited] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const active = running && !atEnd(setup);
  useFrameLoop(active, (dt) => {
    const steps = Math.floor((waited + dt) / BEAT_S);
    setWaited(waited + dt - steps * BEAT_S);
    if (steps) onSetup(advanced(setup, steps));
  });
  /** Any change by hand ends the page's own painting. */
  const change = (next: Setup) => {
    setRunning(false);
    onSetup(next);
  };
  useCheckSetting("fourcolours", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });
  const run = (on: boolean) => {
    setWaited(0);
    setRunning(on);
    if (on && atEnd(setup)) onSetup(advanced(begun(setup), 1));
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={active}
            onRunningChange={run}
            started={!atEnd(setup)}
            labels={{ start: p("paint") }}
          />
          <RestartButton
            labels={{ restart: p("wipe") }}
            disabled={setup.painted.every((c) => c === 0)}
            onClick={() => change(wipe(setup))}
          />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("another")}
            onClick={() => change(mapped(setup, { name: "drawn", seed: name === "drawn" ? (seed + 1) % SEEDS : seed }))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("map")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={name}
            onChange={(next: MapName) => change(mapped(setup, { name: next }))}
            options={MAPS.map((map) => ({ value: map, label: p(`maps.${map}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <MapView
              sheet={sheet}
              colours={setup.painted}
              names={names}
              net={net}
              onPaint={(country) => change(touched(setup, country))}
            />
            <figcaption className="text-center text-caption text-muted">{p(`captions.${name}`)}</figcaption>
          </figure>
          <Brushes setup={setup} onBrush={(brush) => onSetup({ ...setup, brush })} />
        </div>
        <div className={SIDE.column}>
          <FourColoursColumn setup={setup} sheet={sheet} names={names} net={net} onNet={setNet} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
