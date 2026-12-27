import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, StaticLegend, useFrameLoop } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import type { SimpsonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/simpson";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SimpsonComputed, SimpsonModel, SimpsonTrick } from "./simpson-sections";
import { EASY_HUE, HARD_HUE, LineView, MixView, ResultTable, usePercent } from "./simpson-views";
import { EXAMPLES, outcome, RATES, SHARES, type Mix, type Outcome } from "./simulate/simpson";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = ["easy_a", "hard_a", "share_a", "easy_b", "hard_b", "share_b"] as const;
const EXAMPLE_NAMES = ["stones", "berkeley", "baseball"] as const;
/** The preview: B's mix goes over to A's and back, in so many seconds. */
const PREVIEW_S = 8;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** Which of the real examples the sliders stand at, if any. */
const exampleOf = (mix: Mix) =>
  EXAMPLE_NAMES.find((key) => NAMES.every((name) => Math.abs(mix[name] - EXAMPLES[key][name]) < 1e-9));

/**
 * Better, and yet worse (`experiments.simpson`): two sides, each with easy and hard cases, compared kind by kind and
 * altogether, from the browser port (`simulate/simpson.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function SimpsonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.simpson as SimpsonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="simpson"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.simpson.at.stones")}</p>
          <p>{t("experiments.simpson.at.try")}</p>
        </>
      }
      whatHappens={<SimpsonModel />}
      computed={<SimpsonComputed />}
      sweetSpot={<SimpsonTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SimpsonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** B's mix going over to A's and back, for the overview. */
export function SimpsonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.simpson as SimpsonRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Mix } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW_S));
  const way = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_S)) / 2;
  const mix = { ...start, share_b: start.share_b + way * (start.share_a - start.share_b) };
  return <MixView mix={mix} shown={outcome(mix)} />;
}

/** What the reader is told: who is ahead kind by kind, and who altogether. */
function useStatus(shown: Outcome): string {
  const { t } = useTranslation();
  const percent = usePercent();
  const [winner, other] = shown.easy < 0 ? ["B", "A"] : ["A", "B"];
  return t(`experiments.simpson.status.${shown.verdict}`, {
    winner,
    other,
    a: percent(shown.total_a),
    b: percent(shown.total_b),
  });
}

/** The two mixes first, then the four rates. */
function MixSliders({ mix, onChange }: { mix: Mix; onChange: (change: Partial<Mix>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.simpson.play.${key}`);
  const slider = (name: keyof Mix, hint?: string) => {
    const bounds = name.startsWith("share") ? SHARES : RATES;
    return (
      <SliderField
        key={name}
        label={p(name)}
        unit="%"
        value={mix[name]}
        min={bounds[0]}
        max={bounds[1]}
        step={1}
        digits={1}
        hint={hint}
        onChange={(value) => onChange({ [name]: clamp(value, bounds) })}
      />
    );
  };
  return (
    <>
      {slider("share_a", p("share_hint"))}
      {slider("share_b")}
      {slider("easy_a", p("rate_hint"))}
      {slider("easy_b")}
      {slider("hard_a")}
      {slider("hard_b")}
    </>
  );
}

function SimpsonPlay({ start }: { start: Mix }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const percent = usePercent();
  const [mix, setMix] = useState<Mix>(start);
  const shown = useMemo(() => outcome(mix), [mix]);
  const status = useStatus(shown);
  const example = exampleOf(mix);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.simpson.play.${key}`, o);

  useCheckSetting("simpson", (setting) => {
    setMix((was) => {
      const next = { ...was };
      for (const name of NAMES) next[name] = settingNumber(setting, name, was[name]);
      return next;
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <MixView mix={mix} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_mix")}</figcaption>
          </figure>
          <StaticLegend
            entries={[
              { key: "easy", label: p("easy_key"), color: hue(EASY_HUE) },
              { key: "hard", label: p("hard_key"), color: hue(HARD_HUE) },
            ]}
          />
          <figure className="space-y-2">
            <LineView mix={mix} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption_lines")}{" "}
              {shown.level_share === null ? p("level_none") : p("level_at", { share: percent(shown.level_share) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setMix((was) => ({ ...was, share_b: was.share_a }))}>
              {p("same_mix")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMix((was) => ({ ...was, share_a: was.share_b, share_b: was.share_a }))}
            >
              {p("swap")}
            </Button>
          </div>
          <ResultTable mix={mix} shown={shown} />
          <MixSliders mix={mix} onChange={(change) => setMix((was) => ({ ...was, ...change }))} />
          <Figures
            title={p("same_tiles")}
            tiles={[
              { key: "a", label: "A", value: shown.same_a, digits: 1, unit: "%" },
              { key: "b", label: "B", value: shown.same_b, digits: 1, unit: "%" },
            ]}
          />
          <div className="space-y-2">
            <p className="text-sm text-muted">{p("examples")}</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_NAMES.map((key) => (
                <Button key={key} variant="secondary" size="sm" onClick={() => setMix(EXAMPLES[key])}>
                  {t(`experiments.simpson.examples.${key}.name`)}
                </Button>
              ))}
            </div>
            <p className="text-sm text-muted">{t(`experiments.simpson.examples.${example ?? "own"}.who`)}</p>
          </div>
        </div>
      </div>
    </WidgetCard>
  );
}
