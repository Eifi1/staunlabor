import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SlipstreamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures as Tiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/slipstream";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Figures, type Setup } from "./simulate/slipstream";
import { SlipstreamComputed, SlipstreamModel, SlipstreamTrick } from "./slipstream-sections";
import { GapChart, LineView } from "./slipstream-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const GAP_CM = { lowest: 5, highest: 500 } as const;
const RIDERS = { lowest: 2, highest: 9 } as const;
const SPEED_KM_H = { lowest: 20, highest: 60 } as const;
/** The buttons over the page's start: two, the team of four, nine, and four with five metres between them. */
const STARTS = [
  ["pair", { riders: 2 }],
  ["four", {}],
  ["nine", { riders: 9 }],
  ["wide", { gap_m: 5 }],
] as const;
/** How long a turn at the front is drawn, s; the crank's turns a second; the ground goes by at this share of the true pace. */
const TURN_S = 5;
const CADENCE = 1.2;
const GROUND = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { gap_m: n("gap_m"), riders: Math.round(n("riders")), speed_km_h: n("speed_km_h") };
}

/** What the slipstream saves: for two the second alone, for more the second and the last, and what taking turns brings. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: Figures,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.slipstream.play.status.${key}`, values);
  const place =
    setup.riders === 2
      ? s("pair", { second: n(shown.second_saves_pct, 0) })
      : s("line", {
          second: n(shown.second_saves_pct, 0),
          place: String(setup.riders),
          last: n(shown.last_saves_pct, 0),
        });
  return `${place} ${s("turns", { group: n(shown.group_km_h, 1), alone: n(setup.speed_km_h, 0) })}`;
}

/**
 * In the slipstream (`experiments.slipstream`): riders one behind the other who take turns at the front, from the browser port
 * (`simulate/slipstream.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SlipstreamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.slipstream as SlipstreamRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="slipstream"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.slipstream.at.line")}</p>
          <p>{t("experiments.slipstream.at.watch")}</p>
        </>
      }
      whatHappens={<SlipstreamModel />}
      computed={<SlipstreamComputed />}
      sweetSpot={<SlipstreamTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SlipstreamPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The team of four taking turns, for the overview. */
export function SlipstreamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.slipstream as SlipstreamRequest | undefined;
  return start ? <SlipstreamPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The three sliders: the gap between the wheels, the riders, the speed. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.slipstream.play.${key}`);
  return (
    <>
      <SliderField
        label={p("riders")}
        hint={p("riders_hint")}
        unit=""
        value={setup.riders}
        min={RIDERS.lowest}
        max={RIDERS.highest}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, riders: Math.round(clamp(v, RIDERS.lowest, RIDERS.highest)) })}
      />
      <SliderField
        label={p("gap_m")}
        hint={p("gap_m_hint")}
        unit="cm"
        // Whole centimetres, also where the track is logarithmic.
        value={Math.round(100 * setup.gap_m)}
        min={GAP_CM.lowest}
        max={GAP_CM.highest}
        step={1}
        digits={0}
        log
        marks={[15, 50, 100]}
        onChange={(v) => onSetup({ ...setup, gap_m: Math.round(clamp(v, GAP_CM.lowest, GAP_CM.highest)) / 100 })}
      />
      <SliderField
        label={p("speed_km_h")}
        hint={p("speed_km_h_hint")}
        unit="km/h"
        value={setup.speed_km_h}
        min={SPEED_KM_H.lowest}
        max={SPEED_KM_H.highest}
        step={1}
        digits={0}
        marks={[40]}
        onChange={(v) => onSetup({ ...setup, speed_km_h: Math.round(clamp(v, SPEED_KM_H.lowest, SPEED_KM_H.highest)) })}
      />
    </>
  );
}

/** What the places cost, and what taking turns brings. */
function LineFigures({ setup, shown }: { setup: Setup; shown: Figures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.slipstream.play.${key}`),
    value,
    digits,
    unit,
  });
  const { power_w } = shown;
  const last = setup.riders > 2 ? [tile("last_w", power_w[power_w.length - 1], 0, "W")] : [];
  return (
    <>
      <Tiles
        tiles={[
          tile("alone_w", shown.alone_w, 0, "W"),
          tile("first_w", power_w[0], 0, "W"),
          tile("second_w", power_w[1], 0, "W"),
          ...last,
          tile("easiest", shown.easiest, 0, ""),
          tile("air_pct", shown.air_pct, 0, "%"),
        ]}
      />
      <Tiles
        title={t("experiments.slipstream.play.turns")}
        tiles={[
          tile("mean_pct", shown.mean_pct, 1, "%"),
          tile("mean_w", shown.mean_w, 0, "W"),
          tile("group_km_h", shown.group_km_h, 1, "km/h"),
        ]}
      />
    </>
  );
}

function SlipstreamPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(setup), [setup]);
  const { running, setRunning } = useRunning({ preview, paused, initially: startsRunning });
  const [clock, setClock] = useState({ seconds: 0, metres: 0 });

  useFrameLoop(running, (dt) => {
    setClock(({ seconds, metres }) => ({
      seconds: seconds + dt,
      metres: metres + (dt * GROUND * setup.speed_km_h) / 3.6,
    }));
  });

  // A check case's "Set it up": its line and speed.
  useCheckSetting("slipstream", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = (
    <LineView
      setup={setup}
      shown={shown}
      turns={clock.seconds / TURN_S}
      pedalled={2 * Math.PI * CADENCE * clock.seconds}
      riddenM={clock.metres}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.slipstream.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock.seconds > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {STARTS.map(([key, over]) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => onSetup({ ...start, ...over })}>
              {p(`starts.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <GapChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.slipstream.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={onSetup} />
          {/* Not a `StatusLine`: only the reader's hand changes it. Four lines kept free, or the figures below would jump. */}
          <p className="min-h-[4lh] text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, shown, locale)}
          </p>
          <LineFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
