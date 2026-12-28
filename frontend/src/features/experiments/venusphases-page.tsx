import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VenusphasesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/venusphases";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { brightestDay, DAY, moment, widestDay, WORLDS, type Setup, type Sighting } from "./simulate/venusphases";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VenusphasesComputed, VenusphasesModel, VenusphasesTrick } from "./venusphases-sections";
import { SceneView, WorldsView } from "./venusphases-views";

/** Twenty days pass in a second: one round in half a minute. */
const DAYS_PER_S = 20;
const [FIRST, LAST] = DAY;
/** Half lit, in words, within so many per cent. */
const HALF_PCT = 5;

const clamp = (v: number) => Math.min(LAST, Math.max(FIRST, v));

/**
 * Venus as a crescent (`experiments.venusphases`): one round of 584 days from above and in the telescope, in three pictures of the
 * world, from the browser port (`simulate/venusphases.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function VenusphasesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.venusphases as VenusphasesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="venusphases"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.venusphases.at.sky")}</p>
          <p>{t("experiments.venusphases.at.page")}</p>
        </>
      }
      whatHappens={<VenusphasesModel />}
      computed={<VenusphasesComputed />}
      sweetSpot={<VenusphasesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VenusphasesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Venus going round the sun, again and again, for the overview. */
export function VenusphasesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.venusphases as VenusphasesRequest | undefined;
  return start ? <VenusphasesLoop start={start} paused={paused} /> : <PreviewPending />;
}

function VenusphasesLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [day, setDay] = useState(start.day);
  useFrameLoop(running, (dt) => setDay((d) => (d + dt * DAYS_PER_S >= LAST ? FIRST : d + dt * DAYS_PER_S)));
  return <SceneView setup={{ ...start, day }} />;
}

/** Her shape in a word, by the share as it is written: "half" must not stand beside a drawing that is plainly more or less. */
function shapeOf({ lit_pct }: Sighting): "dark" | "crescent" | "half" | "gibbous" | "full" {
  const lit = Math.round(lit_pct);
  if (lit <= 0) return "dark";
  if (lit >= 100) return "full";
  if (Math.abs(lit - 50) <= HALF_PCT) return "half";
  return lit < 50 ? "crescent" : "gibbous";
}

/** Where she stands, her shape, and what this picture of the world never shows. At the round's ends she is in line with the sun: no evening star. */
function useStatus(setup: Setup, now: Sighting): { text: string; room: Room } {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = "experiments.venusphases.play.status";
  const day = Math.round(setup.day);
  const when = day === 0 ? "nearest" : Math.abs(day) === LAST ? "farthest" : day < 0 ? "evening" : "morning";
  const values = { days: formatNumber(Math.abs(day), 0, locale) };
  const lit = { lit: formatNumber(now.lit_pct, 0, locale) };
  const text = [t(`${at}.${when}`, values), t(`${at}.${shapeOf(now)}`, lit), t(`${at}.world_${setup.world}`)].join(" ");
  return { text, room: { at, widest: { evening: { days: "291" }, morning: { days: "291" } } } };
}

/** The day by hand, what one sees and the figures, in the column beside the views. */
function VenusphasesControls({ setup, onDay }: { setup: Setup; onDay: (day: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.venusphases.play.${key}`);
  const now = moment(setup);
  const { text, room } = useStatus(setup, now);
  const marks = [-widestDay(), -brightestDay(), 0, brightestDay(), widestDay()].map(Math.round);
  return (
    <>
      <SliderField
        label={p("day")}
        unit="d"
        value={Math.round(setup.day)}
        min={FIRST}
        max={LAST}
        step={1}
        digits={0}
        marks={marks}
        hint={p("day_hint")}
        onChange={(v) => onDay(clamp(v))}
      />
      {/* Lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={room}>
        {text}
      </StatusLine>
      <Figures
        tiles={[
          { key: "lit", label: p("lit"), value: now.lit_pct, digits: 0, unit: "%" },
          { key: "size", label: p("size"), value: now.diameter_as, digits: 1, unit: "″" },
          { key: "area", label: p("area"), value: now.area_as2, digits: 0, unit: "″²" },
          { key: "from_sun", label: p("from_sun"), value: now.from_sun_deg, digits: 0, unit: "°" },
          { key: "distance", label: p("distance"), value: now.distance, digits: 2, unit: "" },
        ]}
      />
    </>
  );
}

function VenusphasesPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.venusphases.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const { day, world } = setup;

  useFrameLoop(running, (dt) => {
    const next = Math.min(LAST, day + dt * DAYS_PER_S);
    if (next >= LAST) setRunning(false);
    setSetup({ ...setup, day: next });
  });

  /** Runs again from the farthest day once the round is over. */
  const run = (on: boolean) => {
    if (on && day >= LAST) setSetup({ ...setup, day: FIRST });
    setRunning(on);
  };

  // A check case's "Set it up": its day in its picture of the world.
  useCheckSetting("venusphases", (setting) => {
    setRunning(false);
    setSetup({
      day: clamp(settingNumber(setting, "day", day)),
      world: WORLDS.find((name) => name === setting.world) ?? world,
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={day !== start.day && day < LAST} />
          <RestartButton onClick={() => setSetup({ ...setup, day: FIRST })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("world")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={world}
            onChange={(chosen: string) =>
              setSetup({ ...setup, world: WORLDS.find((name) => name === chosen) ?? world })
            }
            options={WORLDS.map((name) => ({ value: name, label: t(`experiments.venusphases.worlds.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <WorldsView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("worlds_caption")}</figcaption>
          </figure>
        </div>
        {/* A number typed while she runs would be overwritten by the next frame. */}
        <div className={SIDE.column} onFocusCapture={() => running && setRunning(false)}>
          <VenusphasesControls
            setup={setup}
            onDay={(at) => {
              setRunning(false);
              setSetup({ ...setup, day: at });
            }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
