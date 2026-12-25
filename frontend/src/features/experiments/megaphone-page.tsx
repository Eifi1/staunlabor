import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MegaphoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/megaphone";
import { ExhibitFrame } from "./exhibit-frame";
import { MegaphoneComputed, MegaphoneModel, MegaphoneTrick } from "./megaphone-sections";
import { GainChart, LobeView } from "./megaphone-views";
import { PreviewPending } from "./preview-mode";
import {
  ANGLE_DEG,
  figures,
  LENGTH_CM,
  OPENING_CM,
  PITCH_HZ,
  type Funnel,
  type FunnelFigures,
  type FunnelShape,
} from "./simulate/megaphone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What the buttons set: a low, a middle and a high tone, straight ahead, and a high one from the side. */
const TONES: [string, { pitch_hz: number; angle_deg: number }][] = [
  ["low", { pitch_hz: 200, angle_deg: 0 }],
  ["middle", { pitch_hz: 1000, angle_deg: 0 }],
  ["high", { pitch_hz: 4000, angle_deg: 0 }],
  ["aside", { pitch_hz: 4000, angle_deg: 60 }],
];
const SHAPES: FunnelShape[] = ["cone", "flared"];

/**
 * Louder without a battery (`experiments.megaphone`): a funnel in front of a mouth lets more of a tone out and aims it, from the
 * browser port (`simulate/megaphone.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MegaphonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.megaphone as MegaphoneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="megaphone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.megaphone.at.funnel")}</p>
          <p>{t("experiments.megaphone.at.you")}</p>
        </>
      }
      whatHappens={<MegaphoneModel />}
      computed={<MegaphoneComputed />}
      sweetSpot={<MegaphoneTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MegaphonePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The funnel and how far it carries, for the overview; nothing moves. */
export function MegaphonePreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.megaphone as MegaphoneRequest | undefined;
  return start ? <LobeView funnel={start} now={figures(start)} /> : <PreviewPending />;
}

/** Whether the funnel helps at the listener's place, by more than a twentieth. */
function helps(now: FunnelFigures): "farther" | "same" | "nearer" {
  const times = now.far / now.far_bare;
  if (times > 1.05) return "farther";
  return times < 0.95 ? "nearer" : "same";
}

/** What helps more straight ahead; below 2 dB in all, nothing much does: the wave is too long for the funnel, or, where it
 *  is not, the opening is hardly wider than the mouth. */
function why({ gain, ratio, rim_hz: rim }: FunnelFigures, pitch_hz: number): "little" | "narrow" | "load" | "aim" {
  if (gain.axis_db < 2) return ratio < 1.6 && pitch_hz > rim / 2 ? "narrow" : "little";
  return gain.load_db > gain.aim_db ? "load" : "aim";
}

function Status({ funnel, now }: { funnel: Funnel; now: FunnelFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const times = now.far / now.far_bare;
  const values: Record<string, string> = {
    hz: n(funnel.pitch_hz, 0),
    angle: n(funnel.angle_deg, 0),
    times: n(times, times < 1 ? 2 : 1),
    wave: n(now.wave_m, 2),
  };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.megaphone.play.status.${helps(now)}`, values)}
      </p>
      <p className="text-sm text-muted">{t(`experiments.megaphone.play.why.${why(now, funnel.pitch_hz)}`, values)}</p>
    </>
  );
}

function Choices({ funnel, onChange }: { funnel: Funnel; onChange: (next: Partial<Funnel>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.megaphone.play.${key}`);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {TONES.map(([key, tone]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onChange(tone)}>
            {p(`tone.${key}`)}
          </Button>
        ))}
      </div>
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={funnel.shape}
        onChange={(v: string) => onChange({ shape: v as FunnelShape })}
        options={SHAPES.map((shape) => ({ value: shape, label: p(`shape_${shape}`) }))}
      />
    </>
  );
}

/** A slider's setting: its key, unit, ends and marks. */
interface Setting {
  key: Exclude<keyof Funnel, "shape">;
  unit: string;
  ends: readonly [number, number];
  marks: number[];
  log?: boolean;
}

const SETTINGS: Setting[] = [
  { key: "pitch_hz", unit: "Hz", ends: PITCH_HZ, marks: [200, 1000], log: true },
  { key: "opening_cm", unit: "cm", ends: OPENING_CM, marks: [24] },
  { key: "length_cm", unit: "cm", ends: LENGTH_CM, marks: [40] },
  { key: "angle_deg", unit: "°", ends: ANGLE_DEG, marks: [] },
];

function Sliders({ funnel, onChange }: { funnel: Funnel; onChange: (next: Partial<Funnel>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, unit, ends, marks, log }) => (
        <SliderField
          key={key}
          label={t(`experiments.megaphone.play.${key}`)}
          unit={unit}
          value={funnel[key]}
          min={ends[0]}
          max={ends[1]}
          step={1}
          digits={0}
          log={log}
          marks={marks}
          hint={t(`experiments.megaphone.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function Tiles({ now }: { now: FunnelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.megaphone.play.${key}`);
  const { gain, cutoff_hz: cutoff, edge_deg: edge } = now;
  return (
    <Figures
      tiles={[
        { key: "out_bare", label: p("out_bare"), value: 100 * gain.out_bare, digits: 1, unit: "%" },
        { key: "out", label: p("out"), value: 100 * gain.out, digits: 1, unit: "%" },
        { key: "load", label: p("load"), value: gain.load_db, digits: 1, unit: "dB" },
        { key: "aim", label: p("aim"), value: gain.aim_db, digits: 1, unit: "dB" },
        { key: "axis", label: p("axis"), value: gain.axis_db, digits: 1, unit: "dB", note: p("axis_note") },
        { key: "rim", label: p("rim"), value: now.rim_hz, digits: 0, unit: "Hz", note: p("rim_note") },
        ...(cutoff === null ? [] : [{ key: "cutoff", label: p("cutoff"), value: cutoff, digits: 0, unit: "Hz" }]),
        ...(edge === null ? [] : [{ key: "edge", label: p("edge"), value: edge, digits: 0, unit: "°" }]),
      ]}
    />
  );
}

function MegaphonePlay({ start }: { start: Funnel }) {
  const { t } = useTranslation();
  const [funnel, setFunnel] = useState<Funnel>(start);
  const now = figures(funnel);
  const change = (next: Partial<Funnel>) => setFunnel({ ...funnel, ...next });

  // A check case's "Set it up": its funnel.
  useCheckSetting("megaphone", (setting) => {
    const n = (key: Setting["key"], ends: readonly [number, number]) =>
      clamp(settingNumber(setting, key, funnel[key]), ends);
    setFunnel({
      shape: setting.shape === "flared" ? "flared" : "cone",
      opening_cm: n("opening_cm", OPENING_CM),
      length_cm: n("length_cm", LENGTH_CM),
      pitch_hz: n("pitch_hz", PITCH_HZ),
      angle_deg: n("angle_deg", ANGLE_DEG),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.megaphone.${key}`);
  return (
    <WidgetCard title={p("play.title")} hint={p("play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices funnel={funnel} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LobeView funnel={funnel} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GainChart funnel={funnel} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status funnel={funnel} now={now} />
          <Sliders funnel={funnel} onChange={change} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
