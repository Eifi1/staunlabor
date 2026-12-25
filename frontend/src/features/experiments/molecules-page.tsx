import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MoleculesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/molecules";
import { ExhibitFrame } from "./exhibit-frame";
import { between, closest, posed, type Frame, type Turn } from "./molecules-camera";
import { MoleculesComputed, MoleculesModel, MoleculesTrick } from "./molecules-sections";
import { MoleculeView } from "./molecules-views";
import { startsRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  deepest,
  LEAST_BONDS,
  LEAST_PUSH,
  look,
  MEASURED,
  MOST_LONE,
  MOST_PAIRS,
  MOST_PUSH,
  settle,
  step,
  thrown,
  weights,
  type Look,
  type Shell,
  type Vec3,
} from "./simulate/molecules";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Steps of the descent a second of the picture, and at most so many a frame. */
const STEPS_PER_S = 110;
const MOST_A_FRAME = 12;
/** Pushed no harder than this, the pairs lie still for the eye: the rest of the way is gone at once. */
const STILL = 2e-4;
/** The picture's frame goes over to the next molecule's in so many seconds. */
const EASE_S = 0.7;
/** Turned a little out of the plane, so that what stands in front and behind is seen. */
const TURN: Turn = { yaw: 24, pitch: 14 };
/** The molecules the reader can set by their formula, as bonds and lone pairs. */
const KNOWN = [
  ["CO₂", 2, 0],
  ["CH₄", 4, 0],
  ["NH₃", 3, 1],
  ["H₂O", 2, 2],
  ["SF₆", 6, 0],
  ["XeF₄", 4, 2],
] as const;
/** The preview's round: water, ammonia, methane, carbon dioxide, each so many seconds. */
const PREVIEW = { sets: [[2, 2], [3, 1], [4, 0], [2, 0]], each_s: 4, turn_deg_s: 14 } as const; // prettier-ignore

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The pairs under way: where they are, where they will come to rest, and how they are looked at. */
interface Scene {
  shell: Shell;
  places: readonly Vec3[];
  rest: readonly Vec3[];
  moving: boolean;
  from: Frame;
  to: Frame;
  /** How long ago the frame began to go over from `from` to `to`, seconds. */
  since_s: number;
}

const frameNow = ({ from, to, since_s }: Scene) => between(from, to, clamp(since_s / EASE_S, 0, 1));

/** The pairs lying where they push each other least. */
function atRest(shell: Shell): Scene {
  const { places } = deepest(shell);
  const frame = posed(places, shell.bonds);
  return { shell, places, rest: places, moving: false, from: frame, to: frame, since_s: EASE_S };
}

/** The same pairs and the reader's new ones at new places, about to fall; at once at rest for
 *  a reader who asked for reduced motion. */
function begun(before: Scene, shell: Shell, places: readonly Vec3[]): Scene {
  const rest = settle(places, weights(shell)).places;
  const to = posed(rest, shell.bonds);
  const seen = startsRunning();
  return {
    shell,
    places: seen ? places : rest,
    rest,
    moving: seen,
    from: seen ? frameNow(before) : to,
    to,
    since_s: 0,
  };
}

function advanced(scene: Scene, dt: number): Scene {
  const weighed = weights(scene.shell);
  let { places } = scene;
  let still = !scene.moving;
  for (let k = clamp(Math.round(dt * STEPS_PER_S), 1, MOST_A_FRAME); k > 0 && !still; k -= 1) {
    const next = step(places, weighed);
    places = next.places;
    still = next.hardest < STILL;
  }
  return { ...scene, places: still ? scene.rest : places, moving: !still, since_s: scene.since_s + dt };
}

