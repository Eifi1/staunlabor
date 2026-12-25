import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { SoundbeamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soundbeam";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  aimed,
  DELAY_US,
  figures,
  SEAT_DEG,
  SPACING_CM,
  SPEAKERS,
  TONE_HZ,
  type BeamFigures,
  type Setup,
} from "./simulate/soundbeam";
import { SoundbeamComputed, SoundbeamModel, SoundbeamTrick } from "./soundbeam-sections";
import { DirectionChart, WaveView } from "./soundbeam-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** This close under the full level, dB, the seat is said to have all of it. */
const FULL_DB = -0.1;
/** The preview, s: all in step, then the beam swings over to the seat in `steps` steps, stays, and begins again. */
const PREVIEW = { wait: 1, swing: 3, steps: 20, loop: 9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The row a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    speakers: settingNumber(setting, "speakers", current.speakers),
    spacing_cm: settingNumber(setting, "spacing_cm", current.spacing_cm),
    tone_hz: settingNumber(setting, "tone_hz", current.tone_hz),
    delay_us: settingNumber(setting, "delay_us", current.delay_us),
    seat_deg: settingNumber(setting, "seat_deg", current.seat_deg),
  };
}

/**
 * Sound that takes aim (`experiments.soundbeam`): a row of loudspeakers, each a
 * little later than its neighbour, and where their tone goes, from the browser
 * port (`simulate/soundbeam.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SoundbeamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soundbeam as SoundbeamRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="soundbeam"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soundbeam.at.row")}</p>
          <p>{t("experiments.soundbeam.at.delay")}</p>
        </>
      }
      whatHappens={<SoundbeamModel />}
      computed={<SoundbeamComputed />}
      sweetSpot={<SoundbeamTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SoundbeamPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The beam swinging from straight ahead to the seat, again and again, for the overview. */
export function SoundbeamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soundbeam as SoundbeamRequest | undefined;
  return start ? <SwingingBeam start={start} preview paused={paused} /> : <PreviewPending />;
}

function SwingingBeam({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  // In steps: every new delay adds up the whole picture anew.
  const part = Math.round(clamp(((clock % PREVIEW.loop) - PREVIEW.wait) / PREVIEW.swing, [0, 1]) * PREVIEW.steps);
  const setup = useMemo(() => ({ ...start, delay_us: (aimed(start).delay_us * part) / PREVIEW.steps }), [start, part]);
  const shown = useMemo(() => figures(setup), [setup]);
  return <WaveView setup={setup} shown={shown} running={running} />;
}

/** What the reader is told: where every wave meets in step, and what arrives at the seat. */
function useStatus(shown: BeamFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.soundbeam.play.status.${key}`, values);
  const { beams_deg: beams, seat_db: db, silences } = shown;
  const lines: string[] = [];
  if (beams.length === 0) lines.push(s("none"));
  else if (beams.length > 1) lines.push(s("many", { n: formatNumber(beams.length, 0, locale) }));
  else {
    const side = Math.abs(beams[0]) < 0.5 ? "ahead" : beams[0] > 0 ? "right" : "left";
    lines.push(s(side, { deg: formatNumber(Math.abs(beams[0]), 0, locale) }));
  }
  if (silences === 0) lines.push(s("wide"));
  if (db === null) lines.push(s("seat_still"));
  else if (db > FULL_DB) lines.push(s("seat_full"));
  else lines.push(s("seat_less", { db: formatNumber(-db, db > -10 ? 1 : 0, locale) }));
  return lines.join(" ");
}

/** The seat's tone, silent until asked, as loud as it arrives there. */
function SeatSound({ setup, shown }: { setup: Setup; shown: BeamFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const pitches = useMemo(() => [setup.tone_hz], [setup.tone_hz]);
  const levels = useMemo(() => [shown.seat_share], [shown.seat_share]);
  const { available } = useTones(on, pitches, levels);
  return (
    <SoundSwitch
      checked={on}
      onChange={setOn}
      available={available}
      hint={t("experiments.soundbeam.play.sound_hint")}
    />
  );
}

/** The delay and the seat first, then the row and its tone. */
function BeamSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.soundbeam.play.${key}`, values);
  const wave = formatNumber(figures(setup).wave_cm, 1, locale);
  return (
    <>
      <SliderField
        label={p("delay")}
        unit="µs"
        value={setup.delay_us}
        min={DELAY_US[0]}
        max={DELAY_US[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("delay_hint")}
        onChange={(v) => onSetup({ ...setup, delay_us: clamp(v, DELAY_US) })}
      />
      <SliderField
        label={p("seat")}
        unit="°"
        value={setup.seat_deg}
        min={SEAT_DEG[0]}
        max={SEAT_DEG[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("seat_hint")}
        onChange={(v) => onSetup({ ...setup, seat_deg: clamp(v, SEAT_DEG) })}
      />
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setup.tone_hz}
        min={TONE_HZ[0]}
        max={TONE_HZ[1]}
        step={1}
        digits={0}
        log
        marks={[500, 1000, 2000]}
        hint={p("tone_hint", { cm: wave })}
        onChange={(v) => onSetup({ ...setup, tone_hz: Math.round(clamp(v, TONE_HZ)) })}
      />
      <SliderField
        label={p("spacing")}
        unit="cm"
        value={setup.spacing_cm}
        min={SPACING_CM[0]}
        max={SPACING_CM[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onSetup({ ...setup, spacing_cm: clamp(v, SPACING_CM) })}
      />
      <SliderField
        label={p("speakers")}
        unit=""
        value={setup.speakers}
        min={SPEAKERS[0]}
        max={SPEAKERS[1]}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, speakers: Math.round(clamp(v, SPEAKERS)) })}
      />
    </>
  );
}

/** The figures: where the row aims, how wide, how strong beside it, and what the delay amounts to. */
function BeamTiles({ shown }: { shown: BeamFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soundbeam.play.${key}`);
  const { left_deg: left, right_deg: right } = shown;
  const width = left === null || right === null ? null : right - left;
  return (
    <Figures
      tiles={[
        { key: "aim", label: p("aim"), value: shown.aim_deg, digits: 1, unit: "°" },
        { key: "width", label: p("width"), value: width, digits: 1, unit: "°" },
        { key: "side", label: p("side"), value: shown.side_db, digits: 1, unit: "dB" },
        { key: "gain", label: p("gain"), value: shown.gain_db, digits: 1, unit: "dB" },
        { key: "phase", label: p("phase"), value: shown.phase_deg, digits: 1, unit: "°" },
        { key: "last", label: p("last"), value: shown.last_ms, digits: 2, unit: "ms" },
      ]}
    />
  );
}

function SoundbeamPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);
  const p = (key: string) => t(`experiments.soundbeam.play.${key}`);

  // A check case's "Set it up": its row, its tone, its delay and its seat.
  useCheckSetting("soundbeam", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup(aimed(setup))}>
            {p("take_aim")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <IconAction
            icon={RotateCcw}
            label={p("together")}
            variant="secondary"
            onClick={() => onSetup({ ...setup, delay_us: 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WaveView
              setup={setup}
              shown={shown}
              running={running}
              onSeat={(deg) => onSetup({ ...setup, seat_deg: deg })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <DirectionChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BeamSliders setup={setup} onSetup={onSetup} />
          <SeatSound setup={setup} shown={shown} />
          <BeamTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
