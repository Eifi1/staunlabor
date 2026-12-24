import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { RetrogradeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/retrograde";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RetrogradeComputed, RetrogradeModel, RetrogradeTrick } from "./retrograde-sections";
import { dateOf, OrbitsView, SkyView, spanOf } from "./retrograde-views";
import {
  circles,
  LEAST_DAY,
  loopFor,
  loopNear,
  MOST_DAY,
  PLANETS,
  sight,
  type Loop,
  type Planet,
  type Sight,
} from "./simulate/retrograde";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Ten days pass in a second: Mars's way back in eight. */
const DAYS_PER_S = 10;
/** A planet stands still, in words, this close to its turning, days. */
const STILL_D = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/** Whose loop, and which. */
interface Chosen {
  planet: Planet;
  loop: Loop;
}

/**
 * The planet that turns back (`experiments.retrograde`): the earth and Mars,
 * Jupiter or Venus go round the sun, the line from one through the other
 * points at the stars, and for some weeks it swings back. From the browser
 * port (`simulate/retrograde.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function RetrogradePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.retrograde as RetrogradeRequest | undefined) ?? null;
  const first = useMemo(() => start && { planet: start.planet, loop: loopFor(start) }, [start]);
  const [picked, setPicked] = useState<Chosen | null>(null);
  const chosen = picked ?? first;
  return (
    <ExhibitFrame
      exhibit="retrograde"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.retrograde.at.wander")}</p>
          <p>{t("experiments.retrograde.at.line")}</p>
          <p>{t("experiments.retrograde.at.try")}</p>
        </>
      }
      whatHappens={<RetrogradeModel />}
      computed={<RetrogradeComputed />}
      sweetSpot={<RetrogradeTrick chosen={chosen} />}
    >
      {defaults.isPending || !chosen || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RetrogradePlay chosen={chosen} opens={start.day} onChoose={setPicked} />
      )}
    </ExhibitFrame>
  );
}

/** Mars's next loop again and again, for the overview. */
export function RetrogradePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.retrograde as RetrogradeRequest | undefined;
  const chosen = useMemo(() => start && { planet: start.planet, loop: loopFor(start) }, [start]);
  if (!start || !chosen) return <PreviewPending />;
  return <RetrogradePlay chosen={chosen} opens={start.day} preview paused={paused} />;
}

/** What the reader is told: on its way, standing still, going back, being passed, or on its way again. */
function statusOf(say: Say, { planet, loop }: Chosen, day: number, name: string, date: (day: number) => string) {
  const told = { planet: name, turn: date(loop.start), middle: date(loop.middle), end: date(loop.end) };
  if (Math.min(Math.abs(day - loop.start), Math.abs(day - loop.end)) <= STILL_D) return say("still", told);
  if (day < loop.start) return say("before", told);
  if (day > loop.end) return say("after", told);
  const side = planet === "venus" ? "inside" : "outside";
  if (Math.abs(day - loop.middle) <= STILL_D) return say(`passing_${side}`, told);
  return say(`${day < loop.middle ? "closing" : "leaving"}_${side}`, told);
}

/** The sky today and the loop, as tiles. */
function tilesOf(p: (key: string) => string, { planet, loop }: Chosen, now: Sight, next: number): Tile[] {
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  const round = circles(planet);
  return [
    tile("speed", now.speed, 2, "°/d"),
    tile("distance", now.au, 2, "au"),
    tile("from_sun", now.from_sun, 0, "°"),
    tile("lasts", loop.end - loop.start, 0, "d"),
    tile("arc", loop.arc, 1, "°"),
    tile("nearest", loop.nearest_au, 2, "au"),
    tile("circles", round.lasts, 0, "d"),
    tile("next", next, 0, "d"),
  ];
}

