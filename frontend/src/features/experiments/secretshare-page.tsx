import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { SecretshareRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/secretshare";
import { ExhibitFrame } from "./exhibit-frame";
import { IconAction, RunPauseButton } from "./play-controls";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SecretshareComputed, SecretshareModel, SecretshareTrick } from "./secretshare-sections";
import { LocksView, SafeView } from "./secretshare-views";
import {
  cabinet,
  CABINET_PEOPLE,
  coefficients,
  figures,
  LEAST_NEEDED,
  MOST_SEED,
  NEEDED,
  PEOPLE,
  PRIMES,
  type Reckoning,
  type Safe,
  type SafeFigures,
} from "./simulate/secretshare";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const RECKONINGS: readonly Reckoning[] = ["remainders", "plain"];
/** All the numbers are tried in this time, s, and in that time so many curves are drawn: a new one twice a second, no
 *  faster, or the drawing would flicker. */
const TRY_S = 12;
const DRAWN = 25;
/** The preview begins among the numbers, and then a third person comes for so long, s. */
const PREVIEW_FROM_S = 4;
const PREVIEW_OPEN_S = 4;
/** The first new curve's draw: the year of the paper. */
const FIRST_SEED = 1979;
/** The large safe is Wikipedia's example, with one of the wrong numbers tried. */
const LARGE = { secret: 1234, a1: 166, a2: 94, prime: PRIMES[1], guess: 1000 };

/** The number whose curve is drawn while they are tried: every so many of them only. */
const drawnAt = (tried: number, prime: number) => {
  const stride = Math.ceil(prime / DRAWN);
  return Math.floor(tried / stride) * stride;
};

/** Three or more shares work the number out: the safe then shows it. */
const settled = (safe: Safe): Safe => ({ ...safe, guess: figures(safe).opened ?? safe.guess });

/** The safe a check case asks for, over the reader's. */
function safeFrom(current: Safe, setting: CheckSetting): Safe {
  const n = (key: "secret" | "a1" | "a2" | "prime" | "guess") => settingNumber(setting, key, current[key]);
  return {
    secret: n("secret"),
    a1: n("a1"),
    a2: n("a2"),
    prime: n("prime"),
    guess: n("guess"),
    reckoning: RECKONINGS.find((way) => way === setting.reckoning) ?? current.reckoning,
    present: String(setting.present).split(",").map(Number),
  };
}

/**
 * Three of five open the safe (`experiments.secretshare`): a number dealt out as points of a curve, who comes with
 * their share, every number tried, with remainders or without; and what the same would take with padlocks. From the
 * browser port (`simulate/secretshare.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults. Nothing is held back: the buttons themselves answer the page's question.
 */
export function SecretsharePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.secretshare as SecretshareRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="secretshare"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.secretshare.at.safe")}</p>
          <p>{t("experiments.secretshare.at.play")}</p>
          <p>{t("experiments.secretshare.at.small")}</p>
        </>
      }
      whatHappens={<SecretshareModel />}
      computed={<SecretshareComputed />}
      sweetSpot={<SecretshareTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SafeCard start={start} />
          <LocksCard />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Two shares and every number tried, then a third person, over and over, for the overview. */
export function SecretsharePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_FROM_S);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (TRY_S + PREVIEW_OPEN_S)));
  const start = defaults.data?.secretshare as SecretshareRequest | undefined;
  if (!start) return <PreviewPending />;
  const trying = clock < TRY_S;
  const tried = (clock / TRY_S) * (start.prime - 1);
  const safe: Safe = trying
    ? { ...start, guess: drawnAt(tried, start.prime) }
    : settled({ ...start, present: [...start.present, 5] });
  return <SafeView safe={safe} shown={figures(safe)} tried={trying ? tried : null} />;
}

