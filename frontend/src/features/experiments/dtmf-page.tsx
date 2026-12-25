import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DtmfRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dtmf";
import { DtmfComputed, DtmfModel, DtmfTrick } from "./dtmf-sections";
import { useKeySound } from "./dtmf-sound";
import { SceneView } from "./dtmf-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning } from "./play";
import { IconAction, RestartButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BOUNDS, figures, KEYS, LAST_SEED, tries, TRIES, type DtmfFigures, type Press } from "./simulate/dtmf";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the listening is drawn, s, whatever it lasts, and how long the preview then shows a key. */
const LISTEN_S = 2;
const REST_S = 1.5;
/** The keys the preview dials, again and again. */
const DIALLED = "5807*3694#21";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's press. */
function pressFrom(current: Press, setting: CheckSetting): Press {
  const n = (key: "noise_db" | "listen_ms" | "off_percent" | "twist_db" | "seed") =>
    settingNumber(setting, key, current[key]);
  return {
    key: typeof setting.key === "string" ? setting.key : current.key,
    noise_db: n("noise_db"),
    listen_ms: n("listen_ms"),
    off_percent: n("off_percent"),
    twist_db: n("twist_db"),
    seed: n("seed"),
  };
}

/**
 * Every key two tones (`experiments.dtmf`): a key is pressed, its two tones go down a noisy line, and seven filters say which
 * they were. From the browser port (`simulate/dtmf.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing sounds until the reader asks, and no key pressed is stored or sent.
 */
export function DtmfPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dtmf as DtmfRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="dtmf"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dtmf.at.keys")}</p>
          <p>{t("experiments.dtmf.at.try")}</p>
        </>
      }
      whatHappens={<DtmfModel />}
      computed={<DtmfComputed />}
      sweetSpot={<DtmfTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DtmfPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One key after the other, each heard until the filters name it, for the overview. */
export function DtmfPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dtmf as DtmfRequest | undefined;
  return start ? <Dialling start={start} paused={paused} /> : <PreviewPending />;
}

function Dialling({ start, paused }: { start: Press; paused: boolean }) {
  // From the end of the first key's listening, so that the still shows what the filters say.
  const [clock, setClock] = useState(LISTEN_S);
  useFrameLoop(!paused, (dt) => setClock((c) => c + dt));
  const round = LISTEN_S + REST_S;
  const key = DIALLED[Math.floor(clock / round) % DIALLED.length];
  const press = useMemo(() => ({ ...start, key }), [start, key]);
  const shown = useMemo(() => figures(press), [press]);
  return <SceneView press={press} shown={shown} progress={Math.min(1, (clock % round) / LISTEN_S)} />;
}

/** The twelve keys, in the telephone's order. */
function Keys({ pressed, onPress }: { pressed: string; onPress: (key: string) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("experiments.dtmf.play.keys")} className="grid max-w-56 grid-cols-3 gap-2">
      {[...KEYS].map((key) => (
        <Button
          key={key}
          size="sm"
          variant={key === pressed ? "default" : "secondary"}
          aria-pressed={key === pressed}
          aria-label={t("experiments.dtmf.play.key", { key })}
          onClick={() => onPress(key)}
        >
          {key}
        </Button>
      ))}
    </div>
  );
}

