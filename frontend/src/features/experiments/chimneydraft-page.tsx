import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChimneydraftRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chimneydraft";
import { ChimneydraftComputed, ChimneydraftModel, ChimneydraftTrick } from "./chimneydraft-sections";
import { HeightChart, SceneView } from "./chimneydraft-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DIAMETERS_M,
  HEIGHTS_M,
  INSIDE_C,
  LOSSES,
  OUTSIDE_C,
  figures,
  type Chimney,
  type ChimneyFigures,
  type Wall,
} from "./simulate/chimneydraft";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's round, seconds: the fire warms the chimney, it stays warm, it cools. */
const PREVIEW = { warm: 3, stay: 4, cool: 2 } as const;
/** What the buttons set over the house's chimney: a summer's day without a fire, and the solar tower of Manzanares. */
const SUMMER = { inside_c: 20, outside_c: 30 } as const;
const TOWER: Chimney = {
  height_m: 194.6,
  diameter_m: 10.16,
  inside_c: 37,
  outside_c: 20,
  losses: 1,
  wall: "sheet",
};

type Translate = (key: string, values?: Record<string, string>) => string;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** Two digits under ten, one under a hundred, none above. */
const digitsOf = (v: number) => (Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0);
/** How fast the drawn dots go, the scene's units a second: 30 for a slow metre a second, fast air held back. */
const driftOf = (speed: number) => (30 * speed) / (1 + Math.abs(speed) / 8);

/** The chimney a check case asks for, over the reader's. */
function chimneyFrom(now: Chimney, setting: CheckSetting): Chimney {
  const n = (key: Exclude<keyof Chimney, "wall">, ends: readonly [number, number]) =>
    clamp(settingNumber(setting, key, now[key]), ends);
  return {
    height_m: n("height_m", HEIGHTS_M),
    diameter_m: n("diameter_m", DIAMETERS_M),
    inside_c: n("inside_c", INSIDE_C),
    outside_c: n("outside_c", OUTSIDE_C),
    losses: n("losses", LOSSES),
    wall: setting.wall === "sheet" ? "sheet" : setting.wall === "soot" ? "soot" : now.wall,
  };
}

/**
 * The chimney that draws (`experiments.chimneydraft`): two columns of air of one height, the warm one lighter, and the
 * flow that makes, from the browser port (`simulate/chimneydraft.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function ChimneydraftPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chimneydraft as ChimneydraftRequest | undefined) ?? null;
  const [chosen, setChimney] = useState<Chimney | null>(null);
  const chimney = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="chimneydraft"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chimneydraft.at.scene")}</p>
          <p>{t("experiments.chimneydraft.at.page")}</p>
        </>
      }
      whatHappens={<ChimneydraftModel />}
      computed={<ChimneydraftComputed />}
      sweetSpot={<ChimneydraftTrick chimney={chimney} />}
    >
      {defaults.isPending || !chimney || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChimneydraftPlay chimney={chimney} start={start} onChimney={setChimney} />
      )}
    </ExhibitFrame>
  );
}

/** How far the preview's fire has warmed the chimney, 0 to 1, `clock` seconds in. */
function warmthAt(clock: number): number {
  const { warm, stay, cool } = PREVIEW;
  const at = clock % (warm + stay + cool);
  return at < warm ? at / warm : Math.min(1, (warm + stay + cool - at) / cool);
}

/** The house's chimney as a fire warms it and goes out again, for the overview. */
export function ChimneydraftPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chimneydraft as ChimneydraftRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState({ t: 0, drift: 0 });
  const chimney = start
    ? { ...start, inside_c: start.outside_c + warmthAt(clock.t) * (start.inside_c - start.outside_c) }
    : null;
  const shown = chimney && figures(chimney);
  useFrameLoop(running && shown !== null, (dt) =>
    setClock((c) => ({ t: c.t + dt, drift: c.drift + dt * driftOf(shown?.speed_m_s ?? 0) })),
  );
  if (!chimney || !shown) return <PreviewPending />;
  return <SceneView chimney={chimney} shown={shown} drift={clock.drift} />;
}

/** What the reader is told: which column is heavier and by how much, which way the air goes, and how the flow stands
 *  against the best heat's. */
