import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SolarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/solar";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FARTHEST_M, NEAREST_M, figures, lightA, type SolarFigures, type Source } from "./simulate/solar";
import { SolarComputed, SolarModel, SolarTrick } from "./solar-sections";
import { CurveChart, SceneView } from "./solar-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the light, the lamp's distance, each cell's cover, the share a cover takes, the diodes. */
interface Setup {
  source: Source;
  distance_m: number;
  covers: number[];
  share: number;
  bypass: boolean;
}

/** The mobile's arm turns this many times slower than the motor, so the eye can follow it (the drawing's, not the model's). */
const ARM_GEAR = 20;
/** The preview: one cell's card slides over it and back in this many seconds, in steps of the trick's 2 %. */
const PREVIEW_PERIOD_S = 8;
const PREVIEW_STEPS = 50;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The setup with the `k`-th cell's card laid on (by the share set) or taken off. */
const toggled = (setup: Setup, k: number): Setup => ({
  ...setup,
  covers: setup.covers.map((c, j) => (j === k ? (c > 0 ? 0 : setup.share) : c)),
});

function startOf(start: SolarRequest): Setup {
  return {
    source: start.source,
    distance_m: start.distance_m,
    covers: [...start.covers],
    share: 1,
    bypass: start.bypass,
  };
}

/** The setup a check case asks for: its light, the lamp's distance, the cells covered ("2+4") and by how much, the diodes. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const source = setting.source === "sun" || setting.source === "lamp" ? setting.source : current.source;
  const share = settingNumber(setting, "cover", current.share);
  const named = typeof setting.covered === "string" ? setting.covered.split("+").map(Number) : null;
  const covers = named ? current.covers.map((_, k) => (named.includes(k + 1) ? share : 0)) : current.covers;
  const bypass = setting.bypass === "on" ? true : setting.bypass === "off" ? false : current.bypass;
  return { source, distance_m: settingNumber(setting, "distance_m", current.distance_m), covers, share, bypass };
}

/** The preview's setup at its `step`: the third cell's card over it by a share rising to whole and back. */
function previewOf(setup: Setup, step: number): Setup {
  const half = PREVIEW_STEPS / 2;
  const cover = (step <= half ? step : PREVIEW_STEPS - step) / half;
  return { ...setup, covers: setup.covers.map((c, k) => (k === 2 ? cover : c)) };
}

/**
 * Solar cells in a row (`experiments.solar`): a lamp on four cells in series
 * turns a little motor, from the browser port (`simulate/solar.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SolarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.solar as SolarRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="solar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.solar.at.row")}</p>
          <p>{t("experiments.solar.at.shade")}</p>
          <p>{t("experiments.solar.at.question")}</p>
        </>
      }
      whatHappens={<SolarModel />}
      computed={<SolarComputed />}
      sweetSpot={<SolarTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SolarPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The row under the lamp with the third cell's card sliding over it and back, for the overview. */
