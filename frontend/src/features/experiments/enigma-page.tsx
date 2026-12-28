import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EnigmaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/enigma";
import { EnigmaComputed, EnigmaModel, EnigmaTrick } from "./enigma-sections";
import { CribView, MachineView, Paper, PathView, ROMAN } from "./enigma-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CABLES, drag, keys, LETTERS, look, MOST_CRIB, MOST_TEXT, WIRINGS, type Drag } from "./simulate/enigma";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a letter stands while the machine types by itself, s: two a second, so that no lamp flickers faster. */
const REST_S = 0.5;
/** Words to lay along the message, the long one first. */
const WORDS = ["KEINEBESONDERENEREIGNISSE", "WETTER", "NORD"] as const;
const PLACES = ["left", "middle", "right"] as const;

const ROOM: Room = { at: "experiments.enigma.play.status", widest: { lit: { number: "00" } } };

interface Part {
  setup: EnigmaRequest;
  onSetup: (next: EnigmaRequest) => void;
}

/** What the machine can take of what was typed: its 26 letters, as many as fit. */
const spelled = (typed: string, most: number) =>
  typed
    .toUpperCase()
    .replaceAll(/[^A-Z]/g, "")
    .slice(0, most);

/** `text` with another letter at `at`. */
const withLetter = (text: string, at: number, letter: string) => text.slice(0, at) + letter + text.slice(at + 1);

/** Another rotor in a place; if it stands in another one, the two change over, since the box holds each only once. */
function withRotor(rotors: string, at: number, rotor: string): string {
  const other = rotors.indexOf(rotor);
  return withLetter(other < 0 ? rotors : withLetter(rotors, other, rotors[at]), at, rotor);
}

