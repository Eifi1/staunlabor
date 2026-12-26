import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TentpegRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tentpeg";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { LEAN_DEG, LINE_DEG, WIND_N, figures, type Peg, type Pitch, type TentpegFigures } from "./simulate/tentpeg";
import { SIDE } from "./stage";
import { TentpegComputed, TentpegModel, TentpegTrick } from "./tentpeg-sections";
import { LineChart, PitchView, forceText, givesWay } from "./tentpeg-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: so many seconds a round, the wind, and the line's slope from steep, where the peg gives way, to flat and back. */
const PREVIEW = { round_s: 10, wind_n: 60, steep_deg: 65, flat_deg: 25 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isPeg = (value: unknown): value is Peg =>
  value === "loam_long" || value === "loam_short" || value === "sand_long" || value === "sand_short";

/**
 * The peg and the shallow line (`experiments.tentpeg`): one line of a tent against the wind, its slope and the peg's lean, from
 * the browser port (`simulate/tentpeg.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function TentpegPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tentpeg as TentpegRequest | undefined;
  const [chosen, setChosen] = useState<Pitch | null>(null);
  const pitch = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="tentpeg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tentpeg.at.line")}</p>
          <p>{t("experiments.tentpeg.at.play")}</p>
        </>
      }
      whatHappens={<TentpegModel pitch={pitch} />}
      computed={<TentpegComputed />}
      sweetSpot={<TentpegTrick peg={pitch?.peg ?? null} />}
    >
      {defaults.isPending || !pitch ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TentpegPlay pitch={pitch} onPitch={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The line swung from steep to flat and back in a steady wind, over and over, for the overview. */
export function TentpegPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tentpeg as TentpegRequest | undefined;
  return start ? <TentpegLoop start={start} paused={paused} /> : <PreviewPending />;
}

function TentpegLoop({ start, paused = false }: { start: Pitch } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const flat = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round_s)) / 2;
  const line_deg = PREVIEW.steep_deg + (PREVIEW.flat_deg - PREVIEW.steep_deg) * flat;
  const pitch = { ...start, wind_n: PREVIEW.wind_n, line_deg };
  return <PitchView pitch={pitch} shown={figures(pitch)} />;
}

/** No wind, the peg holds, stands at its limit (both forces read the same), or gives way. */
function useStatus(pitch: Pitch, shown: TentpegFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const pull = forceText(shown.pull_n, locale);
  const hold = forceText(shown.hold_n, locale);
  const key = pitch.wind_n === 0 ? "calm" : givesWay(shown, locale) ? "gives" : pull === hold ? "limit" : "holds";
  return t(`experiments.tentpeg.play.status.${key}`, { pull, hold });
}

function TentpegSliders({ pitch, onChange }: { pitch: Pitch; onChange: (next: Partial<Pitch>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tentpeg.play.${key}`);
  return (
    <>
      <SliderField
        label={p("slope")}
        unit="°"
        value={pitch.line_deg}
        min={LINE_DEG[0]}
        max={LINE_DEG[1]}
        step={1}
        digits={0}
        hint={p("slope_hint")}
        onChange={(v) => onChange({ line_deg: clamp(v, LINE_DEG) })}
      />
      <SliderField
        label={p("lean")}
        unit="°"
        value={pitch.lean_deg}
        min={LEAN_DEG[0]}
        max={LEAN_DEG[1]}
        step={1}
        digits={0}
        hint={p("lean_hint")}
        onChange={(v) => onChange({ lean_deg: clamp(v, LEAN_DEG) })}
      />
      <SliderField
        label={p("wind")}
        unit="N"
        value={pitch.wind_n}
        min={WIND_N[0]}
        max={WIND_N[1]}
        step={1}
        digits={0}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_n: clamp(v, WIND_N) })}
      />
    </>
  );
}

/** How long the peg is and what it stands in: the four that were measured. */
function PegChoice({ peg, onPeg }: { peg: Peg; onPeg: (next: Peg) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tentpeg.play.${key}`);
  const [ground, size] = peg.split("_");
  const pick = (next: string) => {
    if (isPeg(next)) onPeg(next);
  };
  return (
    <div className="flex flex-wrap gap-3">
      <ToggleGroup
        label={p("ground")}
        labelPlacement="above"
        size="sm"
        value={ground}
        onChange={(v: string) => pick(`${v}_${size}`)}
        options={[
          { value: "loam", label: p("loam") },
          { value: "sand", label: p("sand") },
        ]}
      />
      <ToggleGroup
        label={p("size")}
        labelPlacement="above"
        size="sm"
        value={size}
        onChange={(v: string) => pick(`${ground}_${v}`)}
        options={[
          { value: "long", label: p("long") },
          { value: "short", label: p("short") },
        ]}
      />
    </div>
  );
}

function TentpegTiles({ shown }: { shown: TentpegFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tentpeg.play.${key}`);
  const newtons = (value: number) => ({ value, digits: value < 9.95 ? 1 : 0, unit: "N" });
  return (
    <Figures
      tiles={[
        { key: "pull", label: p("pull"), ...newtons(shown.pull_n) },
        { key: "hold", label: p("hold"), ...newtons(shown.hold_n) },
        { key: "most", label: p("most"), ...newtons(shown.most_wind_n) },
        { key: "lift", label: p("lift"), ...newtons(shown.lift_n) },
        { key: "reach", label: p("reach"), value: shown.reach_m, digits: 1, unit: "m" },
        { key: "best", label: p("best"), value: shown.best_lean_deg, digits: 0, unit: "°" },
      ]}
    />
  );
}

function TentpegPlay({ pitch, onPitch }: { pitch: Pitch; onPitch: (next: Pitch) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tentpeg.play.${key}`);
  const shown = figures(pitch);
  const status = useStatus(pitch, shown);
  const change = (next: Partial<Pitch>) => onPitch({ ...pitch, ...next });

  // A check case's "Set it up": the wind, the line and the peg.
  useCheckSetting("tentpeg", (setting) => {
    onPitch({
      wind_n: settingNumber(setting, "wind_n", pitch.wind_n),
      line_deg: settingNumber(setting, "line_deg", pitch.line_deg),
      lean_deg: settingNumber(setting, "lean_deg", pitch.lean_deg),
      peg: isPeg(setting.peg) ? setting.peg : pitch.peg,
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {/* A newton or two past the limit, so that both forces also read differently. */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ wind_n: clamp(Math.floor(shown.most_wind_n) + 2, WIND_N) })}
          >
            {p("until")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={pitch.lean_deg === pitch.line_deg}
            onClick={() => change({ lean_deg: pitch.line_deg })}
          >
            {p("square")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PitchView pitch={pitch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <LineChart pitch={pitch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tentpeg.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <TentpegSliders pitch={pitch} onChange={change} />
          <PegChoice peg={pitch.peg} onPeg={(peg) => change({ peg })} />
          <TentpegTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
