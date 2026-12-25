import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MillikanRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/millikan";
import { ExhibitFrame } from "./exhibit-frame";
import { MillikanComputed, MillikanModel, MillikanTrick } from "./millikan-sections";
import { ChamberView, ChargesChart, reachM } from "./millikan-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DROPS,
  E_C,
  SEED,
  VOLTS,
  VOLT_STEP,
  WAY_M,
  drops,
  figures,
  held,
  helpingC,
  readingS,
  reckon,
  type Air,
  type Drop,
  type DropFigures,
  type Note,
} from "./simulate/millikan";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How much faster than in life the drop moves here. */
const FASTER = 20;
/** The preview: how many drops it begins with, and how long it shows one held and one noted, s. */
const PREVIEW = { first: 6, held: 2, noted: 2 } as const;

/** What is on the page: the series, the drop in the chamber, what is set, what is noted, what the drop does. */
interface Play {
  seed: number;
  index: number;
  drop: Drop;
  volts: number;
  air: Air;
  notes: Note[];
  phase: "held" | "falling" | "noted";
  /** Above the middle, m. */
  height_m: number;
  /** Into the fall, the drop's own seconds. */
  t: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const begin = (start: MillikanRequest, seed: number): Play => ({
  seed,
  index: 0,
  drop: drops(seed)[0],
  volts: start.volts,
  air: start.air,
  notes: [],
  phase: "held",
  height_m: 0,
  t: 0,
});

/** The fall over: its voltage and time stand in the notes, in place of an earlier try with this drop. */
const noted = (play: Play): Play => {
  const fall_s = readingS(play.drop);
  return {
    ...play,
    phase: "noted",
    height_m: -WAY_M / 2,
    t: fall_s,
    notes: [...play.notes.slice(0, play.index), { volts: play.volts, fall_s }],
  };
};

const next = (play: Play): Play => ({
  ...play,
  index: play.index + 1,
  drop: drops(play.seed)[play.index + 1],
  phase: "held",
  height_m: 0,
  t: 0,
});

/** All ten drops of the series held and timed, as a patient reader would. */
const allTen = (play: Play): Play => {
  const series = drops(play.seed);
  const notes = series.map(held);
  const last = series[DROPS - 1];
  return noted({ ...play, index: DROPS - 1, drop: last, volts: notes[DROPS - 1].volts, notes });
};

/** The drop `dt` seconds of the page later: drifting while held, or on its way through a timed fall. */
function moved(play: Play, shown: DropFigures, dt: number): Play {
  const passed = dt * FASTER;
  if (play.phase === "falling") {
    const whole = readingS(play.drop);
    const t = play.t + passed;
    return t >= whole ? noted(play) : { ...play, t, height_m: WAY_M * (0.5 - t / whole) };
  }
  const reach = reachM(play.drop.radius_um);
  return { ...play, height_m: clamp(play.height_m + shown.rise_m_s * passed, -reach, reach) };
}

/**
 * Drops that carry whole helpings only (`experiments.millikan`): a droplet of oil held still between two
 * plates and let fall, its charge from the two, ten charges and what they share, from the browser port
 * (`simulate/millikan.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function MillikanPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.millikan as MillikanRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="millikan"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.millikan.at.drops")}</p>
          <p>{t("experiments.millikan.at.page")}</p>
        </>
      }
      whatHappens={<MillikanModel />}
      computed={<MillikanComputed />}
      sweetSpot={<MillikanTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MillikanPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Drop after drop held, let fall and noted, for the overview. */
export function MillikanPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.millikan as MillikanRequest | undefined;
  return start ? <MillikanShow start={start} paused={paused} preview /> : <PreviewPending />;
}

/** The chamber as `play` has it. */
function Chamber({ play, shown }: { play: Play; shown: DropFigures }) {
  const holding = play.phase === "held";
  return (
    <ChamberView
      radiusUm={play.drop.radius_um}
      heightM={play.height_m}
      volts={holding ? play.volts : 0}
      clock={holding ? null : play.t}
      shown={shown}
      falling={!holding}
    />
  );
}

const shownOf = ({ drop, volts, air }: Play) => figures({ radius_um: drop.radius_um, units: drop.units, volts, air });

