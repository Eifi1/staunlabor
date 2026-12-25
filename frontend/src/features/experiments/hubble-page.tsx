import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HubbleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hubble";
import { ExhibitFrame } from "./exhibit-frame";
import { HubbleComputed, HubbleModel, HubbleTrick } from "./hubble-sections";
import { LawChart, NebulaeChart, SkyView } from "./hubble-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CEPHEIDS,
  EARTH_GYR,
  figures,
  fit,
  HOMES,
  HUBBLES,
  hubbleGyr,
  LEAST_H0,
  LEAST_LINE,
  misfit,
  MOST_AGO,
  MOST_H0,
  MOST_LINE,
  MOST_OWN,
  PLANCK,
  rate,
  seen,
  type Look,
  type SkyFigures,
} from "./simulate/hubble";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The run from the furthest moment back until today takes this long, s; the preview then rests. */
const RUN_S = 8;
const REST_S = 2;
/** "Another galaxy" goes on by so many of the galaxies that can be home: it reaches every one. */
const STRIDE = 11;
/** A line this near to the best one, km/s of misfit, is called the best. */
const NEARLY_KM_S = 0.5;

/** The numbers' width: beside so long a unit the default cuts 67.4 to "6". */
const WIDE = "w-44";
const WIDER = "w-52";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const nextHome = (home: number) => HOMES[(HOMES.indexOf(home) + STRIDE) % HOMES.length];
const p = (key: string) => `experiments.hubble.play.${key}`;
const o = (key: string) => `experiments.hubble.old.${key}`;

/**
 * Everything flies away from us (`experiments.hubble`): a field of galaxies
 * whose distances all grow by one factor; the reader makes any of them home,
 * goes back in time and adds the galaxies' own motions, and lays a line through
 * Hubble's 24 nebulae of 1929. From the browser port (`simulate/hubble.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function HubblePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hubble as HubbleRequest | undefined) ?? null;
  const [chosen, setLook] = useState<Look | null>(null);
  const look = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hubble"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hubble.at.field")}</p>
          <p>{t("experiments.hubble.at.try")}</p>
          <p>{t("experiments.hubble.at.old")}</p>
        </>
      }
      whatHappens={<HubbleModel />}
      computed={<HubbleComputed />}
      sweetSpot={<HubbleTrick />}
    >
      {defaults.isPending || !look || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SkyPlay look={look} moved={look.home !== start.home} onLook={setLook} />
          <OldCard line={look.line} onLine={(line) => setLook({ ...look, line })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The field growing until today, each time from another home, for the overview. */
export function HubblePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hubble as HubbleRequest | undefined;
  return start ? <SkyPreview start={start} paused={paused} /> : <PreviewPending />;
}

function SkyPreview({ start, paused = false }: { start: Look } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused, initially: false });
  const [at, setAt] = useState({ home: start.home, seconds: 0 });
  useFrameLoop(running, (dt) => {
    setAt(({ home, seconds }) =>
      seconds + dt > RUN_S + REST_S ? { home: nextHome(home), seconds: 0 } : { home, seconds: seconds + dt },
    );
  });
  return <SkyView look={{ ...start, home: at.home, ago_gyr: Math.max(0, MOST_AGO * (1 - at.seconds / RUN_S)) }} />;
}

/** What the reader is told: the past's distances, or what today's home sees. */
function useStatus(look: Look, f: SkyFigures, moved: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (look.ago_gyr > 0) {
    return t(p("status.past"), {
      t: n(look.ago_gyr, 2),
      percent: n(100 * f.scale, 1),
      then: n(rate(look.h0, f.scale), 0),
    });
  }
  if (look.own_km_s === 0) return t(p(moved ? "status.other" : "status.first"), { n: n(f.count, 0) });
  const values = { k: n(f.nearing, 0), n: n(f.count, 0), slope: n(f.slope, 1), h0: n(look.h0, 1) };
  return t(p(f.nearing > 0 ? "status.nearing" : "status.scatter"), values);
}

/** The clock, the Hubble constant and the galaxies' own motions. */
function Sliders({ look, onLook }: { look: Look; onLook: (next: Look) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <SliderField
        label={t(p("ago"))}
        unit={t(p("gyr"))}
        value={look.ago_gyr}
        min={0}
        max={MOST_AGO}
        step={0.05}
        digits={2}
        hint={t(p("ago_hint"))}
        readoutClassName={WIDER}
        onChange={(v) => onLook({ ...look, ago_gyr: clamp(v, 0, MOST_AGO) })}
      />
      <SliderField
        label={t(p("h0"))}
        unit="km/s/Mpc"
        value={look.h0}
        min={LEAST_H0}
        max={MOST_H0}
        step={0.1}
        digits={1}
        marks={[PLANCK, CEPHEIDS]}
        hint={t(p("h0_hint"))}
        readoutClassName={WIDE}
        onChange={(v) => onLook({ ...look, h0: clamp(v, LEAST_H0, MOST_H0) })}
      />
      <SliderField
        label={t(p("own"))}
        unit="km/s"
        value={look.own_km_s}
        min={0}
        max={MOST_OWN}
        step={10}
        digits={0}
        hint={t(p("own_hint"))}
        readoutClassName={WIDE}
        onChange={(v) => onLook({ ...look, own_km_s: clamp(v, 0, MOST_OWN) })}
      />
    </>
  );
}

