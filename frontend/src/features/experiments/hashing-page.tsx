import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HashingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hashing";
import { ExhibitFrame } from "./exhibit-frame";
import { HashingComputed, HashingModel, HashingTrick } from "./hashing-sections";
import { CourseView, HexPrint, PrintsView, SearchView } from "./hashing-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BITS, fitting, LEAST_SHORT, look, luck, MOST_BYTES, MOST_SHORT, ROUNDS, type Look } from "./simulate/hashing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a round stands while they pass by themselves, s: three a second, so that nothing flickers faster. */
const REST_S = 1 / 3;
/** How long the preview rests after the last round, s. */
const PREVIEW_HOLD_S = 3;

const ROOM: Room = {
  at: "experiments.hashing.play.status",
  widest: { none: { round: "00" }, some: { round: "00", bits: "000" } },
};

/** The next letter of the alphabet or the next digit, round from the last to the first; for any other character an x. */
function nextLetter(character: string): string {
  // An array's search: a text's would find the empty character at its start.
  const last = ["z", "Z", "9"].indexOf(character);
  if (last >= 0) return "aA0"[last];
  return /[a-yA-Y0-8]/.test(character) ? String.fromCharCode(character.charCodeAt(0) + 1) : "x";
}

/** The last two neighbours that are not alike, changed round. */
function swapped(text: string): string {
  const characters = [...text];
  for (let i = characters.length - 1; i > 0; i -= 1) {
    if (characters[i] !== characters[i - 1]) {
      [characters[i - 1], characters[i]] = [characters[i], characters[i - 1]];
      break;
    }
  }
  return characters.join("");
}

/** The changes a button makes to the text; where one cannot be made, the text stays as it is. */
const CHANGES = {
  letter: (text: string) => fitting([...text].slice(0, -1).join("") + nextLetter([...text].at(-1) ?? "")),
  swap: swapped,
  stop: (text: string) => fitting(`${text}.`),
  none: (text: string) => text,
};
type Change = keyof typeof CHANGES;
const KINDS: readonly Change[] = ["letter", "swap", "stop", "none"];

/** Another first text; the second follows with the change it had, unless the reader wrote it himself. */
function withText(setup: HashingRequest, typed: string): HashingRequest {
  const text = fitting(typed);
  const kind =
    setup.changed === setup.text ? "none" : KINDS.find((name) => CHANGES[name](setup.text) === setup.changed);
  return { ...setup, text, changed: kind ? CHANGES[kind](text) : setup.changed };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: HashingRequest, setting: CheckSetting): HashingRequest {
  const text = (key: "text" | "changed") => (typeof setting[key] === "string" ? setting[key] : current[key]);
  return {
    text: text("text"),
    changed: text("changed"),
    rounds: settingNumber(setting, "rounds", current.rounds),
    short_bits: settingNumber(setting, "short_bits", current.short_bits),
  };
}

/**
 * The fingerprint of a text (`experiments.hashing`): two texts that differ by a letter, their SHA-256 fingerprints round after round, and the
 * search for a second text with the same shortened fingerprint, from the browser port (`simulate/hashing.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HashingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hashing as HashingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<HashingRequest | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hashing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hashing.at.task")}</p>
          <p>{t("experiments.hashing.at.page")}</p>
        </>
      }
      whatHappens={<HashingModel />}
      computed={<HashingComputed />}
      sweetSpot={<HashingTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <HashingPlay setup={setup} onSetup={setSetup} />
          <SearchCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The rounds pass by themselves, from none to all, for the overview. */
export function HashingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hashing as HashingRequest | undefined;
  return start ? <PreviewRounds start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRounds({ start, paused = false }: { start: HashingRequest; paused?: boolean }) {
  const [setup, setSetup] = useState({ ...start, rounds: 0 });
  return <HashingPlay setup={setup} onSetup={setSetup} preview paused={paused} />;
}

/** Lets the rounds pass one by one up to the last; on the overview again and again. */
function useRounds(
  rounds: number,
  onRounds: (rounds: number) => void,
  { preview = false, paused = false }: PreviewMode,
) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const rested = useRef(0);
  const done = rounds >= ROUNDS;
  useFrameLoop(running, (dt) => {
    rested.current += dt;
    if (rested.current < (done && preview ? PREVIEW_HOLD_S : REST_S)) return;
    rested.current = 0;
    if (!done) onRounds(rounds + 1);
    else if (preview) onRounds(0);
    else setRunning(false);
  });
  /** Runs or stops; from the last round it begins anew. */
  const run = (on: boolean) => {
    rested.current = 0;
    if (on && done) onRounds(0);
    setRunning(on);
  };
  return { running, setRunning, run, done };
}

/** Which sentence fits: the same text twice, the change not yet at work, the avalanche on its way, or the whole fingerprint. */
function useStatus(setup: HashingRequest, bits: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, words?: Record<string, string>) => t(`experiments.hashing.play.status.${key}`, words);
  if (setup.text === setup.changed) return s("same");
  const round = String(setup.rounds);
  if (bits === 0) return s("none", { round });
  if (setup.rounds < ROUNDS) return s("some", { round, bits: String(bits) });
  return s("full", { bits: String(bits), share: formatNumber((100 * bits) / BITS, 0, locale) });
}