function statusOf(t: Translate, shown: ChimneyFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(Math.abs(v), digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.chimneydraft.play.status.${key}`, values);
  if (shown.pull_pa === 0) return s("still");
  const values = {
    pa: n(shown.pull_pa, digitsOf(shown.pull_pa)),
    v: n(shown.speed_m_s, digitsOf(shown.speed_m_s)),
    kg: n(shown.flow_kg_min, digitsOf(shown.flow_kg_min)),
  };
  if (shown.pull_pa < 0) return s("down", values);
  return `${s("up", values)} ${s("best", { best: n(shown.best_c, 0), share: n(100 * shown.best_share, 0) })}`;
}

/** Height, width, both temperatures and what is in the way, what comes of it and the figures, beside the views. */
function ChimneydraftControls({
  chimney,
  onChimney,
  shown,
}: {
  chimney: Chimney;
  onChimney: (next: Chimney) => void;
  shown: ChimneyFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.chimneydraft.play.${key}`);
  /** What the sliders share: their words, their ends and a typed number held to them. */
  const slider = (key: string, field: Exclude<keyof Chimney, "wall">, ends: readonly [number, number], unit = 1) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    value: chimney[field] * unit,
    min: ends[0] * unit,
    max: ends[1] * unit,
    onChange: (v: number) => onChimney({ ...chimney, [field]: clamp(v / unit, ends) }),
  });
  return (
    <>
      <SliderField {...slider("height", "height_m", HEIGHTS_M)} unit="m" step={0.1} digits={1} log marks={[8, 194.6]} />
      <SliderField
        {...slider("width", "diameter_m", DIAMETERS_M, 100)}
        unit="cm"
        step={1}
        digits={0}
        log
        marks={[20, 1016]}
      />
      <SliderField {...slider("inside", "inside_c", INSIDE_C)} unit="°C" step={1} digits={0} marks={[20, 150]} />
      <SliderField {...slider("outside", "outside_c", OUTSIDE_C)} unit="°C" step={1} digits={0} marks={[5, 30]} />
      <SliderField {...slider("losses", "losses", LOSSES)} unit="" step={0.5} digits={1} marks={[1, 13]} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "pull", label: p("pull"), value: shown.pull_pa, digits: digitsOf(shown.pull_pa), unit: "Pa" },
          { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: digitsOf(shown.speed_m_s), unit: "m/s" },
          {
            key: "flow",
            label: p("flow"),
            value: shown.flow_kg_min,
            digits: digitsOf(shown.flow_kg_min),
            unit: "kg/min",
          },
          { key: "best", label: p("best"), value: shown.best_c, digits: 0, unit: "°C" },
          { key: "limit", label: p("limit"), value: shown.limit_m_s, digits: digitsOf(shown.limit_m_s), unit: "m/s" },
          { key: "wall_share", label: p("wall_share"), value: 100 * shown.wall_share, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function ChimneydraftPlay({
  chimney,
  start,
  onChimney,
}: {
  chimney: Chimney;
  start: Chimney;
  onChimney: (next: Chimney) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chimneydraft.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [drift, setDrift] = useState(0);
  const shown = figures(chimney);
  useFrameLoop(running && shown.pull_pa !== 0, (dt) => setDrift((d) => d + dt * driftOf(shown.speed_m_s)));
  // A check case's "Set it up": its chimney, its temperatures and what is in the way.
  useCheckSetting("chimneydraft", (setting) => {
    onChimney(chimneyFrom(chimney, setting));
    return true;
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={drift !== 0} />
          <Button variant="secondary" size="sm" onClick={() => onChimney(start)}>
            {p("winter")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onChimney({ ...start, ...SUMMER })}>
            {p("summer")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onChimney(TOWER)}>
            {p("tower")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("wall")}
            labelPlacement="above"
            size="sm"
            value={chimney.wall}
            onChange={(wall: Wall) => onChimney({ ...chimney, wall })}
            options={[
              { value: "soot", label: p("soot") },
              { value: "sheet", label: p("sheet") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView chimney={chimney} shown={shown} drift={drift} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HeightChart chimney={chimney} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chimneydraft.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ChimneydraftControls chimney={chimney} onChimney={onChimney} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
