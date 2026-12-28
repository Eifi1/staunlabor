import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PenguinsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/penguins";
import { ExhibitFrame } from "./exhibit-frame";
import { PenguinsComputed, PenguinsModel, PenguinsTrick } from "./penguins-sections";
import { HuddleView, SharesView } from "./penguins-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  BIRDS,
  figures,
  MOST_TURNS,
  run,
  WHIM,
  WIND,
  type Huddle,
  type HuddleFigures,
  type Setup,
} from "./simulate/penguins";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a turn lasts on the page, seconds: the walk of one bird. */
const TURN_S = 0.5;
/** The preview shows a huddle one round old and begins again after two more. */
const PREVIEW = { from: 60, to: 180 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Warm in the crowd (`experiments.penguins`): penguins from above that each look only after themselves, turn by turn, and
 * the cold each has borne, from the browser port (`simulate/penguins.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function PenguinsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.penguins as PenguinsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="penguins"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.penguins.at.winter")}</p>
          <p>{t("experiments.penguins.at.rule")}</p>
          <p>{t("experiments.penguins.at.you")}</p>
        </>
      }
      whatHappens={<PenguinsModel />}
      computed={<PenguinsComputed />}
      sweetSpot={<PenguinsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PenguinsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The huddle after its first round, one bird after another going round it, for the overview. */
export function PenguinsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.penguins as PenguinsRequest | undefined;
  return start ? <PenguinsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Below this wind the loss in still air depends on how far the grid reaches (the engine's docstring), and the tile says so. */
const GRID_SHOWS = 0.5;

/** Which of the status lines holds. */
function statusKind(huddle: Huddle, moving: boolean, shown: HuddleFigures): string {
  if (huddle.turn === 0) return "start";
  if (!moving) return "still";
  if (shown.never_out === 0) return "all";
  return huddle.setup.wind === 0 ? "calm" : "begun";
}

function Status({ huddle, moving, shown }: { huddle: Huddle; moving: boolean; shown: HuddleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <StatusLine>
      {t(`experiments.penguins.play.status.${statusKind(huddle, moving, shown)}`, {
        turn: String(huddle.turn),
        birds: String(huddle.setup.birds),
        edge: String(shown.edge),
        inside: String(shown.never_out),
        fewest: String(shown.fewest),
        most: String(shown.most),
        cold: formatNumber(shown.coldest, 1, locale),
      })}
    </StatusLine>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.penguins.play.${key}`);
  return (
    <>
      <SliderField
        label={p("birds")}
        unit=""
        value={setup.birds}
        min={BIRDS[0]}
        max={BIRDS[1]}
        step={1}
        digits={0}
        hint={p("birds_hint")}
        onChange={(v) => onChange({ birds: Math.round(clamp(v, BIRDS)) })}
      />
      <SliderField
        label={p("wind")}
        unit=""
        value={setup.wind}
        min={WIND[0]}
        max={WIND[1]}
        step={0.1}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind: clamp(v, WIND) })}
      />
      <SliderField
        label={p("whim")}
        unit=""
        value={setup.whim}
        min={WHIM[0]}
        max={WHIM[1]}
        step={0.05}
        digits={2}
        hint={p("whim_hint")}
        onChange={(v) => onChange({ whim: clamp(v, WHIM) })}
      />
    </>
  );
}