/** The molecule and what the reader does to it. Every new pair comes in from a draw of its own. */
function useMolecule(start: Shell) {
  const [scene, setScene] = useState(() => atRest(start));
  const seed = useRef(1);

  const set = (shell: Shell) => {
    const { bonds, lone } = scene.shell;
    const keep = (from: number, now: number, wanted: number) => {
      const kept = scene.places.slice(from, from + Math.min(now, wanted));
      const more = wanted - kept.length;
      return more > 0 ? [...kept, ...thrown(more, (seed.current += 1))] : kept;
    };
    setScene(begun(scene, shell, [...keep(0, bonds, shell.bonds), ...keep(bonds, lone, shell.lone)]));
  };
  const toss = () => setScene(begun(scene, scene.shell, thrown(scene.places.length, (seed.current += 1))));
  const lay = (shell: Shell) => setScene(atRest(shell));
  const move = (dt: number) => setScene((now) => advanced(now, dt));
  return { scene, set, toss, lay, move, going: scene.moving || scene.since_s < EASE_S };
}

/**
 * Why water is bent (`experiments.molecules`): the pairs of electrons round an atom push each
 * other apart until they lie still; the reader sets how many hold an atom and how many none,
 * throws them anew and turns the molecule. From the browser port (`simulate/molecules.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MoleculesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.molecules as MoleculesRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="molecules"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.molecules.at.pairs")}</p>
          <p>{t("experiments.molecules.at.play")}</p>
          <p>{t("experiments.molecules.at.water")}</p>
        </>
      }
      whatHappens={<MoleculesModel />}
      computed={<MoleculesComputed />}
      sweetSpot={start && <MoleculesTrick push={start.push} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoleculesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Water, ammonia, methane and carbon dioxide fall into place one after the other, turning, for the overview. */
export function MoleculesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.molecules as MoleculesRequest | undefined;
  return start ? <MoleculesLoop start={start} paused={paused} /> : <PreviewPending />;
}

function MoleculesLoop({ start, paused }: { start: Shell } & PreviewProps) {
  const { scene, set, move } = useMolecule(start);
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => {
    const before = Math.floor(clock / PREVIEW.each_s);
    const now = Math.floor((clock + dt) / PREVIEW.each_s);
    setClock(clock + dt);
    if (now === before) return move(dt);
    const [bonds, lone] = PREVIEW.sets[now % PREVIEW.sets.length];
    set({ ...start, bonds, lone });
  });
  const yaw = TURN.yaw + 40 * Math.sin((clock * PREVIEW.turn_deg_s) / 40);
  return (
    <MoleculeView
      places={scene.places}
      bonds={scene.shell.bonds}
      pair={closest(scene.rest, scene.shell.bonds)}
      frame={frameNow(scene)}
      turn={{ yaw, pitch: TURN.pitch }}
    />
  );
}

