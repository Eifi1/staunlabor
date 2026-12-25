import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MissingtoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/missingtone";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { MissingtoneComputed, MissingtoneModel, MissingtoneTrick } from "./missingtone-sections";
import { MatchChart, ToneView } from "./missingtone-views";
import { useRunning } from "./play";
import { IconAction, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  frequency,
  NOTE_HZ,
  PARTIALS,
  SHIFT_PCT,
  SPEAKER_HZ,
  type Tone,
  type ToneFigures,
} from "./simulate/missingtone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NUMBERS = Array.from({ length: PARTIALS }, (_, i) => i + 1);
/** Where the page's small loudspeaker begins, Hz: a telephone's, by the source of the check `telephone`. */
const SMALL_HZ = 300;
/** The preview: a partial goes every `each` seconds, `most` of them in a round of `loop`. */
const PREVIEW = { each: 1, most: 5, loop: 8 } as const;

type Listen = "mix" | "pure";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The tone a check case asks for, over the reader's. */
function toneFrom(current: Tone, setting: CheckSetting): Tone {
  const partials = setting.partials;
  return {
    note_hz: settingNumber(setting, "note_hz", current.note_hz),
    partials: typeof partials === "string" ? partials.split(" ").map(Number) : current.partials,
    speaker_hz: settingNumber(setting, "speaker_hz", current.speaker_hz),
    shift_pct: settingNumber(setting, "shift_pct", current.shift_pct),
  };
}

/**
 * The tone nobody plays (`experiments.missingtone`): the partials of one note,
 * struck out from the lowest or lost in a small loudspeaker, and the pitch that
 * stays, from the browser port (`simulate/missingtone.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MissingtonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.missingtone as MissingtoneRequest | undefined;
  const [chosen, setTone] = useState<Tone | null>(null);
  const tone = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="missingtone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.missingtone.at.note")}</p>
          <p>{t("experiments.missingtone.at.strike")}</p>
        </>
      }
      whatHappens={<MissingtoneModel />}
      computed={<MissingtoneComputed />}
      sweetSpot={<MissingtoneTrick />}
    >
      {defaults.isPending || !tone ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MissingtonePlay tone={tone} onTone={setTone} />
      )}
    </ExhibitFrame>
  );
}

/** The lowest partials going one after the other, again and again, for the overview. */
export function MissingtonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.missingtone as MissingtoneRequest | undefined;
  return start ? <FadingTone tone={start} preview paused={paused} /> : <PreviewPending />;
}

function FadingTone({ tone, preview, paused }: { tone: Tone } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const gone = Math.min(PREVIEW.most, Math.floor((clock % PREVIEW.loop) / PREVIEW.each));
  const left = useMemo(() => ({ ...tone, partials: tone.partials.filter((n) => n > gone) }), [tone, gone]);
  const shown = useMemo(() => figures(left), [left]);
  return <ToneView tone={left} shown={shown} />;
}

/** What the reader is told: whether a partial lies at the pitch, and how sure the model is of it. */
function useStatus(shown: ToneFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { best, rival } = shown;
  const s = (key: string) =>
    t(`experiments.missingtone.play.status.${key}`, {
      hz: formatNumber(best?.pitch_hz ?? 0, 0, locale),
      other: formatNumber(rival?.pitch_hz ?? 0, 0, locale),
      ms: formatNumber(1000 * (best?.delay_s ?? 0), 2, locale),
    });
  if (!best) return s("silent");
  if (shown.sounding.length === 1) return s("single");
  const exact = best.match > 1 - 1e-9;
  const key = shown.wavers ? "wavers" : shown.there ? "there" : exact ? "missing" : "nearly";
  return shown.few && !shown.there ? `${s(key)} ${s("few")}` : s(key);
}

