import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { TemperamentRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/temperament";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EQUAL_CT,
  figures,
  KINDS,
  MEANTONE_CT,
  NARROWED_MOST,
  NOTES,
  PARTIALS,
  voicesHz,
  type Tuning,
  type TuningFigures,
} from "./simulate/temperament";
import { SIDE } from "./stage";
import { TemperamentComputed, TemperamentModel, TemperamentTrick } from "./temperament-sections";
import { BeatStrips, CircleView, HAIR_CT, KeyBars } from "./temperament-views";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader picks: the engine's two kinds, its chain told apart by how far the fifths are narrowed. */
type Choice = "pythagorean" | "meantone" | "werckmeister" | "equal" | "own";
const CHOICES: readonly Choice[] = ["pythagorean", "meantone", "werckmeister", "equal", "own"];
const NARROWED: Record<Exclude<Choice, "werckmeister">, number> = {
  pythagorean: 0,
  meantone: MEANTONE_CT,
  equal: EQUAL_CT,
  own: 3.5,
};
/** What sounds: the triad, two of its notes, or the pure triad on the same root. */
type Heard = "triad" | "fifth" | "third" | "pure";
const HEARD: readonly Heard[] = ["triad", "fifth", "third", "pure"];
/** Of root, third and fifth, the notes that sound. */
const SOUNDING: Record<Heard, readonly boolean[]> = {
  triad: [true, true, true],
  fifth: [true, false, true],
  third: [true, true, false],
  pure: [true, true, true],
};
const KEYS = Array.from({ length: NOTES }, (_, i) => String(i));
/** How long a fifth takes to lay, and the preview's round and where in it the preview starts, s. */
const LAY_S = 0.45;
const PREVIEW = { loop: 9, start: 5.5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A figure without the last bit's sign: what rounds to naught is naught. */
const clean = (ct: number) => (Math.abs(ct) < HAIR_CT ? 0 : ct);

function choiceOf(tuning: Tuning): Choice {
  if (tuning.kind === "werckmeister") return "werckmeister";
  const near = (choice: "pythagorean" | "meantone" | "equal") => Math.abs(tuning.narrowed_ct - NARROWED[choice]) < 1e-6;
  return (["pythagorean", "meantone", "equal"] as const).find(near) ?? "own";
}

/** The tuning a check case asks for, over the reader's. */
function tuningFrom(current: Tuning, setting: CheckSetting): Tuning {
  const n = (key: "narrowed_ct" | "key" | "laid") => settingNumber(setting, key, current[key]);
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    narrowed_ct: n("narrowed_ct"),
    key: n("key"),
    laid: n("laid"),
  };
}

