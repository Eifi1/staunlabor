import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PackingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/packing";
import { ExhibitFrame } from "./exhibit-frame";
import { PackingComputed, PackingModel, PackingTrick } from "./packing-sections";
import { OrderView, TrayView, type Outcome } from "./packing-views";
import { startsRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  attempt,
  BALLS,
  HARD_SWEEPS,
  inRows,
  inSquares,
  LEAST_STRENGTH,
  look,
  MOST_FADE_S,
  MOST_OUT,
  MOST_STRENGTH,
  plan,
  REST_SWEEPS,
  strengthAt,
  SWEEPS_PER_S,
  Tray,
  without,
  type Look,
  type Place,
  type Shake,
} from "./simulate/packing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** At most so many rounds a frame, so that a slow device is late and not stuck. */
const MOST_A_FRAME = 120;
/** Rounds a frame where nothing moves on the way: for a reader who asked for reduced motion. */
const UNSEEN_A_FRAME = 400;
/** The reader's attempts the chart keeps. */
const KEPT = 20;
/** The preview's attempt: long enough to see patches grow, and the look at its end. */
const PREVIEW = { fade_s: 3, rest_s: 2.5 } as const;
/** Where the button takes a ball out: the middle of the heap at rest. */
const MIDST = [10, 4.8] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const shakeOf = ({ strength, fade_s, seed }: PackingRequest): Shake => ({ strength, fade_s, seed });

/** An attempt under way: how the tray is shaken, and the rounds done. */
interface Attempt {
  shake: Shake;
  sweep: number;
}

type Phase = "hard" | "fade" | "rest";

const phaseOf = ({ shake, sweep }: Attempt): Phase => {
  if (sweep < HARD_SWEEPS) return "hard";
  return sweep < plan(shake) - REST_SWEEPS ? "fade" : "rest";
};

/** The ball nearest the heap's middle among those with six neighbours, or among all. */
function inTheMidst(places: readonly Place[], { neighbours, inside }: Look): number {
  const far = ([x, y]: Place) => Math.hypot(x - MIDST[0], y - MIDST[1]);
  const all = places.map((_, i) => i);
  const six = all.filter((i) => inside[i] && neighbours[i] === 6);
  return (six.length ? six : all).reduce((best, i) => (far(places[i]) < far(places[best]) ? i : best));
}

/** The tray and its shaking: one round after the other, as many a frame as its time holds. */
function useTray(start: Shake, onDone: (shake: Shake, places: readonly Place[]) => void) {
  const [places, setPlaces] = useState<readonly Place[]>(() => attempt(start));
  const [current, setCurrent] = useState<Attempt | null>(null);
  const tray = useRef<Tray | null>(null);

  const step = (dt: number) => {
    if (!current || !tray.current) return;
    const seen = startsRunning();
    const { shake } = current;
    const all = plan(shake);
    const rounds = seen ? clamp(Math.round(dt * SWEEPS_PER_S), 1, MOST_A_FRAME) : UNSEEN_A_FRAME;
    const sweep = Math.min(all, current.sweep + rounds);
    for (let k = current.sweep; k < sweep; k += 1) tray.current.sweep(strengthAt(shake, k));
    const done = sweep >= all;
    const now = seen || done ? tray.current.places() : null;
    if (now) setPlaces(now);
    setCurrent(done ? null : { shake, sweep });
    if (done && now) onDone(shake, now);
  };
  const begin = (shake: Shake, from: readonly Place[] = places) => {
    tray.current = new Tray(from, shake.seed);
    setCurrent({ shake, sweep: 0 });
  };
  /** Balls laid by hand, or one fewer: whatever was under way is over. */
  const lay = (next: readonly Place[]) => {
    setCurrent(null);
    setPlaces(next);
  };
  /** The shaking stops at once: what is left is the rest. */
  const stop = () => setCurrent((now) => now && { ...now, sweep: Math.max(now.sweep, plan(now.shake) - REST_SWEEPS) });
  return { places, current, step, begin, lay, stop };
}

/**
 * Balls that order themselves (`experiments.packing`): a tipped tray of equal balls that the
 * reader shakes, stops at once or lets fade, and takes balls out of; from the browser port
 * (`simulate/packing.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function PackingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.packing as PackingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="packing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.packing.at.tray")}</p>
          <p>{t("experiments.packing.at.play")}</p>
          <p>{t("experiments.packing.at.metal")}</p>
        </>
      }
      whatHappens={<PackingModel />}
      computed={<PackingComputed />}
      sweetSpot={<PackingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PackingPlay start={shakeOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The tray shaken and let fade, again and again, for the overview. */
