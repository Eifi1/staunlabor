import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FieldHint, Slider, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { EqualloudRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/equalloud";
import { EqualloudComputed, EqualloudModel, EqualloudTrick } from "./equalloud-sections";
import { ContoursView } from "./equalloud-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, HZ, LOUD_PHON, PHON, REFERENCE_HZ, type EqualloudFigures, type Knob } from "./simulate/equalloud";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What one press of a button turns the knob by, dB. */
const PRESS_DB = 10;
/** From here on, dB, the status says one tone is louder: less is within what the standard is good for. */
const CLOSE_DB = 0.5;
/** The preview: the knob from loud to quiet and back, once in so many seconds. */
const PREVIEW_PERIOD_S = 12;

type Ear = "tone" | "reference";

/** A pitch as the texts write it: "12500", no gap at the thousand, and "31.5". */
const pitchText = (hz: number, locale: string) => (Number.isInteger(hz) ? String(hz) : formatNumber(hz, 1, locale));

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));

/** The knob as far down as the 1000 Hz tone may go, whatever was asked. A whole number of phon to start
 *  from, so that taking the knob's off never lands a last bit under the 20 where the lines begin. */
const held = (knob: Knob): Knob => {
  const loud_phon = clamp(Math.round(knob.loud_phon), LOUD_PHON[0], LOUD_PHON[1]);
  return { hz: knob.hz, loud_phon, down_db: clamp(knob.down_db, 0, loud_phon - PHON[0]) };
};

/**
 * Equally loud is not equally strong (`experiments.equalloud`): two tones that sound equally loud
 * are turned down by the same decibels, and the bass falls behind. From the browser port
 * (`simulate/equalloud.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing sounds until the visitor asks.
 */
export function EqualloudPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.equalloud as EqualloudRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="equalloud"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.equalloud.at.tones")}</p>
          <p>{t("experiments.equalloud.at.try")}</p>
        </>
      }
      whatHappens={<EqualloudModel />}
      computed={<EqualloudComputed />}
      sweetSpot={<EqualloudTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EqualloudPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The knob turned down and up again, the bass falling behind each time, for the overview. */
export function EqualloudPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.equalloud as EqualloudRequest | undefined;
  return start ? <PreviewRun start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ start, paused }: { start: Knob; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_PERIOD_S)) / 2;
  const knob = held({ ...start, down_db: share * (start.loud_phon - PHON[0]) });
  return <ContoursView knob={knob} shown={figures(knob)} />;
}

/** Which of the status lines holds. */
function statusOf(knob: Knob, now: EqualloudFigures): string {
  if (knob.hz === REFERENCE_HZ) return "compared";
  if (knob.down_db === 0) return "equal";
  if (now.heard === "silent") return "silent";
  // Under 20 phon there is no number to give, but a tone a hair weaker still sounds alike.
  if (now.heard === "faint") return Math.abs(now.missing_db) <= CLOSE_DB ? "close_faint" : "faint";
  if (now.missing_db > CLOSE_DB) return "less";
  return now.missing_db < -CLOSE_DB ? "more" : "close";
}

function useStatus(knob: Knob, now: EqualloudFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatSig(value, locale, 3);
  const values: Record<string, string> = {
    hz: pitchText(knob.hz, locale),
    down: n(knob.down_db),
    quiet: n(now.quiet_phon),
    phon: n(now.phon),
    missing: n(Math.abs(now.missing_db)),
    power: n(now.power),
  };
  return t(`experiments.equalloud.play.status.${statusOf(knob, now)}`, values);
}