/**
 * Twelve fifths that do not meet (`experiments.temperament`): a keyboard tuned
 * by fifths, what is left over after the twelfth and where a tuning hides it,
 * from the browser port (`simulate/temperament.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TemperamentPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.temperament as TemperamentRequest | undefined) ?? null;
  const [chosen, setTuning] = useState<Tuning | null>(null);
  const tuning = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="temperament"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.temperament.at.fifths")}</p>
          <p>{t("experiments.temperament.at.hide")}</p>
        </>
      }
      whatHappens={<TemperamentModel />}
      computed={<TemperamentComputed />}
      sweetSpot={<TemperamentTrick />}
    >
      {defaults.isPending || !tuning ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TemperamentPlay tuning={tuning} onTuning={setTuning} />
      )}
    </ExhibitFrame>
  );
}

/** The twelve fifths laid one by one, again and again, for the overview. */
export function TemperamentPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.temperament as TemperamentRequest | undefined;
  return start ? <TemperamentPlay tuning={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far twelve fifths miss, what that does to the last, and the key's triad. */
function useStatus(tuning: Tuning, shown: TuningFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.temperament.play.status.${key}`, o);
  const told = (ct: number, digits = 1) => formatNumber(Math.abs(ct), digits, locale);
  if (tuning.laid < NOTES) {
    return s("laying", { n: String(tuning.laid), octaves: told(shown.climbed_ct / 1200, 2) });
  }
  const error = (ct: number) => {
    if (Math.abs(ct) < HAIR_CT) return s("pure");
    return s(ct > 0 ? "wide" : "narrow", { n: told(ct) });
  };
  const values = { miss: told(shown.miss_ct), t: told(tuning.narrowed_ct), last: error(shown.fifths_ct[NOTES - 1]) };
  const triad = s("triad", {
    key: t(`experiments.temperament.notes.n${tuning.key}`),
    third: error(shown.thirds_ct[tuning.key]),
    fifth: error(shown.fifths_ct[tuning.key]),
  });
  const round = () => {
    if (tuning.kind === "werckmeister") return s("werckmeister");
    if (Math.abs(shown.miss_ct) < HAIR_CT) return s("closed", values);
    return s(shown.miss_ct > 0 ? "over" : "short", values);
  };
  return `${round()} ${triad}`;
}

/** The fifths' narrowing, how many are laid, what is seen and the figures. */
function TemperamentControls({
  tuning,
  onTuning,
  shown,
}: {
  tuning: Tuning;
  onTuning: (next: Tuning) => void;
  shown: TuningFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(tuning, shown);
  const p = (key: string) => t(`experiments.temperament.play.${key}`);
  return (
    <>
      {tuning.kind === "chain" && (
        <SliderField
          label={p("narrowed")}
          unit="ct"
          value={tuning.narrowed_ct}
          min={0}
          max={NARROWED_MOST}
          step={0.01}
          digits={2}
          marks={[EQUAL_CT, MEANTONE_CT]}
          hint={p("narrowed_hint")}
          onChange={(v) => onTuning({ ...tuning, narrowed_ct: clamp(v, 0, NARROWED_MOST) })}
        />
      )}
      <SliderField
        label={p("laid")}
        unit=""
        value={tuning.laid}
        min={0}
        max={NOTES}
        step={1}
        digits={0}
        onChange={(v) => onTuning({ ...tuning, laid: clamp(Math.round(v), 0, NOTES) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "miss", label: p("miss"), value: clean(shown.miss_ct), digits: 1, unit: "ct" },
          { key: "last", label: p("last"), value: clean(shown.fifths_ct[NOTES - 1]), digits: 1, unit: "ct" },
          { key: "third", label: p("third"), value: clean(shown.thirds_ct[tuning.key]), digits: 1, unit: "ct" },
          { key: "fifth", label: p("fifth"), value: clean(shown.fifths_ct[tuning.key]), digits: 1, unit: "ct" },
          { key: "third_beats", label: p("third_beats"), value: shown.third_beats, digits: 1, unit: "1/s" },
          { key: "fifth_beats", label: p("fifth_beats"), value: shown.fifth_beats, digits: 1, unit: "1/s" },
          { key: "root", label: p("root"), value: shown.root_hz, digits: 1, unit: "Hz" },
        ]}
      />
    </>
  );
}

/** The switch, silent until asked, and what sounds: the key's triad, two of its notes, or the pure one. */
function SoundControls({ shown }: { shown: TuningFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [heard, setHeard] = useState<Heard>("triad");
  const { root_hz: root, third_hz: third, fifth_hz: fifth } = shown;
  const pitches = heard === "pure" ? voicesHz(root, (root * 5) / 4, (root * 3) / 2) : voicesHz(root, third, fifth);
  // A new array at every render: tones built anew for new pitches take their levels from it.
  const levels = PARTIALS.flatMap((count, note) =>
    Array.from({ length: count }, () => (SOUNDING[heard][note] ? 1 : 0)),
  );
  const tones = useTones(on, pitches, levels);
  const p = (key: string) => t(`experiments.temperament.play.${key}`);
  return (
    <div className="space-y-2">
      <SoundSwitch checked={on} onChange={setOn} available={tones.available} hint={p("sound_hint")} />
      {on && (
        <ToggleGroup
          label={p("heard")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={heard}
          onChange={setHeard}
          options={HEARD.map((value) => ({ value, label: p(`heard_${value}`) }))}
        />
      )}
    </div>
  );
}

function TemperamentPlay({
  tuning: set,
  onTuning,
  preview = false,
  paused = false,
}: { tuning: Tuning; onTuning?: (next: Tuning) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  // Laying the fifths one by one: the seconds since the first; null at rest.
  const [laying, setLaying] = useState<number | null>(null);
  const laidBy = (seconds: number) => Math.min(NOTES, Math.floor(seconds / LAY_S));
  const tuning = preview ? { ...set, laid: laidBy(clock % PREVIEW.loop) } : set;
  const shown = figures(tuning);

  useFrameLoop(preview ? running : laying !== null, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    const next = (laying ?? 0) + dt;
    const laid = laidBy(next);
    setLaying(laid === NOTES ? null : next);
    if (laid !== set.laid) onTuning?.({ ...set, laid });
  });

  /** Any setting by hand stops the laying where it is. */
  const change = (next: Tuning) => {
    setLaying(null);
    onTuning?.(next);
  };
  const lay = () => {
    if (laying !== null) {
      change({ ...set, laid: NOTES });
    } else if (startsRunning()) {
      onTuning?.({ ...set, laid: 0 });
      setLaying(0);
    } else {
      // Without motion a press lays one fifth, and after the twelfth begins again.
      change({ ...set, laid: set.laid === NOTES ? 1 : set.laid + 1 });
    }
  };
  const choose = (choice: Choice) => {
    const kind = choice === "werckmeister" ? choice : "chain";
    change({ ...set, kind, narrowed_ct: choice === "werckmeister" ? set.narrowed_ct : NARROWED[choice] });
  };

  // A check case's "Set it up": its tuning, its key, all twelve laid.
  useCheckSetting("temperament", (setting) => {
    if (preview || !onTuning) return false;
    change(tuningFrom(set, setting));
    return true;
  });

  if (preview || !onTuning) return <CircleView tuning={tuning} shown={shown} />;

  const p = (key: string) => t(`experiments.temperament.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={lay}>
          {p(laying === null ? "lay" : "lay_all")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("tuning")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={choiceOf(set)}
            onChange={choose}
            options={CHOICES.map((value) => ({ value, label: p(`tuning_${value}`) }))}
          />
          <ToggleGroup
            label={p("key")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(set.key)}
            onChange={(value) => change({ ...set, key: Number(value) })}
            options={KEYS.map((value) => ({ value, label: t(`experiments.temperament.notes.n${value}`) }))}
          />
          <SoundControls shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CircleView tuning={set} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1" data-no-dock>
              <KeyBars shown={shown} root={set.key} />
              <figcaption className="text-center text-caption text-muted">{p("caption_bars")}</figcaption>
            </figure>
            <figure className="space-y-1" data-no-dock>
              <BeatStrips shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("caption_beats")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <TemperamentControls tuning={set} onTuning={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
