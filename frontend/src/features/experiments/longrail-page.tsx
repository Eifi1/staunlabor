import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LongrailRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/longrail";
import { ExhibitFrame } from "./exhibit-frame";
import { LongrailComputed, LongrailModel, LongrailTrick } from "./longrail-sections";
import { HeatScale, TrackView, forceText, tonnesEach } from "./longrail-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACROSS_KN_M,
  ALONG_KN_M,
  NEUTRAL_C,
  PUSH_CM,
  RAIL_C,
  figures,
  type Bow,
  type LongrailFigures,
  type Rail,
  type Track,
} from "./simulate/longrail";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NBSP = "\u00a0";
/** The ballast settled under trains, and freshly tamped: half the hold (Kerr's example, in round figures). */
const SETTLED = { across_kn_m: 12, along_kn_m: 10 } as const;
const TAMPED = { across_kn_m: 6, along_kn_m: 5 } as const;
/** How long the push and the way from there to rest are drawn, s. The motion is drawn, not computed. */
const MOTION = { push_s: 0.6, all_s: 1.8 } as const;
/** The preview: a hot, freshly tamped track, so many seconds straight, and the whole round. */
const PREVIEW = { rail_c: 65, wait_s: 0.8, round_s: 6 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isRail = (value: unknown): value is Rail =>
  value === "s49" || value === "uic54" || value === "uic60" || value === "re132";
const smooth = (share: number) => {
  const s = Math.min(1, Math.max(0, share));
  return s * s * (3 - 2 * s);
};

/** Where the track comes to rest after its push, m to each side. */
const restOf = (shown: LongrailFigures) => (shown.buckles && shown.far ? shown.far.out_m : 0);

/** The force in both rails, N: once the track lies bent, what is left of it in the bow. */
const forceNow = (shown: LongrailFigures, bent: boolean) => (bent && shown.far ? shown.far.force_n : shown.force_n);

/** The two bounds as the page writes them, to a tenth: the safe temperature rounded down, the push that is enough rounded up, so
 *  that neither reads as crossed when it is not. */
const limitC = (shown: LongrailFigures) => Math.floor(10 * shown.limit_c) / 10;
const needCm = (near: Bow) => Math.ceil(1000 * near.out_m) / 10;

/** How far out the track is drawn `t` seconds after the push began, m. */
function outAt(track: Track, shown: LongrailFigures, t: number): number {
  const push = track.push_cm / 100;
  if (t < MOTION.push_s) return push * smooth(t / MOTION.push_s);
  const on = smooth((t - MOTION.push_s) / (MOTION.all_s - MOTION.push_s));
  return push + (restOf(shown) - push) * on;
}

/**
 * The rail without a gap (`experiments.longrail`): a welded track in the heat, held by its ballast, and a push to the side, from
 * the browser port (`simulate/longrail.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function LongrailPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.longrail as LongrailRequest | undefined;
  const [chosen, setChosen] = useState<Track | null>(null);
  const track = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="longrail"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.longrail.at.track")}</p>
          <p>{t("experiments.longrail.at.play")}</p>
        </>
      }
      whatHappens={<LongrailModel />}
      computed={<LongrailComputed />}
      sweetSpot={<LongrailTrick track={track} />}
    >
      {defaults.isPending || !track ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LongrailPlay track={track} onTrack={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** A freshly tamped track on a hot day, pushed until it buckles, over and over, for the overview. */
export function LongrailPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.longrail as LongrailRequest | undefined;
  return start ? <LongrailLoop start={start} paused={paused} /> : <PreviewPending />;
}

function LongrailLoop({ start, paused = false }: { start: Track } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const track = { ...start, ...TAMPED, rail_c: PREVIEW.rail_c };
  const shown = figures(track);
  const t = (clock % PREVIEW.round_s) - PREVIEW.wait_s;
  const force = forceNow(shown, t >= MOTION.all_s);
  return <TrackView track={track} shown={shown} out={t > 0 ? outAt(track, shown, t) : 0} force={force} />;
}

/** What the reader is told: cold, as laid, safe, a push too small, a push that will do, or the track lying bent. */
function useStatus(track: Track, shown: LongrailFigures, bent: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.longrail.play.status.${key}`, values);
  const cm = (value: number, digits: number) => `${formatNumber(value, digits, locale)}${NBSP}cm`;
  const force = forceText(shown.force_n, locale);
  if (bent && shown.far) {
    return s("bent", { out: cm(100 * shown.far.out_m, 0), left: forceText(shown.far.force_n, locale) });
  }
  if (shown.rise_k < 0) return s("cold", { force });
  if (shown.rise_k === 0) return s("calm", {});
  if (!shown.near) {
    const limit = `${formatNumber(limitC(shown), 1, locale)}${NBSP}°C`;
    return s("safe", { force, limit });
  }
  const need = cm(needCm(shown.near), 1);
  return s(shown.buckles ? "ready" : "short", { force, push: cm(track.push_cm, 0), need });
}

function LongrailSliders({ track, onChange }: { track: Track; onChange: (next: Partial<Track>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.longrail.play.${key}`);
  const sliders = [
    { key: "rail_c", unit: "°C", bounds: RAIL_C, step: 1, digits: 0 },
    { key: "neutral_c", unit: "°C", bounds: NEUTRAL_C, step: 1, digits: 0 },
    { key: "push_cm", unit: "cm", bounds: PUSH_CM, step: 1, digits: 0 },
    { key: "across_kn_m", unit: "kN/m", bounds: ACROSS_KN_M, step: 0.5, digits: 1 },
    { key: "along_kn_m", unit: "kN/m", bounds: ALONG_KN_M, step: 0.5, digits: 1 },
  ] as const;
  return (
    <>
      {sliders.map(({ key, unit, bounds, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={track[key]}
          min={bounds[0]}
          max={bounds[1]}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ ...track, [key]: clamp(v, bounds) })}
        />
      ))}
    </>
  );
}

