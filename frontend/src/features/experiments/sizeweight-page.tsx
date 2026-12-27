import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SizeweightRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sizeweight";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending } from "./preview-mode";
import { figures, LARGE_CM3, LARGE_G, SMALL_CM3, SMALL_G, type Boxes, type WeightFigures } from "./simulate/sizeweight";
import { SizeweightComputed, SizeweightModel, SizeweightTrick } from "./sizeweight-sections";
import { BalanceChart, BoxesView, heavierKey, LIKE_G } from "./sizeweight-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Two of the experiment's cubes of one density, 0.5 g/cm³. */
const ONE_DENSITY_G = { small_g: 275, large_g: 475 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Small and heavy (`experiments.sizeweight`): two boxes in the hands and on a scale, and how much sand the large one needs to
 * feel as heavy as the small one, from the browser port (`simulate/sizeweight.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SizeweightPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sizeweight as SizeweightRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sizeweight"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sizeweight.at.boxes")}</p>
          <p>{t("experiments.sizeweight.at.you")}</p>
        </>
      }
      whatHappens={<SizeweightModel />}
      computed={<SizeweightComputed />}
      sweetSpot={<SizeweightTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SizeweightPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two boxes of one weight in the hands and on the scale, for the overview; nothing moves. */
export function SizeweightPreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sizeweight as SizeweightRequest | undefined;
  return start ? <BoxesView boxes={start} now={figures(start)} /> : <PreviewPending />;
}

/** Which of the status lines holds: what the scale says beside what the hands do. */
function statusKind(now: WeightFigures): "alike" | "same" | "small" | "against" | "large" {
  const felt = heavierKey(now.felt_g, LIKE_G);
  const weighed = heavierKey(now.true_g, 0.5);
  if (felt === "alike") return "alike";
  if (weighed === "alike") return "same";
  if (weighed === "small") return "small";
  return felt === "small" ? "against" : "large";
}

function Status({ boxes, now }: { boxes: Boxes; now: WeightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(Math.abs(v), 0, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.sizeweight.play.status.${statusKind(now)}`, {
          each: n(boxes.small_g),
          scale: n(now.true_g),
          felt: n(now.felt_g),
        })}
      </p>
      {!now.tested && <p className="text-sm text-muted">{t("experiments.sizeweight.play.untested")}</p>}
    </>
  );
}

/** Three pairs to choose from: one weight, one density, and the large box filled until both feel alike. */
function Choices({
  start,
  boxes,
  now,
  onChange,
}: {
  start: Boxes;
  boxes: Boxes;
  now: WeightFigures;
  onChange: (next: Boxes) => void;
}) {
  const { t } = useTranslation();
  const pairs: [string, Boxes][] = [
    ["same", start],
    ["material", { ...start, ...ONE_DENSITY_G }],
    ["alike", { ...boxes, large_g: clamp(Math.round(now.balance_g), LARGE_G) }],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {pairs.map(([key, pair]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(pair)}>
          {t(`experiments.sizeweight.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** A slider's setting: its key, unit, ends, step and marks. */
interface Setting {
  key: keyof Boxes;
  unit: string;
  ends: readonly [number, number];
  step: number;
  marks: number[];
}

const SETTINGS: Setting[] = [
  { key: "large_g", unit: "g", ends: LARGE_G, step: 1, marks: [375] },
  { key: "small_g", unit: "g", ends: SMALL_G, step: 1, marks: [375] },
  { key: "large_cm3", unit: "cm³", ends: LARGE_CM3, step: 10, marks: [950] },
  { key: "small_cm3", unit: "cm³", ends: SMALL_CM3, step: 10, marks: [550] },
];

function Sliders({ boxes, onChange }: { boxes: Boxes; onChange: (next: Partial<Boxes>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, unit, ends, step, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.sizeweight.play.${key}`)}
          unit={unit}
          value={boxes[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={0}
          marks={marks}
          hint={t(`experiments.sizeweight.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function Tiles({ now }: { now: WeightFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sizeweight.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "felt",
          label: p("felt"),
          value: Math.abs(now.felt_g),
          digits: 0,
          unit: "g",
          note: p(`heavier_${heavierKey(now.felt_g, LIKE_G)}`),
        },
        {
          key: "true",
          label: p("true"),
          value: Math.abs(now.true_g),
          digits: 0,
          unit: "g",
          note: p(`heavier_${heavierKey(now.true_g, 0.5)}`),
        },
        { key: "small_density", label: p("small_density"), value: now.small_density, digits: 2, unit: "g/cm³" },
        { key: "large_density", label: p("large_density"), value: now.large_density, digits: 2, unit: "g/cm³" },
        { key: "balance", label: p("balance"), value: now.balance_g, digits: 0, unit: "g", note: p("balance_note") },
      ]}
    />
  );
}

function SizeweightPlay({ start }: { start: Boxes }) {
  const { t } = useTranslation();
  const [boxes, setBoxes] = useState<Boxes>(start);
  const now = figures(boxes);

  // A check case's "Set it up": its two boxes.
  useCheckSetting("sizeweight", (setting) => {
    const n = (key: keyof Boxes, ends: readonly [number, number]) =>
      clamp(settingNumber(setting, key, boxes[key]), ends);
    setBoxes({
      small_cm3: n("small_cm3", SMALL_CM3),
      large_cm3: n("large_cm3", LARGE_CM3),
      small_g: n("small_g", SMALL_G),
      large_g: n("large_g", LARGE_G),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.sizeweight.${key}`);
  return (
    <WidgetCard title={p("play.title")} hint={p("play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} boxes={boxes} now={now} onChange={setBoxes} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BoxesView boxes={boxes} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BalanceChart boxes={boxes} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status boxes={boxes} now={now} />
          <Sliders boxes={boxes} onChange={(next) => setBoxes({ ...boxes, ...next })} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
