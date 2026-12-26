import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GloryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glory";
import { ExhibitFrame } from "./exhibit-frame";
import { GloryComputed, GloryModel, GloryTrick } from "./glory-sections";
import { RingsView, WayView } from "./glory-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLOUD_M,
  figures,
  light,
  RADIUS_UM,
  SEAT_PCT,
  SPREAD_PCT,
  type GloryFigures,
  type Setup,
  type Side,
} from "./simulate/glory";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SIDES: readonly Side[] = ["glory", "corona"];
/** The aeroplane climbs by so much of its height a second; the overview's starts at so many metres, again and again. */
const CLIMB = 0.35;
const PREVIEW_FROM_M = 150;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "side">) => settingNumber(setting, key, current[key]);
  return {
    side: SIDES.find((side) => side === setting.side) ?? current.side,
    radius_um: n("radius_um"),
    spread_pct: n("spread_pct"),
    cloud_m: n("cloud_m"),
    seat_pct: n("seat_pct"),
  };
}

/**
 * The shadow with a halo (`experiments.glory`): the rings round an aeroplane's shadow, or round the Sun, for droplets of any size, from
 * the browser port (`simulate/glory.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GloryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glory as GloryRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="glory"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glory.at.window")}</p>
          <p>{t("experiments.glory.at.you")}</p>
          <p>{t("experiments.glory.at.eyes")}</p>
        </>
      }
      whatHappens={<GloryModel />}
      computed={<GloryComputed />}
      sweetSpot={start && <GloryTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GloryPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The aeroplane climbing, its shadow shrinking within the rings, for the overview. */
export function GloryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glory as GloryRequest | undefined;
  return start ? (
    <GloryPlay start={{ ...start, cloud_m: PREVIEW_FROM_M }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: where the first red ring stands, and whether the aeroplane's shadow lies within it. */
function useStatus(setup: Setup, shown: GloryFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 1, locale);
  const ring = n(shown.rings_deg[0]);
  const s = (key: string, values: Record<string, string>) => t(`experiments.glory.play.status.${key}`, values);
  if (setup.side === "corona") return s("corona", { ring });
  const reach = Math.max(shown.nose_deg ?? 0, shown.tail_deg ?? 0);
  const [near, far] = [Math.round(10 * reach), Math.round(10 * shown.rings_deg[0])];
  if (near === far) return s("same", { ring });
  return s(near < far ? "inside" : "over", { ring, reach: n(reach) });
}

function GlorySliders({
  setup,
  onSetup,
  onHold,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  /** Stops the climb, which would overwrite what is typed. */
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glory.play.${key}`);
  const drops = [
    { key: "radius_um", word: "radius", unit: "µm", ends: RADIUS_UM, step: 0.1, digits: 1 },
    { key: "spread_pct", word: "spread", unit: "%", ends: SPREAD_PCT, step: 1, digits: 0 },
  ] as const;
  const plane = [
    { key: "cloud_m", word: "cloud", unit: "m", ends: CLOUD_M, step: 10, digits: 0 },
    { key: "seat_pct", word: "seat", unit: "%", ends: SEAT_PCT, step: 5, digits: 0 },
  ] as const;
  const fields = setup.side === "glory" ? [...drops, ...plane] : drops;
  return (
    <div className="space-y-4" onFocusCapture={onHold}>
      {fields.map(({ key, word, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(word)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={p(`${word}_hint`)}
          onChange={(v) => {
            onHold();
            onSetup({ ...setup, [key]: clamp(v, ends) });
          }}
        />
      ))}
    </div>
  );
}

function GloryTiles({ setup, shown }: { setup: Setup; shown: GloryFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.glory.play.${key}`, values);
  const [first, second] = shown.rings_deg;
  const glory = setup.side === "glory";
  const shadow = glory && [
    { key: "ring_m", label: p("wide_tile"), value: shown.ring_m, digits: 0, unit: "m", note: p("wide_note") },
    { key: "nose", label: p("nose_tile"), value: shown.nose_deg, digits: 1, unit: "°" },
    { key: "tail", label: p("tail_tile"), value: shown.tail_deg, digits: 1, unit: "°" },
  ];
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "first",
          label: p("first_tile"),
          value: first,
          digits: 1,
          unit: "°",
          note: p(glory ? "first_note" : "first_note_sun"),
        },
        { key: "second", label: p("second_tile"), value: second ?? null, digits: 1, unit: "°", note: p("second_note") },
        { key: "count", label: p("count_tile"), value: shown.count, digits: 0, note: p("count_note") },
        {
          key: "detour",
          label: p("detour_tile"),
          value: shown.detour_um,
          digits: 2,
          unit: "µm",
          note: p("detour_note", { size: formatNumber(2 * setup.radius_um, 1, locale) }),
        },
        ...(shadow || []),
      ]}
    />
  );
}

function GloryPlay({ start, preview = false, paused = false }: { start: GloryRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [started, setStarted] = useState(false);
  // The light takes some tens of milliseconds: worked out for the droplets the sliders settle on, not for every step they pass.
  const side = useDeferredValue(setup.side);
  const radius_um = useDeferredValue(setup.radius_um);
  const spread_pct = useDeferredValue(setup.spread_pct);
  const { cloud_m, seat_pct } = setup;
  const rows = useMemo(() => light(side, radius_um, spread_pct), [side, radius_um, spread_pct]);
  const settled = useMemo<Setup>(
    () => ({ side, radius_um, spread_pct, cloud_m, seat_pct }),
    [side, radius_um, spread_pct, cloud_m, seat_pct],
  );
  const shown = useMemo(() => figures(settled, rows), [settled, rows]);
  const status = useStatus(settled, shown);

  useFrameLoop(running && setup.side === "glory", (dt) => {
    const next = Math.min(CLOUD_M[1], cloud_m * Math.exp(CLIMB * dt));
    const top = next >= CLOUD_M[1];
    setSetup({ ...setup, cloud_m: top && preview ? PREVIEW_FROM_M : next });
    if (top && !preview) setRunning(false);
  });
  /** Started again at the top, the climb begins anew, low over the cloud. */
  const go = (on: boolean) => {
    if (on) {
      setStarted(true);
      if (cloud_m >= CLOUD_M[1]) setSetup({ ...setup, cloud_m: CLOUD_M[0] });
    }
    setRunning(on);
  };

  useCheckSetting("glory", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const view = <RingsView setup={settled} rows={rows} exposure={shown.exposure} />;
  if (preview) return view;

  const p = (key: string) => t(`experiments.glory.${key}`);
  const still = setup.side === "corona";
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={started} disabled={still} onRunningChange={go} />
          <RestartButton
            disabled={still}
            onClick={() => setSetup({ ...setup, cloud_m: CLOUD_M[0] })}
            onRunningChange={go}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.side")}
            labelPlacement="above"
            size="sm"
            value={setup.side}
            onChange={(next: Side) => {
              setRunning(false);
              setSetup({ ...setup, side: next });
            }}
            options={SIDES.map((value) => ({ value, label: p(`play.sides.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p(`play.caption_${settled.side}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WayView setup={settled} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p(`way.caption_${settled.side}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GlorySliders setup={setup} onSetup={setSetup} onHold={() => setRunning(false)} />
          <GloryTiles setup={settled} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
