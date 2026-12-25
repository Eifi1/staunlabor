import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TimpaniRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/timpani";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSITY_KG_M2,
  DEPTHS_CM,
  STRIKES_CM,
  SURROUNDS,
  TENSIONS_N_M,
  TIMES_S,
  figures,
  type Drum,
  type DrumheadFigures,
  type Surround,
} from "./simulate/timpani";
import { SIDE } from "./stage";
import { TimpaniComputed, TimpaniModel, TimpaniTrick } from "./timpani-sections";
import { useDrum } from "./timpani-sound";
import { SceneView, SeriesChart } from "./timpani-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Where a blow leaves a reader who asked for reduced motion: the thud gone, the note there. */
const STILL_S = 0.1;
/** The head's drawn swings a second, far fewer than its own. */
const DRAWN_HZ = 2;
/** The preview: a second of rest at the blow, then the time a fifth as fast, for `loop` seconds in all. */
const PREVIEW = { rest: 1, slowed: 0.2, loop: 6 } as const;
/** Below this, dB against the blow, the sound is called gone. */
const GONE_DB = -60;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The drum a check case asks for, over the reader's, at the blow. */
function drumFrom(current: Drum, setting: CheckSetting): Drum {
  return {
    surround: SURROUNDS.find((s) => s === setting.surround) ?? current.surround,
    tension_n_m: settingNumber(setting, "tension_n_m", current.tension_n_m),
    strike_cm: settingNumber(setting, "strike_cm", current.strike_cm),
    depth_cm: settingNumber(setting, "depth_cm", current.depth_cm),
    time_s: settingNumber(setting, "time_s", 0),
  };
}

/**
 * The drum with a note (`experiments.timpani`): a head without air, in a wall and over a kettle, its six lowest swings
 * without a ring, their tones and how they die after a blow, from the browser port (`simulate/timpani.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TimpaniPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.timpani as TimpaniRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="timpani"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.timpani.at.drum")}</p>
          <p>{t("experiments.timpani.at.page")}</p>
        </>
      }
      whatHappens={<TimpaniModel />}
      computed={<TimpaniComputed />}
      sweetSpot={<TimpaniTrick drum={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TimpaniPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The kettledrum struck, its sound dying in slow motion, again and again, for the overview. */
export function TimpaniPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.timpani as TimpaniRequest | undefined;
  return start ? <TimpaniPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the five tones stand, and what is strongest now. */
function useStatus(drum: Drum, shown: DrumheadFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.timpani.play.status.${key}`, values);
  const { loudest } = shown;
  if (drum.strike_cm === 0 && loudest === 0) {
    return s("middle", { hz: n(shown.tones_hz[0], 0), ring: n(shown.ring_s[0] ?? 0, 3) });
  }
  const parts = [2, ...shown.parts.slice(2).map((part) => n(part, 2))].join(" : ");
  if (loudest === null) return s("none", { parts });
  const time = n(drum.time_s, 2);
  if ((shown.level_db[loudest] ?? GONE_DB) <= GONE_DB) return s("gone", { parts, time });
  const name = t(`experiments.timpani.swings.${loudest}`);
  return s("strongest", { parts, time, hz: n(shown.tones_hz[loudest], 0), name });
}

interface DrumControls {
  drum: Drum;
  onChange: (next: Drum) => void;
}

/** Where the mallet lands, the tension, the kettle's floor and the time since the blow. */
function DrumSliders({ drum, onChange }: DrumControls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.timpani.play.${key}`);
  return (
    <>
      <SliderField
        label={p("strike_at")}
        unit="cm"
        value={drum.strike_cm}
        min={STRIKES_CM[0]}
        max={STRIKES_CM[1]}
        step={1}
        digits={0}
        marks={[22]}
        hint={p("strike_at_hint")}
        onChange={(v) => onChange({ ...drum, strike_cm: clamp(v, STRIKES_CM), time_s: 0 })}
      />
      <SliderField
        label={p("tension")}
        unit="N/m"
        value={drum.tension_n_m}
        min={TENSIONS_N_M[0]}
        max={TENSIONS_N_M[1]}
        step={20}
        digits={0}
        marks={[5360]}
        hint={p("tension_hint")}
        onChange={(v) => onChange({ ...drum, tension_n_m: clamp(v, TENSIONS_N_M) })}
      />
      <SliderField
        label={p("depth")}
        unit="cm"
        value={drum.depth_cm}
        min={DEPTHS_CM[0]}
        max={DEPTHS_CM[1]}
        step={1}
        digits={0}
        marks={[38]}
        hint={p("depth_hint")}
        disabled={drum.surround !== "kettle"}
        onChange={(v) => onChange({ ...drum, depth_cm: clamp(v, DEPTHS_CM) })}
      />
      <SliderField
        label={p("time")}
        unit="s"
        value={drum.time_s}
        min={TIMES_S[0]}
        max={TIMES_S[1]}
        step={0.01}
        digits={2}
        hint={p("time_hint")}
        disabled={drum.surround === "none"}
        onChange={(v) => onChange({ ...drum, time_s: clamp(v, TIMES_S) })}
      />
    </>
  );
}

