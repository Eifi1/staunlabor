import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ClotheslineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/clothesline";
import { ClotheslineComputed, ClotheslineModel, ClotheslineTrick } from "./clothesline-sections";
import { CloseView, LineView, forceText, lengthParts, lengthText, type Kind } from "./clothesline-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SLACKLINE, figures, type ClotheslineFigures, type Line } from "./simulate/clothesline";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];

/** The sliders' ends for each kind of line: posts, m; load, kg; the pull before, N; the pull for one per cent, N. */
const ENDS: Readonly<Record<Kind, { span: Ends; load: Ends; tight: Ends; stiff: Ends }>> = {
  line: { span: [3, 12], load: [0, 10], tight: [0, 2000], stiff: [50, 2000] },
  slack: { span: [8, 30], load: [0, 100], tight: [0, 10_000], stiff: [200, 5000] },
};

/** The preview: a heavy wet load, the line pulled tight and let slack again, so many seconds a round, N at most. */
const PREVIEW = { round_s: 8, load_kg: 6, most_n: 1200 } as const;

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));

/** What the reader sets: a clothes line or a slackline, and that line. */
interface Setup {
  kind: Kind;
  line: Line;
}

/**
 * The line that never gets straight (`experiments.clothesline`): a line between two posts with a weight in its middle, from
 * the browser port (`simulate/clothesline.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function ClotheslinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.clothesline as ClotheslineRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { kind: "line" as const, line: start } : null);
  return (
    <ExhibitFrame
      exhibit="clothesline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.clothesline.at.line")}</p>
          <p>{t("experiments.clothesline.at.pull")}</p>
        </>
      }
      whatHappens={<ClotheslineModel />}
      computed={<ClotheslineComputed line={setup?.line ?? null} />}
      sweetSpot={<ClotheslineTrick />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ClotheslinePlay setup={setup} start={start} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The line pulled tight and let slack again, over and over, for the overview. */
export function ClotheslinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.clothesline as ClotheslineRequest | undefined;
  return start ? <ClotheslineLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ClotheslineLoop({ start, paused = false }: { start: Line } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const tight_n = (PREVIEW.most_n * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round_s))) / 2;
  const line = { ...start, load_kg: PREVIEW.load_kg, tight_n };
  return <LineView line={line} shown={figures(line)} kind="line" />;
}

/** How deep the line hangs and how hard it pulls, with something on it or bare. */
function useStatus({ line }: Setup, shown: ClotheslineFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values = {
    sag: lengthText(shown.sag_m, locale),
    pull: forceText(shown.pull_n, locale),
    times: formatNumber(shown.times, shown.times < 100 ? 1 : 0, locale),
  };
  return t(`experiments.clothesline.play.status.${line.load_kg > 0 ? "loaded" : "bare"}`, values);
}

function ClotheslineSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Line>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.clothesline.play.${key}`);
  const { kind, line } = setup;
  const ends = ENDS[kind];
  return (
    <>
      <SliderField
        label={p("tight")}
        unit="N"
        value={line.tight_n}
        min={ends.tight[0]}
        max={ends.tight[1]}
        step={kind === "line" ? 10 : 100}
        digits={0}
        hint={p("tight_hint")}
        onChange={(v) => onChange({ tight_n: clamp(v, ends.tight) })}
      />
      <SliderField
        label={p(kind === "line" ? "load" : "person")}
        unit="kg"
        value={line.load_kg}
        min={ends.load[0]}
        max={ends.load[1]}
        step={kind === "line" ? 0.1 : 1}
        digits={kind === "line" ? 1 : 0}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_kg: clamp(v, ends.load) })}
      />
      <SliderField
        label={p("span")}
        unit="m"
        value={line.span_m}
        min={ends.span[0]}
        max={ends.span[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ span_m: clamp(v, ends.span) })}
      />
      <SliderField
        label={p("stiff")}
        unit="N"
        value={line.stiff_n / 100}
        min={ends.stiff[0]}
        max={ends.stiff[1]}
        step={10}
        digits={0}
        log
        hint={p("stiff_hint")}
        onChange={(v) => onChange({ stiff_n: 100 * clamp(v, ends.stiff) })}
      />
    </>
  );
}

function ClotheslineTiles({ shown }: { shown: ClotheslineFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.clothesline.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "sag", label: p("sag"), ...lengthParts(shown.sag_m) },
        { key: "pull", label: p("pull"), value: shown.pull_n, digits: 0, unit: "N" },
        { key: "weight", label: p("weight"), value: shown.weight_n, digits: shown.weight_n < 100 ? 1 : 0, unit: "N" },
        { key: "times", label: p("times"), value: shown.times, digits: shown.times < 100 ? 1 : 0 },
        { key: "angle", label: p("angle"), value: shown.angle_deg, digits: shown.angle_deg < 1 ? 2 : 1, unit: "°" },
        { key: "longer", label: p("longer"), ...lengthParts(shown.longer_m) },
        { key: "halve", label: p("halve_needs"), value: shown.halve_n, digits: 0, unit: "N" },
      ]}
    />
  );
}

function ClotheslinePlay({
  setup,
  start,
  onSetup,
}: {
  setup: Setup;
  /** The page's start, what the clothes line begins with again. */
  start: Line;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.clothesline.play.${key}`);
  const { kind, line } = setup;
  const shown = figures(line);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Line>) => onSetup({ kind, line: { ...line, ...next } });

  // A check case's "Set it up": which kind of line, and all of it.
  useCheckSetting("clothesline", (setting) => {
    onSetup({
      kind: setting.kind === "slack" ? "slack" : "line",
      line: {
        span_m: settingNumber(setting, "span_m", line.span_m),
        load_kg: settingNumber(setting, "load_kg", line.load_kg),
        tight_n: settingNumber(setting, "tight_n", line.tight_n),
        stiff_n: settingNumber(setting, "stiff_n", line.stiff_n),
        own_kg_m: settingNumber(setting, "own_kg_m", line.own_kg_m),
      },
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.halve_n > ENDS[kind].tight[1]}
            onClick={() => change({ tight_n: shown.halve_n })}
          >
            {p("halve")}
          </Button>
          <Button variant="secondary" size="sm" disabled={line.load_kg === 0} onClick={() => change({ load_kg: 0 })}>
            {p("unload")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LineView line={line} shown={shown} kind={kind} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CloseView line={line} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("close_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={kind}
            onChange={(v: Kind) => onSetup({ kind: v, line: v === "slack" ? SLACKLINE : start })}
            options={[
              { value: "line", label: p("kind_line") },
              { value: "slack", label: p("kind_slack") },
            ]}
          />
          <ClotheslineSliders setup={setup} onChange={change} />
          <ClotheslineTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