/** A number as it is written, or, too long for that, by its power of ten. */
function large(value: number, locale: string): string {
  if (value < 1e15) return formatNumber(value, 0, locale);
  const power = Math.floor(Math.log10(value));
  const raised = [...String(power)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join("");
  return `${formatNumber(value / 10 ** power, 2, locale)}\u00a0·\u00a010${raised}`;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: EnigmaRequest, setting: CheckSetting): EnigmaRequest {
  const text = (key: "rotors" | "start" | "text" | "message" | "crib") => {
    const asked = setting[key];
    return typeof asked === "string" ? asked : current[key];
  };
  return {
    rotors: text("rotors"),
    start: text("start"),
    cables: settingNumber(setting, "cables", current.cables),
    text: text("text"),
    message: text("message"),
    crib: text("crib"),
    place: settingNumber(setting, "place", current.place),
  };
}

/**
 * The Enigma (`experiments.enigma`): a machine to type on, the current's way through its rotors, and a guessed word to lay along a message
 * until no letter meets itself; from the browser port (`simulate/enigma.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function EnigmaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.enigma as EnigmaRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<EnigmaRequest | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="enigma"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.enigma.at.task")}</p>
          <p>{t("experiments.enigma.at.page")}</p>
        </>
      }
      whatHappens={<EnigmaModel />}
      computed={<EnigmaComputed />}
      sweetSpot={<EnigmaTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <EnigmaPlay setup={setup} onSetup={setSetup} />
          <CribCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The letter A typed again and again, for the overview. */
export function EnigmaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.enigma as EnigmaRequest | undefined;
  return start ? <PreviewTyping start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewTyping({ start, paused = false }: { start: EnigmaRequest; paused?: boolean }) {
  const [setup, setSetup] = useState({ ...start, text: "A" });
  return <EnigmaPlay setup={setup} onSetup={setSetup} preview paused={paused} />;
}

/** Types the last letter again and again until the sheet is full; on the overview without end. */
function useTyping({ setup, onSetup }: Part, { preview = false, paused = false }: PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const rested = useRef(0);
  const full = setup.text.length >= MOST_TEXT;
  const type = (text: string) => onSetup({ ...setup, text });
  useFrameLoop(running, (dt) => {
    rested.current += dt;
    if (rested.current < REST_S) return;
    rested.current = 0;
    if (!full) type(setup.text + (setup.text.slice(-1) || "A"));
    else if (preview) type("A");
    else setRunning(false);
  });
  /** Runs or stops; with a full sheet it takes a new one, for the same letter. */
  const run = (on: boolean) => {
    rested.current = 0;
    if (on && full) type(setup.text.slice(-1));
    setRunning(on);
  };
  return { running, setRunning, run, full };
}

function EnigmaPlay({ setup, onSetup, preview = false, paused = false }: Part & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning, run, full } = useTyping({ setup, onSetup }, { preview, paused });
  const seen = useMemo(() => look(setup), [setup]);
  const pressed = setup.text.slice(-1);

  // A check case's "Set it up": the machine, the text, and the word on its message.
  useCheckSetting("enigma", (setting) => {
    if (preview) return false;
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const machine = <MachineView look={seen} rotors={setup.rotors} pressed={pressed} />;
  if (preview) return machine;

  const p = (key: string, words?: Record<string, string>) => t(`experiments.enigma.play.${key}`, words);
  const write = (text: string) => {
    setRunning(false);
    onSetup({ ...setup, text });
  };
  const words = { number: String(setup.text.length), typed: pressed, lit: seen.cipher.slice(-1) };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.text.length > 0 && !full} onRunningChange={run} />
          <RestartButton onClick={() => onSetup({ ...setup, text: "" })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {machine}
            <figcaption className="text-center text-caption text-muted">{p("caption_machine")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <PathView path={seen.path} rotors={setup.rotors} />
            <figcaption className="text-center text-caption text-muted">{p("caption_path")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{p(`status.${pressed ? (full ? "full" : "lit") : "none"}`, words)}</StatusLine>
          <Keyboard full={full} onKey={(letter) => write(setup.text + letter)} />
          <Input
            label={p("text")}
            value={setup.text}
            hint={p("text_hint", { most: String(MOST_TEXT) })}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => write(spelled(e.target.value, MOST_TEXT))}
          />
          <Paper label={p("typed")} text={setup.text} />
          <Paper label={p("lit")} text={seen.cipher} />
          <Machinery setup={setup} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The 26 keys, to press with a finger. */
function Keyboard({ full, onKey }: { full: boolean; onKey: (letter: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-9 gap-1" role="group" aria-label={t("experiments.enigma.play.keys")}>
      {[...LETTERS].map((letter) => (
        <Button
          key={letter}
          size="sm"
          variant="secondary"
          className="px-0"
          disabled={full}
          onClick={() => onKey(letter)}
        >
          {letter}
        </Button>
      ))}
    </div>
  );
}

/** The rotors, the letters they start at, the plugboard's cables, and how many settings that makes. */
function Machinery({ setup, onSetup }: Part) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, words?: Record<string, string>) => t(`experiments.enigma.play.${key}`, words);
  const count = keys(setup.cables);
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {PLACES.map((place, i) => (
          <Select
            key={place}
            label={p(`rotor.${place}`)}
            value={setup.rotors[i]}
            onChange={(e) => onSetup({ ...setup, rotors: withRotor(setup.rotors, i, e.target.value) })}
          >
            {Object.keys(WIRINGS).map((rotor) => (
              <option key={rotor} value={rotor}>
                {ROMAN[rotor]}
              </option>
            ))}
          </Select>
        ))}
        {PLACES.map((place, i) => (
          <Select
            key={place}
            label={p(`start.${place}`)}
            value={setup.start[i]}
            onChange={(e) => onSetup({ ...setup, start: withLetter(setup.start, i, e.target.value) })}
          >
            {[...LETTERS].map((letter) => (
              <option key={letter} value={letter}>
                {letter}
              </option>
            ))}
          </Select>
        ))}
      </div>
      <SliderField
        label={p("cables")}
        unit=""
        value={setup.cables}
        min={0}
        max={CABLES.length}
        step={1}
        digits={0}
        hint={p("cables_hint")}
        onChange={(v) => onSetup({ ...setup, cables: Math.round(Math.min(CABLES.length, Math.max(0, v))) })}
      />
      <p className="font-mono text-sm">{CABLES.slice(0, setup.cables).join(" ") || "–"}</p>
      <p className="text-sm">{p("count", { plugs: large(count.plugs, locale), total: large(count.total, locale) })}</p>
    </>
  );
}

/** Which sentence fits the place looked at: no word, a letter on itself, a place left, or the one where the word stands. */
function useVerdict(found: Drag, word: string, place: number): string {
  const { t } = useTranslation();
  const v = (key: string, words?: Record<string, string>) => t(`experiments.enigma.crib.verdict.${key}`, words);
  if (!word) return v("empty");
  const met = [...word].filter((letter, i) => letter === found.message[place + i]);
  const at = String(place + 1);
  if (met.length > 0) return v("clash", { at, letters: [...new Set(met)].join(", ") });
  return v(place === found.truth ? "true" : "free", { at });
}

/** A guessed word laid along a message. */
function CribCard({ setup, onSetup }: Part) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { rotors, start, cables, message, crib } = setup;
  // Without the typed text and the place: the message does not hang on them, and the machine may be typing by itself.
  const found = useMemo(
    () => drag({ rotors, start, cables, text: "", message, crib, place: 0 }),
    [rotors, start, cables, message, crib],
  );
  const places = found.clashes.length;
  const place = Math.max(0, Math.min(setup.place, places - 1));
  const verdict = useVerdict(found, crib, place);
  const c = (key: string, words?: Record<string, string>) => t(`experiments.enigma.crib.${key}`, words);
  const next = [...found.clashes.keys()].map((k) => (place + 1 + k) % places).find((k) => found.clashes[k] === 0);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2" data-no-dock>
            <CribView drag={found} word={crib} place={place} />
            <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium" data-testid="verdict">
            {verdict}
          </p>
          <SliderField
            label={c("place")}
            unit=""
            value={place + 1}
            min={1}
            max={Math.max(places, 2)}
            step={1}
            digits={0}
            disabled={places === 0}
            onChange={(v) => onSetup({ ...setup, place: Math.round(Math.min(places, Math.max(1, v))) - 1 })}
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={next === undefined || next === place}
            onClick={() => onSetup({ ...setup, place: next ?? place })}
          >
            {c("next")}
          </Button>
          {places > 0 && (
            <p className="text-sm">
              {c("left", {
                left: String(found.left),
                places: String(places),
                expected: formatNumber(found.expected, 1, locale),
              })}
            </p>
          )}
          <Input
            label={c("word")}
            value={crib}
            hint={c("word_hint", { most: String(MOST_CRIB) })}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => onSetup({ ...setup, crib: spelled(e.target.value, MOST_CRIB) })}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label={c("words")}>
            {WORDS.map((word) => (
              <Button key={word} size="sm" variant="secondary" onClick={() => onSetup({ ...setup, crib: word })}>
                {word}
              </Button>
            ))}
          </div>
          <ToggleGroup
            label={c("message")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={message}
            onChange={(v: string) => onSetup({ ...setup, message: v })}
            options={["own", "textbook"].map((value) => ({ value, label: c(`messages.${value}`) }))}
          />
          <p className="text-sm">
            {c(message === "own" ? (crib && found.truth < 0 ? "notes.absent" : "notes.own") : "notes.textbook")}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
