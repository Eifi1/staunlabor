import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BreathRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BreathComputed, BreathModel, BreathTrick } from "./breath-sections";
import { amount, inWords, SceneView, shapeOf, ShareChart } from "./breath-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/breath";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BREATH_L,
  DROP_L,
  figures,
  GLASS_L,
  MOST_TAKES,
  tally,
  type BreathFigures,
  type Mix,
  type Tally,
  type Whole,
} from "./simulate/breath";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WHOLES: readonly Whole[] = ["atmosphere", "lake", "sea"];
/** A breath's slider, in litres. */
const BREATHS_L = { lowest: 0.1, highest: 2 } as const;
/** How long a portion is on its way, in seconds; the preview's round and where it starts (the
 *  portion arrived, so that a preview held still shows one). */
const FLIGHT_S = 0.9;
const PREVIEW = { round: 2.6, start: 1 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const mixOf = ({ into, poured_l, taken_l }: BreathRequest): Mix => ({ into, poured_l, taken_l });

/** The mix a check case asks for, over the reader's. */
function mixFrom(current: Mix, setting: CheckSetting): Mix {
  return {
    into: WHOLES.find((whole) => whole === setting.into) ?? current.into,
    poured_l: settingNumber(setting, "poured_l", current.poured_l),
    taken_l: settingNumber(setting, "taken_l", current.taken_l),
  };
}

/** Another whole: from air to water a glass and a glass, back to air a breath and a breath. */
function mixedInto(mix: Mix, into: Whole): Mix {
  if ((into === "atmosphere") === (mix.into === "atmosphere")) return { ...mix, into };
  const litres = into === "atmosphere" ? BREATH_L : GLASS_L;
  return { into, poured_l: litres, taken_l: litres };
}

/**
 * Caesar's last breath (`experiments.breath`): a breath mixed into the atmosphere, or a drop
 * or a glass into Lake Constance or the sea, and portions taken out one by one: how many of
 * the marked molecules come back? From the browser port (`simulate/breath.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BreathPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.breath as BreathRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="breath"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.breath.at.caesar")}</p>
          <p>{t("experiments.breath.at.jeans")}</p>
          <p>{t("experiments.breath.at.play")}</p>
        </>
      }
      whatHappens={<BreathModel />}
      computed={<BreathComputed />}
      sweetSpot={<BreathTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BreathPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One breath after another, for the overview. */
export function BreathPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.breath as BreathRequest | undefined;
  return start ? <BreathLoop start={start} paused={paused} /> : <PreviewPending />;
}

