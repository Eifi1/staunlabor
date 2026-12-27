import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GreenflashRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/greenflash";
import { ExhibitFrame } from "./exhibit-frame";
import { GreenflashComputed, GreenflashModel, GreenflashTrick } from "./greenflash-sections";
import { SceneView, SettingChart } from "./greenflash-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  edgeAt,
  EYE_M,
  figures,
  FROM_ARCMIN,
  GREEN_NM,
  HAZE,
  LATITUDE_DEG,
  RED_NM,
  seconds,
  skyOver,
  TO_ARCMIN,
  WARM_K,
  type GreenflashFigures,
  type Season,
  type Setup,
} from "./simulate/greenflash";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A quarter of real time, real time, and five times as fast for a sun that sinks aslant. */
const SPEEDS = [0.25, 1, 5] as const;
/** The preview: the last two seconds before the red goes and what follows, at half speed, with a rest at the end. */
const PREVIEW = { speed: 0.5, before: 2, rest: 0.6 } as const;
/** Where "to the green" goes: a tenth of a minute of arc after the red's setting, in the midst of the green. */
const GREEN_AT = -0.1;
/** From this depth of haze on the sky's own red light covers the green (A. T. Young). */
const HAZY = 0.05;
/** The eye makes out "about one minute" (A. T. Young): between these, minutes of arc, it is neither clearly too thin nor enough. */
const LIMIT = [0.7, 1.3] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.greenflash.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The green flash (`experiments.greenflash`): the last bit of the sun over the sea, each colour's image of it a little higher
 * than the next redder one, and the mirage over warm water that draws the thin green strip out, from the browser port
 * (`simulate/greenflash.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GreenflashPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.greenflash as GreenflashRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="greenflash"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.greenflash.at.sunset")}</p>
          <p>{t("experiments.greenflash.at.eyes")}</p>
        </>
      }
      whatHappens={<GreenflashModel />}
      computed={<GreenflashComputed />}
      sweetSpot={<GreenflashTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GreenflashPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The last seconds of the sunset, again and again, for the overview. */
export function GreenflashPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.greenflash as GreenflashRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * PREVIEW.speed));
  const round = PREVIEW.before + shown.to_s + PREVIEW.rest;
  const at = Math.min(shown.to_s, (clock % round) - PREVIEW.before);
  return <SceneView setup={start} shown={shown} edge={edgeAt(start, skyOver(start.warm_k, start.eye_m), at)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: "latitude_deg" | "warm_k" | "eye_m" | "haze") => settingNumber(setting, key, was[key]);
  const { season } = setting;
  return {
    latitude_deg: n("latitude_deg"),
    season: season === "equinox" || season === "solstice" ? season : was.season,
    warm_k: n("warm_k"),
    eye_m: n("eye_m"),
    haze: n("haze"),
  };
}

/** The sea's warmth, the eye's height, the latitude and the haze. */
function GreenflashSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("warm")}
        unit="K"
        value={setup.warm_k}
        min={WARM_K[0]}
        max={WARM_K[1]}
        step={0.1}
        digits={1}
        hint={p("warm_hint")}
        onChange={(v) => onChange({ warm_k: clamp(v, WARM_K) })}
      />
      <SliderField
        label={p("eye")}
        unit="m"
        value={setup.eye_m}
        min={EYE_M[0]}
        max={EYE_M[1]}
        step={1}
        digits={0}
        hint={p("eye_hint")}
        onChange={(v) => onChange({ eye_m: clamp(v, EYE_M) })}
      />
      <SliderField
        label={p("latitude")}
        unit="°"
        value={setup.latitude_deg}
        min={LATITUDE_DEG[0]}
        max={LATITUDE_DEG[1]}
        step={1}
        digits={0}
        marks={[47]}
        hint={p("latitude_hint")}
        onChange={(v) => onChange({ latitude_deg: clamp(v, LATITUDE_DEG) })}
      />
      <SliderField
        label={p("haze")}
        unit=""
        value={setup.haze}
        min={HAZE[0]}
        max={HAZE[1]}
        step={0.01}
        digits={2}
        hint={p("haze_hint")}
        onChange={(v) => onChange({ haze: clamp(v, HAZE) })}
      />
    </>
  );
}

/** How long the green is left, how big the strip is, and what makes it so. */
function GreenflashTiles({ shown }: { shown: GreenflashFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "green", label: p("green_tile"), value: shown.green_s, digits: 1, unit: "s" },
        { key: "strip", label: p("strip_tile"), value: shown.strip_arcmin, digits: 2, unit: "′" },
        { key: "width", label: p("width_tile"), value: shown.width_arcmin, digits: 1, unit: "′" },
        { key: "above", label: p("above_tile"), value: shown.above_sea_arcmin, digits: 1, unit: "′" },
        { key: "apart", label: p("apart_tile"), value: shown.apart_arcsec, digits: 1, unit: "″" },
        { key: "sinks", label: p("sinks_tile"), value: shown.sinks_arcsec_s, digits: 1, unit: "″/s" },
        { key: "lift", label: p("lift_tile"), value: shown.lift_arcmin, digits: 1, unit: "′" },
        { key: "dip", label: p("dip_tile"), value: shown.dip_arcmin, digits: 1, unit: "′" },
        { key: "share", label: p("share_tile"), value: shown.share * 100, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** What the line beside the drawing says: how long until the red goes, then how big the strip is, then that the green has gone. */
function useStatus(setup: Setup, shown: GreenflashFigures, at: number): string {
  const { p, n } = useWords();
  if (at < 0) return p("status.red", { seconds: n(-at, 1) });
  if (at >= shown.green_s) return p("status.gone", { seconds: n(shown.green_s, 1) });
  // The figure as it is written decides, so that two lines never say different things of the same "1.30′".
  const strip = Math.round(shown.strip_arcmin * 100) / 100;
  const size = strip < LIMIT[0] ? "thin" : strip > LIMIT[1] ? "tall" : "limit";
  const says = [p("status.green", { seconds: n(at, 1) }), p(`status.${size}`, { strip: n(shown.strip_arcmin, 2) })];
  if (setup.haze >= HAZY) says.push(p("status.hazy"));
  return says.join(" ");
}

function GreenflashPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The sun waits, so that the reader can look first.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The sun's upper edge over the place where 600 nm sets, minutes of arc: it keeps its meaning at every latitude. */
  const [edge, setEdge] = useState<number>(FROM_ARCMIN);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(setup), [setup]);
  const sky = skyOver(setup.warm_k, setup.eye_m);
  const at = seconds(setup, sky, edge);
  const done = edge <= TO_ARCMIN;
  const says = useStatus(setup, shown, at);

  useFrameLoop(running, (dt) => {
    const next = at + dt * speed;
    setEdge(next >= shown.to_s ? TO_ARCMIN : edgeAt(setup, sky, next));
    if (next >= shown.to_s) setRunning(false);
  });

  const hold = (place: number) => {
    setRunning(false);
    setEdge(place);
  };
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  /** Lets the sun set; for a reader who asked for reduced motion it is at the green at once. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) return hold(GREEN_AT);
    if (on && done) setEdge(FROM_ARCMIN);
    setRunning(on);
  };

  // A check case's "Set it up": its place, sea and air, held at the green.
  useCheckSetting("greenflash", (setting) => {
    setSetup(setupFrom(setup, setting));
    hold(GREEN_AT);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={edge < FROM_ARCMIN && !done} onRunningChange={run} />
          <RestartButton onClick={() => setEdge(FROM_ARCMIN)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => hold(GREEN_AT)}>
            {p("to_green")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("season")}
            labelPlacement="above"
            size="sm"
            value={setup.season}
            onChange={(season: Season) => change({ season })}
            options={[
              { value: "equinox", label: p("equinox") },
              { value: "solstice", label: p("solstice") },
            ]}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} edge={edge} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SettingChart setup={setup} shown={shown} edge={edge} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.greenflash.chart.caption", { red: n(RED_NM, 0), green: n(GREEN_NM, 0) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          {/* A number typed while the clock runs would be overwritten by the next frame: the reader in the field stops it. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("edge")}
              unit="′"
              value={edge}
              min={TO_ARCMIN}
              max={FROM_ARCMIN}
              step={0.01}
              digits={2}
              hint={p("edge_hint")}
              onChange={(v) => hold(clamp(v, [TO_ARCMIN, FROM_ARCMIN]))}
            />
          </div>
          <GreenflashSliders setup={setup} onChange={change} />
          <GreenflashTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
