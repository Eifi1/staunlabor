import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WheelbarrowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wheelbarrow";
import { ExhibitFrame } from "./exhibit-frame";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type Barrow, type BarrowFigures, type Way } from "./simulate/wheelbarrow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WheelbarrowComputed, WheelbarrowModel, WheelbarrowTrick } from "./wheelbarrow-sections";
import { BarrowView } from "./wheelbarrow-views";

const WAYS: readonly Way[] = ["level", "push", "pull"];
/** The sliders' ends, lengths in centimetres but the hands'. The kerb's highest is half the smallest wheel's radius. */
const LOAD_CM = { lowest: 0, highest: 90 } as const;
const TOTAL_KG = { lowest: 10, highest: 150 } as const;
const HANDS_M = { lowest: 1, highest: 1.5 } as const;
const KERB_CM = { lowest: 1, highest: 8 } as const;
const WHEEL_CM = { lowest: 16, highest: 25 } as const;
const HANDLE_CM = { lowest: 20, highest: 65 } as const;
/** The preview: the load goes from 80 cm to 10 cm and back in this many seconds. */
const PREVIEW = { middle: 0.45, swing: 0.35, period: 6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The barrow a check case asks for, over the reader's. */
function barrowFrom(current: Barrow, setting: CheckSetting): Barrow {
  const n = (key: Exclude<keyof Barrow, "way">) => settingNumber(setting, key, current[key]);
  return {
    total_kg: n("total_kg"),
    load_m: n("load_m"),
    hands_m: n("hands_m"),
    wheel_m: n("wheel_m"),
    handle_m: n("handle_m"),
    kerb_m: n("kerb_m"),
    way: WAYS.find((way) => way === setting.way) ?? current.way,
  };
}

/**
 * The wheelbarrow (`experiments.wheelbarrow`): the reader moves the load, on level ground or at a kerb, pushing or pulling, from the
 * browser port (`simulate/wheelbarrow.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WheelbarrowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.wheelbarrow as WheelbarrowRequest | undefined) ?? null;
  const [chosen, setBarrow] = useState<Barrow | null>(null);
  const barrow = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="wheelbarrow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wheelbarrow.at.barrow")}</p>
          <p>{t("experiments.wheelbarrow.at.kerb")}</p>
        </>
      }
      whatHappens={<WheelbarrowModel />}
      computed={<WheelbarrowComputed />}
      sweetSpot={<WheelbarrowTrick barrow={start} />}
    >
      {defaults.isPending || !barrow ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WheelbarrowPlay barrow={barrow} onBarrow={setBarrow} onRestart={() => setBarrow(null)} />
      )}
    </ExhibitFrame>
  );
}

/** The load going to the wheel and back on level ground, for the overview. */
export function WheelbarrowPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wheelbarrow as WheelbarrowRequest | undefined;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((now) => (now + dt) % PREVIEW.period));
  if (!start) return <PreviewPending />;
  const place = PREVIEW.middle + PREVIEW.swing * Math.cos((2 * Math.PI * time) / PREVIEW.period);
  const barrow: Barrow = { ...start, load_m: place };
  return <BarrowView barrow={barrow} shown={figures(barrow)} />;
}

/** What the hands do, in words, by the figures as they are written. */
function useStatus(barrow: Barrow, shown: BarrowFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  const say = (key: string, o?: Record<string, string>) => t(`experiments.wheelbarrow.play.status.${key}`, o);
  const values = { hand: n(shown.hand_n), share: n((100 * shown.hand_n) / shown.weight_n) };
  if (barrow.way === "level") return shown.hand_n < 0.5 ? say("none") : say("level", values);
  const kerb = formatNumber(100 * barrow.kerb_m, 1, locale);
  const line = say(barrow.way, { ...values, kerb });
  return shown.up_n <= -0.5 ? `${line} ${say("down", { down: n(-shown.up_n) })}` : line;
}

/** The load's place, the barrow and the kerb, what the hands do and the figures, in the column beside the view. */
function WheelbarrowControls({
  barrow,
  onBarrow,
  shown,
}: {
  barrow: Barrow;
  onBarrow: (next: Barrow) => void;
  shown: BarrowFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(barrow, shown);
  const p = (key: string) => t(`experiments.wheelbarrow.play.${key}`);
  const slider = (
    key: Exclude<keyof Barrow, "way">,
    unit: string,
    range: { lowest: number; highest: number },
    per = 1,
  ) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: per * barrow[key],
    onChange: (v: number) => onBarrow({ ...barrow, [key]: clamp(v, range.lowest, range.highest) / per }),
  });
  return (
    <>
      <SliderField {...slider("load_m", "cm", LOAD_CM, 100)} step={0.5} digits={1} marks={[40]} />
      <SliderField {...slider("total_kg", "kg", TOTAL_KG)} step={1} digits={0} marks={[60]} />
      <SliderField
        {...slider("kerb_m", "cm", KERB_CM, 100)}
        step={0.5}
        digits={1}
        marks={[5]}
        disabled={barrow.way === "level"}
      />
      <SliderField {...slider("wheel_m", "cm", WHEEL_CM, 100)} step={0.5} digits={1} marks={[20]} />
      <SliderField {...slider("hands_m", "m", HANDS_M)} step={0.01} digits={2} marks={[1.25]} />
      <SliderField {...slider("handle_m", "cm", HANDLE_CM, 100)} step={1} digits={0} marks={[60]} />
      {/* Room for the second sentence, or the figures below would jump. */}
      <p role="status" className="min-h-[5lh] text-sm font-medium text-primary">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "hand", label: p("hand"), value: shown.hand_n, digits: 0, unit: "N" },
          { key: "up", label: p("up"), value: shown.up_n, digits: 0, unit: "N" },
          { key: "along", label: p("along"), value: shown.along_n, digits: 0, unit: "N" },
          { key: "wheel", label: p("wheel"), value: shown.wheel_n, digits: 0, unit: "N" },
          { key: "best", label: p("best_place"), value: 100 * shown.best_m, digits: 1, unit: "cm" },
          { key: "best_n", label: p("best_force"), value: shown.best_n, digits: 0, unit: "N" },
        ]}
      />
    </>
  );
}

function WheelbarrowPlay({
  barrow,
  onBarrow,
  onRestart,
}: {
  barrow: Barrow;
  onBarrow: (next: Barrow) => void;
  onRestart: () => void;
}) {
  const { t } = useTranslation();
  const shown = figures(barrow);

  // A check case's "Set it up": its whole barrow.
  useCheckSetting("wheelbarrow", (setting) => {
    onBarrow(barrowFrom(barrow, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.wheelbarrow.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onBarrow({ ...barrow, load_m: shown.best_m })}>
            {p("to_best")}
          </Button>
          <RestartButton onClick={onRestart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={barrow.way}
            onChange={(way: Way) => onBarrow({ ...barrow, way })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BarrowView barrow={barrow} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WheelbarrowControls barrow={barrow} onBarrow={onBarrow} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
