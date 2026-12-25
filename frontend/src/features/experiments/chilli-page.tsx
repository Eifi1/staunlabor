import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChilliRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chilli";
import { ChilliComputed, ChilliModel, ChilliTrick } from "./chilli-sections";
import { GatesView, OpenChart } from "./chilli-views";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending } from "./preview-mode";
import {
  CAPSAICIN_NM,
  figures,
  MOUTH_C,
  TEMPERATURE_C,
  VOLTAGE_MV,
  type ChilliFigures,
  type Mouth,
} from "./simulate/chilli";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the buttons set: the soup without chilli as warm as chilli makes the mouth seem, and a mouth full of cold drink. */
const SOUP_C = 43;
const COLD_C = 20;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Hot like heat (`experiments.chilli`): twenty of the mouth's heat channels, opened by warmth or by chilli, and the
 * temperature the chilli stands for, from the browser port (`simulate/chilli.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function ChilliPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chilli as ChilliRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="chilli"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chilli.at.bite")}</p>
          <p>{t("experiments.chilli.at.you")}</p>
        </>
      }
      whatHappens={<ChilliModel />}
      computed={<ChilliComputed />}
      sweetSpot={<ChilliTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChilliPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The channels of a mouth with chilli, for the overview; nothing moves. */
export function ChilliPreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chilli as ChilliRequest | undefined;
  return start ? <GatesView mouth={start} now={figures(start)} /> : <PreviewPending />;
}

/** Which of the status lines holds: no chilli, chilli, or chilli in a mouth so cool that it opens no more than usual. */
function statusKind(mouth: Mouth, now: ChilliFigures): "plain" | "chilli" | "cooled" {
  if (mouth.capsaicin_nm === 0) return "plain";
  return now.open <= now.open_mouth ? "cooled" : "chilli";
}

function Status({ mouth, now }: { mouth: Mouth; now: ChilliFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.chilli.play.status.${statusKind(mouth, now)}`, {
          t: n(mouth.temperature_c),
          open: n(100 * now.open),
          like: n(now.like_c),
          usual: n(100 * now.open_mouth),
        })}
      </p>
      {now.like_c > TEMPERATURE_C[1] && <p className="text-sm text-muted">{t("experiments.chilli.play.beyond")}</p>}
    </>
  );
}

/** Five mouths to choose from: bare, with chilli, with hot soup, with both, and with chilli and a cold drink. */
function Choices({ start, onChange }: { start: Mouth; onChange: (next: Mouth) => void }) {
  const { t } = useTranslation();
  const mouths: [string, Mouth][] = [
    ["plain", { ...start, capsaicin_nm: 0 }],
    ["chilli", start],
    ["soup", { ...start, capsaicin_nm: 0, temperature_c: SOUP_C }],
    ["both", { ...start, temperature_c: SOUP_C }],
    ["cold", { ...start, temperature_c: COLD_C }],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {mouths.map(([key, mouth]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(mouth)}>
          {t(`experiments.chilli.play.choice.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** A slider's setting: its key, unit, ends and marks. */
interface Setting {
  key: keyof Mouth;
  unit: string;
  ends: readonly [number, number];
  marks: number[];
}

const SETTINGS: Setting[] = [
  { key: "temperature_c", unit: "°C", ends: TEMPERATURE_C, marks: [MOUTH_C] },
  { key: "capsaicin_nm", unit: "nmol/L", ends: CAPSAICIN_NM, marks: [10] },
  { key: "voltage_mv", unit: "mV", ends: VOLTAGE_MV, marks: [-60] },
];

function Sliders({ mouth, onChange }: { mouth: Mouth; onChange: (next: Partial<Mouth>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, unit, ends, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.chilli.play.${key}`)}
          unit={unit}
          value={mouth[key]}
          min={ends[0]}
          max={ends[1]}
          step={1}
          digits={0}
          marks={marks}
          hint={t(`experiments.chilli.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function Tiles({ now }: { now: ChilliFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chilli.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "open", label: p("open"), value: 100 * now.open, digits: 0, unit: "%" },
        { key: "open_without", label: p("open_without"), value: 100 * now.open_without, digits: 0, unit: "%" },
        { key: "like", label: p("like"), value: now.like_c, digits: 1, unit: "°C", note: p("like_note") },
        { key: "half", label: p("half"), value: now.half_c, digits: 1, unit: "°C" },
        { key: "cool", label: p("cool"), value: now.cool_c, digits: 1, unit: "°C", note: p("cool_note") },
        { key: "shift", label: p("shift"), value: now.shift_mv, digits: 0, unit: "mV" },
      ]}
    />
  );
}

function ChilliPlay({ start }: { start: Mouth }) {
  const { t } = useTranslation();
  const [mouth, setMouth] = useState<Mouth>(start);
  const now = figures(mouth);

  // A check case's "Set it up": its mouth.
  useCheckSetting("chilli", (setting) => {
    const n = (key: keyof Mouth, ends: readonly [number, number]) =>
      clamp(settingNumber(setting, key, mouth[key]), ends);
    setMouth({
      temperature_c: n("temperature_c", TEMPERATURE_C),
      capsaicin_nm: n("capsaicin_nm", CAPSAICIN_NM),
      voltage_mv: n("voltage_mv", VOLTAGE_MV),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.chilli.${key}`);
  return (
    <WidgetCard title={p("play.title")} hint={p("play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} onChange={setMouth} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GatesView mouth={mouth} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <OpenChart mouth={mouth} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status mouth={mouth} now={now} />
          <Sliders mouth={mouth} onChange={(next) => setMouth({ ...mouth, ...next })} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
