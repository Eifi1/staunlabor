import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import {
  CompassComputed,
  CompassModel,
  CompassNumbers,
  CompassTrick,
  EnergyChart,
  TRACE_S,
  type Sample,
} from "./compass-sections";
import { DiscView } from "./compass-views";
import { CHECKS } from "./checks/compass";
import { ExhibitFrame } from "./exhibit-frame";
import { useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LATTICES,
  MAX_SPACING_M,
  MIN_SPACING_M,
  arrangementEnergy,
  buffers,
  earthEps,
  fastestSpin,
  figures,
  groundEps,
  mutualEps,
  northShare,
  pairs,
  stepNeedles,
  stir,
  unitJ,
  type Buffers,
  type Disc,
  type Lattice,
  type Magnet,
  type Pairs,
} from "./simulate/compass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The chart keeps a point every this many seconds. */
const SAMPLE_S = 0.1;
/** At rest to the eye: no needle turns faster than this, rad/s. */
const AT_REST = 0.1;
/** A frame longer than this (a tab in the background) is stepped as this long. */
const LONGEST_FRAME_S = 0.1;
/** The preview stirs again once the needles have rested this long. */
const PREVIEW_REST_S = 3;
/** The spacing slider, cm. */
const SPACING_CM = { min: MIN_SPACING_M * 100, max: MAX_SPACING_M * 100, step: 0.5 } as const;

interface Sim {
  p: Pairs;
  /** The spacing `p` was laid out for: a new one moves the pivots apart and
   *  keeps every needle's direction and spin. */
  spacing: number;
  east: Float64Array;
  north: Float64Array;
  spin: Float64Array;
  work: Buffers;
  /** Since the stir, s; and since the needles came to rest, s. */
  clock: number;
  resting: number;
  samples: Sample[];
}

/** What the drawing and the figures show of a frame. */
interface Frame {
  east: Float64Array;
  north: Float64Array;
  clock: number;
  mutual: number;
  earth: number;
  share: number;
  fastest: number;
  samples: Sample[];
}

/** The disc stirred from `seed`, every needle at rest. */
function freshSim(disc: Disc, seed: number): Sim {
  const p = pairs(disc);
  const n = stir(p.count, seed);
  const sim: Sim = {
    p,
    spacing: disc.spacing_m,
    east: Float64Array.from(n.east),
    north: Float64Array.from(n.north),
    spin: new Float64Array(p.count),
    work: buffers(p.count),
    clock: 0,
    resting: 0,
    samples: [],
  };
  sim.samples.push({ t: 0, mutual: mutualEps(p, sim.east, sim.north, disc.spacing_m) });
  return sim;
}

function frameOf(sim: Sim, disc: Disc): Frame {
  return {
    east: Float64Array.from(sim.east),
    north: Float64Array.from(sim.north),
    clock: sim.clock,
    mutual: mutualEps(sim.p, sim.east, sim.north, disc.spacing_m),
    earth: earthEps(sim.p, sim.east, sim.north, disc.spacing_m),
    share: northShare(sim.east, sim.north),
    fastest: fastestSpin(sim.spin),
    samples: sim.samples,
  };
}

/** One frame of the play: the needles stepped `dt` with the magnet where it
 *  is, a point for the chart every `SAMPLE_S`, the last `TRACE_S` kept. */
function stepSim(sim: Sim, disc: Disc, dt: number, magnet: Magnet | null): void {
  const h = Math.min(dt, LONGEST_FRAME_S);
  if (sim.spacing !== disc.spacing_m) {
    sim.p = pairs(disc);
    sim.spacing = disc.spacing_m;
  }
  stepNeedles(sim.p, sim.east, sim.north, sim.spin, h, magnet, sim.work);
  sim.clock += h;
  sim.resting = magnet === null && fastestSpin(sim.spin) < AT_REST ? sim.resting + h : 0;
  const last = sim.samples[sim.samples.length - 1];
  if (sim.clock - last.t >= SAMPLE_S) {
    const kept = sim.samples.filter((s) => s.t >= sim.clock - TRACE_S);
    sim.samples = [...kept, { t: sim.clock, mutual: mutualEps(sim.p, sim.east, sim.north, disc.spacing_m) }];
  }
}

/** The disc a check case's setting asks for, the rest as `disc`. */
function discOf(disc: Disc, setting: CheckSetting): Disc {
  const lattice = LATTICES.find((name) => name === setting.lattice) ?? disc.lattice;
  return { lattice, spacing_m: settingNumber(setting, "spacing_m", disc.spacing_m) };
}

/**
 * The compass needles (`experiments.compass`): some two hundred compass
 * needles on a disc, every one turned by every other, the Earth and the hand
 * magnet, stepped by the browser port (`simulate/compass.ts`, held to the
 * engine bit for bit by `simulate.test.ts`). No route.
 */