/** The other tone's pitch, one of the standard's 29, how loud both start, and the knob. */
function EqualloudSliders({ knob, onKnob }: { knob: Knob; onKnob: (next: Knob) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.equalloud.play.${key}`);
  const pitch = (index: number) => `${pitchText(HZ[Math.round(index)], locale)} Hz`;
  const index = HZ.indexOf(knob.hz);
  return (
    <>
      <SliderField
        label={p("down")}
        unit="dB"
        value={knob.down_db}
        min={0}
        max={knob.loud_phon - PHON[0]}
        step={1}
        digits={0}
        hint={p("down_hint")}
        onChange={(down_db) => onKnob(held({ ...knob, down_db }))}
      />
      <Slider
        label={p("pitch")}
        hint={<FieldHint label={p("pitch_hint")} />}
        readout={<span className="text-sm tabular-nums text-primary">{pitch(index)}</span>}
        value={index}
        min={0}
        max={HZ.length - 1}
        step={1}
        formatValue={pitch}
        onChange={(v) => onKnob({ ...knob, hz: HZ[Math.round(v)] })}
        className="space-y-1"
      />
      <SliderField
        label={p("loud")}
        unit="phon"
        value={knob.loud_phon}
        min={LOUD_PHON[0]}
        max={LOUD_PHON[1]}
        step={1}
        digits={0}
        hint={p("loud_hint")}
        onChange={(loud_phon) => onKnob(held({ ...knob, loud_phon }))}
      />
    </>
  );
}

/** How loud the other tone still is, how strong it is and would have to be, and the meter's opinion. */
function EqualloudTiles({ now }: { now: EqualloudFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.equalloud.play.${key}`, o);
  const n = (value: number) => formatSig(value, locale, 3);
  const heard = now.heard === "heard";
  return (
    <Figures
      tiles={[
        {
          key: "phon",
          label: p("phon_tile"),
          value: heard ? now.phon : null,
          digits: 1,
          unit: "phon",
          note: heard ? p("phon_note", { quiet: n(now.quiet_phon) }) : p(`${now.heard}_note`),
        },
        {
          key: "now",
          label: p("now_tile"),
          value: now.now_db,
          digits: 1,
          unit: "dB",
          note: p("now_note", { mixed: n(now.mixed_db) }),
        },
        {
          key: "needed",
          label: p("needed_tile"),
          value: now.needed_db,
          digits: 1,
          unit: "dB",
          note: p("needed_note", { power: n(now.power) }),
        },
        {
          key: "weight",
          label: p("weight_tile"),
          value: now.weight_db,
          digits: 1,
          unit: "dB",
          note: p("weight_note", { ear: n(-now.extra_db) }),
        },
      ]}
    />
  );
}

/** Both tones by turns, equally strong this time, so that the ear says which is louder. */
function Listening({ hz }: { hz: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [soundOn, setSoundOn] = useState(false);
  const [ear, setEar] = useState<Ear>("reference");
  const tones = useTones(soundOn, [hz, REFERENCE_HZ], ear === "tone" ? [1, 0] : [0, 1], 1);
  const p = (key: string) => t(`experiments.equalloud.play.${key}`);
  return (
    <>
      <SoundSwitch checked={soundOn} onChange={setSoundOn} available={tones.available} hint={p("sound_hint")} />
      {soundOn && hz !== REFERENCE_HZ && (
        <ToggleGroup
          label={p("ear")}
          labelPlacement="above"
          size="sm"
          value={ear}
          onChange={(v: Ear) => setEar(v)}
          options={[
            { value: "reference", label: `${REFERENCE_HZ} Hz` },
            { value: "tone", label: `${pitchText(hz, locale)} Hz` },
          ]}
        />
      )}
    </>
  );
}

/** Quieter, louder, and back to the start. */
function EqualloudActions({ start, knob, onKnob }: { start: Knob; knob: Knob; onKnob: (next: Knob) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.equalloud.play.${key}`);
  const by = (db: number) => onKnob(held({ ...knob, down_db: knob.down_db + db }));
  return (
    <>
      <Button
        size="sm"
        aria-label={p("quieter")}
        title={p("quieter")}
        disabled={knob.down_db >= knob.loud_phon - PHON[0]}
        onClick={() => by(PRESS_DB)}
      >
        {`−${PRESS_DB} dB`}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        aria-label={p("louder")}
        title={p("louder")}
        disabled={knob.down_db <= 0}
        onClick={() => by(-PRESS_DB)}
      >
        {`+${PRESS_DB} dB`}
      </Button>
      <RestartButton labels={{ restart: p("again") }} onClick={() => onKnob(start)} />
    </>
  );
}

function EqualloudPlay({ start }: { start: Knob }) {
  const { t } = useTranslation();
  const [knob, setKnob] = useState<Knob>(start);
  const [weighting, setWeighting] = useState(false);
  const now = figures(knob);
  const status = useStatus(knob, now);

  // A check case's "Set it up": its pitch, its loudness, its turn of the knob.
  useCheckSetting("equalloud", (setting) => {
    const hz = settingNumber(setting, "hz", knob.hz);
    setKnob(
      held({
        hz: HZ.includes(hz) ? hz : knob.hz,
        loud_phon: settingNumber(setting, "loud_phon", knob.loud_phon),
        down_db: settingNumber(setting, "down_db", knob.down_db),
      }),
    );
    return true;
  });

  const p = (key: string) => t(`experiments.equalloud.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<EqualloudActions start={start} knob={knob} onKnob={setKnob} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Listening hz={knob.hz} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ContoursView knob={knob} shown={now} weighting={weighting} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption")} {weighting && p("weighting_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <EqualloudSliders knob={knob} onKnob={setKnob} />
          <EqualloudTiles now={now} />
          <Switch
            label={p("weighting")}
            description={p("weighting_hint")}
            checked={weighting}
            onCheckedChange={(on: boolean) => setWeighting(on)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
