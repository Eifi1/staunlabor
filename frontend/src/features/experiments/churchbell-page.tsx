import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChurchbellRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ChurchbellComputed, ChurchbellModel, ChurchbellTrick } from "./churchbell-sections";
import { useBell } from "./churchbell-sound";
import { NoteChart, SceneView } from "./churchbell-views";
import { CHECKS } from "./checks/churchbell";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BELLS,
  LONGEST_S,
  PARTIALS,
  SHIFTS,
  figures,
  humLoudestS,
  type BellFigures,
  type BellKey,
  type Setup,
} from "./simulate/churchbell";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where a stroke leaves a reader who asked for reduced motion: the hum the loudest, most others still there. */
const STILL_S = 1;
/** The preview's round, s: the bell just struck for `rest`, then fading. */
const PREVIEW = { rest: 3, loop: 6 } as const;

const KEYS = Object.keys(BELLS) as BellKey[];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The note the bell does not have (`experiments.churchbell`): three measured bells,
 * their partials fading after a stroke, and the strike note that is none of
 * them, from the browser port (`simulate/churchbell.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChurchbellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.churchbell as ChurchbellRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="churchbell"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.churchbell.at.bell")}</p>
          <p>{t("experiments.churchbell.at.page")}</p>
        </>
      }
      whatHappens={<ChurchbellModel />}
      computed={<ChurchbellComputed />}
      sweetSpot={<ChurchbellTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChurchbellPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bell struck and fading, again and again, for the overview. */
export function ChurchbellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.churchbell as ChurchbellRequest | undefined;
  return start ? <ChurchbellPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the note heard and that no partial has it, then what is loudest once that is the hum. */
function useStatus(setup: Setup, shown: BellFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const hz = (v: number | null) => formatNumber(v ?? 0, 0, locale);
  const s = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.churchbell.play.status.${key}`, { hz: hz(shown.heard_hz), ...values });
  const near = shown.partials_hz[shown.nearest];
  const heard = () => {
    if (shown.kind === "partial") return s("partial");
    if (setup.only_three) {
      const [a, b, c] = shown.makers.map((i) => hz(shown.partials_hz[i]));
      return s("three", { a, b, c });
    }
    if (shown.other_hz !== null) return s("two", { other: hz(shown.other_hz) });
    return s("one", { name: t(`experiments.churchbell.partials.${PARTIALS[shown.nearest]}`), near: hz(near) });
  };
  return shown.loudest === 0 ? `${heard()} ${s("hum", { hum: hz(shown.partials_hz[0]) })}` : heard();
}

/** Which bell, and whether all its partials sound or only the three that make the note. */
function BellChoices({ setup, onChange, shown }: BellControls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.churchbell.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("bell")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.bell}
        onChange={(bell) => onChange({ ...setup, bell })}
        options={KEYS.map((value) => ({ value, label: p(`bell_${value}`) }))}
      />
      {/* Where no three make a note there are none to leave alone. */}
      {shown.kind !== "partial" && (
        <ToggleGroup
          label={p("parts")}
          labelPlacement="above"
          size="sm"
          value={setup.only_three ? "three" : "all"}
          onChange={(value) => onChange({ ...setup, only_three: value === "three" })}
          options={["all", "three"].map((value) => ({ value, label: p(`parts_${value}`) }))}
        />
      )}
    </>
  );
}

interface BellControls {
  setup: Setup;
  onChange: (next: Setup) => void;
  shown: BellFigures;
}

/** How deep or high the bell is, the time since the stroke, what is heard and the figures. */
function BellSliders({ setup, onChange, shown }: BellControls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.churchbell.play.${key}`);
  const name = (i: number) => t(`experiments.churchbell.partials.${PARTIALS[i]}`);
  const status = useStatus(setup, shown);
  return (
    <>
      <SliderField
        label={p("shift")}
        unit={p("semitones")}
        value={setup.shift}
        min={SHIFTS[0]}
        max={SHIFTS[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("shift_hint")}
        onChange={(v) => onChange({ ...setup, shift: clamp(Math.round(v), SHIFTS[0], SHIFTS[1]) })}
      />
      <SliderField
        label={p("time")}
        unit="s"
        value={setup.time_s}
        min={0}
        max={LONGEST_S}
        step={0.1}
        digits={1}
        marks={[humLoudestS()]}
        hint={p("time_hint")}
        onChange={(v) => onChange({ ...setup, time_s: clamp(v, 0, LONGEST_S) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "heard", label: p("heard"), value: shown.heard_hz, digits: 1, unit: "Hz" },
          { key: "half", label: p("half"), value: shown.half_nominal_hz, digits: 1, unit: "Hz" },
          {
            key: "nearest",
            label: p("nearest"),
            value: shown.nearest_cents / 100,
            digits: 1,
            unit: p("semitones"),
            note: name(shown.nearest),
          },
          {
            key: "loudest",
            label: p("loudest"),
            value: shown.partials_hz[shown.loudest],
            digits: 0,
            unit: "Hz",
            note: name(shown.loudest),
          },
        ]}
      />
    </>
  );
}

function ChurchbellPlay({ start, preview = false, paused = false }: { start: ChurchbellRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const [on, setOn] = useState(false);
  const bell = useBell(on);
  const time = preview ? Math.max(0, (clock % PREVIEW.loop) - PREVIEW.rest) : setup.time_s;
  const now = useMemo(() => ({ ...setup, time_s: time }), [setup, time]);
  const shown = useMemo(() => figures(now), [now]);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    const next = Math.min(LONGEST_S, setup.time_s + dt);
    setSetup({ ...setup, time_s: next });
    if (next === LONGEST_S) setRunning(false);
  });

  /** A hand on the bell: it is still, in the picture and in the ear. */
  const damp = () => {
    setRunning(false);
    bell.damp();
  };
  const change = (next: Setup) => {
    damp();
    setSetup(next);
  };
  const strike = () => {
    const moves = startsRunning();
    setSetup({ ...setup, time_s: moves ? 0 : STILL_S });
    setRunning(moves);
    bell.strike(figures({ ...setup, time_s: 0 }));
  };

  // A check case's "Set it up": its bell, how high it is and the moment.
  useCheckSetting("churchbell", (setting) => {
    if (preview) return false;
    change({
      bell: KEYS.find((key) => key === setting.bell) ?? setup.bell,
      shift: settingNumber(setting, "shift", setup.shift),
      only_three: false,
      time_s: settingNumber(setting, "time_s", setup.time_s),
    });
    return true;
  });

  const scene = <SceneView setup={now} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.churchbell.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={strike}>
            {p("strike")}
          </Button>
          <Button variant="secondary" size="sm" disabled={!running && !on} onClick={damp}>
            {p("damp")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!on}
            onClick={() => {
              setRunning(false);
              bell.tone(shown.heard_hz);
            }}
          >
            {p("tone")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BellChoices setup={setup} onChange={change} shown={shown} />
          <SoundSwitch checked={on} onChange={setOn} available={bell.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <NoteChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.churchbell.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BellSliders setup={setup} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
