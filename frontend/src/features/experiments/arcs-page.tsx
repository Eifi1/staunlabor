import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ArcsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ArcsComputed, ArcsModel, ArcsTrick } from "./arcs-sections";
import { BreakupChart, SceneView, type Valve } from "./arcs-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/arcs";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LAMINAR_RE, TURBULENT_RE, type ArcsFigures, type Jet } from "./simulate/arcs";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the jet and whether the valve cuts it. */
interface Setup {
  jet: Jet;
  valve: Valve;
}

const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The sliders' ends: the head in m, the angle in °, the nozzle in mm, the valve's open time in s. */
const HEAD_M = { lowest: 0.2, highest: 3 } as const;
const ANGLE_DEG = { lowest: 10, highest: 80 } as const;
const NOZZLE_MM = { lowest: 2, highest: 16 } as const;
const OPEN_S = { lowest: 0.02, highest: 0.5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: ArcsRequest): Setup {
  const { head_m, angle_deg, nozzle_m, open_s, valve } = start;
  return { jet: { head_m, angle_deg, nozzle_m, open_s }, valve };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Jet) => settingNumber(setting, key, current.jet[key]);
  const valve = setting.valve === "steady" || setting.valve === "pieces" ? setting.valve : current.valve;
  return {
    jet: { head_m: n("head_m"), angle_deg: n("angle_deg"), nozzle_m: n("nozzle_m"), open_s: n("open_s") },
    valve,
  };
}

/**
 * The jumping water arcs (`experiments.arcs`): smooth jets leap from nozzle to
 * basin, and a valve cuts them into pieces that fly the whole jet's arc, from
 * the browser port (`simulate/arcs.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ArcsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.arcs as ArcsRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="arcs"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.arcs.at.nozzles")}</p>
          <p>{t("experiments.arcs.at.pieces")}</p>
          <p>{t("experiments.arcs.at.question")}</p>
        </>
      }
      whatHappens={<ArcsModel />}
      computed={<ArcsComputed />}
      sweetSpot={<ArcsTrick jet={start ? startOf(start).jet : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ArcsPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's jet cut into pieces, again and again, for the overview. */
export function ArcsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.arcs as ArcsRequest | undefined;
  return start ? <ArcsPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the jet or its pieces land, and whether it arrives whole. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: ArcsFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.arcs.play.status.${key}`, values);
  const range = n(shown.range_m, 2);
  if (!shown.whole) {
    return s("drops", {
      t: n(shown.breakup_s, 2),
      share: n((100 * shown.breakup_s) / shown.flight_s, 0),
      drop: n(shown.drop_m * 1000, 1),
      range,
    });
  }
  if (setup.valve === "pieces") return s("pieces", { piece: n(shown.piece_m * 100, 0), range });
  return s("steady", { range, flight: n(shown.flight_s, 2), breakup: n(shown.breakup_s, 2) });
}

/** The head, the angle, the nozzle and the valve, what is seen and the figures, in the column beside the views. */
function ArcsControls({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: ArcsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.arcs.play.${key}`, o);
  const { jet } = setup;
  const set = (next: Partial<Jet>) => onSetup({ ...setup, jet: { ...jet, ...next } });
  return (
    <>
      <SliderField
        label={p("head")}
        unit="m"
        value={jet.head_m}
        min={HEAD_M.lowest}
        max={HEAD_M.highest}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("head_hint")}
        onChange={(v) => set({ head_m: clamp(v, HEAD_M.lowest, HEAD_M.highest) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={jet.angle_deg}
        min={ANGLE_DEG.lowest}
        max={ANGLE_DEG.highest}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("angle_hint")}
        onChange={(v) => set({ angle_deg: clamp(v, ANGLE_DEG.lowest, ANGLE_DEG.highest) })}
      />
      <SliderField
        label={p("nozzle")}
        unit="mm"
        value={jet.nozzle_m * 1000}
        min={NOZZLE_MM.lowest}
        max={NOZZLE_MM.highest}
        step={0.1}
        digits={1}
        marks={[8, shown.whole_from_m * 1000]}
        hint={p("nozzle_hint")}
        onChange={(v) => set({ nozzle_m: clamp(v, NOZZLE_MM.lowest, NOZZLE_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("open")}
        unit="s"
        value={jet.open_s}
        min={OPEN_S.lowest}
        max={OPEN_S.highest}
        step={0.01}
        digits={2}
        marks={[0.1]}
        hint={p("open_hint")}
        onChange={(v) => set({ open_s: clamp(v, OPEN_S.lowest, OPEN_S.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "range", label: p("range"), value: shown.range_m, digits: 2, unit: "m" },
          { key: "apex", label: p("apex"), value: shown.apex_m, digits: 2, unit: "m" },
          { key: "flight", label: p("flight"), value: shown.flight_s, digits: 2, unit: "s" },
          { key: "piece", label: p("piece"), value: shown.piece_m * 100, digits: 0, unit: "cm" },
          { key: "piece_apex", label: p("piece_apex"), value: shown.piece_apex_m * 100, digits: 0, unit: "cm" },
          { key: "thicker", label: p("thicker"), value: shown.thicker, digits: 2, unit: "×" },
          {
            key: "re",
            label: p("re"),
            value: shown.reynolds,
            digits: 0,
            note: p("re_note", { limit: formatNumber(TURBULENT_RE, 0, locale) }),
          },
          {
            key: "re_straw",
            label: p("re_straw"),
            value: shown.straw_reynolds,
            digits: 0,
            note: p("re_straw_note", { limit: formatNumber(LAMINAR_RE, 0, locale) }),
          },
          { key: "breakup", label: p("breakup"), value: shown.breakup_s, digits: 2, unit: "s" },
          { key: "drop", label: p("drop"), value: shown.drop_m * 1000, digits: 1, unit: "mm" },
          { key: "whole_from", label: p("whole_from"), value: shown.whole_from_m * 1000, digits: 1, unit: "mm" },
        ]}
      />
    </>
  );
}

/** The valve and the clock's speed, above the views. */
function ArcsChoices({
  setup,
  onSetup,
  speed,
  onSpeed,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.arcs.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("valve")}
        labelPlacement="above"
        size="sm"
        value={setup.valve}
        onChange={(v: Valve) => onSetup({ ...setup, valve: v })}
        options={[
          { value: "steady", label: p("valve_steady") },
          { value: "pieces", label: p("valve_pieces") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function ArcsPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = figures(setup.jet);
  useFrameLoop(running, (dt) => setClock((c) => c + dt * (preview ? 1 : speed)));

  // A slider moves the jet as it flies: every parcel is placed by its age, so the
  // arc follows the hand at once. Restarting the clock on each step kept the
  // water at the nozzle while a slider was dragged.
  const change = (next: Setup) => onSetup?.(next);

  // A check case's "Set it up": its jet and valve, the valve opened afresh and the water let out at once.
  useCheckSetting("arcs", (setting) => {
    if (preview || !onSetup) return false;
    setClock(0);
    change(setupFrom(setup, setting));
    setRunning(true);
    return true;
  });

  const scene = <SceneView jet={setup.jet} shown={shown} clock={clock} valve={setup.valve} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.arcs.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ArcsChoices setup={setup} onSetup={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BreakupChart jet={setup.jet} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.arcs.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ArcsControls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