function BreathLoop({ start, paused }: { start: BreathRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  useFrameLoop(running, (dt) => setClock((s) => (s + dt) % (PREVIEW.round * MOST_TAKES)));
  const mix = mixOf(start);
  const taken = Math.floor(clock / PREVIEW.round) + 1;
  const flight = Math.min(1, (clock % PREVIEW.round) / FLIGHT_S);
  const { last } = tally(mix, start.seed, Math.min(MOST_TAKES, taken));
  return <SceneView mix={mix} shown={figures(mix)} marked={last} phase={taken} flight={flight} />;
}

/** Air's two breaths as sliders, water's two portions as a drop or a glass. */
function Portions({ mix, onMix }: { mix: Mix; onMix: (next: Mix) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.breath.play.${key}`);
  if (mix.into !== "atmosphere") {
    return (["poured_l", "taken_l"] as const).map((which) => (
      <ToggleGroup
        key={which}
        label={p(which === "poured_l" ? "pour" : "scoop")}
        labelPlacement="above"
        size="sm"
        value={mix[which] < 0.005 ? "drop" : "glass"}
        onChange={(v: "drop" | "glass") => onMix({ ...mix, [which]: v === "drop" ? DROP_L : GLASS_L })}
        options={(["drop", "glass"] as const).map((value) => ({ value, label: p(value) }))}
      />
    ));
  }
  return (["poured_l", "taken_l"] as const).map((which) => (
    <SliderField
      key={which}
      label={p(which === "poured_l" ? "caesars" : "yours")}
      unit="L"
      value={mix[which]}
      min={BREATHS_L.lowest}
      max={BREATHS_L.highest}
      step={0.01}
      digits={2}
      marks={[0.4, 0.5]}
      hint={p(which === "poured_l" ? "caesars_hint" : "yours_hint")}
      onChange={(v) => onMix({ ...mix, [which]: clamp(v, BREATHS_L.lowest, BREATHS_L.highest) })}
    />
  ));
}

/** What the last portion held, or before the first what is to be expected. */
function useStatus(mix: Mix, shown: BreathFigures, drawn: Tally, takes: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const kind = mix.into === "atmosphere" ? "air" : "water";
  const s = (key: string, n: number) => t(`experiments.breath.play.status.${kind}.${key}`, { n: inWords(n, locale) });
  if (takes === 0) return s("ask", shown.expected);
  return s(drawn.last === 0 ? "none" : drawn.last === 1 ? "one" : "many", drawn.last);
}

/** What was found in words, the row so far and the counts behind it. */
function Readings({ mix, shown, drawn, takes }: { mix: Mix; shown: BreathFigures; drawn: Tally; takes: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.breath.play.${key}`);
  const status = useStatus(mix, shown, drawn, takes);
  const percent = 100 * shown.chance;
  const nothing = { value: null, digits: 0 };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "expected", label: p("expected_tile"), ...amount(shown.expected) },
          {
            key: "chance",
            label: p("chance_tile"),
            value: percent,
            digits: percent < 0.1 ? 4 : percent > 99.9 && percent < 99.95 ? 2 : 1,
            unit: "%",
          },
          { key: "takes", label: p("takes_tile"), value: takes, digits: 0 },
          {
            key: "some",
            label: p("some_tile"),
            ...(takes ? { value: (100 * drawn.some) / takes, digits: 1, unit: "%" } : nothing),
          },
          { key: "mean", label: p("mean_tile"), ...(takes ? amount(drawn.found / takes) : nothing) },
          { key: "poured", label: p("poured_tile"), ...amount(shown.poured) },
          { key: "whole", label: p("whole_tile"), ...amount(shown.whole) },
          { key: "portions", label: p("portions_tile"), ...amount(shown.portions) },
          { key: "sure", label: p("sure_tile"), ...amount(shown.sure) },
          ...(shown.nitrogen === null
            ? []
            : [{ key: "nitrogen", label: p("nitrogen_tile"), ...amount(shown.nitrogen) }]),
        ]}
      />
    </>
  );
}

function BreathPlay({ start }: { start: BreathRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [mix, setMix] = useState(() => mixOf(start));
  const [seed, setSeed] = useState(start.seed);
  const [takes, setTakes] = useState(0);
  /** Seconds the next portion has been on its way, or null at rest. */
  const [air, setAir] = useState<number | null>(null);
  const shown = figures(mix);
  const drawn = tally(mix, seed, takes);
  const coming = air !== null;

  const land = () => {
    setAir(null);
    setTakes(Math.min(MOST_TAKES, takes + 1));
  };
  useFrameLoop(coming, (dt) => {
    // The loop stops only after the render: a frame before that would send the next one off.
    if (air === null) return;
    const next = air + dt;
    if (next >= FLIGHT_S) land();
    else setAir(next);
  });

  const change = (next: Mix) => {
    setMix(next);
    setTakes(0);
    setAir(null);
  };

  // A check case's "Set it up": what is mixed into what, and the portion.
  useCheckSetting("breath", (setting) => {
    change(mixFrom(mix, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.breath.play.${key}`);
  const kind = shapeOf(mix) === "breath" ? "air" : "water";
  const inSight = coming ? tally(mix, seed, takes + 1).last : takes > 0 ? drawn.last : null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton
            onClick={() => {
              setTakes(0);
              setAir(null);
              setSeed((seed + 1) >>> 0);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={coming || takes + 100 > MOST_TAKES}
            aria-label={p(`hundred_${kind}`)}
            onClick={() => setTakes(takes + 100)}
          >
            +{formatNumber(100, 0, locale)}
          </Button>
          <Button
            size="sm"
            disabled={coming || takes >= MOST_TAKES}
            onClick={() => (startsRunning() ? setAir(0) : land())}
          >
            {p(`take_${kind}`)}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("into")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={mix.into}
            onChange={(into: Whole) => change(mixedInto(mix, into))}
            options={WHOLES.map((value) => ({ value, label: p(`wholes.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView
              mix={mix}
              shown={shown}
              marked={inSight}
              phase={coming ? takes + 1 : takes}
              flight={coming ? (air ?? 0) / FLIGHT_S : 1}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart shown={shown} counts={drawn.counts} takes={takes} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.breath.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Portions mix={mix} onMix={change} />
          <Readings mix={mix} shown={shown} drawn={drawn} takes={takes} />
        </div>
      </div>
    </WidgetCard>
  );
}
