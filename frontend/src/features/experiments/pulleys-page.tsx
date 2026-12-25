import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PulleysRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pulleys";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { PulleysComputed, PulleysModel, PulleysTrick } from "./pulleys-sections";
import { PullChart, SceneView } from "./pulleys-views";
import { figures, moves, type PulleysFigures, type Tackle } from "./simulate/pulleys";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends; the friction in per cent. */
const PARTS = { lowest: 1, highest: 12 } as const;
const LOAD_KG = { lowest: 10, highest: 500 } as const;
const HAND_N = { lowest: 10, highest: 1000 } as const;
const FRICTION = { lowest: 0, highest: 15 } as const;
const SHEAVE_KG = { lowest: 0, highest: 5 } as const;
/** How high the page lifts the load, m. */
const TOP_M = 1;
/** The preview's strands, enough for the page's hand, and its loop: ten seconds up, two at the top. */
const PREVIEW = { parts: 6, loop: 12 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The pulley block (`experiments.pulleys`): one rope to and fro between two
 * blocks, a hand that lifts a hundred kilos on enough strands, and the rope it
 * pays with, from the browser port (`simulate/pulleys.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PulleysPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pulleys as PulleysRequest | undefined) ?? null;
  const [chosen, setTackle] = useState<Tackle | null>(null);
  const tackle = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pulleys"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pulleys.at.blocks")}</p>
          <p>{t("experiments.pulleys.at.rope")}</p>
          <p>{t("experiments.pulleys.at.hand")}</p>
        </>
      }
      whatHappens={<PulleysModel />}
      computed={<PulleysComputed />}
      sweetSpot={<PulleysTrick tackle={start} />}
    >
      {defaults.isPending || !tackle ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PulleysPlay tackle={tackle} onTackle={setTackle} />
      )}
    </ExhibitFrame>
  );
}

/** Where the load is `seconds` later at the engine's steady climb: it stops at the floor and at the top. */
const carried = (height: number, climb: number, seconds: number) =>
  Math.min(TOP_M, Math.max(0, height + climb * seconds));

/** The page's hand lifting the load on six strands, again and again, for the overview. */
export function PulleysPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pulleys as PulleysRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  if (!start) return <PreviewPending />;
  const tackle = { ...start, parts: PREVIEW.parts };
  return <SceneView tackle={tackle} height={carried(0, figures(tackle).climb_m_s, clock)} />;
}

/** What the reader is told: whether the hand's pull lifts, holds or loses the load. */
function statusKey(tackle: Tackle, height: number): "lifts" | "top" | "hangs" | "sinks" | "down" {
  const way = moves(tackle);
  if (way === 1) return height >= TOP_M ? "top" : "lifts";
  if (height === 0) return "down";
  return way === 0 ? "hangs" : "sinks";
}

/** The strands, the load, the hand and the sheaves. */
function PulleysSliders({ tackle, onTackle }: { tackle: Tackle; onTackle: (next: Tackle) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pulleys.play.${key}`);
  const set = (next: Partial<Tackle>) => onTackle({ ...tackle, ...next });
  return (
    <>
      <SliderField
        label={p("parts")}
        unit=""
        value={tackle.parts}
        min={PARTS.lowest}
        max={PARTS.highest}
        step={1}
        digits={0}
        hint={p("parts_hint")}
        onChange={(v) => set({ parts: Math.round(clamp(v, PARTS)) })}
      />
      <SliderField
        label={p("hand")}
        unit="N"
        value={tackle.hand_n}
        min={HAND_N.lowest}
        max={HAND_N.highest}
        step={10}
        digits={0}
        marks={[250]}
        hint={p("hand_hint")}
        onChange={(v) => set({ hand_n: clamp(v, HAND_N) })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={tackle.load_kg}
        min={LOAD_KG.lowest}
        max={LOAD_KG.highest}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("load_hint")}
        onChange={(v) => set({ load_kg: clamp(v, LOAD_KG) })}
      />
      <SliderField
        label={p("friction")}
        unit="%"
        value={tackle.friction * 100}
        min={FRICTION.lowest}
        max={FRICTION.highest}
        step={0.5}
        digits={1}
        marks={[4, 9]}
        hint={p("friction_hint")}
        onChange={(v) => set({ friction: clamp(v, FRICTION) / 100 })}
      />
      <SliderField
        label={p("sheave")}
        unit="kg"
        value={tackle.sheave_kg}
        min={SHEAVE_KG.lowest}
        max={SHEAVE_KG.highest}
        step={0.1}
        digits={1}
        hint={p("sheave_hint")}
        onChange={(v) => set({ sheave_kg: clamp(v, SHEAVE_KG) })}
      />
    </>
  );
}