/** The preview's own run, which holds every drop by the right voltage. */
function MillikanShow({ start, preview, paused }: { start: MillikanRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const take = (play: Play): Play => ({ ...play, volts: held(play.drop).volts });
  const again = (): Play => take({ ...begin(start, SEED), index: PREVIEW.first, drop: drops(SEED)[PREVIEW.first] });
  const [play, setPlay] = useState(again);
  const [rest, setRest] = useState(0);
  const shown = shownOf(play);
  useFrameLoop(running, (dt) => {
    if (play.phase === "falling") {
      setPlay(moved(play, shown, dt));
      return;
    }
    const wait = play.phase === "held" ? PREVIEW.held : PREVIEW.noted;
    if (rest < wait) {
      setRest(rest + dt);
      return;
    }
    setRest(0);
    if (play.phase === "held") setPlay({ ...play, phase: "falling", t: 0, height_m: WAY_M / 2 });
    else setPlay(play.index < DROPS - 1 ? take(next(play)) : again());
  });
  return <Chamber play={play} shown={shown} />;
}

/** What the reader is told: what the drop does, and once it is noted what the charges so far share. */
function useStatus(play: Play, shown: DropFigures, charges: number[], helping: number | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.millikan.play.status.${key}`, o);
  if (play.phase === "falling") return s("falling");
  if (play.phase === "held") {
    if (shown.still) return s("still", { u: n(play.volts, 0) });
    return shown.rise_m_s > 0 ? s("rising") : s("sinking");
  }
  const values = { q: n(charges[play.index] * 1e19, 2), n: String(charges.length) };
  if (charges.length === 1) return s("one", values);
  return helping === null ? s("none", values) : s("shared", { ...values, e: n(helping * 1e19, 2) });
}

/** What the last note tells, and what all of them share. */
function MillikanTiles({ note, air, helping }: { note: Note; air: Air; helping: number | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.millikan.play.${key}`);
  const told = reckon(note, air);
  // Two or three drops may share twice today's charge or more: no error of measurement to be told.
  const off = helping === null ? null : 100 * (helping / E_C - 1);
  const charge = (key: string, value: number | null) => ({
    key,
    label: p(key),
    value: value === null ? null : value * 1e19,
    digits: 2,
    unit: "10⁻¹⁹ C",
  });
  return (
    <Figures
      tiles={[
        { key: "time", label: p("time"), value: note.fall_s, digits: 1, unit: "s" },
        { key: "radius", label: p("radius"), value: told.radius_m * 1e6, digits: 2, unit: "µm" },
        { key: "weight", label: p("weight"), value: told.weight_n * 1e15, digits: 0, unit: "10⁻¹⁵ N" },
        charge("charge", told.charge_c),
        charge("uncorrected", reckon(note, air, false).charge_c),
        charge("helping", helping),
        {
          key: "off",
          label: p("off"),
          value: off !== null && Math.abs(off) < 5 ? off : null,
          digits: 1,
          unit: "%",
        },
      ]}
    />
  );
}

/** A check case's setting: one drop held and noted, or the first series' ten. */
function setUp(play: Play, start: MillikanRequest, setting: CheckSetting): Play {
  const fresh: Play = { ...begin(start, SEED), air: setting.air === "1913" ? "1913" : "1936" };
  if (settingNumber(setting, "noted", 1) === DROPS) return allTen(fresh);
  const drop: Drop = {
    radius_um: settingNumber(setting, "radius_um", play.drop.radius_um),
    units: settingNumber(setting, "units", play.drop.units),
    jitter: 0,
  };
  return noted({ ...fresh, drop, volts: settingNumber(setting, "volts", play.volts) });
}

/** The play's row: the drop let fall or the next one taken, all ten at once, and a new series. */
function MillikanActions({
  play,
  still,
  onPlay,
  start,
}: {
  play: Play;
  still: boolean;
  onPlay: (play: Play) => void;
  start: MillikanRequest;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.millikan.play.${key}`);
  /** Whoever wants no motion sees the fall's time at once. */
  const letFall = () =>
    onPlay(startsRunning() ? { ...play, phase: "falling", t: 0, height_m: WAY_M / 2 } : noted(play));
  return (
    <>
      {play.phase === "noted" ? (
        <Button size="sm" disabled={play.index >= DROPS - 1} onClick={() => onPlay(next(play))}>
          {p("next")}
        </Button>
      ) : (
        <Button size="sm" disabled={!still || play.phase === "falling"} onClick={letFall}>
          {p("fall")}
        </Button>
      )}
      <Button variant="secondary" size="sm" onClick={() => onPlay(allTen(play))}>
        {p("ten")}
      </Button>
      <RestartButton
        labels={{ restart: p("restart") }}
        onClick={() => onPlay({ ...begin(start, play.seed + 1), air: play.air })}
      />
    </>
  );
}

function MillikanPlay({ start }: { start: MillikanRequest }) {
  const { t } = useTranslation();
  const [play, setPlay] = useState<Play>(() => begin(start, SEED));
  /** Whether the drop may drift by itself: not for a reader who asked for reduced motion. */
  const [drifts] = useState(startsRunning);
  const shown = shownOf(play);
  const charges = play.notes.map((note) => reckon(note, play.air).charge_c);
  const helping = helpingC(charges);
  const status = useStatus(play, shown, charges, helping);

  // A drop on a plate stays there until the field turns its way: nothing moves for ever.
  const reach = reachM(play.drop.radius_um);
  const lies = shown.rise_m_s > 0 ? play.height_m >= reach : play.height_m <= -reach;
  const drifting = play.phase === "held" && drifts && !shown.still && !lies;
  useFrameLoop(play.phase === "falling" || drifting, (dt) => setPlay(moved(play, shown, dt)));

  /** A new voltage takes the drop up again where it is. */
  const setVolts = (v: number) =>
    setPlay({
      ...play,
      volts: clamp(v, VOLTS[0], VOLTS[1]),
      phase: "held",
      height_m: clamp(play.height_m, -reach, reach),
    });

  useCheckSetting("millikan", (setting) => {
    setPlay(setUp(play, start, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.millikan.play.${key}`);
  const last = play.notes[play.notes.length - 1];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<MillikanActions play={play} still={shown.still} onPlay={setPlay} start={start} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <Chamber play={play} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ChargesChart charges={charges} helping={charges.length > 1 ? helping : null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.millikan.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("volts")}
            unit="V"
            value={play.volts}
            min={VOLTS[0]}
            max={VOLTS[1]}
            step={VOLT_STEP}
            digits={0}
            hint={p("volts_hint")}
            disabled={play.phase === "falling"}
            onChange={setVolts}
          />
          <ToggleGroup
            label={p("air")}
            labelPlacement="above"
            size="sm"
            value={play.air}
            onChange={(air: Air) => setPlay({ ...play, air })}
            options={[
              { value: "1936", label: p("air_1936") },
              { value: "1913", label: p("air_1913") },
            ]}
          />
          {last && <MillikanTiles note={last} air={play.air} helping={charges.length > 1 ? helping : null} />}
        </div>
      </div>
    </WidgetCard>
  );
}