function DtmfSliders({ press, onPress }: { press: Press; onPress: (next: Press) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dtmf.play.${key}`);
  return (
    <>
      <SliderField
        label={p("noise")}
        unit="dB"
        value={press.noise_db}
        min={BOUNDS.noise_db[0]}
        max={BOUNDS.noise_db[1]}
        step={1}
        digits={0}
        marks={[0, 10]}
        hint={p("noise_hint")}
        onChange={(v) => onPress({ ...press, noise_db: clamp(v, BOUNDS.noise_db) })}
      />
      <SliderField
        label={p("listen")}
        unit="ms"
        value={press.listen_ms}
        min={BOUNDS.listen_ms[0]}
        max={BOUNDS.listen_ms[1]}
        step={0.1}
        digits={1}
        log
        marks={[25.6]}
        hint={p("listen_hint")}
        onChange={(v) => onPress({ ...press, listen_ms: clamp(Math.round(10 * v) / 10, BOUNDS.listen_ms) })}
      />
      <SliderField
        label={p("off")}
        unit="%"
        value={press.off_percent}
        min={BOUNDS.off_percent[0]}
        max={BOUNDS.off_percent[1]}
        step={0.1}
        digits={1}
        marks={[-1.5, 0, 1.5]}
        hint={p("off_hint")}
        onChange={(v) => onPress({ ...press, off_percent: clamp(Math.round(10 * v) / 10, BOUNDS.off_percent) })}
      />
      <SliderField
        label={p("twist")}
        unit="dB"
        value={press.twist_db}
        min={BOUNDS.twist_db[0]}
        max={BOUNDS.twist_db[1]}
        step={1}
        digits={0}
        marks={[2]}
        hint={p("twist_hint")}
        onChange={(v) => onPress({ ...press, twist_db: clamp(v, BOUNDS.twist_db) })}
      />
    </>
  );
}

/** The status line's key: what the exchange makes of the press, or why it does not decide. */
function statusOf(press: Press, shown: DtmfFigures, listening: boolean): string {
  if (listening) return "listening";
  if (shown.decided) return shown.named === press.key ? "right" : "wrong";
  return shown.faint ? "faint" : "rival";
}

/** A hundred presses like the one shown, and what time makes of the neighbour, the off pitch and the noise. */
function DtmfTiles({ press, shown }: { press: Press; shown: DtmfFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dtmf.play.${key}`, o);
  const counted = useMemo(() => tries(press), [press]);
  const note = p("of", { n: String(TRIES) });
  return (
    <Figures
      tiles={[
        { key: "right", label: p("right_tile"), value: counted.right, digits: 0, note },
        { key: "unsure", label: p("unsure_tile"), value: counted.unsure, digits: 0, note },
        { key: "wrong", label: p("wrong_tile"), value: counted.wrong, digits: 0, note },
        { key: "neighbour", label: p("neighbour_tile"), value: 100 * shown.neighbour, digits: 0, unit: "%" },
        { key: "kept", label: p("kept_tile"), value: 100 * shown.kept, digits: 0, unit: "%" },
        { key: "noise", label: p("noise_tile"), value: shown.noise_strength, digits: 2 },
      ]}
    />
  );
}

function DtmfPlay({ start }: { start: Press }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [press, setPress] = useState<Press>(start);
  // How much of the listening time has gone by; null once the exchange has heard it all.
  const [progress, setProgress] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const sound = useKeySound(soundOn);
  const shown = useMemo(() => figures(press), [press]);

  useFrameLoop(progress !== null, (dt) =>
    setProgress((now) => (now === null || now + dt / LISTEN_S >= 1 ? null : now + dt / LISTEN_S)),
  );

  /** A key pressed, or pressed again: it sounds, and the exchange listens from the start, or for a reader who asked for
   *  reduced motion has heard it all at once. */
  const send = (next: Press) => {
    setPress(next);
    setProgress(startsRunning() ? 0 : null);
    sound.play(next);
  };
  /** A slider moved: the answer at once. */
  const change = (next: Press) => {
    setPress(next);
    setProgress(null);
  };

  useCheckSetting("dtmf", (setting) => {
    change(pressFrom(press, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.dtmf.play.${key}`, o);
  const share = formatNumber(100 * Math.max(shown.low_rival, shown.high_rival), 1, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton labels={{ restart: p("again") }} onClick={() => send(press)} />
          <IconAction
            icon={Dices}
            label={p("dice")}
            variant="secondary"
            onClick={() => send({ ...press, seed: 1 + Math.floor(Math.random() * LAST_SEED) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Keys pressed={press.key} onPress={(key) => send({ ...press, key })} />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={sound.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView press={press} shown={shown} progress={progress ?? 1} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusOf(press, shown, progress !== null)}`, { key: press.key, named: shown.named, share })}
          </p>
          <DtmfSliders press={press} onPress={change} />
          <DtmfTiles press={press} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