function PulleysTiles({ tackle, shown }: { tackle: Tackle; shown: PulleysFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.pulleys.play.${key}`, o);
  const useful = formatNumber(100 * shown.efficiency, 0, locale);
  return (
    <Figures
      tiles={[
        { key: "pull", label: p("pull_tile"), value: shown.pull_n, digits: 0, unit: "N" },
        { key: "ideal", label: p("ideal_tile"), value: shown.ideal_n, digits: 0, unit: "N" },
        { key: "hold", label: p("hold_tile"), value: shown.hold_n, digits: 0, unit: "N" },
        { key: "rope", label: p("rope_tile"), value: tackle.parts, digits: 0, unit: "m" },
        {
          key: "work",
          label: p("work_tile"),
          value: shown.work_j,
          digits: 0,
          unit: "J",
          note: p("work_note", { share: useful }),
        },
        { key: "ceiling", label: p("ceiling_tile"), value: shown.ceiling_n, digits: 0, unit: "N" },
        {
          key: "most",
          label: p("most_tile"),
          value: shown.most_gain,
          digits: 1,
          note: shown.most_gain === null ? p("no_limit") : undefined,
        },
        {
          key: "best",
          label: p("best_tile"),
          value: shown.best_parts,
          digits: 0,
          note: shown.best_parts === null ? p("no_best") : undefined,
        },
      ]}
    />
  );
}

function PulleysPlay({ tackle, onTackle }: { tackle: Tackle; onTackle: (next: Tackle) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [height, setHeight] = useState(0);
  const shown = figures(tackle);
  const needed = shown.needed_parts;

  useFrameLoop(running && shown.climb_m_s !== 0, (dt) => setHeight((h) => carried(h, shown.climb_m_s, dt)));

  /** A rope reeved anew starts with the load on the floor; any other change leaves it hanging. */
  const change = (next: Tackle) => {
    if (next.parts !== tackle.parts) setHeight(0);
    onTackle(next);
  };

  // A check case's "Set it up": its strands, load, sheaves and hand.
  useCheckSetting("pulleys", (setting) => {
    const n = (key: keyof Tackle) => settingNumber(setting, key, tackle[key]);
    setHeight(0);
    onTackle({
      parts: Math.round(n("parts")),
      load_kg: n("load_kg"),
      friction: n("friction"),
      sheave_kg: n("sheave_kg"),
      hand_n: n("hand_n"),
    });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.pulleys.play.${key}`, o);
  const status = p(`status.${statusKey(tackle, height)}`, {
    hand: formatNumber(tackle.hand_n, 0, locale),
    pull: formatNumber(shown.pull_n, 1, locale),
    hold: formatNumber(shown.hold_n, 1, locale),
    n: String(tackle.parts),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={height > 0} />
          <RestartButton onClick={() => setHeight(0)} />
          <Button
            variant="secondary"
            size="sm"
            disabled={needed === null || needed > PARTS.highest || needed === tackle.parts}
            onClick={() => {
              if (needed !== null) change({ ...tackle, parts: needed });
              setRunning(true);
            }}
          >
            {p("needed")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView tackle={tackle} height={height} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PullChart tackle={tackle} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pulleys.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PulleysSliders tackle={tackle} onTackle={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PulleysTiles tackle={tackle} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
