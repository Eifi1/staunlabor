import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, RotateCw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { PicturenailsRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/picturenails";
import { ExhibitFrame } from "./exhibit-frame";
import { lasts, type Pull } from "./picturenails-cord";
import { PicturenailsComputed, PicturenailsModel, PicturenailsTrick } from "./picturenails-sections";
import { HangingView, WordView } from "./picturenails-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  byHalves,
  FEWEST_NAILS,
  figures,
  MOST_NAILS,
  MOST_TURNS,
  namesOf,
  opposite,
  type Hanging,
  type HangingFigures,
} from "./simulate/picturenails";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's hangings, by their number of nails: over all of them; then those that fall once one, or two, are gone. */
const PRESETS: Record<number, readonly (readonly [string, string])[]> = {
  2: [
    ["usual", "ab"],
    ["any_one", byHalves("ab")],
  ],
  3: [
    ["usual", "abc"],
    ["any_one", byHalves("abc")],
    ["any_two", "abcABC"],
  ],
  4: [
    ["usual", "abcd"],
    ["any_one", byHalves("abcd")],
    ["any_three", "abcdABCD"],
  ],
};

/** The preview: the trick hanging, one nail pulled, the picture on the floor; then the other nail's turn. */
const PREVIEW = { word: byHalves("ab"), hangs: 1.6, lies: 1.4 };

type Say = (key: string, o?: Record<string, string>) => string;

/** The nails' numbers, as the page writes a set of them: 1 + 2. */
const numbers = (names: string) => [...names].map((name) => "abcd".indexOf(name) + 1).join(" + ");

/** The sets of nails whose going is enough, none with a nail too many. */
const smallest = (felled: string[]) =>
  felled.filter(
    (some) => !felled.some((other) => other.length < some.length && [...other].every((name) => some.includes(name))),
  );

/**
 * Two nails, and one is not enough (`experiments.picturenails`): a cord the visitor winds round two to four nails, and
 * what becomes of it when nails are pulled, from the browser port (`simulate/picturenails.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PicturenailsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.picturenails as PicturenailsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="picturenails"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.picturenails.at.wall")}</p>
          <p>{t("experiments.picturenails.at.play")}</p>
        </>
      }
      whatHappens={<PicturenailsModel />}
      computed={<PicturenailsComputed />}
      sweetSpot={<PicturenailsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PicturenailsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The trick hanging, falling from one nail and then from the other, for the overview. */
export function PicturenailsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const pullOf = (pulling: string): Pull => ({ word: PREVIEW.word, gone: "", pulling });
  const round = PREVIEW.hangs + lasts(pullOf("a")) + PREVIEW.lies;
  const into = (clock % round) - PREVIEW.hangs;
  const pulling = into < 0 ? "" : Math.floor(clock / round) % 2 === 0 ? "a" : "b";
  return <HangingView nails={2} pull={pullOf(pulling)} clock={Math.max(0, into)} />;
}

/** What the reader is told: whether the picture hangs, and on how many turns. */
function statusOf(p: Say, pull: Pull, shown: HangingFigures, moving: boolean): string {
  const out = pull.gone + pull.pulling;
  if (pull.word === "") return p("status.none");
  if (moving) return p("status.moving", { nail: numbers(pull.pulling) });
  if (out === "") return p("status.hangs", { turns: String(shown.turns) });
  const nails = numbers(out);
  return shown.falls ? p("status.falls", { nails }) : p("status.still", { nails, turns: String(shown.left.length) });
}

/** For each nail its two ways round and its pull. */
function NailRows({
  hanging,
  out,
  onWind,
  onPull,
}: {
  hanging: Hanging;
  out: string;
  onWind: (turn: string) => void;
  onPull: (name: string) => void;
}) {
  const { t } = useTranslation();
  const p: Say = (key, o) => t(`experiments.picturenails.play.${key}`, o);
  const { nails, word } = hanging;
  /** A turn back is always free: it takes the last one off. */
  const full = (turn: string) => word.length >= MOST_TURNS && word.at(-1) !== opposite(turn);
  return (
    <div className="space-y-2">
      {[...namesOf(nails)].map((name, k) => {
        const nail = String(k + 1);
        const [cw, ccw] = [name, name.toUpperCase()];
        return (
          <div key={name} role="group" aria-label={p("nail", { nail })} className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-sm font-medium text-primary">{p("nail", { nail })}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={full(cw)}
              aria-label={p("wind", { nail })}
              onClick={() => onWind(cw)}
            >
              <RotateCw className="size-4" aria-hidden />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={full(ccw)}
              aria-label={p("wind_back", { nail })}
              onClick={() => onWind(ccw)}
            >
              <RotateCcw className="size-4" aria-hidden />
            </Button>
            <Button size="sm" disabled={word === "" || out.includes(name)} onClick={() => onPull(name)}>
              {p("pull", { nail })}
            </Button>
          </div>
        );
      })}
    </div>
  );
}

