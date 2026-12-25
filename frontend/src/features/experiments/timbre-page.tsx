import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TimbreRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/timbre";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  oscillatorTerms,
  PARTIALS,
  PHASES,
  PITCH_HZ,
  recipe,
  RECIPES,
  SHAPE_PHASE,
  type Mix,
  type Recipe,
  type TimbreFigures,
} from "./simulate/timbre";
import { SIDE } from "./stage";
import { TimbreComputed, TimbreModel, TimbreTrick } from "./timbre-sections";
import { useMixedTone } from "./timbre-sound";
import { LEVEL_STEP, MixView } from "./timbre-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long each partial stands alone before the next joins, and the preview's round and its start in it, s. */
const JOIN_S = 0.8;
const PREVIEW = { loop: 9, start: 4.5 } as const;
/** The tone's strength at the loudspeaker, a full swing being 1: a quiet background, not an alarm. */
const SOUND_RMS = 0.1;
const NUMBERS = Array.from({ length: PARTIALS }, (_, i) => String(i + 1));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Which of the three mixes the levels are; none once the reader has changed one. */
const recipeOf = (levels: readonly number[]): Recipe | null =>
  RECIPES.find((kind) => recipe(kind).every((a, i) => Math.abs(a - levels[i]) < 1e-9)) ?? null;

/** The next partial above the highest that sounds which the mix has at all; none if there is no more. */
const nextPartial = ({ levels, highest }: Mix): number | null => {
  const at = levels.findIndex((a, i) => i >= highest && a > 0);
  return at < 0 ? null : at + 1;
};

const startOf = ({ recipe: kind, ...rest }: TimbreRequest): Mix => ({ ...rest, levels: recipe(kind) });

/** The shape a mix's partials tend to as they stand: the mix whole from the first on, its phases the shape's. */
function shapeOf(mix: Mix, named: Recipe | null): Recipe | null {
  const whole = named !== null && mix.lowest === 1 && mix.highest > 1;
  return whole && mix.phase === SHAPE_PHASE[named] ? named : null;
}

/** The mix a check case asks for, over the reader's. */
function mixFrom(current: Mix, setting: CheckSetting): Mix {
  const n = (key: "lowest" | "highest" | "pitch_hz") => settingNumber(setting, key, current[key]);
  const kind = RECIPES.find((k) => k === setting.recipe);
  return {
    levels: kind ? recipe(kind) : current.levels,
    phase: PHASES.find((phase) => phase === setting.phase) ?? current.phase,
    lowest: n("lowest"),
    highest: n("highest"),
    pitch_hz: n("pitch_hz"),
  };
}

/**
 * One tone made of many (`experiments.timbre`): ten partials the reader adds,
 * weighs and shifts, the wave they make and its sound, from the browser port
 * (`simulate/timbre.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function TimbrePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.timbre as TimbreRequest | undefined;
  const [chosen, setMix] = useState<Mix | null>(null);
  const first = useMemo(() => start && startOf(start), [start]);
  const mix = chosen ?? first;
  return (
    <ExhibitFrame
      exhibit="timbre"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.timbre.at.note")}</p>
          <p>{t("experiments.timbre.at.slide")}</p>
        </>
      }
      whatHappens={<TimbreModel />}
      computed={<TimbreComputed />}
      sweetSpot={<TimbreTrick />}
    >
      {defaults.isPending || !mix ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TimbrePlay mix={mix} onMix={setMix} />
      )}
    </ExhibitFrame>
  );
}

/** The partials joining one by one, again and again, for the overview. */
export function TimbrePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.timbre as TimbreRequest | undefined;
  // One object while the defaults stand: the clock draws anew at every frame.
  const first = useMemo(() => start && startOf(start), [start]);
  return first ? <TimbrePlay mix={first} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how often the wave repeats, and whether that is the note. */
