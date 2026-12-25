import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, useFrameLoop, type LegendEntry } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { RegressionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/regression";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RegressionComputed, RegressionModel, RegressionTrick } from "./regression-sections";
import { BEST_HUE, ChangeView, CrowdView, WORST_HUE, signed } from "./regression-views";
import {
  CROWDS,
  MEAN,
  MOST_EFFECT,
  SHARES,
  figures,
  foreseen,
  less,
  tests,
  type Crowd,
  type RegressionFigures,
} from "./simulate/regression";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the lines take from the first test to the second, s. */
const WAY_S = 1.4;
/** The preview: a crowd for so many seconds, its lines setting off after the first. */
const PREVIEW = { round_s: 5, rest_s: 1 } as const;

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));
/** The offered value nearest to one asked for. */
const nearest = (offered: readonly number[], value: number) =>
  offered.reduce((best, one) => (Math.abs(one - value) < Math.abs(best - value) ? one : best));

/** The crowd a check case asks for, over the reader's. */
function crowdFrom(current: Crowd, setting: CheckSetting): Crowd {
  const n = (key: "people" | "share" | "skill" | "praise" | "blame" | "seed") =>
    settingNumber(setting, key, current[key]);
  return {
    people: nearest(CROWDS, n("people")),
    share: nearest(SHARES, n("share")),
    skill: clamp(n("skill"), 0, 1),
    praise: clamp(n("praise"), -MOST_EFFECT, MOST_EFFECT),
    blame: clamp(n("blame"), -MOST_EFFECT, MOST_EFFECT),
    lot: settingNumber(setting, "lot", current.lot ? 1 : 0) === 1,
    seed: Math.round(n("seed")) >>> 0,
  };
}

/**
 * After the best comes the middling (`experiments.regression`): a crowd takes a test twice; the best are
 * praised and fall back, the worst scolded and catch up, though the words do nothing unless the visitor lets
 * them. From the browser port (`simulate/regression.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function RegressionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.regression as RegressionRequest | undefined) ?? null;
  const [chosen, setCrowd] = useState<Crowd | null>(null);
  const crowd = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="regression"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.regression.at.test")}</p>
          <p>{t("experiments.regression.at.do")}</p>
          <p>{t("experiments.regression.at.instructor")}</p>
        </>
      }
      whatHappens={<RegressionModel />}
      computed={<RegressionComputed />}
      sweetSpot={<RegressionTrick crowd={start} />}
    >
      {defaults.isPending || !crowd ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RegressionPlay crowd={crowd} onCrowd={setCrowd} />
      )}
    </ExhibitFrame>
  );
}

/** Crowd after crowd tested twice, the best falling and the worst rising, for the overview. */
export function RegressionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.regression as RegressionRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused }: { start: Crowd; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const round = Math.floor(clock / PREVIEW.round_s);
  const { run, shown } = useTested(useMemo(() => ({ ...start, seed: (start.seed + round) >>> 0 }), [start, round]));
  const way = clamp((clock - round * PREVIEW.round_s - PREVIEW.rest_s) / WAY_S, 0, 1);
  return <CrowdView run={run} figures={shown} way={way} />;
}

/** The crowd's two tests and what they say, once per crowd. */
function useTested(crowd: Crowd) {
  return useMemo(() => {
    const run = tests(crowd);
    return { run, shown: figures(crowd, run) };
  }, [crowd]);
}