/** The ballast's two states as buttons, and which rail. */
function LongrailChoices({ track, onChange }: { track: Track; onChange: (next: Partial<Track>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.longrail.play.${key}`);
  const lies = (bed: typeof SETTLED | typeof TAMPED) =>
    track.across_kn_m === bed.across_kn_m && track.along_kn_m === bed.along_kn_m;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={lies(SETTLED)} onClick={() => onChange(SETTLED)}>
          {p("settled")}
        </Button>
        <Button variant="secondary" size="sm" disabled={lies(TAMPED)} onClick={() => onChange(TAMPED)}>
          {p("tamped")}
        </Button>
      </div>
      <ToggleGroup
        label={p("rail")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={track.rail}
        onChange={(v: string) => {
          if (isRail(v)) onChange({ rail: v });
        }}
        options={(["s49", "uic54", "uic60", "re132"] as const).map((rail) => ({
          value: rail,
          label: p(`rails.${rail}`),
        }))}
      />
    </>
  );
}

function LongrailTiles({ shown }: { shown: LongrailFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.longrail.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "force", label: p("force"), value: tonnesEach(shown.force_n), digits: 0, unit: "t" },
        { key: "stress", label: p("stress"), value: shown.stress_mpa, digits: 0, unit: "MPa" },
        { key: "limit", label: p("limit"), value: limitC(shown), digits: 1, unit: "°C" },
        {
          key: "need",
          label: p("need"),
          value: shown.near ? needCm(shown.near) : null,
          digits: 1,
          unit: "cm",
          note: shown.near ? undefined : p("never"),
        },
        { key: "free", label: p("free"), value: 100 * shown.free_m, digits: 0, unit: "cm" },
        { key: "end", label: p("end"), value: 100 * shown.end_m, digits: 1, unit: "cm" },
      ]}
    />
  );
}

function LongrailPlay({ track, onTrack }: { track: Track; onTrack: (next: Track) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.longrail.play.${key}`);
  /** Seconds since the push began; null while nothing moves. */
  const [moving, setMoving] = useState<number | null>(null);
  const [bent, setBent] = useState(false);
  const shown = figures(track);
  const status = useStatus(track, shown, bent);

  const rest = () => {
    setMoving(null);
    setBent(shown.buckles);
  };
  useFrameLoop(moving !== null, (dt) => {
    // A frame still under way when the track has come to rest must not push it again.
    if (moving === null) return;
    const next = moving + dt;
    if (next >= MOTION.all_s) rest();
    else setMoving((now) => (now === null ? null : next));
  });
  /** Pushes, or for a reader who asked for reduced motion goes straight to where the track comes to rest. */
  const push = () => {
    if (startsRunning()) setMoving(0);
    else rest();
  };
  const straighten = () => {
    setMoving(null);
    setBent(false);
  };
  /** Any new setting starts from a straight track. */
  const change = (next: Partial<Track>) => {
    straighten();
    onTrack({ ...track, ...next });
  };

  // A check case's "Set it up": the two temperatures, the ballast, the rail and the push.
  useCheckSetting("longrail", (setting) => {
    change({
      rail_c: settingNumber(setting, "rail_c", track.rail_c),
      neutral_c: settingNumber(setting, "neutral_c", track.neutral_c),
      across_kn_m: settingNumber(setting, "across_kn_m", track.across_kn_m),
      along_kn_m: settingNumber(setting, "along_kn_m", track.along_kn_m),
      rail: isRail(setting.rail) ? setting.rail : track.rail,
      push_cm: settingNumber(setting, "push_cm", track.push_cm),
    });
    return true;
  });

  const out = moving !== null ? outAt(track, shown, moving) : bent ? restOf(shown) : 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moving !== null || bent} onClick={push}>
            {p("push")}
          </Button>
          <Button variant="secondary" size="sm" disabled={!bent} onClick={straighten}>
            {p("straighten")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <TrackView track={track} shown={shown} out={out} force={forceNow(shown, bent)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <HeatScale track={track} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("scale_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LongrailChoices track={track} onChange={change} />
          <LongrailSliders track={track} onChange={change} />
          <LongrailTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