/** Whether the pairs lie still and in which shape, and the real molecules with the same pairs. */
function Status({ shell, seen, moving }: { shell: Shell; seen: Look; moving: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.molecules.play.${key}`, o);
  const real = MEASURED[`${shell.bonds},${shell.lone}`];
  const found = real
    ?.map(({ formula, shape, angle_deg }) => {
      const what = { formula, shape: p(`shape.${shape}`), angle: formatNumber(angle_deg ?? 0, 1, locale) };
      return p(angle_deg === null ? "status.real_shape" : "status.real_angle", what);
    })
    .join("; ");
  // With equal pushes the lone pairs' places are all the same to the model: it says nothing, and is not wrong.
  const wrong = real && shell.push > LEAST_PUSH && !moving && !seen.deeper && seen.shape !== real[0].shape;
  return (
    <div className="space-y-1" role="status">
      <p className="text-sm font-medium text-primary">
        {moving
          ? p("status.moving")
          : p(seen.deeper ? "status.deeper" : "status.rest", { shape: p(`shape.${seen.shape}`) })}
      </p>
      <p className="text-sm text-secondary">
        {found ? p("status.real", { found }) : p("status.none")}
        {wrong && ` ${p("status.wrong")}`}
      </p>
    </div>
  );
}

/** The pairs, their push and the turn, what they come to and the figures, beside the view. */
function Controls({
  shell,
  onShell,
  turn,
  onTurn,
  seen,
  moving,
}: {
  shell: Shell;
  onShell: (next: Shell) => void;
  turn: Turn;
  onTurn: (next: Turn) => void;
  seen: Look;
  moving: boolean;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.molecules.play.${key}`);
  const real = MEASURED[`${shell.bonds},${shell.lone}`]?.[0];
  const setBonds = (v: number) => {
    const bonds = clamp(Math.round(v), LEAST_BONDS, MOST_PAIRS);
    onShell({ ...shell, bonds, lone: Math.min(shell.lone, MOST_PAIRS - bonds) });
  };
  const setLone = (v: number) => {
    const lone = clamp(Math.round(v), 0, MOST_LONE);
    onShell({ ...shell, lone, bonds: Math.min(shell.bonds, MOST_PAIRS - lone) });
  };
  return (
    <>
      <SliderField
        label={p("bonds")}
        unit=""
        value={shell.bonds}
        min={LEAST_BONDS}
        max={MOST_PAIRS}
        step={1}
        digits={0}
        onChange={setBonds}
      />
      <SliderField
        label={p("lone")}
        unit=""
        value={shell.lone}
        min={0}
        max={MOST_LONE}
        step={1}
        digits={0}
        hint={p("lone_hint")}
        onChange={setLone}
      />
      <SliderField
        label={p("push")}
        unit=""
        value={shell.push}
        min={LEAST_PUSH}
        max={MOST_PUSH}
        step={0.05}
        digits={2}
        hint={p("push_hint")}
        onChange={(v) => onShell({ ...shell, push: clamp(v, LEAST_PUSH, MOST_PUSH) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={Math.round(turn.yaw)}
        min={-180}
        max={180}
        step={2}
        digits={0}
        onChange={(yaw) => onTurn({ ...turn, yaw })}
      />
      <Status shell={shell} seen={seen} moving={moving} />
      <Figures
        tiles={[
          { key: "angle", label: p("angle_tile"), value: seen.angles_deg[0], digits: 1, unit: "°" },
          {
            key: "measured",
            label: p("measured_tile"),
            value: real?.angle_deg,
            digits: 1,
            unit: "°",
            note: real?.formula,
          },
          { key: "sum", label: p("sum_tile"), value: seen.one_sided, digits: 2, note: p("sum_note") },
          { key: "energy", label: p("energy_tile"), value: seen.energy, digits: 3 },
        ]}
      />
    </>
  );
}

function MoleculesPlay({ start }: { start: Shell }) {
  const { t } = useTranslation();
  const { scene, set, toss, lay, move, going } = useMolecule(start);
  const [turn, setTurn] = useState(TURN);
  useFrameLoop(going, move);
  const { shell, places, rest, moving } = scene;
  const least = useMemo(() => deepest(shell).energy, [shell]);
  const seen = look(shell, places, least);

  // A check case's "Set it up": its pairs, lying where they push each other least.
  useCheckSetting("molecules", (setting) => {
    const asked = (key: keyof Shell) => settingNumber(setting, key, start[key]);
    lay({ bonds: asked("bonds"), lone: asked("lone"), push: asked("push") });
    return true;
  });

  const p = (key: string) => t(`experiments.molecules.play.${key}`);
  const restart = () => {
    lay(start);
    setTurn(TURN);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton onClick={restart} />
          <IconAction icon={Dices} label={p("toss")} onClick={toss} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-center gap-2`}>
          <span className="text-sm text-secondary">{p("known")}</span>
          {KNOWN.map(([formula, bonds, lone]) => (
            <Button
              key={formula}
              variant={bonds === shell.bonds && lone === shell.lone ? "default" : "secondary"}
              size="sm"
              aria-pressed={bonds === shell.bonds && lone === shell.lone}
              onClick={() => set({ ...shell, bonds, lone })}
            >
              {formula}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <MoleculeView
              places={places}
              bonds={shell.bonds}
              pair={closest(rest, shell.bonds)}
              frame={frameNow(scene)}
              turn={turn}
              onTurn={setTurn}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls shell={shell} onShell={set} turn={turn} onTurn={setTurn} seen={seen} moving={moving} />
        </div>
      </div>
    </WidgetCard>
  );
}
