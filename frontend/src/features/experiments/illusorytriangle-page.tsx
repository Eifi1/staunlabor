import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IllusorytriangleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/illusorytriangle";
import { ExhibitFrame } from "./exhibit-frame";
import { IllusorytriangleComputed, IllusorytriangleModel, IllusorytriangleTrick } from "./illusorytriangle-sections";
import { SideView, TriangleView } from "./illusorytriangle-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DISTANCE_CM,
  NOTCH_DEG,
  SHARE,
  SIDE_CM,
  TOLERANCE_ARCMIN,
  TURN_DEG,
  figures,
  type Discs,
  type DiscsFigures,
} from "./simulate/illusorytriangle";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders: which setting, its bounds and unit, how many of the unit one of it is, its step, digits and marks. */
const SLIDERS = [
  { of: "turn_deg", bounds: TURN_DEG, unit: "°", per: 1, step: 0.5, digits: 1, marks: [0, 180] },
  { of: "notch_deg", bounds: NOTCH_DEG, unit: "°", per: 1, step: 1, digits: 0, marks: [60, 150] },
  { of: "share", bounds: SHARE, unit: "%", per: 100, step: 1, digits: 0, marks: [60] },
  { of: "side_cm", bounds: SIDE_CM, unit: "cm", per: 1, step: 0.1, digits: 1, marks: [8] },
  { of: "distance_cm", bounds: DISTANCE_CM, unit: "cm", per: 1, step: 1, digits: 0, marks: [60] },
] as const;

/** The buttons: the wedges facing one another, turned a little too far, turned away, and opened wide. */
const STARTS = [
  ["aligned", { notch_deg: 60, turn_deg: 0 }],
  ["twisted", { notch_deg: 60, turn_deg: 25 }],
  ["away", { notch_deg: 60, turn_deg: 180 }],
  ["opened", { notch_deg: 100, turn_deg: 0 }],
] as const;

/** The preview: seconds in line, seconds for one turn out and back, and how far, degrees. */
const PREVIEW = { still: 3, swing: 5, most: 40 } as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

function previewTurn(clock: number): number {
  const into = clock % (PREVIEW.still + PREVIEW.swing);
  if (into < PREVIEW.still) return 0;
  return PREVIEW.most * Math.sin((Math.PI * (into - PREVIEW.still)) / PREVIEW.swing) ** 2;
}

/**
 * The triangle nobody drew (`experiments.illusorytriangle`): three notched discs the reader turns until the triangle
 * between them is gone, from the browser port (`simulate/illusorytriangle.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing moves by itself but the preview.
 */
export function IllusorytrianglePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.illusorytriangle as IllusorytriangleRequest | undefined) ?? null;
  const [chosen, setDiscs] = useState<Discs | null>(null);
  const discs = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="illusorytriangle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.illusorytriangle.at.discs")}</p>
          <p>{t("experiments.illusorytriangle.at.turn")}</p>
        </>
      }
      whatHappens={<IllusorytriangleModel />}
      computed={<IllusorytriangleComputed />}
      sweetSpot={<IllusorytriangleTrick start={start} />}
    >
      {defaults.isPending || !discs ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IllusorytrianglePlay discs={discs} onDiscs={setDiscs} />
      )}
    </ExhibitFrame>
  );
}

/** The discs in line, then all turned out of it and back, for the overview. */
export function IllusorytrianglePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.illusorytriangle as IllusorytriangleRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  return start ? <TriangleView discs={{ ...start, turn_deg: previewTurn(clock) }} /> : <PreviewPending />;
}

/** What the model says of the edges as they stand. */
function statusOf(t: (key: string, o: Record<string, string>) => string, shown: DiscsFigures, locale: string): string {
  const n = (value: number | null, digits: number) => formatNumber(value ?? 0, digits, locale);
  const key = shown.state === "joins" && shown.bend_deg > 0 ? "bent" : shown.state;
  return t(`experiments.illusorytriangle.play.status.${key}`, {
    support: n(100 * (shown.support ?? 0), 0),
    miss: n(shown.miss_arcmin, 1),
    most: n(TOLERANCE_ARCMIN, 0),
    bend: n(shown.bend_deg, 0),
  });
}

/** The discs' sliders, what the model says, and the figures, in the column beside the views. */
function IllusorytriangleControls({
  discs,
  onDiscs,
  shown,
}: {
  discs: Discs;
  onDiscs: (next: Discs) => void;
  shown: DiscsFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.illusorytriangle.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ of, bounds, unit, per, step, digits, marks }) => (
        <SliderField
          key={of}
          label={p(of)}
          unit={unit}
          value={discs[of] * per}
          min={bounds[0] * per}
          max={bounds[1] * per}
          step={step}
          digits={digits}
          marks={marks}
          hint={p(`${of}_hint`)}
          onChange={(value) => onDiscs({ ...discs, [of]: clamp(value / per, bounds) })}
        />
      ))}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "support",
            label: p("support"),
            value: shown.support === null ? null : 100 * shown.support,
            digits: 0,
            unit: "%",
          },
          { key: "gap", label: p("gap"), value: shown.gap_cm, digits: 1, unit: "cm" },
          { key: "miss", label: p("miss"), value: shown.miss_arcmin, digits: 1, unit: "′" },
          { key: "bend", label: p("bend"), value: shown.bend_deg, digits: 0, unit: "°" },
          { key: "free", label: p("free"), value: shown.free_deg, digits: 1, unit: "°" },
          { key: "limit", label: p("limit"), value: shown.limit_deg, digits: 1, unit: "°" },
          { key: "picture", label: p("picture"), value: shown.picture_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

function IllusorytrianglePlay({ discs, onDiscs }: { discs: Discs; onDiscs: (next: Discs) => void }) {
  const { t } = useTranslation();
  const [lines, setLines] = useState(false);
  const shown = figures(discs);
  const p = (key: string) => t(`experiments.illusorytriangle.play.${key}`);

  // A check case's "Set it up": its discs and the eye's distance.
  useCheckSetting("illusorytriangle", (setting) => {
    onDiscs({
      side_cm: settingNumber(setting, "side_cm", discs.side_cm),
      share: settingNumber(setting, "share", discs.share),
      notch_deg: settingNumber(setting, "notch_deg", discs.notch_deg),
      turn_deg: settingNumber(setting, "turn_deg", discs.turn_deg),
      distance_cm: settingNumber(setting, "distance_cm", discs.distance_cm),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {STARTS.map(([key, change]) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => onDiscs({ ...discs, ...change })}>
                {p(key)}
              </Button>
            ))}
          </div>
          <Switch
            label={p("lines")}
            description={p("lines_hint")}
            checked={lines}
            onCheckedChange={(on: boolean) => setLines(on)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TriangleView discs={discs} lines={lines} />
            <figcaption className="text-center text-caption text-muted">
              {p(lines ? "caption_lines" : "caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <SideView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.illusorytriangle.strip.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IllusorytriangleControls discs={discs} onDiscs={onDiscs} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