/** The switch, silent until asked, and what one hears: the partials as they stand, or a pure tone at the model's pitch. */
function SoundControls({ tone, shown }: { tone: Tone; shown: ToneFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [listen, setListen] = useState<Listen>("mix");
  const p = (key: string) => t(`experiments.missingtone.play.${key}`);
  // Always one voice per partial and the pure tone's, so nothing is built anew while a slider moves.
  const voices = useMemo<Voice[]>(() => {
    const partials = NUMBERS.map((n) => ({
      hz: frequency(tone, n),
      level: listen === "mix" && shown.sounding.includes(n) ? 1 : 0,
    }));
    const pure = { hz: shown.best?.pitch_hz ?? tone.note_hz, level: listen === "pure" && shown.best ? 1 : 0 };
    return [...partials, pure];
  }, [tone, shown, listen]);
  const { available } = useSlidingTones(on, voices);
  return (
    <>
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      <ToggleGroup<Listen>
        label={p("listen")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={listen}
        onChange={setListen}
        options={(["mix", "pure"] as const).map((value) => ({ value, label: p(`listen_${value}`) }))}
      />
    </>
  );
}

/** The two loudspeakers and the twelve partials, each a button that strikes it out or brings it back. */
function ToneChoices({
  tone,
  onTone,
  onPartial,
}: {
  tone: Tone;
  onTone: (next: Tone) => void;
  onPartial: (n: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.missingtone.play.${key}`);
  const speaker = tone.speaker_hz === 0 ? "large" : tone.speaker_hz === SMALL_HZ ? "small" : "";
  return (
    <>
      <ToggleGroup<"large" | "small" | "">
        label={p("speaker")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={speaker}
        onChange={(kind) => {
          if (kind) onTone({ ...tone, speaker_hz: kind === "small" ? SMALL_HZ : 0 });
        }}
        options={(["large", "small"] as const).map((value) => ({ value, label: p(`speaker_${value}`) }))}
      />
      <div role="group" aria-label={p("partials")} className="space-y-1">
        <p className="text-sm text-secondary">{p("partials")}</p>
        <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
          {NUMBERS.map((n) => (
            <Button
              key={n}
              size="sm"
              variant="secondary"
              pressed={tone.partials.includes(n)}
              aria-label={t("experiments.missingtone.play.partial", { n })}
              onClick={() => onPartial(n)}
            >
              {n}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}

/** The note, the loudspeaker's lowest frequency, the shift, what the page says and the figures. */
function ToneControls({ tone, onTone, shown }: { tone: Tone; onTone: (next: Tone) => void; shown: ToneFigures }) {
  const { t } = useTranslation();
  const status = useStatus(shown);
  const p = (key: string) => t(`experiments.missingtone.play.${key}`);
  return (
    <>
      <SliderField
        label={p("note")}
        unit="Hz"
        value={tone.note_hz}
        min={NOTE_HZ[0]}
        max={NOTE_HZ[1]}
        step={1}
        digits={0}
        log
        marks={[100, 200]}
        onChange={(v) => onTone({ ...tone, note_hz: Math.round(clamp(v, NOTE_HZ)) })}
      />
      <SliderField
        label={p("speaker_from")}
        unit="Hz"
        value={tone.speaker_hz}
        min={SPEAKER_HZ[0]}
        max={SPEAKER_HZ[1]}
        step={10}
        digits={0}
        marks={[SMALL_HZ]}
        hint={p("speaker_hint")}
        onChange={(v) => onTone({ ...tone, speaker_hz: clamp(v, SPEAKER_HZ) })}
      />
      <SliderField
        label={p("shift")}
        unit="%"
        value={tone.shift_pct}
        min={SHIFT_PCT[0]}
        max={SHIFT_PCT[1]}
        step={1}
        digits={0}
        hint={p("shift_hint")}
        onChange={(v) => onTone({ ...tone, shift_pct: clamp(v, SHIFT_PCT) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      {shown.best && (
        <Figures
          tiles={[
            { key: "pitch", label: p("pitch"), value: shown.best.pitch_hz, digits: 1, unit: "Hz" },
            { key: "lowest", label: p("lowest"), value: shown.frequencies[0], digits: 1, unit: "Hz" },
            { key: "delay", label: p("delay"), value: 1000 * shown.best.delay_s, digits: 2, unit: "ms" },
            { key: "match", label: p("match"), value: 100 * shown.best.match, digits: 0, unit: "%" },
          ]}
        />
      )}
    </>
  );
}

function MissingtonePlay({ tone, onTone }: { tone: Tone; onTone: (next: Tone) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(tone), [tone]);
  const p = (key: string) => t(`experiments.missingtone.play.${key}`);

  /** Strikes a partial out, or brings it back. */
  const turn = (n: number) =>
    onTone({
      ...tone,
      partials: tone.partials.includes(n) ? tone.partials.filter((k) => k !== n) : [...tone.partials, n],
    });

  // A check case's "Set it up": its note, its partials, its loudspeaker and its shift.
  useCheckSetting("missingtone", (setting) => {
    onTone(toneFrom(tone, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={!shown.best} onClick={() => turn(shown.sounding[0])}>
            {p("strike")}
          </Button>
          <IconAction
            icon={RotateCcw}
            label={p("whole")}
            variant="secondary"
            onClick={() => onTone({ ...tone, partials: NUMBERS, speaker_hz: 0, shift_pct: 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToneChoices tone={tone} onTone={onTone} onPartial={turn} />
          <SoundControls tone={tone} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ToneView tone={tone} shown={shown} onPartial={turn} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <MatchChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("match_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToneControls tone={tone} onTone={onTone} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
