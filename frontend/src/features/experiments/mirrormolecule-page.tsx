import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MirrormoleculeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mirrormolecule";
import { ExhibitFrame } from "./exhibit-frame";
import { MirrormoleculeComputed, MirrormoleculeModel, MirrormoleculeTrick } from "./mirrormolecule-sections";
import { NeighbourList, TwinsView } from "./mirrormolecule-views";
import { startsRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  GRIPS,
  MOLECULES,
  MOST_TILT_DEG,
  MOST_TURN_DEG,
  NEAR_DEG,
  type MoleculeName,
  type Pose,
  type RightOne,
  type Setup,
} from "./simulate/mirrormolecule";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** From one grip to the next in so many seconds. */
const TURN_S = 0.8;
/** The preview: each grip so many seconds, the turn to it among them. */
const PREVIEW_GRIP_S = 2.2;

/** The shorter way round from one angle to another, `share` of it gone. */
function angleBetween(from: number, to: number, share: number): number {
  const way = ((((to - from + 180) % 360) + 360) % 360) - 180;
  const angle = from + share * way;
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}

/** Between two poses, slow at both ends; at the end exactly the second. */
function poseBetween(from: Pose, to: Pose, share: number): Pose {
  if (share >= 1) return to;
  const gone = share * share * (3 - 2 * share);
  return {
    turn_deg: angleBetween(from.turn_deg, to.turn_deg, gone),
    tilt_deg: from.tilt_deg + gone * (to.tilt_deg - from.tilt_deg),
    roll_deg: angleBetween(from.roll_deg, to.roll_deg, gone),
  };
}

/**
 * Caraway and mint, mirrored (`experiments.mirrormolecule`): a carbon atom with four neighbours
 * and its image in the mirror, which the reader turns to lay the one on the other. From the
 * browser port (`simulate/mirrormolecule.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function MirrormoleculePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mirrormolecule as MirrormoleculeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="mirrormolecule"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mirrormolecule.at.hands")}</p>
          <p>{t("experiments.mirrormolecule.at.play")}</p>
          <p>{t("experiments.mirrormolecule.at.model")}</p>
        </>
      }
      whatHappens={<MirrormoleculeModel />}
      computed={<MirrormoleculeComputed />}
      sweetSpot={<MirrormoleculeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MirrormoleculePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Mint beside caraway, taken into one grip after the other, for the overview. */
export function MirrormoleculePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mirrormolecule as MirrormoleculeRequest | undefined;
  return start ? <MirrormoleculeLoop start={start} paused={paused} /> : <PreviewPending />;
}

function MirrormoleculeLoop({ start, paused }: { start: Setup } & PreviewProps) {
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((now) => now + dt));
  const round = Math.floor(clock / PREVIEW_GRIP_S);
  const from = GRIPS[Math.max(0, round - 1) % GRIPS.length];
  const pose = poseBetween(from, GRIPS[round % GRIPS.length], (clock - round * PREVIEW_GRIP_S) / TURN_S);
  return <TwinsView setup={{ ...start, ...pose }} />;
}

/** How many neighbours lie on their like, and what that means. */
function Status({ setup, fits }: { setup: Setup; fits: number }) {
  const { t } = useTranslation();
  const handed = new Set(MOLECULES[setup.molecule]).size === 4;
  const meaning = () => {
    if (fits === 4) return setup.right === "copy" ? "same" : "own_image";
    return handed && setup.right === "mirror" && fits === 2 ? "swapped" : null;
  };
  const key = meaning();
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t("experiments.mirrormolecule.play.status.fits", { n: String(fits) })}
      {key && ` ${t(`experiments.mirrormolecule.play.status.${key}`)}`}
    </p>
  );
}

/** The three angles, what fits and the figures, beside the view. */
function Controls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.mirrormolecule.play.${key}`, o);
  const shown = figures(setup);
  const angles = [
    { key: "turn_deg", most: MOST_TURN_DEG },
    { key: "tilt_deg", most: MOST_TILT_DEG },
    { key: "roll_deg", most: MOST_TURN_DEG },
  ] as const;
  return (
    <>
      {angles.map(({ key, most }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="°"
          value={setup[key]}
          min={-most}
          max={most}
          step={1}
          digits={0}
          onChange={(v) => onSetup({ ...setup, [key]: Math.max(-most, Math.min(most, v)) })}
        />
      ))}
      <Status setup={setup} fits={shown.fits} />
      <Figures
        tiles={[
          {
            key: "fits",
            label: p("fits_tile"),
            value: shown.fits,
            digits: 0,
            note: p("fits_note", { deg: String(NEAR_DEG) }),
          },
          { key: "apart", label: p("apart_tile"), value: shown.apart, digits: 2, note: p("apart_note") },
          { key: "left", label: p("left_tile"), value: shown.left_hand, digits: 2 },
          { key: "right", label: p("right_tile"), value: shown.right_hand, digits: 2 },
        ]}
      />
    </>
  );
}

/** Which molecule stands on the left, and what on the right. */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mirrormolecule.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("molecule")}
        labelPlacement="above"
        size="sm"
        value={setup.molecule}
        onChange={(molecule: MoleculeName) => onSetup({ ...setup, molecule })}
        options={[
          { value: "carvone", label: p("carvone") },
          { value: "alanine", label: p("alanine") },
          { value: "glycine", label: p("glycine") },
        ]}
      />
      <ToggleGroup
        label={p("right")}
        labelPlacement="above"
        size="sm"
        value={setup.right}
        onChange={(right: RightOne) => onSetup({ ...setup, right })}
        options={[
          { value: "mirror", label: p("mirror") },
          { value: "copy", label: p("copy") },
        ]}
      />
    </div>
  );
}

function MirrormoleculePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  /** Which of the twelve grips the button took last. */
  const [grip, setGrip] = useState(0);
  const [way, setWay] = useState<{ from: Pose; to: Pose; share: number } | null>(null);

  useFrameLoop(way !== null, (dt) => {
    if (!way) return;
    const share = way.share + dt / TURN_S;
    setSetup({ ...setup, ...poseBetween(way.from, way.to, share) });
    setWay(share < 1 ? { ...way, share } : null);
  });

  /** The reader's own setting ends a turn under way. */
  const set = (next: Setup) => {
    setWay(null);
    setSetup(next);
  };
  const next = () => {
    const now = (grip + 1) % GRIPS.length;
    setGrip(now);
    if (!startsRunning()) return set({ ...setup, ...GRIPS[now] });
    const { turn_deg, tilt_deg, roll_deg } = setup;
    setWay({ from: { turn_deg, tilt_deg, roll_deg }, to: GRIPS[now], share: 0 });
  };
  const restart = () => {
    set(start);
    setGrip(0);
  };

  // A check case's "Set it up": its molecule, what stands on the right, and how it is turned.
  useCheckSetting("mirrormolecule", (setting) => {
    set({
      molecule: setting.molecule as MoleculeName,
      right: setting.right as RightOne,
      turn_deg: settingNumber(setting, "turn_deg", 0),
      tilt_deg: settingNumber(setting, "tilt_deg", 0),
      roll_deg: settingNumber(setting, "roll_deg", 0),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.mirrormolecule.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton onClick={restart} />
          <Button variant="secondary" size="sm" onClick={next}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} onSetup={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <TwinsView setup={setup} onTurn={(pose) => set({ ...setup, ...pose })} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <NeighbourList molecule={setup.molecule} />
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={set} />
        </div>
      </div>
    </WidgetCard>
  );
}
