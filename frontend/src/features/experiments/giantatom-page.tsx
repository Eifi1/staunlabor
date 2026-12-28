import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GiantatomRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/giantatom";
import { ExhibitFrame } from "./exhibit-frame";
import { GiantatomComputed, GiantatomModel, GiantatomTrick } from "./giantatom-sections";
import { energyReading, fieldReading, frequencyReading, lengthReading, timeReading } from "./giantatom-units";
import { GiantView, WellView } from "./giantatom-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_JUMP, MOST_LEVEL, type GiantFigures, type Setup } from "./simulate/giantatom";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The fields to choose from, V/m, by their words: none, a shielded laboratory's remainder, one volt a metre, fair weather outdoors. */
const FIELDS = { none: 0, lab: 0.005, one: 1, fair: 100 } as const;
const JUMPS = Array.from({ length: MOST_JUMP }, (_, i) => i + 1);
/** The giants found before Cassiopeia A, whom a button sets and the preview shows. */
const FOUND = { level: 1009, jump: 4, field_v_m: 0 } as const;
/** The climb: the level grows by this share of itself a second, so from the lowest to the highest in 21 s. */
const CLIMB_PER_S = 0.35;
/** How fast the drawn electron goes round, radians a second. */
const TURN_PER_S = 2.2;

const wholeLevel = (v: number) => Math.min(MOST_LEVEL, Math.max(1, Math.round(v)));

type Reading = ReturnType<typeof lengthReading>;

/** The page's words, and a reading as a sentence writes it. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  return {
    p: (key: string, values?: Record<string, string>) => t(`experiments.giantatom.play.${key}`, values),
    n,
    says: ({ value, digits, unit }: Reading) => `${n(value, digits)}\u00a0${unit}`,
  };
}

/**
 * An atom as thick as a hair (`experiments.giantatom`): its electron climbs level by level, the atom beside a thing of its size, until a
 * field tears it, from the browser port (`simulate/giantatom.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function GiantatomPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.giantatom as GiantatomRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="giantatom"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.giantatom.at.atom")}</p>
          <p>{t("experiments.giantatom.at.page")}</p>
        </>
      }
      whatHappens={<GiantatomModel />}
      computed={<GiantatomComputed />}
      sweetSpot={<GiantatomTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GiantatomPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The giant found in space beside a hair, its electron going round, for the overview. */
export function GiantatomPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.giantatom ? <GiantatomPlay start={FOUND} preview paused={paused} /> : <PreviewPending />;
}

/** What has become of the atom: on the lowest level, holding, on the highest level or torn. */
function GiantLine({ setup, shown }: { setup: Setup; shown: GiantFigures }) {
  const { p, n, says } = useWords();
  const values = {
    step: n(setup.level),
    size: says(lengthReading(shown.diameter_m)),
    times: n(shown.times),
    tear: says(fieldReading(shown.tear_v_m)),
  };
  const widest = { step: n(MOST_LEVEL), size: n(1, 2), times: n(MOST_LEVEL ** 2), tear: n(1, 2) };
  const room: Room = { at: "experiments.giantatom.play.status", widest: { holds: widest } };
  const line = () => {
    if (shown.torn) {
      return p("status.torn", {
        last: n(shown.largest),
        size: says(lengthReading(shown.largest_m)),
        step: values.step,
      });
    }
    if (setup.level === 1) return p("status.ground", values);
    return p(setup.level === MOST_LEVEL ? "status.top" : "status.holds", values);
  };
  return <StatusLine room={room}>{line()}</StatusLine>;
}