export function SolarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.solar as SolarRequest | undefined;
  return start ? <SolarPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the motor turning or standing, then the cell with the least light. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: SolarFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.solar.play.status.${key}`, values);
  const p = shown.point;
  const ma = n(p.current_a * 1000, 0);
  const parts = [
    p.turns
      ? s("turns", { rpm: n(p.speed_rpm, 0), ma, volts: n(p.volts, 2) })
      : s("stands", { ma, need: n(shown.need_a * 1000, 0) }),
  ];
  const w = shown.weakest;
  if (w !== null) {
    const cell = p.cells[w];
    const values = { n: String(w + 1), light: n(cell.light_a * 1000, 0) };
    if (cell.bypass_a > 0) parts.push(s("diode", { ...values, ma: n(cell.bypass_a * 1000, 0) }));
    else if (cell.volts < 0)
      parts.push(s("reverse", { ...values, volts: n(cell.volts, 2), mw: n(cell.heat_w * 1000, 0) }));
    else parts.push(s("enough", values));
  }
  return parts.join(" ");
}

/** The light, above the views: the lamp or the sun. */
function SolarChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.solar.play.${key}`);
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{p("light")}</p>
      <div className="flex flex-wrap gap-2">
        {(["lamp", "sun"] as const).map((source) => (
          <Button
            key={source}
            size="sm"
            variant={setup.source === source ? "default" : "secondary"}
            onClick={() => onSetup({ ...setup, source })}
          >
            {p(source)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The lamp's distance, the cells' cards and how much they cover, the diodes, the status and the figures. */
function SolarControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SolarFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.solar.play.${key}`, values);
  const pt = shown.point;
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="cm"
        value={setup.distance_m * 100}
        min={NEAREST_M * 100}
        max={FARTHEST_M * 100}
        step={1}
        digits={0}
        disabled={setup.source === "sun"}
        marks={[Math.round(shown.start_distance_m * 1000) / 10]}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ ...setup, distance_m: clamp(v, NEAREST_M * 100, FARTHEST_M * 100) / 100 })}
      />
      <div className="space-y-1">
        <p className="text-sm font-medium">{p("cells")}</p>
        <div className="flex flex-wrap gap-2">
          {setup.covers.map((c, k) => (
            <Button
              key={k}
              size="sm"
              variant={c > 0 ? "default" : "secondary"}
              onClick={() => onSetup(toggled(setup, k))}
            >
              {p("cell", { n: String(k + 1) })}
            </Button>
          ))}
        </div>
        <p className="text-caption text-muted">{p("cells_hint")}</p>
      </div>
      <SliderField
        label={p("cover")}
        unit="%"
        value={setup.share * 100}
        min={0}
        max={100}
        step={5}
        digits={0}
        hint={p("cover_hint")}
        onChange={(v) => {
          const share = clamp(v, 0, 100) / 100;
          onSetup({ ...setup, share, covers: setup.covers.map((c) => (c > 0 ? share : 0)) });
        }}
      />
      <Switch
        label={p("bypass")}
        description={p("bypass_hint")}
        checked={setup.bypass}
        onCheckedChange={(on: boolean) => onSetup({ ...setup, bypass: on })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "light", label: p("irradiance"), value: shown.irradiance_w_m2, digits: 0, unit: "W/m²" },
          { key: "current", label: p("current"), value: pt.current_a * 1000, digits: 0, unit: "mA" },
          { key: "volts", label: p("volts"), value: pt.volts, digits: 2, unit: "V" },
          { key: "speed", label: p("speed"), value: pt.speed_rpm, digits: 0, unit: p("rpm_unit") },
          { key: "power", label: p("power"), value: pt.power_w * 1000, digits: 0, unit: "mW" },
          { key: "best", label: p("best"), value: shown.best.power_w * 1000, digits: 0, unit: "mW" },
          { key: "efficiency", label: p("efficiency"), value: shown.efficiency * 100, digits: 1, unit: "%" },
          { key: "fill", label: p("fill"), value: shown.fill_factor, digits: 3, unit: "" },
          { key: "heat", label: p("heat"), value: shown.heat_w * 1000, digits: 0, unit: "mW" },
          { key: "start", label: p("start"), value: shown.start_distance_m * 100, digits: 1, unit: "cm" },
        ]}
      />
    </>
  );
}

function SolarPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [angle, setAngle] = useState(0);
  const [clock, setClock] = useState(0);
  const step = preview ? Math.floor((clock / PREVIEW_PERIOD_S) * PREVIEW_STEPS) % (PREVIEW_STEPS + 1) : 0;
  const now = useMemo(() => (preview ? previewOf(setup, step) : setup), [preview, setup, step]);
  const shown = useMemo(() => figures(now.source, now.distance_m, now.covers, now.bypass), [now]);

  useFrameLoop(running, (dt) => {
    const turn = ((shown.point.speed_rpm / ARM_GEAR / 60) * 2 * Math.PI * dt) % (2 * Math.PI);
    setAngle((a) => (a + turn) % (2 * Math.PI));
    if (preview) setClock((c) => (c + dt) % PREVIEW_PERIOD_S);
  });

  // A check case's "Set it up": its light, its cards and its diodes.
  useCheckSetting("solar", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = (
    <SceneView
      source={now.source}
      distance={now.distance_m}
      covers={now.covers}
      bypass={now.bypass}
      irradiance={shown.irradiance_w_m2}
      at={shown.point}
      angle={angle}
      onToggle={preview || !onSetup ? undefined : (k) => onSetup(toggled(setup, k))}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.solar.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.covers.every((c) => c === 0)}
            onClick={() => onSetup({ ...setup, covers: setup.covers.map(() => 0) })}
          >
            {p("uncover")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SolarChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveChart
              lights={shown.lights_a}
              lit={lightA(shown.irradiance_w_m2, 0)}
              bypass={setup.bypass}
              at={shown.point}
              best={shown.best}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.solar.curve.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SolarControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