/** What is to be seen: how much those present know, and whether the number tried can be the safe's. */
function statusKey(safe: Safe, { opened, possible, trial }: SafeFigures): string {
  if (opened !== null) return opened === safe.guess ? "open" : "miss";
  if (safe.present.length === 0) return "nobody";
  if (safe.reckoning === "remainders") return safe.present.length === 1 ? "one" : "two";
  if (possible.length === 1) return "only";
  if (!trial.fits) return "out";
  return possible.length === safe.prime ? "all" : "left";
}

/** The safe and the numbers being tried, up to the last one or, with enough shares, to the one that opens it. */
function useTrying(start: Safe) {
  const [safe, setSafe] = useState<Safe>(start);
  const [tried, setTried] = useState<number | null>(null);
  const [asked, setAsked] = useState(false);
  const opened = useMemo(() => figures(safe).opened, [safe]);
  const goal = opened ?? safe.prime - 1;
  const running = asked && tried !== null && tried < goal;
  useFrameLoop(running, (dt) => setTried((n) => Math.min(goal, (n ?? 0) + (dt / TRY_S) * safe.prime)));
  const done = tried !== null && tried >= goal;
  const guess = tried === null ? safe.guess : done ? goal : drawnAt(tried, safe.prime);
  return {
    safe: useMemo(() => ({ ...safe, guess }), [safe, guess]),
    tried: done ? null : tried,
    running,
    /** The reader's change: the trying is over. */
    change: (next: Safe) => {
      setSafe(next);
      setTried(null);
      setAsked(false);
    },
    run: (on: boolean) => {
      if (on && (tried === null || done)) setTried(0);
      setAsked(on);
    },
  };
}