function Tiles({ shown, wind }: { shown: HuddleFigures; wind: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const p = (key: string, values?: Record<string, string>) => t(`experiments.penguins.play.${key}`, values);
  return (
    <Figures
      tiles={[
        {
          key: "coldest",
          label: p("coldest"),
          value: shown.coldest,
          digits: 1,
          note: p("coldest_note", { warmest: n(shown.warmest, 1) }),
        },
        { key: "never_out", label: p("never_out"), value: shown.never_out, digits: 0, note: p("never_out_note") },
        {
          key: "wait",
          label: p("wait"),
          value: shown.wait,
          digits: 1,
          note:
            shown.spread === null
              ? p("wait_none")
              : p("wait_note", { spread: n(100 * shown.spread, 0), chance: n(100 * shown.chance, 0) }),
        },
        {
          key: "loss",
          label: p("loss"),
          value: 100 * shown.loss,
          digits: 1,
          unit: "%",
          note: p(wind < GRID_SHOWS ? "loss_note_calm" : "loss_note"),
        },
        {
          key: "open",
          label: p("open"),
          value: 100 * shown.open_share,
          digits: 1,
          unit: "%",
          note: p("open_note", { edge: String(shown.edge) }),
        },
        {
          key: "length",
          label: p("length"),
          value: shown.length_m,
          digits: 1,
          unit: "m",
          note: p("length_note", { breadth: n(shown.breadth_m, 1) }),
        },
        { key: "drift", label: p("drift"), value: shown.drift_m, digits: 1, unit: "m", note: p("drift_note") },
        { key: "peclet", label: p("peclet"), value: shown.peclet, digits: 1, note: p("peclet_note") },
      ]}
    />
  );
}

/** Who may move, and still air, above the sliders. */
function Choices({
  moving,
  calm,
  onMoving,
  onCalm,
}: {
  moving: boolean;
  calm: boolean;
  onMoving: (moving: boolean) => void;
  onCalm: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.penguins.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("who")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={moving ? "yes" : "no"}
        onChange={(v: string) => onMoving(v === "yes")}
        options={[
          { value: "yes", label: p("moving") },
          { value: "no", label: p("still") },
        ]}
      />
      <Button variant="secondary" size="sm" disabled={calm} onClick={onCalm}>
        {p("no_wind")}
      </Button>
    </div>
  );
}

function PenguinsPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [first] = useState(() => (preview ? run(start, PREVIEW.from) : begin(start)));
  const [huddle, setHuddle] = useState<Huddle>(first);
  const [moving, setMoving] = useState(true);
  // How much of the last turn's walk is over; at the start nobody is under way.
  const [part, setPart] = useState(1);
  const shown = useMemo(() => figures(huddle), [huddle]);
  const { setup } = huddle;
  const over = huddle.turn >= MOST_TURNS;

  useFrameLoop(running || part < 1, (dt) => {
    const next = part + dt / TURN_S;
    if (next < 1 || !running) {
      setPart(Math.min(1, next));
      return;
    }
    if (preview && huddle.turn >= PREVIEW.to) setHuddle(first);
    else if (over) setRunning(false);
    else {
      setHuddle(advance(huddle, moving));
      setPart(0);
    }
  });

  /** A new round huddle with this setup, nobody having moved yet. */
  const restart = (next: Setup, move = moving) => {
    setHuddle(begin(next));
    setMoving(move);
    setPart(1);
  };
  /** As many turns at once as there are birds, or up to the last one the page goes to. */
  const wholeRound = () => {
    let next = huddle;
    for (let k = 0; k < setup.birds && next.turn < MOST_TURNS; k += 1) next = advance(next, moving);
    setHuddle(next);
    setPart(1);
  };

  // A check case's "Set it up": its huddle after its turns, standing still.
  useCheckSetting("penguins", (setting) => {
    if (preview) return false;
    const number = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    const next: Setup = {
      birds: Math.round(number("birds", setup.birds)),
      wind: number("wind", setup.wind),
      whim: number("whim", setup.whim),
      seed: start.seed,
    };
    const move = setting.moving !== "no";
    setRunning(false);
    setMoving(move);
    setHuddle(run(next, Math.round(number("turns", 0)), move));
    setPart(1);
    return true;
  });

  const scene = <HuddleView huddle={huddle} part={part} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.penguins.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              if (on && over) restart(setup);
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => restart(setup)} />
          <Button size="sm" variant="secondary" disabled={over} onClick={wholeRound}>
            {p("play.round")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices
            moving={moving}
            calm={setup.wind === 0}
            onMoving={(move) => restart(setup, move)}
            onCalm={() => restart({ ...setup, wind: 0 })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SharesView huddle={huddle} />
            <figcaption className="text-center text-caption text-muted">{p("shares.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status huddle={huddle} moving={moving} shown={shown} />
          <Sliders setup={setup} onChange={(next) => restart({ ...setup, ...next })} />
          <Tiles shown={shown} wind={setup.wind} />
        </div>
      </div>
    </WidgetCard>
  );
}
