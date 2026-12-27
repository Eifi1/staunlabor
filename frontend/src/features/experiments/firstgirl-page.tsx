import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Shuffle } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { FirstgirlRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/firstgirl";
import { ExhibitFrame } from "./exhibit-frame";
import { FirstgirlComputed, FirstgirlModel, FirstgirlTrick } from "./firstgirl-sections";
import { CHILD_HUE, FAMILY_HUE, VillageView } from "./firstgirl-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  GIRL_HIGH,
  GIRL_LOW,
  MOST_FAMILIES,
  MOST_HIGH,
  MOST_LOW,
  RULES,
  STEPS,
  expected,
  village,
  type Village,
} from "./simulate/firstgirl";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing stands at one number of families before the next: eight such steps double them. */
const STEP_S = 0.1;
/** The preview, in places of `STEPS`: it opens on 16 families, stands a while at 4096 and begins again with others. */
const PREVIEW = { from: 14, to: 78, rest: 25 } as const;

const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));
/** The number of families the clock goes on to from `families`: the next step, the last one at the end. */
const next = (families: number) => STEPS.find((step) => step > families) ?? MOST_FAMILIES;

/**
 * How many children until a girl? (`experiments.firstgirl`): every family of a village stops by the same rule, at its first girl for
 * one, and the girls are counted child by child and family by family. Everything from the browser port (`simulate/firstgirl.ts`,
 * held to the engine by `simulate.test.ts`). No route.
 */