/** The principal tone and what makes it one. */
function DrumTiles({ shown }: { shown: DrumheadFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.timpani.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "principal", label: p("principal"), value: shown.tones_hz[1], digits: 0, unit: "Hz" },
        { key: "off", label: p("off"), value: shown.off_semitones, digits: 1, unit: p("semitones") },
        {
          key: "air",
          label: p("air"),
          value: shown.air_kg_m2[1],
          digits: 2,
          unit: "kg/m²",
          note: p("air_note", { kg: formatNumber(DENSITY_KG_M2, 2, locale) }),
        },
        { key: "ring", label: p("ring"), value: shown.ring_s[1], digits: 1, unit: "s" },
        { key: "thud", label: p("thud"), value: shown.ring_s[0], digits: 3, unit: "s" },
      ]}
    />
  );
}

function TimpaniPlay({ start, preview = false, paused = false }: { start: TimpaniRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Drum>(start);
  const [clock, setClock] = useState(0);
  const [on, setOn] = useState(false);
  const sound = useDrum(on);
  const time = preview ? Math.max(0, (clock % PREVIEW.loop) - PREVIEW.rest) * PREVIEW.slowed : setup.time_s;
  const drum = useMemo(() => ({ ...setup, time_s: time }), [setup, time]);
  const shown = useMemo(() => figures(drum), [drum]);
  const status = useStatus(drum, shown);

  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    if (preview) return;
    const next = Math.min(TIMES_S[1], setup.time_s + dt);
    setSetup({ ...setup, time_s: next });
    if (next === TIMES_S[1]) setRunning(false);
  });

  /** A hand on the head: still, in the picture and in the ear. */
  const damp = () => {
    setRunning(false);
    sound.damp();
  };
  const change = (next: Drum) => {
    damp();
    setSetup(next);
  };
  const strike = () => {
    const moves = startsRunning();
    setSetup({ ...setup, time_s: moves ? 0 : STILL_S });
    setClock(0);
    setRunning(moves);
    sound.strike(figures({ ...setup, time_s: 0 }));
  };

  // A check case's "Set it up": its surround, tension, kettle and blow.
  useCheckSetting("timpani", (setting) => {
    if (preview) return false;
    change(drumFrom(setup, setting));
    return true;
  });

  const scene = <SceneView drum={drum} shown={shown} phase={running ? Math.cos(2 * Math.PI * DRAWN_HZ * clock) : 1} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.timpani.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={setup.surround === "none"} onClick={strike}>
            {p("strike")}
          </Button>
          <Button variant="secondary" size="sm" disabled={!running} onClick={damp}>
            {p("damp")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Surround>
            label={p("surround")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.surround}
            onChange={(surround) => change({ ...setup, surround, time_s: 0 })}
            options={SURROUNDS.map((value) => ({ value, label: p(`surrounds.${value}`) }))}
          />
          <SoundSwitch checked={on} onChange={setOn} available={sound.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SeriesChart drum={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.timpani.series_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DrumSliders drum={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DrumTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