export function CompassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Disc | null>(null);
  // Each stir a new seed: the page's first is 1.
  const [seed, setSeed] = useState(1);
  const held = useHeld();
  const disc: Disc | null = chosen ?? defaults.data?.compass ?? null;
  const f = useMemo(() => (disc ? figures(disc) : null), [disc]);
  // A check case's "Set it up": its lattice and spacing, stirred anew.
  useCheckSetting("compass", (setting) => {
    if (!disc) return false;
    setChosen(discOf(disc, setting));
    setSeed((s) => s + 1);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="compass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.compass.at.disc")}</p>
          <p>{t("experiments.compass.at.stir")}</p>
        </>
      }
      whatHappens={<CompassModel />}
      computed={<CompassComputed />}
      sweetSpot={disc && f ? <CompassTrick disc={disc} f={f} /> : null}
    >
      {defaults.isPending || !disc || !f ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CompassPlay
            key={`${disc.lattice}-${seed}`}
            disc={disc}
            seed={seed}
            held={held}
            onDisc={setChosen}
            onStir={() => setSeed((s) => s + 1)}
          />
          <CompassNumbers disc={disc} f={f} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's disc stirred and settling, stirred again once it has rested. */
export function CompassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const disc = defaults.data?.compass;
  const [seed, setSeed] = useState(1);
  return disc ? (
    <CompassPlay key={seed} disc={disc} seed={seed} preview paused={paused} onStir={() => setSeed((s) => s + 1)} />
  ) : (
    <PreviewPending />
  );
}

/** The play: the sim in a ref, stepped each frame, and what it shows in
 *  state; `onFrame` hears the time since the stir and how long they have rested. */
function useCompass(disc: Disc, seed: number, running: boolean, onFrame: (clock: number, resting: number) => void) {
  const sim = useRef<Sim | null>(null);
  const magnetHeld = useRef<Magnet | null>(null);
  const [frame, setFrame] = useState<Frame>(() => frameOf(freshSim(disc, seed), disc));
  const [magnet, setMagnet] = useState<Magnet | null>(null);
  useFrameLoop(running, (dt) => {
    sim.current ??= freshSim(disc, seed);
    stepSim(sim.current, disc, dt, magnetHeld.current);
    onFrame(sim.current.clock, sim.current.resting);
    setFrame(frameOf(sim.current, disc));
  });
  const hold = (next: Magnet | null) => {
    magnetHeld.current = next;
    setMagnet(next);
  };
  return { frame, magnet, hold };
}

function CompassPlay({
  disc,
  seed,
  held,
  onDisc,
  onStir,
  preview = false,
  paused = false,
}: {
  disc: Disc;
  seed: number;
  held?: Held;
  onDisc?: (next: Disc) => void;
  onStir: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const restAt = useRef(0);
  const { frame, magnet, hold } = useCompass(disc, seed, running, (clock, resting) => {
    if (!preview && held && !held.shown && resting > 0 && clock > 1) held.show();
    if (preview && resting >= PREVIEW_REST_S && restAt.current === 0) {
      restAt.current = 1;
      onStir();
    }
  });
  const lines = useMemo(
    () => ({ ground: groundEps(disc.lattice), north: arrangementEnergy(disc.lattice, "north").mutual_eps }),
    [disc.lattice],
  );
  const c = (key: string, values?: Record<string, string>) => t(`experiments.compass.play.${key}`, values);
  const share = formatNumber(frame.share * 100, 0, locale);
  const label = c("view", { needles: String(frame.east.length), share });
  if (preview) return <DiscView disc={disc} east={frame.east} north={frame.north} magnet={null} label={label} />;
  const status =
    magnet !== null
      ? c("magnet_status")
      : frame.fastest < AT_REST && frame.clock > 1
        ? c("rest", { share })
        : c("turning");
  const tiles: Tile[] = [
    { key: "time", label: c("time"), value: frame.clock, digits: 1, unit: "s" },
    { key: "mutual", label: c("mutual"), value: frame.mutual, digits: 2, unit: "ε" },
    { key: "earth", label: c("earth"), value: frame.earth, digits: 2, unit: "ε" },
    { key: "north", label: c("north"), value: frame.share * 100, digits: 0, unit: "%" },
  ];
  return (
    <WidgetCard
      title={c("title")}
      hint={c("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              onStir();
              setRunning(true);
            }}
            labels={{ restart: c("stir") }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={c("lattice")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={disc.lattice}
            onChange={(v: Lattice) => onDisc?.({ ...disc, lattice: v })}
            options={LATTICES.map((name) => ({ value: name, label: c(`lattices.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <DiscView disc={disc} east={frame.east} north={frame.north} magnet={magnet} onMagnet={hold} label={label} />
            <figcaption className="text-center text-caption text-muted">
              {c("caption", {
                spacing: formatNumber(disc.spacing_m * 100, 1, locale),
                unit: formatNumber(unitJ(disc.spacing_m) * 1e6, 3, locale),
              })}
            </figcaption>
          </figure>
          <p className="text-sm text-secondary" role="status">
            {status}
          </p>
          <EnergyChart samples={frame.samples} clock={frame.clock} ground={lines.ground} north={lines.north} />
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={c("spacing")}
            unit="cm"
            value={disc.spacing_m * 100}
            min={SPACING_CM.min}
            max={SPACING_CM.max}
            step={SPACING_CM.step}
            digits={1}
            hint={c("spacing_hint")}
            onChange={(cm) => onDisc?.({ ...disc, spacing_m: Math.round(cm * 10) / 1000 })}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}