/** The level, the field outside and how far the electron falls. */
function Controls({
  setup,
  onHold,
  onChange,
}: {
  setup: Setup;
  /** A number that runs with the clock is about to be set by hand: the clock stops, or its next picture would overwrite what is typed. */
  onHold: () => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("level")}
          hint={p("level_hint")}
          unit=""
          min={1}
          max={MOST_LEVEL}
          step={1}
          digits={0}
          log
          marks={[10, 100, 1000]}
          value={setup.level}
          onChange={(v) => onChange({ level: wholeLevel(v) })}
        />
      </div>
      <ToggleGroup
        label={p("field")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.field_v_m)}
        onChange={(v: string) => onChange({ field_v_m: Number(v) })}
        options={Object.entries(FIELDS).map(([key, field]) => ({ value: String(field), label: p(`fields.${key}`) }))}
      />
      <ToggleGroup
        label={p("jump")}
        labelPlacement="above"
        size="sm"
        value={String(setup.jump)}
        onChange={(v: string) => onChange({ jump: Number(v) })}
        options={JUMPS.map((jump) => ({ value: String(jump), label: String(jump) }))}
      />
    </>
  );
}

function GiantatomTiles({ shown }: { shown: GiantFigures }) {
  const { p } = useWords();
  const tile = (key: string) => ({ key, label: p(`tiles.${key}`) });
  return (
    <Figures
      tiles={[
        { ...tile("width"), ...lengthReading(shown.diameter_m) },
        { ...tile("binding"), ...energyReading(shown.binding_ev) },
        { ...tile("wavelength"), ...lengthReading(shown.wavelength_m) },
        { ...tile("frequency"), ...frequencyReading(shown.frequency_hz) },
        { ...tile("orbit"), ...timeReading(shown.orbit_s) },
        { ...tile("tear"), ...fieldReading(shown.tear_v_m) },
      ]}
    />
  );
}

function GiantatomPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { p } = useWords();
  // It waits for the reader: how far up it goes is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // The climb between two levels, and the drawn electron's angle.
  const [height, setHeight] = useState<number>(start.level);
  const [turn, setTurn] = useState(0.7);
  const shown = figures(setup);
  const over = shown.torn || setup.level === MOST_LEVEL;
  // On the way up: neither where the page began nor below nor at the end.
  const climbing = setup.level > 1 && setup.level !== start.level && !over;

  const change = (next: Partial<Setup>) => {
    // A hand on the level ends the climb, which would carry it off again.
    if (next.level !== undefined) {
      setRunning(false);
      setHeight(next.level);
    }
    setSetup({ ...setup, ...next });
  };

  useFrameLoop(running, (dt) => {
    setTurn((angle) => (angle + TURN_PER_S * dt) % (2 * Math.PI));
    if (preview) return;
    // The reader has switched on a field that tears this level already.
    if (shown.torn) {
      setRunning(false);
      return;
    }
    // Not past the first level that tears, however long the frame was.
    const last = Math.min(MOST_LEVEL, shown.largest + 1);
    const next = Math.min(last, height * Math.exp(CLIMB_PER_S * dt));
    setHeight(next);
    setSetup({ ...setup, level: Math.floor(next) });
    if (next >= last) setRunning(false);
  });

  // A check case's "Set it up": its level, its fall and its field.
  useCheckSetting("giantatom", (setting) => {
    if (preview) return false;
    change({
      level: wholeLevel(settingNumber(setting, "level", setup.level)),
      jump: settingNumber(setting, "jump", setup.jump),
      field_v_m: settingNumber(setting, "field_v_m", setup.field_v_m),
    });
    return true;
  });

  const scene = <GiantView setup={setup} shown={shown} turn={turn} />;
  if (preview) return scene;

  /** Starts or stops; from the end it begins below. At once at the end for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      change({ level: Math.min(MOST_LEVEL, shown.largest + 1) });
      return;
    }
    if (on && over) change({ level: 1 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => change(FOUND)}>
            {p("found")}
          </Button>
          <RunPauseButton running={running} started={climbing} onRunningChange={run} />
          <RestartButton onClick={() => change({ level: 1 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.giantatom.scene.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WellView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.giantatom.well.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GiantLine setup={setup} shown={shown} />
          <Controls setup={setup} onHold={() => setRunning(false)} onChange={change} />
          <GiantatomTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