export function FirstgirlPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.firstgirl;
  const [here, setHere] = useState<FirstgirlRequest | null>(null);
  const { running, setRunning } = useRunning({ initially: false });
  const setup = here ?? data ?? null;
  const found = useMemo(() => (setup ? village(setup) : null), [setup]);
  useCheckSetting("firstgirl", (asked) => {
    if (!setup) return false;
    setRunning(false);
    setHere({
      seed: settingNumber(asked, "seed", setup.seed),
      families: settingNumber(asked, "families", setup.families),
      rule: RULES.find((rule) => rule === asked.rule) ?? setup.rule,
      most: settingNumber(asked, "most", setup.most),
      girl_pct: settingNumber(asked, "girl_pct", setup.girl_pct),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="firstgirl"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.firstgirl.at.village")}</p>
          <p>{t("experiments.firstgirl.at.question")}</p>
        </>
      }
      whatHappens={<FirstgirlModel />}
      computed={<FirstgirlComputed />}
      sweetSpot={found && setup ? <FirstgirlTrick found={found} setup={setup} /> : null}
    >
      {!data || !setup || !found ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VillageCard
          setup={setup}
          start={data.families}
          found={found}
          running={running}
          onRunning={setRunning}
          onSetup={setHere}
        />
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  setup: FirstgirlRequest;
  /** The number of families the page opens on, where Restart leads back to. */
  start: number;
  found: Village;
  running: boolean;
  onRunning: (running: boolean) => void;
  onSetup: (next: FirstgirlRequest) => void;
}

/** The village: its rule, its families, one more or very many, and what they came to. */
function VillageCard({ setup, start, found, running, onRunning, onSetup }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.firstgirl.play.${key}`);
  const over = setup.families >= MOST_FAMILIES;
  const waited = useRef(0);
  useFrameLoop(running && !over, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const families = next(setup.families);
    onSetup({ ...setup, families });
    if (families >= MOST_FAMILIES) onRunning(false);
  });
  /** To a number of families the reader chose: the clock stops there. */
  const go = (families: number, seed = setup.seed) => {
    onRunning(false);
    onSetup({ ...setup, families, seed });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={over} onClick={() => go(Math.min(MOST_FAMILIES, setup.families + 1))}>
            <Plus className="size-4" aria-hidden />
            {p("one")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={onRunning}
            started={setup.families > start}
            disabled={over && !running}
          />
          <RestartButton onClick={() => onSetup({ ...setup, families: start })} onRunningChange={onRunning} />
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => go(start, (setup.seed + 1) >>> 0)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("rule")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.rule}
            onChange={(value: string) =>
              onSetup({ ...setup, rule: RULES.find((rule) => rule === value) ?? setup.rule })
            }
            options={RULES.map((rule) => ({ value: rule, label: t(`experiments.firstgirl.rules.${rule}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <VillageView setup={setup} found={found} />
            <SharesLegend />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <VillageStatus setup={setup} found={found} running={running} />
        </div>
        <div className={SIDE.column}>
          {/* A number typed while the families run would be overwritten by the next ones: the run stops. */}
          <div onFocusCapture={() => onRunning(false)}>
            <SliderField
              label={p("families")}
              unit=""
              value={setup.families}
              min={1}
              max={MOST_FAMILIES}
              step={1}
              digits={0}
              log
              onChange={(value) => go(whole(value, 1, MOST_FAMILIES))}
            />
          </div>
          <SliderField
            label={p("most")}
            unit=""
            value={setup.most}
            min={MOST_LOW}
            max={MOST_HIGH}
            step={1}
            digits={0}
            onChange={(value) => onSetup({ ...setup, most: whole(value, MOST_LOW, MOST_HIGH) })}
          />
          <SliderField
            label={p("girl")}
            unit="%"
            value={setup.girl_pct}
            min={GIRL_LOW}
            max={GIRL_HIGH}
            step={0.1}
            digits={1}
            onChange={(value) => onSetup({ ...setup, girl_pct: Math.min(GIRL_HIGH, Math.max(GIRL_LOW, value)) })}
          />
          <VillageFigures setup={setup} found={found} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the two lines of the chart are. */
function SharesLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (key: string, colour: number, dash?: number) => ({
    key,
    label: t(`experiments.firstgirl.legend.${key}`),
    color: hue(colour),
    marker: "stroke" as const,
    dash,
  });
  return <StaticLegend entries={[entry("by_child", CHILD_HUE), entry("by_family", FAMILY_HUE, 1)]} />;
}

/** The line under the drawing: the girls counted both ways; while the families run it only says that they do, since the figures
 *  change too often for a screen reader. */
function VillageStatus({ setup, found, running }: { setup: FirstgirlRequest; found: Village; running: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const values: Record<string, string> = {
    families: n(setup.families),
    children: n(found.children),
    girls: n(found.girls),
    child: n(100 * found.shares.by_child, 1),
    family: n(100 * found.shares.by_family, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.firstgirl.play.status.${running ? "running" : "counted"}`, values)}
    </p>
  );
}

/** The drawn families' figures, each with what endlessly many families would come to. */
function VillageFigures({ setup, found }: { setup: FirstgirlRequest; found: Village }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { rule, most, girl_pct } = setup;
  const due = useMemo(() => expected(rule, most, girl_pct), [rule, most, girl_pct]);
  const tile = (key: string, drawn: number | null, long: number | null, unit?: string) => ({
    key,
    label: t(`experiments.firstgirl.figures.${key}`),
    value: drawn,
    digits: 1,
    unit,
    note: t("experiments.firstgirl.figures.expected", { value: formatNumber(long ?? 0, 1, locale) }),
  });
  const { shares } = found;
  return (
    <Figures
      tiles={[
        tile("by_child", 100 * shares.by_child, 100 * due.by_child, "%"),
        tile("by_family", 100 * shares.by_family, 100 * due.by_family, "%"),
        tile("size", shares.size, due.size),
        tile("ahead", 100 * shares.ahead, 100 * due.ahead, "%"),
        tile("girl_siblings", shares.girl_siblings, due.girl_siblings),
        tile("boy_siblings", shares.boy_siblings, due.boy_siblings),
      ]}
    />
  );
}

/** Families coming in, then other ones. */
export function FirstgirlPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firstgirl;
  const [{ at, turn }, setPlace] = useState<{ at: number; turn: number }>({ at: PREVIEW.from, turn: 0 });
  const waited = useRef(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    setPlace(at >= PREVIEW.to + PREVIEW.rest ? { at: PREVIEW.from, turn: turn + 1 } : { at: at + 1, turn });
  });
  const families = STEPS[Math.min(at, PREVIEW.to)];
  const setup = useMemo(
    () => (start ? { ...start, seed: (start.seed + turn) >>> 0, families } : null),
    [start, turn, families],
  );
  const found = useMemo(() => (setup ? village(setup) : null), [setup]);
  if (!setup || !found) return <PreviewPending />;
  return <VillageView setup={setup} found={found} />;
}