/** Which planet, the day by hand, what one sees and the figures. */
function RetrogradeControls({
  chosen,
  day,
  onDay,
  status,
  next,
}: {
  chosen: Chosen;
  day: number;
  onDay: (day: number) => void;
  status: string;
  next: number;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.retrograde.play.${key}`);
  const { planet, loop } = chosen;
  const { from, to } = spanOf(planet, loop);
  const [least, most] = [Math.ceil(from - loop.middle), Math.floor(to - loop.middle)];
  return (
    <>
      <SliderField
        label={p("day")}
        unit="d"
        value={clamp(day - loop.middle, least, most)}
        min={least}
        max={most}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("day_hint")}
        onChange={(v) => onDay(loop.middle + clamp(v, least, most))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, chosen, sight(planet, day), next)} />
    </>
  );
}

/** The loop before and the one after, null where the engine's days end. */
function useNeighbours({ planet, loop }: Chosen) {
  return useMemo(() => {
    const step = circles(planet).synodic;
    const inside = (day: number) => day >= LEAST_DAY && day <= MOST_DAY;
    const after = loopNear(planet, loop.middle + step);
    return {
      before: inside(loop.middle - step) ? loopNear(planet, loop.middle - step) : null,
      after: inside(loop.middle + step) ? after : null,
      next: after.middle - loop.middle,
    };
  }, [planet, loop]);
}

function RetrogradePlay({
  chosen,
  opens,
  onChoose,
  preview = false,
  paused = false,
}: { chosen: Chosen; opens: number; onChoose?: (next: Chosen) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { planet, loop } = chosen;
  const { from, to } = spanOf(planet, loop);
  const [day, setDay] = useState(() => clamp(opens, from, to));
  const { before, after, next } = useNeighbours(chosen);

  useFrameLoop(running, (dt) => {
    const then = day + dt * DAYS_PER_S;
    if (then < to) setDay(then);
    else if (preview) setDay(from);
    else {
      setDay(to);
      setRunning(false);
    }
  });

  /** Another loop, from its first day or a day given, and with `go` run at once. */
  const choose = (other: Planet, its: Loop, go: boolean, at?: number) => {
    const span = spanOf(other, its);
    onChoose?.({ planet: other, loop: its });
    setDay(at === undefined ? span.from : clamp(at, span.from, span.to));
    setRunning(go);
  };
  // A check case's "Set it up": the loop nearest to its day, the clock at that day.
  useCheckSetting("retrograde", (setting) => {
    if (preview || !onChoose) return false;
    const other = PLANETS.find((name) => name === setting.planet) ?? planet;
    const at = settingNumber(setting, "day", day);
    choose(other, loopFor({ planet: other, day: at }), false, at);
    return true;
  });

  const scene = <OrbitsView planet={planet} loop={loop} day={day} />;
  if (preview || !onChoose) return scene;

  const p = (key: string) => t(`experiments.retrograde.play.${key}`);
  const say: Say = (key, o) => t(`experiments.retrograde.play.status.${key}`, o);
  const name = (which: Planet) => t(`experiments.retrograde.planets.${which}`);
  /** Runs again from the first day once the last is over. */
  const go = (on: boolean) => {
    if (on && day >= to) setDay(from);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={day > from && day < to} />
          <RestartButton onClick={() => setDay(from)} onRunningChange={setRunning} />
          <IconAction
            icon={ChevronLeft}
            label={p("before")}
            disabled={!before}
            onClick={() => before && choose(planet, before, true)}
          />
          <IconAction
            icon={ChevronRight}
            label={p("after")}
            disabled={!after}
            onClick={() => after && choose(planet, after, true)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("planet")}
            options={PLANETS.map((which) => ({ value: which, label: name(which) }))}
            value={planet}
            onChange={(which) => choose(which, loopNear(which, clamp(loop.middle, LEAST_DAY, MOST_DAY)), true)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <SkyView planet={planet} loop={loop} day={day} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.retrograde.sky.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RetrogradeControls
            chosen={chosen}
            day={day}
            onDay={(at) => {
              setRunning(false);
              setDay(at);
            }}
            status={statusOf(say, chosen, day, name(planet), (at) => dateOf(at, locale))}
            next={next}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