function useStatus(mix: Mix, shown: TimbreFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.timbre.play.status.${key}`, {
      parts: String(shown.count),
      hz: formatNumber(shown.repeats_hz, 0, locale),
      f: formatNumber(mix.pitch_hz, 0, locale),
    });
  if (shown.count === 0) return s("silent");
  if (shown.count === 1) return s("single");
  if (shown.repeats_hz > mix.pitch_hz) return s("higher");
  return s(shown.sounding[0] > 0 ? "tone" : "missing");
}

/** The mix, the phases and whether the fundamental sounds. */
function MixChoices({ mix, onMix }: { mix: Mix; onMix: (next: Mix) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.timbre.play.${key}`);
  const named = recipeOf(mix.levels);
  return (
    <>
      <ToggleGroup<Recipe | "">
        label={named ? p("recipe") : p("recipe_own")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={named ?? ""}
        onChange={(kind) => {
          if (kind) onMix({ ...mix, levels: recipe(kind), phase: SHAPE_PHASE[kind], highest: PARTIALS });
        }}
        options={RECIPES.map((value) => ({ value, label: p(`recipe_${value}`) }))}
      />
      <ToggleGroup
        label={p("first")}
        labelPlacement="above"
        size="sm"
        value={mix.lowest === 1 ? "with" : "without"}
        onChange={(value) => onMix({ ...mix, lowest: value === "with" ? 1 : 2 })}
        options={["with", "without"].map((value) => ({ value, label: p(`first_${value}`) }))}
      />
      <ToggleGroup
        label={p("phase")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={mix.phase}
        onChange={(phase) => onMix({ ...mix, phase })}
        options={PHASES.map((value) => ({ value, label: p(`phase_${value}`) }))}
      />
    </>
  );
}

/** How many partials, one partial's strength, the pitch, what the page says and the figures. */
function TimbreControls({
  mix,
  onMix,
  onLevel,
  shown,
}: {
  mix: Mix;
  onMix: (next: Mix) => void;
  onLevel: (n: number, level: number) => void;
  shown: TimbreFigures;
}) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState("2");
  const status = useStatus(mix, shown);
  const p = (key: string) => t(`experiments.timbre.play.${key}`);
  return (
    <>
      <SliderField
        label={p("highest")}
        unit=""
        value={mix.highest}
        min={1}
        max={PARTIALS}
        step={1}
        digits={0}
        onChange={(v) => onMix({ ...mix, highest: clamp(Math.round(v), 1, PARTIALS) })}
      />
      <ToggleGroup
        label={p("picked")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={picked}
        onChange={setPicked}
        options={NUMBERS.map((value) => ({ value, label: value }))}
      />
      <SliderField
        label={t("experiments.timbre.play.level", { n: picked })}
        unit=""
        value={mix.levels[Number(picked) - 1]}
        min={0}
        max={1}
        step={LEVEL_STEP}
        digits={2}
        hint={p("level_hint")}
        onChange={(v) => onLevel(Number(picked), clamp(v, 0, 1))}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={mix.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        log
        marks={[220, 440]}
        onChange={(v) => onMix({ ...mix, pitch_hz: Math.round(clamp(v, PITCH_HZ[0], PITCH_HZ[1])) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "repeats", label: p("repeats"), value: shown.repeats_hz, digits: 0, unit: "Hz" },
          { key: "top", label: p("top"), value: shown.top_hz, digits: 0, unit: "Hz" },
          { key: "share", label: p("share"), value: 100 * shown.first_share, digits: 1, unit: "%" },
          { key: "rms", label: p("rms"), value: shown.rms, digits: 2, unit: "" },
          { key: "peak", label: p("peak"), value: shown.peak, digits: 2, unit: "" },
        ]}
      />
    </>
  );
}

/** The switch, silent until asked, and the mix as it stands, always equally strong. */
function SoundControls({ mix }: { mix: Mix }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const wave = useMemo(() => oscillatorTerms(mix, SOUND_RMS), [mix]);
  const tone = useMixedTone(on, mix.pitch_hz, wave);
  return (
    <SoundSwitch
      checked={on}
      onChange={setOn}
      available={tone.available}
      hint={t("experiments.timbre.play.sound_hint")}
    />
  );
}

function TimbrePlay({
  mix: set,
  onMix,
  preview = false,
  paused = false,
}: { mix: Mix; onMix?: (next: Mix) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  // Adding the partials one by one: the seconds since the last joined; null at rest.
  const [adding, setAdding] = useState<number | null>(null);
  // In the preview as many of the mix's own partials as the clock has let in.
  const joined = Math.floor((clock % PREVIEW.loop) / JOIN_S) + 1;
  const mix = useMemo(() => {
    if (!preview) return set;
    const own = set.levels.flatMap((a, i) => (a > 0 ? [i + 1] : []));
    return { ...set, highest: own[Math.min(joined, own.length) - 1] ?? 1 };
  }, [preview, set, joined]);
  const shown = useMemo(() => figures(mix), [mix]);

  useFrameLoop(preview ? running : adding !== null, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    const waited = (adding ?? 0) + dt;
    if (waited < JOIN_S) {
      setAdding(waited);
      return;
    }
    const highest = nextPartial(set);
    const next = highest === null ? set : { ...set, highest };
    setAdding(nextPartial(next) === null ? null : 0);
    if (next !== set) onMix?.(next);
  });

  /** Any setting by hand stops the adding where it is. */
  const change = (next: Mix) => {
    setAdding(null);
    onMix?.(next);
  };
  const add = () => {
    const more = nextPartial(set);
    if (adding !== null) {
      change({ ...set, highest: PARTIALS });
    } else if (startsRunning()) {
      onMix?.({ ...set, lowest: 1, highest: 1 });
      setAdding(0);
    } else {
      // Without motion a press lets one partial in, and after the last begins again.
      change({ ...set, lowest: 1, highest: more ?? 1 });
    }
  };
  /** A partial made louder or softer sounds from then on, though it was left out before. */
  const setLevel = (n: number, level: number) => {
    const levels = set.levels.map((a, i) => (i + 1 === n ? level : a));
    change({ ...set, levels, lowest: Math.min(set.lowest, n), highest: Math.max(set.highest, n) });
  };

  // A check case's "Set it up": its mix, its phases, its partials and its pitch.
  useCheckSetting("timbre", (setting) => {
    if (preview || !onMix) return false;
    change(mixFrom(set, setting));
    return true;
  });

  const shape = shapeOf(mix, recipeOf(mix.levels));
  if (preview || !onMix) return <MixView mix={mix} shown={shown} shape={shape} />;

  const p = (key: string) => t(`experiments.timbre.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={add}>
          {p(adding === null ? "add" : "add_all")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MixChoices mix={set} onMix={change} />
          <SoundControls mix={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <MixView mix={set} shown={shown} shape={shape} onLevel={setLevel} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TimbreControls mix={set} onMix={change} onLevel={setLevel} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
