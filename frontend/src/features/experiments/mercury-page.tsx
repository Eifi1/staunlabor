import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MercuryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mercury";
import { ExhibitFrame } from "./exhibit-frame";
import { MercuryComputed, MercuryModel, MercuryTrick } from "./mercury-sections";
import { LENS_DEG, lensOffset, SkyView } from "./mercury-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BODIES,
  figures,
  LAPS,
  MOST_E,
  PLACES,
  PLANETS,
  sunAngleDeg,
  TURNS,
  type Body,
  type MercuryFigures,
  type Place,
  type Setup,
} from "./simulate/mercury";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a lap round the sun is drawn, seconds, and how much slower while the lens shows the sun turning round. */
const LAP_S = 12;
const SLOWER = 4;
/** The planet nearest to the sun: what stands still shows this moment. */
const NEAREST = 0.5;
/** Where the preview begins: the sun near the top of the sky, slowing down. */
const PREVIEW_FROM = 0.42;
const PLACE_NAMES = Object.keys(PLACES) as Place[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** `seconds` of the film later; after two laps it begins again. */
function later(was: Setup, seconds: number): Setup {
  const { turns, e, place, laps } = was;
  // Both laps have a nearest point: with a whole number of turns the lens shows the sun at the second one too.
  const near = Math.abs((laps % 1) - NEAREST) < NEAREST / 2;
  const slow = near && turns > 1 && Math.abs(lensOffset(place, sunAngleDeg(turns, e, place, laps))) < LENS_DEG;
  const next = laps + seconds / LAP_S / (slow ? SLOWER : 1);
  return { ...was, laps: next >= LAPS ? 0 : next };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    body: BODIES.find((body) => body === setting.body) ?? now.body,
    turns: settingNumber(setting, "turns", now.turns),
    e: settingNumber(setting, "e", now.e),
    place: PLACE_NAMES.find((place) => place === setting.place) ?? now.place,
    laps: settingNumber(setting, "laps", now.laps),
  };
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.mercury.play.${key}`, o),
    planet: (body: Body) => t(`experiments.mercury.planets.${body}`),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The day longer than the year (`experiments.mercury`): a planet that turns and goes round the sun, the
 * sun in its sky, and a lens on the place where it turns round, from the browser port
 * (`simulate/mercury.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function MercuryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mercury as MercuryRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="mercury"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mercury.at.sun")}</p>
          <p>{t("experiments.mercury.at.page")}</p>
        </>
      }
      whatHappens={<MercuryModel />}
      computed={<MercuryComputed />}
      sweetSpot={<MercuryTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MercuryPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Mercury going round and its sun turning back, for the overview. */
export function MercuryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mercury as MercuryRequest | undefined;
  return start ? <MercuryPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how long the day is, how the sun goes, and what that does where he stands. */
function useStatus({ turns, place }: Setup, shown: MercuryFigures): string {
  const { p, n } = useWords();
  const degrees = shown.loop_deg === null ? "" : n(shown.loop_deg, shown.loop_deg < 10 ? 2 : 1);
  if (shown.way === "still") return p("status.still");
  if (shown.way === "swing") return p("status.swing", { deg: degrees });
  const day = p("status.day", { days: n(shown.day_d ?? 0, 1), years: n(shown.day_years ?? 0, 2) });
  if (shown.way !== "loop") return `${day} ${p(`status.${shown.way}`)}`;
  const loop = p(turns > 1 ? "status.loop" : "status.far_loop", { deg: degrees, days: n(shown.loop_d ?? 0, 1) });
  const here = turns > 1 && (place === "noon" || shown.twice);
  return here ? `${day} ${loop} ${p(`status.here_${place}`)}` : `${day} ${loop}`;
}

/** Whose turn and orbit to begin with, and where on the planet one stands. */
function MercuryChoices({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p, planet } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        {BODIES.map((body) => {
          const { turns, e } = PLANETS[body];
          return (
            <Button key={body} variant="secondary" size="sm" onClick={() => onChange({ body, turns, e })}>
              {planet(body)}
            </Button>
          );
        })}
        <Button variant="secondary" size="sm" onClick={() => onChange({ turns: 1 })}>
          {p("locked")}
        </Button>
      </div>
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.place}
        onChange={(place: Place) => onChange({ place })}
        options={PLACE_NAMES.map((place) => ({ value: place, label: p(`places.${place}`) }))}
      />
    </div>
  );
}

/** The turning, the orbit's shape, and the time by hand. */
function MercurySliders({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (change: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("turns")}
        unit=""
        value={setup.turns}
        min={TURNS[0]}
        max={TURNS[1]}
        step={0.01}
        digits={2}
        marks={[1, 1.5]}
        hint={p("turns_hint")}
        onChange={(v) => onChange({ turns: clamp(v, TURNS) })}
      />
      <SliderField
        label={p("e")}
        unit=""
        value={setup.e}
        min={0}
        max={MOST_E}
        step={0.001}
        digits={4}
        hint={p("e_hint")}
        onChange={(v) => onChange({ e: clamp(v, [0, MOST_E]) })}
      />
      <SliderField
        label={p("laps")}
        unit=""
        value={setup.laps}
        min={0}
        max={LAPS}
        step={0.005}
        digits={2}
        hint={p("laps_hint")}
        onChange={(v) => {
          onHold();
          onChange({ laps: clamp(v, [0, LAPS]) });
        }}
      />
    </>
  );
}

function MercuryTiles({ setup, shown }: { setup: Setup; shown: MercuryFigures }) {
  const { p, n } = useWords();
  /** A tile in earth days; without a value the model has none, and the note says so. */
  const days = (key: string, value: number | null, digits: number) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit: p("days"),
    note: value === null ? p("none") : undefined,
  });
  return (
    <Figures
      tiles={[
        days("day", shown.day_d, 1),
        days("turn", shown.turn_d, 1),
        days("still", shown.still_d, 2),
        {
          key: "back",
          label: p(shown.way === "swing" ? "swing_tile" : "back_tile"),
          value: shown.loop_deg,
          digits: 2,
          unit: "°",
          note: shown.loop_deg === null ? p("none") : undefined,
        },
        ...(setup.place === "noon" && shown.thrice_d !== null ? [days("thrice", shown.thrice_d, 1)] : []),
        {
          key: "width",
          label: p("width_tile"),
          value: shown.width_deg,
          digits: 2,
          unit: "°",
          // From the farthest point of the orbit to the nearest.
          note: `${n(shown.far_deg, 2)}–${n(shown.near_deg, 2)}°`,
        },
      ]}
    />
  );
}

function MercuryPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused });
  const { p } = useWords();
  const [setup, setSetup] = useState<Setup>(() => ({
    ...start,
    laps: preview ? PREVIEW_FROM : startsRunning() ? start.laps : NEAREST,
  }));
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  useFrameLoop(running, (dt) => setSetup((was) => later(was, dt)));

  // A check case's "Set it up": its planet, turning and orbit, the place and the moment, standing still.
  useCheckSetting("mercury", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  const scene = <SkyView setup={setup} shown={shown} />;
  if (preview) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => change({ laps: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MercuryChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MercurySliders setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MercuryTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
