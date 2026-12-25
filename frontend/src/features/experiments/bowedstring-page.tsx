import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { BowedstringRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BowedstringComputed, BowedstringModel, BowedstringTrick } from "./bowedstring-sections";
import { useBowSound } from "./bowedstring-sound";
import { LimitsChart, SpeedChart, StringView } from "./bowedstring-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bowedstring";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FARTHEST,
  FASTEST_M_S,
  HEAVIEST_N,
  KEPT,
  LIGHTEST_N,
  NEAREST,
  SLOWEST_M_S,
  STEPS,
  TONE_HZ,
  figures,
  leastForceN,
  mostForceN,
  simulate,
  type BowedFigures,
  type Bowing,
  type Motion,
} from "./simulate/bowedstring";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's rounds a second, and where in a round it starts: the corner well on its way. */
const TURNS_PER_S = 0.4;
const START_TURNS = 0.3;
/** How many times slower than the string the drawing runs. */
const SLOWER = TONE_HZ / TURNS_PER_S;
/** The buttons' forces: this share of the least, this many times the most, and between the two on a logarithmic scale.
 *  Tried over the sliders' whole range, each does what its word says. */
const LIGHT = 0.4;
const HARD = 3;
const BETWEEN = 0.4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A place on the simulation's steps, half a hundredth of the string apart. */
const onPlace = (place: number) => clamp(Math.round(place * 200) / 200, NEAREST, FARTHEST);
/** A force to two figures, within the slider's range. */
const onForce = (force: number) => clamp(Number(force.toPrecision(2)), LIGHTEST_N, HEAVIEST_N);

/**
 * The bow that sticks and slips (`experiments.bowedstring`): a cello's D string under a bow of the reader's speed, place
 * and force, from the browser port (`simulate/bowedstring.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function BowedstringPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bowedstring as BowedstringRequest | undefined) ?? null;
  const [chosen, setBowing] = useState<Bowing | null>(null);
  const bowing = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bowedstring"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bowedstring.at.lens")}</p>
          <p>{t("experiments.bowedstring.at.bow")}</p>
        </>
      }
      whatHappens={<BowedstringModel />}
      computed={<BowedstringComputed />}
      sweetSpot={<BowedstringTrick place={start?.place ?? null} />}
    >
      {defaults.isPending || !bowing ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BowedstringPlay bowing={bowing} onBowing={setBowing} />
      )}
    </ExhibitFrame>
  );
}

/** The page's bow drawn over the string in slow motion, for the overview. */
export function BowedstringPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bowedstring as BowedstringRequest | undefined;
  return start ? <BowedstringPlay bowing={start} preview paused={paused} /> : <PreviewPending />;
}