function SafeCard({ start }: { start: SecretshareRequest }) {
  const { t } = useTranslation();
  const { safe, tried, running, change, run } = useTrying(start);
  const [seed, setSeed] = useState(FIRST_SEED);
  const shown = useMemo(() => figures(safe), [safe]);
  useCheckSetting("secretshare", (setting) => {
    if (!("present" in setting)) return false;
    change(safeFrom(safe, setting));
    return true;
  });
  const w = (key: string, values?: Record<string, number>) => t(`experiments.secretshare.play.${key}`, values);
  /** Another curve through the same number: every share is a new one. */
  const deal = () => {
    const [a1, a2] = coefficients(seed, safe.prime);
    setSeed((seed + 1) % (MOST_SEED + 1));
    change(settled({ ...safe, a1, a2 }));
  };
  const status = tried === null ? statusKey(safe, shown) : "trying";
  return (
    <WidgetCard
      title={w("title")}
      hint={w("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={tried !== null} />
          <IconAction icon={Shuffle} label={w("deal")} onClick={deal} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <PeopleButtons safe={safe} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <SafeView safe={safe} shown={shown} tried={tried} />
            <figcaption className="text-center text-caption text-muted">{w(`caption_${safe.reckoning}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SafeControls safe={safe} start={start} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {w(`status.${status}`, {
              guess: safe.guess,
              secret: safe.secret,
              left: shown.possible.length,
              all: safe.prime,
              last: safe.prime - 1,
            })}
          </p>
          <Figures
            tiles={[
              { key: "possible", label: w("possible_tile"), value: shown.possible.length, digits: 0 },
              { key: "gone", label: w("gone_tile"), value: safe.prime - shown.possible.length, digits: 0 },
              { key: "largest", label: w("largest_tile"), value: Math.max(...shown.shares), digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Who has come with their share: five buttons, each pressed or not. */
function PeopleButtons({ safe, onChange }: { safe: Safe; onChange: (next: Safe) => void }) {
  const { t } = useTranslation();
  const label = t("experiments.secretshare.play.people");
  const toggle = (person: number) => {
    const present = PEOPLE.filter((x) => (x === person) !== safe.present.includes(x));
    onChange(settled({ ...safe, present }));
  };
  return (
    <div>
      <p className="mb-1 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {PEOPLE.map((person) => (
          <Button
            key={person}
            size="sm"
            variant={safe.present.includes(person) ? "accent" : "secondary"}
            aria-pressed={safe.present.includes(person)}
            aria-label={t("experiments.secretshare.play.person", { person })}
            onClick={() => toggle(person)}
          >
            {person}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The number tried, the safe's own, the way of reckoning and the safe's size. */
function SafeControls({
  safe,
  start,
  onChange,
}: {
  safe: Safe;
  start: SecretshareRequest;
  onChange: (next: Safe) => void;
}) {
  const { t } = useTranslation();
  const w = (key: string, values?: Record<string, number>) => t(`experiments.secretshare.play.${key}`, values);
  const last = safe.prime - 1;
  /** A number typed in is brought to the safe's own range: the engine takes whole ones only. */
  const within = (value: number) => Math.min(last, Math.max(0, Math.round(value)));
  const resize = (prime: string) => {
    const { present, reckoning } = safe;
    onChange(settled({ ...(Number(prime) === LARGE.prime ? LARGE : start), present, reckoning }));
  };
  return (
    <>
      <SliderField
        label={w("guess")}
        unit=""
        value={safe.guess}
        min={0}
        max={last}
        step={1}
        digits={0}
        hint={w("guess_hint")}
        onChange={(guess) => onChange({ ...safe, guess: within(guess) })}
      />
      <SliderField
        label={w("secret")}
        unit=""
        value={safe.secret}
        min={0}
        max={last}
        step={1}
        digits={0}
        hint={w("secret_hint")}
        onChange={(secret) => onChange(settled({ ...safe, secret: within(secret) }))}
      />
      <ToggleGroup
        label={w("reckoning")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={safe.reckoning}
        onChange={(reckoning: Reckoning) => onChange(settled({ ...safe, reckoning }))}
        options={RECKONINGS.map((way) => ({ value: way, label: w(`reckonings.${way}`) }))}
      />
      <ToggleGroup
        label={w("size")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(safe.prime)}
        onChange={resize}
        options={PRIMES.map((prime) => ({ value: String(prime), label: w("size_to", { last: prime - 1 }) }))}
      />
    </>
  );
}

/** The same with padlocks: how many it takes, and how many keys each person carries. */
function LocksCard() {
  const { t } = useTranslation();
  const [{ people, needed }, setGroup] = useState({ people: PEOPLE.length, needed: NEEDED });
  useCheckSetting("secretshare", (setting) => {
    if (!("people" in setting)) return false;
    setGroup({ people: settingNumber(setting, "people", people), needed: settingNumber(setting, "needed", needed) });
    return true;
  });
  const { locks, keys, without } = useMemo(() => cabinet(people, needed), [people, needed]);
  const w = (key: string, values?: Record<string, number>) => t(`experiments.secretshare.locks.${key}`, values);
  const whole = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));
  const [fewest, most] = CABINET_PEOPLE;
  return (
    <WidgetCard title={w("title")} hint={w("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1" data-no-dock>
            <LocksView people={people} without={without} />
            <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={w("people")}
            unit=""
            value={people}
            min={fewest}
            max={most}
            step={1}
            digits={0}
            onChange={(v) => {
              const next = whole(v, fewest, most);
              setGroup({ people: next, needed: Math.min(needed, next) });
            }}
          />
          <SliderField
            label={w("needed")}
            unit=""
            value={needed}
            min={LEAST_NEEDED}
            max={people}
            step={1}
            digits={0}
            hint={w("needed_hint")}
            onChange={(v) => setGroup({ people, needed: whole(v, LEAST_NEEDED, people) })}
          />
          <Figures
            tiles={[
              { key: "locks", label: w("locks_tile"), value: locks, digits: 0 },
              { key: "keys", label: w("keys_tile"), value: keys, digits: 0 },
              { key: "shares", label: w("shares_tile"), value: 1, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
