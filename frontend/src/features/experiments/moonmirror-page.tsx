import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { MoonmirrorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moonmirror";
import { ExhibitFrame } from "./exhibit-frame";
import { MoonmirrorComputed, MoonmirrorModel, MoonmirrorTrick } from "./moonmirror-sections";
import { PhotonBars, photonsText, SceneView } from "./moonmirror-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEAM_ARCSEC,
  DISTANCE_KM,
  figures,
  PRISM_STATES,
  tally,
  TARGETS,
  TELESCOPE_M,
  type Link,
  type LinkFigures,
  type Prisms,
  type Tally,
  type Target,
} from "./simulate/moonmirror";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.moonmirror.play.status",
  widest: {
    known: { pulses: "0'000", n: "0'000", e: "0.00" },
  },
};

/** The clock stops after an hour; the button lets a minute pass at once. */
const LONGEST_S = 3600;
const MINUTE_S = 60;
/** The preview starts with the first photons counted and begins anew after a minute. */
const PREVIEW_S = 4;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The link a check case asks for, over the reader's. */
function linkFrom(current: Link, setting: CheckSetting): Link {
  return {
    target: TARGETS.find((target) => target === setting.target) ?? current.target,
    prisms: PRISM_STATES.find((state) => state === setting.prisms) ?? current.prisms,
    distance_km: settingNumber(setting, "distance_km", current.distance_km),
    beam_arcsec: settingNumber(setting, "beam_arcsec", current.beam_arcsec),
    telescope_m: settingNumber(setting, "telescope_m", current.telescope_m),
  };
}

/**
 * A mirror on the Moon (`experiments.moonmirror`): laser pulses fly there and back in real time, and of their photons one here
 * and there is counted, from the browser port (`simulate/moonmirror.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function MoonmirrorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.moonmirror as MoonmirrorRequest | undefined) ?? null;
  const [chosen, setLink] = useState<Link | null>(null);
  const link = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="moonmirror"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moonmirror.at.mirror")}</p>
          <p>{t("experiments.moonmirror.at.pulse")}</p>
          <p>{t("experiments.moonmirror.at.look")}</p>
        </>
      }
      whatHappens={<MoonmirrorModel />}
      computed={<MoonmirrorComputed />}
      sweetSpot={<MoonmirrorTrick link={link} />}
    >
      {defaults.isPending || !link ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoonmirrorPlay link={link} onLink={setLink} />
      )}
    </ExhibitFrame>
  );
}

/** The pulse there and back, again and again, for the overview. */
export function MoonmirrorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonmirror as MoonmirrorRequest | undefined;
  return start ? <MoonmirrorPlay link={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: where the first pulse is, then what has been counted and how well it tells the distance. */
function statusOf(s: Say, link: Link, f: LinkFigures, seconds: number, counted: Tally, locale: string): string {
  if (seconds === 0) return s("ready");
  if (counted.pulses === 0) return s(seconds < f.trip_s / 2 ? "out" : "back", { t: formatNumber(seconds, 1, locale) });
  const o = { pulses: formatNumber(counted.pulses, 0, locale), n: photonsText(counted.photons, locale) };
  if (link.target === "ground") return s("ground", o);
  if (counted.error_mm === null) return s("few", o);
  return s("known", { ...o, e: formatSig(counted.error_mm, locale, 2) });
}

/** The beam, the telescope, the distance, what is counted by now and the figures. */
function MoonmirrorControls({
  link,
  onLink,
  f,
  status,
}: {
  link: Link;
  onLink: (next: Link) => void;
  f: LinkFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o: Record<string, string> = {}) => t(`experiments.moonmirror.play.${key}`, o);
  const row = (
    key: "beam_arcsec" | "telescope_m" | "distance_km",
    name: string,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={p(name)}
      unit={unit}
      value={link[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={p(`${name}_hint`)}
      readoutClassName="w-36"
      onChange={(v) => onLink({ ...link, [key]: clamp(v, range) })}
    />
  );
  /** Two figures' worth of digits, for times and counts from thousandths to thousands. */
  const digits = (value: number | null) => (value === null || value >= 10 ? 0 : value >= 1 ? 1 : value >= 0.1 ? 2 : 4);
  return (
    <>
      {row("beam_arcsec", "beam", "″", BEAM_ARCSEC, 0.1, 1)}
      {row("telescope_m", "telescope", "m", TELESCOPE_M, 0.1, 1)}
      {row("distance_km", "distance", "km", DISTANCE_KM, 100, 0)}
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "trip", label: p("trip_tile"), value: f.trip_s, digits: 3, unit: "s" },
          {
            key: "rate",
            label: p("rate_tile"),
            value: f.per_second,
            digits: digits(f.per_second),
            unit: "1/s",
            note: p("one_in", { n: photonsText(f.one_in, locale) }),
          },
          { key: "single", label: p("single_tile"), value: f.single_mm, digits: 0, unit: "mm" },
          { key: "photons", label: p("photons_tile"), value: f.cm_photons, digits: 0 },
          { key: "cm", label: p("cm_tile"), value: f.cm_seconds, digits: digits(f.cm_seconds), unit: "s" },
          { key: "mm", label: p("mm_tile"), value: f.mm_seconds, digits: digits(f.mm_seconds), unit: "s" },
        ]}
      />
    </>
  );
}