/** The figures under the controls: the run's first, then the ideal motion's and the limits. */
function BowedstringTiles({ shown }: { shown: BowedFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bowedstring.play.${key}`);
  const digits = (newtons: number) => (newtons < 0.1 ? 3 : 2);
  return (
    <Figures
      tiles={[
        { key: "least", label: p("least"), value: shown.least_n, digits: digits(shown.least_n), unit: "N" },
        { key: "most", label: p("most"), value: shown.most_n, digits: digits(shown.most_n), unit: "N" },
        { key: "slips", label: p("slips"), value: shown.slips_a_round, digits: 1 },
        { key: "sticks", label: p("sticks"), value: 100 * (1 - shown.slip_share), digits: 0, unit: "%" },
        { key: "bridge", label: p("bridge"), value: shown.bridge_n, digits: 2, unit: "N" },
        { key: "power", label: p("power"), value: 1000 * shown.power_w, digits: 2, unit: "mW" },
        { key: "back", label: p("back"), value: 100 * shown.slip_speed_m_s, digits: 0, unit: "cm/s" },
        { key: "way", label: p("way"), value: 1000 * shown.stick_m, digits: 2, unit: "mm" },
        { key: "swing", label: p("swing"), value: 1000 * shown.swing_m, digits: 2, unit: "mm" },
      ]}
    />
  );
}

/** The catalogue's line for what the string does. It slips several times a round under too light a bow, but here and there
 *  under a hard-pressed one too; above the middle of the two limits the line must not say the bow holds too little. */
function statusKey(bowing: Bowing, shown: BowedFigures): string {
  const pressed = bowing.force_n > Math.sqrt(shown.least_n * shown.most_n);
  return shown.regime === "several" && pressed ? "several_hard" : shown.regime;
}

/** The bow's force, place and speed, what the string does, and the sound, in the column beside the views. */
function BowedstringControls({
  bowing,
  onBowing,
  run,
  running,
  shown,
}: {
  bowing: Bowing;
  onBowing: (next: Bowing) => void;
  run: Motion;
  running: boolean;
  shown: BowedFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bowedstring.play.${key}`, o);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const sound = useBowSound(soundOn, running, bowing, run, volume / 100);
  return (
    <>
      <SliderField
        label={p("force")}
        unit="N"
        value={bowing.force_n}
        min={LIGHTEST_N}
        max={HEAVIEST_N}
        step={0.01}
        log
        digits={3}
        marks={[shown.least_n, shown.most_n]}
        hint={p("force_hint")}
        onChange={(v) => onBowing({ ...bowing, force_n: clamp(v, LIGHTEST_N, HEAVIEST_N) })}
      />
      <SliderField
        label={p("place")}
        unit="%"
        value={100 * bowing.place}
        min={100 * NEAREST}
        max={100 * FARTHEST}
        step={0.5}
        digits={1}
        marks={[5, 10]}
        hint={p("place_hint")}
        onChange={(v) => onBowing({ ...bowing, place: onPlace(v / 100) })}
      />
      <SliderField
        label={p("speed")}
        unit="cm/s"
        value={100 * bowing.speed_m_s}
        min={100 * SLOWEST_M_S}
        max={100 * FASTEST_M_S}
        step={1}
        digits={0}
        marks={[5]}
        hint={p("speed_hint")}
        onChange={(v) => onBowing({ ...bowing, speed_m_s: clamp(v / 100, SLOWEST_M_S, FASTEST_M_S) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(bowing, shown)}`, {
          n: formatNumber(shown.slips_a_round, 1, locale),
          share: formatNumber(100 * (1 - shown.slip_share), 0, locale),
          slips: formatNumber(100 * shown.slip_share, 0, locale),
        })}
      </p>
      <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
      {soundOn && (
        <SliderField
          label={p("loud")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(clamp(v, 0, 100))}
        />
      )}
      <BowedstringTiles shown={shown} />
    </>
  );
}

/** The three forces worth trying at the bow's place and speed; one out of the slider's reach is greyed out. */
function ForceButtons({ bowing, onBowing }: { bowing: Bowing; onBowing: (next: Bowing) => void }) {
  const { t } = useTranslation();
  const [least, most] = [leastForceN(bowing), mostForceN(bowing)];
  const [light, full, hard] = [least * LIGHT, least * (most / least) ** BETWEEN, most * HARD].map(onForce);
  const choices = [
    { key: "light", force: light, reached: light < 0.8 * least },
    { key: "full", force: full, reached: true },
    { key: "hard", force: hard, reached: hard > 1.2 * most },
  ];
  return (
    <>
      {choices.map(({ key, force, reached }) => (
        <Button
          key={key}
          variant="secondary"
          size="sm"
          disabled={!reached || bowing.force_n === force}
          onClick={() => onBowing({ ...bowing, force_n: force })}
        >
          {t(`experiments.bowedstring.play.${key}`)}
        </Button>
      ))}
    </>
  );
}

function BowedstringPlay({
  bowing,
  onBowing,
  preview = false,
  paused = false,
}: { bowing: Bowing; onBowing?: (next: Bowing) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turns, setTurns] = useState(START_TURNS);
  useFrameLoop(running, (dt) => setTurns((n) => (n + dt * TURNS_PER_S) % KEPT));
  // Some ten milliseconds of work: once for a bowing, not once a frame.
  const run = useMemo(() => simulate(bowing), [bowing]);
  const shown = useMemo(() => figures(bowing, run), [bowing, run]);
  const step = Math.min(KEPT * STEPS - 1, Math.floor(turns * STEPS));

  // A check case's "Set it up": its bow's speed, place and force.
  useCheckSetting("bowedstring", (setting) => {
    if (preview || !onBowing) return false;
    onBowing({
      speed_m_s: settingNumber(setting, "speed_m_s", bowing.speed_m_s),
      place: settingNumber(setting, "place", bowing.place),
      force_n: settingNumber(setting, "force_n", bowing.force_n),
    });
    return true;
  });

  const scene = <StringView bowing={bowing} run={run} shown={shown} step={step} />;
  if (preview || !onBowing) return scene;

  const b = (key: string, o?: Record<string, string>) => t(`experiments.bowedstring.${key}`, o);
  return (
    <WidgetCard
      title={b("play.title")}
      hint={b("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={turns !== START_TURNS} />
          <ForceButtons bowing={bowing} onBowing={onBowing} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {b("play.caption", { slower: formatSig(SLOWER, locale, 2) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart bowing={bowing} run={run} step={step} />
            <figcaption className="text-center text-caption text-muted">{b("speed.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LimitsChart
              bowing={bowing}
              onPick={(place, force) => {
                const next = { ...bowing, place: onPlace(place), force_n: onForce(force) };
                if (next.place !== bowing.place || next.force_n !== bowing.force_n) onBowing(next);
              }}
            />
            <figcaption className="text-center text-caption text-muted">{b("limits.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BowedstringControls bowing={bowing} onBowing={onBowing} run={run} running={running} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
