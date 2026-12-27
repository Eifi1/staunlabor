import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LakeiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lakeice";
import { ExhibitFrame } from "./exhibit-frame";
import { LakeiceComputed, LakeiceModel, LakeiceTrick } from "./lakeice-sections";
import { useIceSound } from "./lakeice-sound";
import { IceView, windowS } from "./lakeice-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOUNDS, figures, read, READ_BOUNDS, type Crack, type CrackFigures, type Heard } from "./simulate/lakeice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The whole, from the crack to past the bang, takes this long on the page, s. */
const PLAY_S = 6;
/** Where the page opens, as a share of the whole: the tones strung out on the ice, the first ones heard. */
const OPENING = 0.3;
/** The preview's drawing stays this long once it is complete, as a share of the run. */
const PREVIEW_REST = 0.25;
/** A whistle shorter than this is told as a crack, s: a limit chosen here. */
const SHORT_S = 0.03;
/** The two recordings to read, Hz: the film's skater and the paper's ice quake (Romeyn et al. 2021). */
const EXAMPLES = [
  { key: "quake", tone_hz: 195 },
  { key: "film", tone_hz: 725 },
] as const;
const FIRST_HEARD: Heard = { tone_hz: EXAMPLES[0].tone_hz, steady_s: 0.5 };

const clamp = (v: number, [low, high]: [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Why a frozen lake whistles (`experiments.lakeice`): a crack far off, its high tones first, and the ice's thickness and the
 * crack's distance read back, from the browser port (`simulate/lakeice.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function LakeicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lakeice as LakeiceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lakeice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lakeice.at.lake")}</p>
          <p>{t("experiments.lakeice.at.you")}</p>
        </>
      }
      whatHappens={<LakeiceModel />}
      computed={<LakeiceComputed />}
      sweetSpot={<LakeiceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IcePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The crack again and again, for the overview. */
export function LakeicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lakeice as LakeiceRequest | undefined;
  return start ? <IcePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function Status({ f }: { f: CrackFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const short = f.whistle_s < SHORT_S;
  const s = (v: number) => formatNumber(v, 2, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.lakeice.play.status.${short ? "near" : "far"}`, {
        ms: formatNumber(1000 * f.whistle_s, 0, locale),
        whistle: s(f.whistle_s),
        top: formatNumber(f.top_hz, 0, locale),
        hz: formatNumber(f.tone_hz, 0, locale),
        steady: s(f.steady_s),
      })}
    </p>
  );
}

/** What arrives and when. */
function Tiles({ f }: { f: CrackFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.lakeice.play.${key}`, o);
  const speed = (v: number) => p("in_ice", { v: formatNumber(v, 0, locale) });
  const digits = f.air_s < 0.3 ? 3 : 2;
  return (
    <Figures
      tiles={[
        { key: "top", label: p("top_s"), value: f.top_s, digits, unit: "s", note: speed(f.top_m_s) },
        { key: "tone", label: p("tone_s"), value: f.tone_s, digits, unit: "s", note: speed(f.tone_m_s) },
        { key: "air", label: p("air_s"), value: f.air_s, digits, unit: "s", note: p("in_air") },
        { key: "hz", label: p("tone_hz"), value: f.tone_hz, digits: 0, unit: "Hz" },
      ]}
    />
  );
}

/** The other way round: a tone and its length, and what they give away of the lake. */
function ReadCard({ heard, onChange }: { heard: Heard; onChange: (next: Heard) => void }) {
  const { t } = useTranslation();
  const r = (key: string) => t(`experiments.lakeice.read.${key}`);
  const got = read(heard);
  return (
    <WidgetCard title={r("title")} hint={r("hint")}>
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map(({ key, tone_hz }) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => onChange({ ...heard, tone_hz })}>
              {r(key)}
            </Button>
          ))}
        </div>
        <SliderField
          label={r("tone_hz")}
          unit="Hz"
          value={heard.tone_hz}
          min={READ_BOUNDS.tone_hz[0]}
          max={READ_BOUNDS.tone_hz[1]}
          step={1}
          digits={0}
          marks={EXAMPLES.map(({ tone_hz }) => tone_hz)}
          log
          hint={r("tone_hz_hint")}
          onChange={(v) => onChange({ ...heard, tone_hz: clamp(v, READ_BOUNDS.tone_hz) })}
        />
        <SliderField
          label={r("steady_s")}
          unit="s"
          value={heard.steady_s}
          min={READ_BOUNDS.steady_s[0]}
          max={READ_BOUNDS.steady_s[1]}
          step={0.01}
          digits={2}
          log
          hint={r("steady_s_hint")}
          onChange={(v) => onChange({ ...heard, steady_s: clamp(v, READ_BOUNDS.steady_s) })}
        />
        <Figures
          tiles={[
            { key: "thickness", label: r("thickness"), value: got.thickness_cm, digits: 1, unit: "cm" },
            { key: "distance", label: r("distance"), value: got.distance_m, digits: 0, unit: "m" },
          ]}
        />
        <p className="text-caption text-muted">{r("note")}</p>
      </div>
    </WidgetCard>
  );
}

