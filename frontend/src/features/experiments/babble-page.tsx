import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { BabbleRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BabbleComputed, BabbleModel, BabbleTrick } from "./babble-sections";
import { PaperView, shown } from "./babble-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/babble";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  babble,
  copied,
  followers,
  knownShare,
  LENGTH,
  MOST_ORDER,
  placesOf,
  spread,
  TEXTS,
  type TextName,
} from "./simulate/babble";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = Object.keys(TEXTS) as TextName[];
/** Letters on the sheet as the page opens, which fill it, and letters a second as the die writes. */
const OPENED = 300;
const RATE = 5;

/** What is set, and how many letters have been drawn, a part of the next one included. */
interface Setup extends BabbleRequest {
  drawn: number;
}

const memoryOf = (order: number) => Math.max(0, order - 1);

/** The page's start: a reader of German gets the German text, everyone else the English one. */
function useStart(): Setup | undefined {
  const defaults = useExperimentsDefaults();
  const german = useLocale().startsWith("de");
  const start = defaults.data?.babble as BabbleRequest | undefined;
  return start && { ...start, text: german ? start.text : "english", drawn: OPENED };
}

/**
 * The text nobody wrote (`experiments.babble`): a die writes letter by letter,
 * with the odds a text gives the letters after the few before; the reader sets
 * how many it looks back at. From the browser port (`simulate/babble.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BabblePage() {
  const { t } = useTranslation();
  const { isPending, error } = useExperimentsDefaults();
  const start = useStart();
  return (
    <ExhibitFrame
      exhibit="babble"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.babble.at.book")}</p>
          <p>{t("experiments.babble.at.page")}</p>
          <p>{t("experiments.babble.at.history")}</p>
        </>
      }
      whatHappens={<BabbleModel />}
      computed={<BabbleComputed />}
      sweetSpot={<BabbleTrick />}
    >
      {isPending || !start ? <BuildPending pending={isPending} error={error} /> : <BabblePlay start={start} />}
    </ExhibitFrame>
  );
}

/** The die at work, for the overview. */
export function BabblePreview({ paused }: PreviewProps) {
  const start = useStart();
  return start ? <PreviewPaper start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPaper({ start, paused }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState(start);
  useFrameLoop(running, (dt) => setSetup((s) => ({ ...s, drawn: (s.drawn + dt * RATE) % LENGTH })));
  return <PaperView {...useSheet(setup)} />;
}

/** All the text these throws give, as far as it is written, and the odds of the last throw. */
function useSheet({ text, order, seed, drawn }: Setup) {
  const { t } = useTranslation();
  const table = useMemo(() => followers(text, order), [text, order]);
  const all = useMemo(() => babble(text, order, seed, table), [text, order, seed, table]);
  const memory = memoryOf(order);
  const letters = Math.floor(drawn);
  const written = all.slice(0, memory + letters);
  const thrown = memory + Math.max(0, letters - 1);
  const before = all.slice(thrown - memory, thrown);
  const key = memory ? "after" : order ? "alone" : "even";
  return {
    ...{ name: text, table, written, memory, before },
    drawn: letters > 0,
    counts: table.get(before)!,
    head: t(`experiments.babble.odds.${key}`, { before: shown(before) }),
  };
}
type Sheet = ReturnType<typeof useSheet>;

/** What the last throw was, in words. */
function useStatus(sheet: Sheet, order: number, running: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { before, counts, drawn, memory, written } = sheet;
  const sign = written[written.length - 1] ?? "";
  const places = placesOf(counts);
  const keyOf = () => {
    if (running) return "running";
    if (!drawn) return memory ? "start" : "blank";
    if (!memory) return order ? "alone" : "even";
    if (counts.size > 1) return "drawn";
    return places > 1 ? "settled" : "once";
  };
  return t(`experiments.babble.play.status.${keyOf()}`, {
    before: shown(before),
    sign: shown(sign),
    number: formatNumber(counts.get(sign) ?? 0, 0, locale),
    places: formatNumber(places, 0, locale),
  });
}

/** What the die looks at, and what comes of it. */
function Column({
  setup,
  sheet,
  running,
  onSetup,
}: {
  setup: Setup;
  sheet: Sheet;
  running: boolean;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.babble.play.${key}`, values);
  const { text, order } = setup;
  const { table, written } = sheet;
  const { bits, settled } = useMemo(() => spread(table), [table]);
  const known = knownShare(text, written);
  const signs = copied(text, written).reduce((all, [from, to]) => all + to - from, 0);
  const share = (key: string, value: number | null) => ({
    key,
    label: p(key),
    value: value === null ? null : 100 * value,
    digits: 0,
    unit: "%",
    note: p(`${key}_note`),
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useStatus(sheet, order, running)}
      </p>
      <SliderField
        label={p("memory")}
        unit=""
        value={memoryOf(order)}
        min={0}
        max={MOST_ORDER - 1}
        step={1}
        digits={0}
        hint={p("memory_hint")}
        onChange={(v) => onSetup({ ...setup, order: 1 + Math.min(MOST_ORDER - 1, Math.max(0, Math.round(v))) })}
      />
      <Switch
        label={p("even")}
        description={p("even_note")}
        checked={order === 0}
        onCheckedChange={(on) => onSetup({ ...setup, order: on ? 0 : 1 })}
      />
      <Figures
        tiles={[
          {
            key: "open",
            label: p("open"),
            value: 2 ** bits,
            digits: 1,
            note: p("open_note", { bits: formatNumber(bits, 2, locale) }),
          },
          share("settled", settled),
          share("known", known),
          share("copied", written ? signs / written.length : null),
        ]}
      />
      <p className="text-sm">{p(`sources.${text}`, { signs: formatNumber(TEXTS[text].length, 0, locale) })}</p>
    </>
  );
}

/** Holds the state itself: kept by the page, every letter would set the text and its formulas anew. */
function BabblePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.babble.play.${key}`);
  const [setup, setSetup] = useState(start);
  const { running: wished, setRunning } = useRunning({});
  const running = wished && setup.drawn < LENGTH;
  const further = (letters: number) => setSetup((s) => ({ ...s, drawn: Math.min(LENGTH, s.drawn + letters) }));
  useFrameLoop(running, (dt) => further(dt * RATE));
  useCheckSetting("babble", (setting) => {
    setSetup({ ...start, text: setting.text as TextName, order: settingNumber(setting, "order", start.order) });
    setRunning(false);
    return true;
  });
  const sheet = useSheet(setup);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={setup.drawn > 0} />
          <Button
            size="sm"
            variant="secondary"
            aria-label={p("step")}
            disabled={setup.drawn >= LENGTH}
            onClick={() => {
              setRunning(false);
              setSetup((s) => ({ ...s, drawn: Math.floor(s.drawn) + 1 }));
            }}
          >
            +1
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("shuffle")}
            onClick={() => setSetup({ ...setup, seed: Math.floor(Math.random() * 2 ** 32) })}
          />
          <RestartButton
            labels={{ restart: p("restart") }}
            disabled={setup.drawn === 0}
            onClick={() => {
              setRunning(false);
              setSetup({ ...setup, drawn: 0 });
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("text")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.text}
            onChange={(text: TextName) => setSetup({ ...setup, text })}
            options={NAMES.map((name) => ({ value: name, label: p(`texts.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PaperView {...sheet} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Column setup={setup} sheet={sheet} running={running} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