export function PackingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.packing as PackingRequest | undefined;
  return start ? <PackingLoop start={shakeOf(start)} paused={paused} /> : <PreviewPending />;
}

function PackingLoop({ start, paused }: { start: Shake } & PreviewProps) {
  const [rested, setRested] = useState(0);
  const { places, current, step, begin } = useTray(start, () => setRested(0));
  useFrameLoop(!paused, (dt) => {
    if (current) step(dt);
    else if (rested < PREVIEW.rest_s) setRested(rested + dt);
    else begin({ ...start, fade_s: PREVIEW.fade_s, seed: start.seed + 1 });
  });
  return <TrayView places={places} look={look(places)} />;
}

/** The strength and the fade, what is seen and the figures, beside the views. */
function PackingControls({
  shake,
  onShake,
  shown,
  phase,
  balls,
}: {
  shake: Shake;
  onShake: (next: Shake) => void;
  shown: Look;
  phase: Phase | null;
  balls: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.packing.play.${key}`, o);
  const said = () => {
    if (phase) return p(`status.${phase}`);
    const which = shown.with_six === 0 ? "none" : shown.with_six === shown.inner ? "all" : "some";
    return p(`status.${which}`, {
      six: formatNumber(shown.with_six, 0, locale),
      inner: formatNumber(shown.inner, 0, locale),
      share: formatNumber(100 * shown.six_share, 0, locale),
    });
  };
  return (
    <>
      <SliderField
        label={p("fade")}
        unit="s"
        value={shake.fade_s}
        min={0}
        max={MOST_FADE_S}
        step={0.5}
        digits={1}
        hint={p("fade_hint")}
        onChange={(v) => onShake({ ...shake, fade_s: clamp(v, 0, MOST_FADE_S) })}
      />
      <SliderField
        label={p("strength")}
        unit=""
        value={shake.strength}
        min={LEAST_STRENGTH}
        max={MOST_STRENGTH}
        step={0.1}
        digits={1}
        hint={p("strength_hint")}
        onChange={(v) => onShake({ ...shake, strength: clamp(v, LEAST_STRENGTH, MOST_STRENGTH) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {said()}
      </p>
      <Figures
        tiles={[
          { key: "six", label: p("six_tile"), value: 100 * shown.six_share, digits: 0, unit: "%" },
          { key: "grain", label: p("grain_tile"), value: shown.grains[0] ?? 0, digits: 0, note: p("grain_note") },
          { key: "covered", label: p("covered_tile"), value: 100 * shown.covered, digits: 1, unit: "%" },
          { key: "balls", label: p("balls_tile"), value: balls, digits: 0 },
        ]}
      />
    </>
  );
}

function PackingPlay({ start }: { start: Shake }) {
  const { t } = useTranslation();
  const [shake, setShake] = useState(start);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const { places, current, step, begin, lay, stop } = useTray(start, (done, now) =>
    setOutcomes((past) => [...past, { fade_s: done.fade_s, share: look(now).six_share }].slice(-KEPT)),
  );
  const shown = useMemo(() => look(places), [places]);
  useFrameLoop(current !== null, step);

  /** Every shake draws anew: the next seed. */
  const go = () => {
    const next = { ...shake, seed: shake.seed + 1 };
    setShake(next);
    begin(next);
  };
  const take = (ball: number) => {
    if (places.length > BALLS - MOST_OUT) lay(without(places, ball));
  };
  const restart = () => {
    setShake(start);
    setOutcomes([]);
    lay(attempt(start));
  };

  // A check case's "Set it up": the balls laid by hand, in squares, in rows, or in rows with a gap.
  useCheckSetting("packing", (setting) => {
    const rows = inRows();
    if (setting.laid === "squares") lay(inSquares());
    else lay(setting.laid === "gap" ? without(rows, inTheMidst(rows, look(rows))) : rows);
    return true;
  });

  const p = (key: string) => t(`experiments.packing.play.${key}`);
  const moving = current !== null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton onClick={restart} />
          <Button size="sm" onClick={moving ? stop : go}>
            {moving ? p("stop") : p("shake")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={moving || places.length <= BALLS - MOST_OUT}
            onClick={() => take(inTheMidst(places, shown))}
          >
            {p("take")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-center gap-2`}>
          <span className="text-sm text-secondary">{p("lay")}</span>
          <Button variant="secondary" size="sm" onClick={() => lay(inSquares())}>
            {p("squares")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => lay(inRows())}>
            {p("rows")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TrayView places={places} look={shown} onTake={moving ? undefined : take} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <OrderView outcomes={outcomes} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.packing.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PackingControls
            shake={shake}
            onShake={setShake}
            shown={shown}
            phase={current && phaseOf(current)}
            balls={places.length}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