/** The two texts and the changes a button makes. */
function Texts({ setup, onSetup }: { setup: HashingRequest; onSetup: (next: HashingRequest) => void }) {
  const { t } = useTranslation();
  const p = (key: string, words?: Record<string, string>) => t(`experiments.hashing.play.${key}`, words);
  return (
    <>
      <Input
        label={p("text")}
        value={setup.text}
        hint={p("text_hint", { most: String(MOST_BYTES) })}
        onChange={(e) => onSetup(withText(setup, e.target.value))}
      />
      <Input
        label={p("changed")}
        value={setup.changed}
        onChange={(e) => onSetup({ ...setup, changed: fitting(e.target.value) })}
      />
      <div>
        <p className="mb-1 text-sm font-medium">{p("change")}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={p("change")}>
          {KINDS.map((kind) => {
            const changed = CHANGES[kind](setup.text);
            return (
              <Button
                key={kind}
                size="sm"
                variant="secondary"
                disabled={kind !== "none" && changed === setup.text}
                onClick={() => onSetup({ ...setup, changed })}
              >
                {p(`changes.${kind}`)}
              </Button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** The bits that differ, their share, and what a mere sum of the letters says. */
function LookTiles({ seen, bits }: { seen: Look; bits: number }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, unit?: string): Tile => ({
    key,
    label: t(`experiments.hashing.play.tiles.${key}`),
    value,
    digits: 0,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("bits", bits),
        tile("share", (100 * bits) / BITS, "%"),
        tile("first_sum", seen.first_sum),
        tile("second_sum", seen.second_sum),
      ]}
    />
  );
}

function HashingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: HashingRequest; onSetup: (next: HashingRequest) => void } & PreviewMode) {
  const { t } = useTranslation();
  const place = (rounds: number) => onSetup({ ...setup, rounds });
  const { running, setRunning, run, done } = useRounds(setup.rounds, place, { preview, paused });
  const seen = useMemo(() => look(setup), [setup]);
  const bits = seen.course[setup.rounds];
  const status = useStatus(setup, bits);

  // A check case's "Set it up": its texts, the rounds and the short fingerprint.
  useCheckSetting("hashing", (setting) => {
    if (preview) return false;
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const prints = <PrintsView look={seen} />;
  if (preview) return prints;

  const p = (key: string) => t(`experiments.hashing.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.rounds > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => place(0)} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {prints}
            <figcaption className="text-center text-caption text-muted">{p("caption_prints")}</figcaption>
          </figure>
          <HexPrint label={p("hex_first")} words={seen.first} other={seen.second} />
          <HexPrint label={p("hex_second")} words={seen.second} other={seen.first} />
          <figure className="space-y-2" data-no-dock>
            <CourseView course={seen.course} rounds={setup.rounds} />
            <figcaption className="text-center text-caption text-muted">{p("caption_course")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Texts setup={setup} onSetup={onSetup} />
          {/* Held while the hand is in it: the clock would write over a number half typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("rounds")}
              unit=""
              value={setup.rounds}
              min={0}
              max={ROUNDS}
              step={1}
              digits={0}
              hint={p("rounds_hint")}
              onChange={(v) => {
                setRunning(false);
                place(Math.round(Math.min(ROUNDS, Math.max(0, v))));
              }}
            />
          </div>
          <LookTiles seen={seen} bits={bits} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The fingerprint cut short, and the numbers tried until one has the first text's and until any two agree. */
function SearchCard({ setup, onSetup }: { setup: HashingRequest; onSetup: (next: HashingRequest) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { text, short_bits: bits } = setup;
  // Without the rounds: they pass three times a second, and the search knows only the whole fingerprint.
  const found = useMemo(() => luck({ text, changed: text, rounds: ROUNDS, short_bits: bits }), [text, bits]);
  const n = (value: number) => formatNumber(value, 0, locale);
  const s = (key: string, words?: Record<string, string>) => t(`experiments.hashing.search.${key}`, words);
  return (
    <WidgetCard title={s("title")} hint={s("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2" data-no-dock>
            <SearchView bits={bits} luck={found} />
            <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={s("short")}
            unit=""
            value={bits}
            min={LEAST_SHORT}
            max={MOST_SHORT}
            step={1}
            digits={0}
            hint={s("short_hint")}
            onChange={(v) =>
              onSetup({ ...setup, short_bits: Math.round(Math.min(MOST_SHORT, Math.max(LEAST_SHORT, v))) })
            }
          />
          <p className="text-sm">
            {s("own")} <span className="font-mono font-bold">{found.own.toString(2).padStart(bits, "0")}</span>
          </p>
          <p className="text-sm">{s("match", { number: n(found.match), mean: n(found.match_mean) })}</p>
          <p className="text-sm">
            {s("twins", { one: n(found.twin), other: n(found.twins), mean: n(found.twins_mean) })}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