/** What the light is sent to, and whether its prisms are as good as new. */
function MoonmirrorChoices({ link, onLink }: { link: Link; onLink: (next: Link) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moonmirror.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("target")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={link.target}
        onChange={(target: Target) => onLink({ ...link, target })}
        options={TARGETS.map((target) => ({ value: target, label: p(`targets.${target}`) }))}
      />
      {link.target !== "ground" && (
        <ToggleGroup
          label={p("prisms")}
          labelPlacement="above"
          size="sm"
          value={link.prisms}
          onChange={(prisms: Prisms) => onLink({ ...link, prisms })}
          options={PRISM_STATES.map((state) => ({ value: state, label: p(`states.${state}`) }))}
        />
      )}
    </div>
  );
}

function MoonmirrorPlay({
  link,
  onLink,
  preview = false,
  paused = false,
}: { link: Link; onLink?: (next: Link) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(preview ? PREVIEW_S : 0);
  const f = useMemo(() => figures(link), [link]);
  const counted = tally(f, seconds);

  useFrameLoop(running && (preview || seconds < LONGEST_S), (dt) => {
    const next = seconds + dt;
    if (preview) {
      setSeconds(next >= MINUTE_S ? PREVIEW_S : next);
      return;
    }
    setSeconds(Math.min(LONGEST_S, next));
    if (next >= LONGEST_S) setRunning(false);
  });

  /** Another mirror, beam or distance: what was counted belongs to the old one. */
  const change = (next: Link) => {
    setSeconds(0);
    onLink?.(next);
  };
  const minuteMore = () => {
    const next = Math.min(LONGEST_S, seconds + MINUTE_S);
    setSeconds(next);
    if (next >= LONGEST_S) setRunning(false);
  };

  // A check case's "Set it up": its link, a minute of pulses counted.
  useCheckSetting("moonmirror", (setting) => {
    if (preview || !onLink) return false;
    onLink(linkFrom(link, setting));
    setSeconds(MINUTE_S);
    setRunning(false);
    return true;
  });

  const scene = <SceneView link={link} f={f} seconds={seconds} photons={counted.photons} />;
  if (preview || !onLink) return scene;

  const p = (key: string) => t(`experiments.moonmirror.play.${key}`);
  const status = statusOf(
    (key, o) => t(`experiments.moonmirror.play.status.${key}`, o ?? {}),
    link,
    f,
    seconds,
    counted,
    locale,
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={seconds > 0}
            disabled={seconds >= LONGEST_S}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" disabled={seconds >= LONGEST_S} onClick={minuteMore}>
            {p("minute")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <MoonmirrorChoices link={link} onLink={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PhotonBars link={link} f={f} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moonmirror.bars.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MoonmirrorControls link={link} onLink={change} f={f} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