/** What the reader is told: the first test's ends; then what became of them, what the words did, what the lot says. */
function useStatus(crowd: Crowd, shown: RegressionFigures, tested: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.regression.play.status.${key}`, values);
  const { best, worst } = shown;
  const n = String(shown.picked);
  if (!tested) {
    return s("first", { n, best: formatNumber(best.first, 1, locale), worst: formatNumber(worst.first, 1, locale) });
  }
  const parts = [
    s("second", {
      n,
      best: signed(best.change, locale),
      down: String(best.back),
      worst: signed(worst.change, locale),
      up: String(worst.back),
    }),
    crowd.praise === 0 && crowd.blame === 0
      ? s("nothing")
      : s("words", { praise: signed(crowd.praise, locale), blame: signed(crowd.blame, locale) }),
  ];
  if (best.difference !== null && worst.difference !== null && shown.doubt !== null) {
    parts.push(
      s("lot", {
        praise: signed(best.difference, locale),
        blame: signed(worst.difference, locale),
        doubt: formatNumber(shown.doubt, 1, locale),
      }),
    );
  }
  return parts.join(" ");
}

/** The crowd and who is spoken to, above the views. */
function RegressionChoices({ crowd, onCrowd }: { crowd: Crowd; onCrowd: (next: Crowd) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.regression.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("people")}
        labelPlacement="above"
        size="sm"
        value={String(crowd.people)}
        onChange={(v: string) => onCrowd({ ...crowd, people: Number(v) })}
        options={CROWDS.map((n) => ({ value: String(n), label: formatNumber(n, 0, locale) }))}
      />
      <ToggleGroup
        label={p("share")}
        labelPlacement="above"
        size="sm"
        value={String(crowd.share)}
        onChange={(v: string) => onCrowd({ ...crowd, share: Number(v) })}
        options={SHARES.map((share) => ({ value: String(share), label: `${formatNumber(100 * share, 0, locale)} %` }))}
      />
      <ToggleGroup
        label={p("spoken")}
        labelPlacement="above"
        size="sm"
        value={crowd.lot ? "half" : "all"}
        onChange={(v: string) => onCrowd({ ...crowd, lot: v === "half" })}
        options={[
          { value: "all", label: p("spoken_all") },
          { value: "half", label: p("spoken_half") },
        ]}
      />
    </div>
  );
}

/** The skill's share, the words' effect, what is seen and the figures, in the column beside the views. */
function RegressionControls({
  crowd,
  onCrowd,
  shown,
  tested,
}: {
  crowd: Crowd;
  onCrowd: (next: Crowd) => void;
  shown: RegressionFigures;
  tested: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.regression.play.${key}`, o);
  const n = (value: number) => formatNumber(value, 1, locale);
  const ahead = MEAN + shown.ahead;
  const word = (key: "praise" | "blame") => (
    <SliderField
      label={p(key)}
      unit={p("points")}
      value={crowd[key]}
      min={-MOST_EFFECT}
      max={MOST_EFFECT}
      step={0.5}
      digits={1}
      marks={[0]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onCrowd({ ...crowd, [key]: clamp(v, -MOST_EFFECT, MOST_EFFECT) })}
    />
  );
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useStatus(crowd, shown, tested)}
      </p>
      <SliderField
        label={p("skill")}
        unit="%"
        value={crowd.skill * 100}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("skill_hint")}
        onChange={(v) => onCrowd({ ...crowd, skill: clamp(v, 0, 100) / 100 })}
      />
      {word("praise")}
      {word("blame")}
      <Figures
        tiles={[
          {
            key: "best",
            label: p("best_tile"),
            value: tested ? shown.best.change : null,
            digits: 1,
            note: tested ? p("from_to", { from: n(shown.best.first), to: n(shown.best.second) }) : undefined,
          },
          {
            key: "worst",
            label: p("worst_tile"),
            value: tested ? shown.worst.change : null,
            digits: 1,
            note: tested ? p("from_to", { from: n(shown.worst.first), to: n(shown.worst.second) }) : undefined,
          },
          {
            key: "foreseen",
            label: p("foreseen_tile"),
            value: foreseen(ahead, crowd.skill),
            digits: 1,
            note: p("foreseen_note", { from: n(ahead) }),
          },
          {
            key: "less",
            label: p("less_tile"),
            value: 100 * less(ahead, crowd.skill),
            digits: 0,
            unit: "%",
            note: p("less_note", { from: n(ahead) }),
          },
          { key: "spread_first", label: p("spread_first"), value: shown.spread_first, digits: 1 },
          { key: "spread_second", label: p("spread_second"), value: tested ? shown.spread_second : null, digits: 1 },
        ]}
      />
    </>
  );
}

function RegressionPlay({ crowd, onCrowd }: { crowd: Crowd; onCrowd: (next: Crowd) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { run, shown } = useTested(crowd);
  // How far the lines have got: 0 before the second test, 1 after it.
  const [way, setWay] = useState(0);
  const [moving, setMoving] = useState(false);
  const p = (key: string) => t(`experiments.regression.play.${key}`);

  useFrameLoop(moving, (dt) => {
    const next = Math.min(1, way + dt / WAY_S);
    setWay(next);
    if (next === 1) setMoving(false);
  });

  /** The second test; for a reader who asked for reduced motion at once. */
  const test = () => {
    if (startsRunning()) setMoving(true);
    else setWay(1);
  };
  const back = () => {
    setMoving(false);
    setWay(0);
  };

  // A check case's "Set it up": its crowd, both tests taken.
  useCheckSetting("regression", (setting) => {
    onCrowd(crowdFrom(crowd, setting));
    setMoving(false);
    setWay(1);
    return true;
  });

  const legend: LegendEntry[] = [
    { key: "best", label: p("legend_best"), color: hue(BEST_HUE), marker: "stroke" },
    { key: "worst", label: p("legend_worst"), color: hue(WORST_HUE), marker: "stroke" },
    ...(crowd.lot
      ? [{ key: "left", label: p("legend_left"), color: "currentColor", marker: "stroke" as const, dash: "1 4" }]
      : []),
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moving || way === 1} onClick={test}>
            {p("test")}
          </Button>
          <RestartButton disabled={way === 0} onClick={back} />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => {
              back();
              onCrowd({ ...crowd, seed: (crowd.seed + 1) >>> 0 });
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <RegressionChoices crowd={crowd} onCrowd={onCrowd} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CrowdView run={run} figures={shown} way={way} />
            <StaticLegend entries={legend} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {way === 1 && (
            <figure className="mx-auto w-full max-w-xl space-y-1">
              <ChangeView figures={shown} lot={crowd.lot} />
              <figcaption className="text-center text-caption text-muted">{p("caption_change")}</figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <RegressionControls crowd={crowd} onCrowd={onCrowd} shown={shown} tested={way === 1} />
        </div>
      </div>
    </WidgetCard>
  );
}