function IcePlay({ start, preview = false, paused = false }: { start: Crack } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [crack, setCrack] = useState<Crack>(start);
  const [heard, setHeard] = useState<Heard>(FIRST_HEARD);
  /** How much of the time has gone, naught to one; the preview counts on a little, to rest. */
  const [share, setShare] = useState<number>(preview ? 0 : OPENING);
  const [soundOn, setSoundOn] = useState(false);
  const sound = useIceSound(soundOn && !preview);
  const f = useMemo(() => figures(crack), [crack]);
  const span = windowS(crack);
  const over = share >= 1;
  const fresh = share === OPENING;

  useFrameLoop(running && (preview || !over), (dt) =>
    setShare((was) => {
      if (preview) return was > 1 + PREVIEW_REST ? 0 : was + dt / PLAY_S;
      return Math.min(1, was + dt / PLAY_S);
    }),
  );

  /** Run: on from here, or a new crack where the last is over or none was started yet. */
  const run = (on: boolean) => {
    if (on && (over || fresh)) setShare(0);
    setRunning(on);
  };

  // A check case's "Set it up": its crack, or its tone, and then the ice that tone belongs to in the drawing above too.
  useCheckSetting("lakeice", (setting) => {
    if (preview) return false;
    if ("tone_hz" in setting) {
      const next = { ...heard, tone_hz: clamp(settingNumber(setting, "tone_hz", heard.tone_hz), READ_BOUNDS.tone_hz) };
      setHeard(next);
      const cm = Math.round(10 * read(next).thickness_cm) / 10;
      setCrack({ ...crack, thickness_cm: clamp(cm, BOUNDS.thickness_cm) });
      return true;
    }
    setCrack({
      distance_m: clamp(settingNumber(setting, "distance_m", crack.distance_m), BOUNDS.distance_m),
      thickness_cm: clamp(settingNumber(setting, "thickness_cm", crack.thickness_cm), BOUNDS.thickness_cm),
    });
    return true;
  });

  const scene = <IceView crack={crack} now={Math.min(1, share) * span} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.lakeice.play.${key}`, o);
  const slower = PLAY_S / span;
  return (
    <>
      <WidgetCard
        title={p("title")}
        hint={p("hint")}
        actions={
          <>
            <RunPauseButton running={running && !over} onRunningChange={run} started={share > 0 && !over && !fresh} />
            <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
            <Button size="sm" variant="secondary" disabled={!soundOn} onClick={() => sound.play(crack)}>
              {p("listen")}
            </Button>
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
          <div className={SIDE.top}>
            <SoundSwitch checked={soundOn} onChange={setSoundOn} available={sound.available} hint={p("sound_hint")} />
          </div>
          <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
            <figure className="space-y-2">
              {scene}
              <figcaption className="text-center text-caption text-muted">
                {p("caption", { s: formatNumber(span, 2, locale), play: formatNumber(PLAY_S, 0, locale) })}{" "}
                {slower >= 1.5 && p("slower", { times: formatNumber(slower, slower < 10 ? 1 : 0, locale) })}
              </figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <Status f={f} />
            <SliderField
              label={p("distance_m")}
              unit="m"
              value={crack.distance_m}
              min={BOUNDS.distance_m[0]}
              max={BOUNDS.distance_m[1]}
              step={10}
              digits={0}
              marks={[200]}
              log
              hint={p("distance_m_hint")}
              onChange={(v) => setCrack({ ...crack, distance_m: clamp(v, BOUNDS.distance_m) })}
            />
            <SliderField
              label={p("thickness_cm")}
              unit="cm"
              value={crack.thickness_cm}
              min={BOUNDS.thickness_cm[0]}
              max={BOUNDS.thickness_cm[1]}
              step={0.5}
              digits={1}
              marks={[10]}
              hint={p("thickness_cm_hint")}
              onChange={(v) => setCrack({ ...crack, thickness_cm: clamp(v, BOUNDS.thickness_cm) })}
            />
            <Tiles f={f} />
          </div>
        </div>
      </WidgetCard>
      <ReadCard heard={heard} onChange={setHeard} />
    </>
  );
}
