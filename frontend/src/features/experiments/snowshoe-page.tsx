import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SnowshoeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/snowshoe";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { LOADS, SNOWSHOES, figures, type SnowshoeFigures, type Walk, type Walker } from "./simulate/snowshoe";
import { SnowshoeComputed, SnowshoeModel, SnowshoeTrick } from "./snowshoe-sections";
import { SinkChart, SnowView, cmDigits, cmText } from "./snowshoe-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];

/** The sliders' ends: the soles' size, the snow's density, kg/m³, and its depth, cm. */
const SOLE: Ends = [1, 6];
const DENSITY: Ends = [60, 400];
const DEPTH: Ends = [10, 100];
/** What a new fall of snow weighs, kg/m³: the button's. */
const NEW_SNOW = 100;
const WALKERS = Object.keys(LOADS) as Walker[];

/** Below this depth, cm, the walker "just" sinks; below this density, kg/m³, no snow on the page is too light. */
const BARELY_CM = 0.1;
const LIGHTEST = DENSITY[0];

/** The preview: the person's soles growing to snowshoes and back, so many seconds a round. */
const PREVIEW_S = 8;

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));

/**
 * Why the hare does not sink in (`experiments.snowshoe`): feet on snow, from the browser port (`simulate/snowshoe.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SnowshoePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.snowshoe as SnowshoeRequest | undefined;
  const [chosen, setChosen] = useState<Walk | null>(null);
  const walk = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="snowshoe"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.snowshoe.at.snow")}</p>
          <p>{t("experiments.snowshoe.at.set")}</p>
        </>
      }
      whatHappens={<SnowshoeModel />}
      computed={<SnowshoeComputed />}
      sweetSpot={<SnowshoeTrick />}
    >
      {defaults.isPending || !walk ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SnowshoePlay walk={walk} onWalk={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The person's soles growing and shrinking, and the snow carrying or not, for the overview. */
export function SnowshoePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.snowshoe as SnowshoeRequest | undefined;
  return start ? <SnowshoeLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SnowshoeLoop({ start, paused = false }: { start: Walk } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_S)) / 2;
  const walk = { ...start, sole: 1 + (SNOWSHOES - 1) * share };
  return <SnowView walk={walk} shown={figures(walk)} />;
}

/** Whether the walker sinks and how far, and what snow would carry it. */
function useStatus(walk: Walk, shown: SnowshoeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.snowshoe.play.status.${key}`, values);
  const name = t(`experiments.snowshoe.who.${walk.walker}`);
  const who = walk.sole > 1 ? s("soled", { who: name, times: formatNumber(walk.sole, 1, locale) }) : name;
  const dense = formatNumber(shown.carries, 0, locale);
  if (shown.sink_cm >= BARELY_CM) return s("sinks", { who, sink: cmText(shown.sink_cm, locale), dense });
  if (shown.sink_cm > 0) return s("barely", { who, dense });
  if (shown.carries < LIGHTEST) return s("light", { who });
  return s("carried", { who, dense });
}

function SnowshoeSliders({ walk, onChange }: { walk: Walk; onChange: (next: Partial<Walk>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.snowshoe.play.${key}`);
  return (
    <>
      <SliderField
        label={p("sole")}
        unit="×"
        value={walk.sole}
        min={SOLE[0]}
        max={SOLE[1]}
        step={0.1}
        digits={1}
        marks={[SNOWSHOES]}
        hint={p("sole_hint")}
        onChange={(v) => onChange({ sole: clamp(v, SOLE) })}
      />
      <SliderField
        label={p("density")}
        unit="kg/m³"
        value={walk.density}
        min={DENSITY[0]}
        max={DENSITY[1]}
        step={5}
        digits={0}
        hint={p("density_hint")}
        onChange={(v) => onChange({ density: clamp(v, DENSITY) })}
      />
      <SliderField
        label={p("depth")}
        unit="cm"
        value={walk.depth_cm}
        min={DEPTH[0]}
        max={DEPTH[1]}
        step={5}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onChange({ depth_cm: clamp(v, DEPTH) })}
      />
    </>
  );
}

function SnowshoeTiles({ shown }: { shown: SnowshoeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.snowshoe.play.${key}`);
  const digits = (value: number) => (value < 100 ? 1 : 0);
  return (
    <Figures
      tiles={[
        { key: "load", label: p("load"), value: shown.load, digits: digits(shown.load), unit: "g/cm²" },
        { key: "strength", label: p("strength"), value: shown.strength, digits: digits(shown.strength), unit: "g/cm²" },
        { key: "kpa", label: p("kpa"), value: shown.kpa, digits: 1, unit: "kPa" },
        { key: "carries", label: p("carries"), value: shown.carries, digits: 0, unit: "kg/m³" },
        { key: "sink", label: p("sink"), value: shown.sink_cm, digits: cmDigits(shown.sink_cm), unit: "cm" },
        { key: "needed", label: p("needed"), value: shown.sole_needed, digits: 1, unit: "×" },
      ]}
    />
  );
}

function SnowshoePlay({ walk, onWalk }: { walk: Walk; onWalk: (next: Walk) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.snowshoe.play.${key}`);
  const shown = figures(walk);
  const status = useStatus(walk, shown);
  const change = (next: Partial<Walk>) => onWalk({ ...walk, ...next });

  // A check case's "Set it up": the walker, its soles and the snow.
  useCheckSetting("snowshoe", (setting) => {
    onWalk({
      walker: WALKERS.find((walker) => walker === setting.walker) ?? walk.walker,
      sole: settingNumber(setting, "sole", walk.sole),
      density: settingNumber(setting, "density", walk.density),
      depth_cm: settingNumber(setting, "depth_cm", walk.depth_cm),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => change({ sole: walk.sole > 1 ? SOLE[0] : SNOWSHOES })}>
            {p(walk.sole > 1 ? "off" : "on")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={walk.density === NEW_SNOW}
            onClick={() => change({ density: NEW_SNOW })}
          >
            {p("new_snow")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SnowView walk={walk} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SinkChart walk={walk} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.snowshoe.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Select
            label={p("walker")}
            value={walk.walker}
            onChange={(e) => {
              const walker = WALKERS.find((w) => w === e.target.value);
              if (walker) change({ walker });
            }}
          >
            {WALKERS.map((walker) => (
              <option key={walker} value={walker}>
                {t(`experiments.snowshoe.who.${walker}`)}
              </option>
            ))}
          </Select>
          <SnowshoeSliders walk={walk} onChange={change} />
          <SnowshoeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
