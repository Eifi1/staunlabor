import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WordlistRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wordlist";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { MEASURED, PACE_S, PAUSE_S, WORDS, figures, type Setup } from "./simulate/wordlist";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WordlistRun } from "./wordlist-run";
import { WordlistComputed, WordlistModel, WordlistTrick } from "./wordlist-sections";
import { CurveView } from "./wordlist-views";

/** The preview: the list as it is asked for at once, then after a longer and longer pause, seconds. */
const PREVIEW = { rest_s: 3, grows_s: 6, loop_s: 12, longest_s: 20 } as const;
/** Less than this between the end's share and the middle's is no advantage worth the name. */
const AHEAD = 0.02;

const clamp = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** The setup with every value inside the engine's bounds: whole words, and the word looked at one of the list. */
function bounded(s: Setup): Setup {
  const words = Math.round(clamp(s.words, WORDS));
  return {
    words,
    pace_s: clamp(s.pace_s, PACE_S),
    pause_s: clamp(s.pause_s, PAUSE_S),
    place: Math.round(clamp(s.place, [1, words])),
  };
}

/**
 * Why the middle of a list is forgotten (`experiments.wordlist`): the visitor reads fifteen words and types what is left, at once or
 * after counting backwards, and Atkinson and Shiffrin's model of words kept going says why the first and the last ones come back, from
 * the browser port (`simulate/wordlist.ts`, held to the engine by `simulate.test.ts`). No route: the model's start comes with the
 * defaults; the visitor's answers stay on the page.
 */
export function WordlistPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.wordlist as WordlistRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="wordlist"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wordlist.at.list")}</p>
          <p>{t("experiments.wordlist.at.pause")}</p>
          <p>{t("experiments.wordlist.at.private")}</p>
        </>
      }
      whatHappens={<WordlistModel />}
      computed={<WordlistComputed />}
      sweetSpot={<WordlistTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WordlistRun />
          <ModelCard setup={setup} onSetup={(next) => setSetup(bounded(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model's fifteen words: both ends high, then a growing pause takes the last ones, for the overview. */
export function WordlistPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wordlist as WordlistRequest | undefined;
  return start ? <PreviewCurve setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewCurve({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW.loop_s));
  const grown = Math.min(1, Math.max(0, (clock - PREVIEW.rest_s) / PREVIEW.grows_s));
  return <CurveView setup={{ ...setup, pause_s: grown * PREVIEW.longest_s }} />;
}

interface CardProps {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** The list, the pause and the word looked at, what the end is worth now, and the model's figures. */
function ModelControls({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wordlist.play.${key}`, values);
  const shown = figures(setup);
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const now = setup.pause_s === 0 ? "now" : shown.end - shown.middle > AHEAD ? "fading" : "gone";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${now}`, {
          start: percent(shown.start),
          middle: percent(shown.middle),
          end: percent(shown.end),
          pause: formatNumber(setup.pause_s, Number.isInteger(setup.pause_s) ? 0 : 1, locale),
        })}
      </p>
      <SliderField
        label={p("pause")}
        unit="s"
        value={setup.pause_s}
        min={PAUSE_S[0]}
        max={PAUSE_S[1]}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("pause_hint")}
        onChange={(pause_s) => onSetup({ ...setup, pause_s })}
      />
      <SliderField
        label={p("words")}
        unit=""
        value={setup.words}
        min={WORDS[0]}
        max={WORDS[1]}
        step={1}
        digits={0}
        marks={[15, 20]}
        onChange={(words) => onSetup({ ...setup, words })}
      />
      <SliderField
        label={p("pace")}
        unit="s"
        value={setup.pace_s}
        min={PACE_S[0]}
        max={PACE_S[1]}
        step={0.5}
        digits={1}
        onChange={(pace_s) => onSetup({ ...setup, pace_s })}
      />
      <Figures
        tiles={[
          { key: "recalled", label: p("recalled_tile"), value: shown.recalled, digits: 1, note: p("recalled_note") },
        ]}
      />
      <SliderField
        label={p("place")}
        unit=""
        value={setup.place}
        min={1}
        max={setup.words}
        step={1}
        digits={0}
        hint={p("place_hint")}
        onChange={(place) => onSetup({ ...setup, place })}
      />
      <Figures
        title={p("word_title", { place: String(setup.place) })}
        tiles={[
          { key: "recall", label: p("recall_tile"), value: 100 * shown.word.recall, digits: 0, unit: "%" },
          { key: "kept", label: p("kept_tile"), value: 100 * shown.word.kept, digits: 0, unit: "%" },
          { key: "found", label: p("found_tile"), value: 100 * shown.word.found, digits: 0, unit: "%" },
          { key: "going", label: p("going_tile"), value: shown.word.going_s, digits: 1, unit: "s" },
        ]}
      />
    </>
  );
}

/** The model: how a list fares, place by place, beside what was measured with the same list. */
function ModelCard({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wordlist.play.${key}`, values);

  // A check case's "Set it up": its list, its pause and the word it looks at.
  useCheckSetting("wordlist", (setting) => {
    onSetup({
      words: settingNumber(setting, "words", setup.words),
      pace_s: settingNumber(setting, "pace_s", setup.pace_s),
      pause_s: settingNumber(setting, "pause_s", setup.pause_s),
      place: settingNumber(setting, "place", setup.place),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <p className="mb-1 text-sm">{p("measured")}</p>
          <div className="flex flex-wrap gap-2">
            {MEASURED.map(([words, pace_s, pause_s]) => (
              <Button
                key={`${words}-${pause_s}`}
                size="sm"
                variant="secondary"
                aria-pressed={setup.words === words && setup.pace_s === pace_s && setup.pause_s === pause_s}
                onClick={() => onSetup({ ...setup, words, pace_s, pause_s })}
              >
                {p(pause_s === 0 ? "list_now" : "list_pause", { words: String(words), pause: String(pause_s) })}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CurveView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls setup={setup} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