function Tiles({ f }: { f: SkyFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(p(`${key}_tile`)),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("scale", 100 * f.scale, 0, "%"),
        tile("age", f.age_gyr, 1, t(p("gyr"))),
        tile("hubble", f.hubble_gyr, 1, t(p("gyr"))),
        tile("slope", f.slope, 1, "km/s/Mpc"),
        tile("far", f.far_mpc, 1, "Mpc"),
        tile("far_speed", f.far_km_s, 0, "km/s"),
        tile("count", f.count, 0, ""),
        tile("nearing", f.nearing, 0, ""),
      ]}
    />
  );
}

function SkyPlay({ look, moved, onLook }: { look: Look; moved: boolean; onLook: (next: Look) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const sky = useMemo(() => seen(look), [look]);
  const f = figures(look, sky);
  const status = useStatus(look, f, moved);

  useFrameLoop(running, (dt) => {
    const ago = Math.max(0, look.ago_gyr - (MOST_AGO / RUN_S) * dt);
    onLook({ ...look, ago_gyr: ago });
    if (ago <= 0) setRunning(false);
  });
  // A check case's "Set it up": its home, its clock and its two slopes.
  useCheckSetting("hubble", (setting) => {
    setRunning(false);
    const n = (key: keyof Look) => settingNumber(setting, key, look[key]);
    onLook({ home: n("home"), h0: n("h0"), own_km_s: n("own_km_s"), ago_gyr: n("ago_gyr"), line: n("line") });
    return true;
  });

  /** From today it starts over with the furthest moment back. */
  const go = (on: boolean) => {
    if (on && look.ago_gyr <= 0) onLook({ ...look, ago_gyr: MOST_AGO });
    setRunning(on);
  };
  const byHand = (next: Look) => {
    if (next.ago_gyr !== look.ago_gyr) setRunning(false);
    onLook(next);
  };
  return (
    <WidgetCard
      title={t(p("title"))}
      hint={t(p("hint"))}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={look.ago_gyr > 0 && look.ago_gyr < MOST_AGO}
          />
          <RestartButton onClick={() => onLook({ ...look, ago_gyr: MOST_AGO })} onRunningChange={setRunning} />
          <Button size="sm" onClick={() => onLook({ ...look, home: nextHome(look.home) })}>
            {t(p("next"))}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => onLook({ ...look, h0: PLANCK })}>
            {t(p("planck"))}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onLook({ ...look, h0: CEPHEIDS })}>
            {t(p("cepheids"))}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SkyView look={look} onHome={(home) => onLook({ ...look, home })} />
            <figcaption className="text-center text-caption text-muted">{t(p("caption"))}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LawChart look={look} sky={sky} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hubble.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Sliders look={look} onLook={byHand} />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}

const BEST_LINE = fit(HUBBLES);
const BEST_MISFIT = misfit(HUBBLES, BEST_LINE);

/** Hubble's measurement of 1929 and the reader's line through it. */
function OldCard({ line, onLine }: { line: number; onLine: (line: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const off = misfit(HUBBLES, line);
  const years = hubbleGyr(line);
  const best = off < BEST_MISFIT + NEARLY_KM_S;
  const side = line < BEST_LINE ? "flat" : "steep";
  const values = { line: formatNumber(line, 0, locale), t: formatNumber(years, 1, locale) };
  return (
    <WidgetCard
      title={t(o("title"))}
      hint={t(o("hint"))}
      actions={
        <Button size="sm" onClick={() => onLine(Math.round(BEST_LINE))}>
          {t(o("best"))}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <NebulaeChart line={line} />
            <figcaption className="text-center text-caption text-muted">{t(o("caption"))}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {t(o(`status.${best ? "best" : side}`), values)}{" "}
            {t(o(years < EARTH_GYR ? "status.young" : "status.old"), values)}
          </p>
          <SliderField
            label={t(o("line"))}
            unit="km/s/Mpc"
            value={line}
            min={LEAST_LINE}
            max={MOST_LINE}
            step={1}
            digits={0}
            hint={t(o("line_hint"))}
            readoutClassName={WIDE}
            onChange={(v) => onLine(clamp(v, LEAST_LINE, MOST_LINE))}
          />
          <Figures
            tiles={[
              { key: "off", label: t(o("off_tile")), value: off, digits: 0, unit: "km/s" },
              { key: "years", label: t(o("years_tile")), value: years, digits: 1, unit: t(p("gyr")) },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