function HangingTiles({ shown }: { shown: HangingFigures }) {
  const { t } = useTranslation();
  const p: Say = (key, o) => t(`experiments.picturenails.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "turns", label: p("turns_tile"), value: shown.turns, digits: 0 },
        { key: "left", label: p("left_tile"), value: shown.left.length, digits: 0 },
        ...shown.net.map((net, k) => ({
          key: `net-${k + 1}`,
          label: p("net_tile", { nail: String(k + 1) }),
          value: net,
          digits: 0,
        })),
      ]}
    />
  );
}

function PicturenailsPlay({ start }: { start: Hanging }) {
  const { t } = useTranslation();
  const [hanging, setHanging] = useState<Hanging>(start);
  /** The nails gone and at rest, the one pulled last, and the seconds since. */
  const [gone, setGone] = useState("");
  const [pulling, setPulling] = useState("");
  const [clock, setClock] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const { nails, word } = hanging;
  const pull: Pull = { word, gone, pulling };
  const end = lasts(pull);
  const moving = running && clock < end;
  const shown = figures(hanging, gone + pulling);

  useFrameLoop(moving, (dt) => setClock((s) => Math.min(end, s + dt)));

  /** Every nail back in the wall, the cord as wound. */
  const back = () => {
    setGone("");
    setPulling("");
    setClock(0);
    setRunning(false);
  };
  const hang = (next: Hanging) => {
    setHanging(next);
    back();
  };
  /** One more turn; a turn straight back takes the last one off. */
  const wind = (turn: string) =>
    hang({ nails, word: word.at(-1) === opposite(turn) ? word.slice(0, -1) : word + turn });
  /** One more nail out: shown as it goes, or at once at its end for a reader who asked for reduced motion. */
  const pullOut = (name: string) => {
    const next = { word, gone: gone + pulling, pulling: name };
    setGone(next.gone);
    setPulling(name);
    setClock(startsRunning() ? 0 : lasts(next));
    setRunning(startsRunning());
  };
  /** Run at the end shows the last pull again. */
  const run = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its nails and its cord, every nail in.
  useCheckSetting("picturenails", (setting) => {
    hang({ nails: Number(setting.nails), word: String(setting.word) });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.picturenails.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={moving}
            onRunningChange={run}
            started={clock > 0 && clock < end}
            disabled={pulling === ""}
          />
          <RestartButton onClick={back} disabled={pulling === ""} labels={{ restart: p("back") }} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("nails")}
            labelPlacement="above"
            size="sm"
            value={String(nails)}
            onChange={(v: string) => hang({ nails: Number(v), word: namesOf(Number(v)) })}
            options={Array.from({ length: MOST_NAILS - FEWEST_NAILS + 1 }, (_, k) => {
              const value = String(FEWEST_NAILS + k);
              return { value, label: value };
            })}
          />
          <div className="flex flex-wrap gap-2">
            {PRESETS[nails].map(([key, preset]) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => hang({ nails, word: preset })}>
                {p(`presets.${key}`)}
              </Button>
            ))}
          </div>
          <p className="min-h-10 text-sm font-medium text-primary" role="status">
            {statusOf(p, pull, shown, clock < end)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <HangingView nails={nails} pull={pull} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WordView pull={pull} clock={clock} />
          <NailRows hanging={hanging} out={gone + pulling} onWind={wind} onPull={pullOut} />
          <Button variant="secondary" size="sm" disabled={word === ""} onClick={() => hang({ nails, word: "" })}>
            {p("unwind")}
          </Button>
          <HangingTiles shown={shown} />
          {word !== "" && (
            <p className="text-sm text-primary">
              {p("enough", { sets: smallest(shown.felled).map(numbers).join(" · ") })}
            </p>
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
