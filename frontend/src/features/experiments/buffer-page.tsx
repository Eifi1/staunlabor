import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BufferRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BufferComputed, BufferModel, BufferTrick } from "./buffer-sections";
import { SceneView } from "./buffer-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/buffer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_DROPS,
  PCO2_MMHG,
  REST_MMHG,
  SPRINT_DROPS,
  SPRINT_MMHG,
  figures,
  type BufferFigures,
  type Drip,
} from "./simulate/buffer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.buffer.play.status",
  widest: {
    neither: { n: "00" },
    lid: { n: "000" },
  },
};

/** The first drops fall one by one, since the first already sours the water; then faster. Drops a second. */
const SLOW = 1.5;
const SINGLE = 3;
const FAST = 40;
/** The preview begins here and starts again there. */
const PREVIEW = { from: 60, to: 460 } as const;
/** From here on there is as much acid as there was bicarbonate. */
const SPENT = 480;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Blood does not turn sour so easily (`experiments.buffer`): the same drops of
 * acid into water, into blood's bicarbonate under a lid, and into the same with
 * a lung that breathes the carbon dioxide out. From the browser port
 * (`simulate/buffer.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function BufferPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.buffer as BufferRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="buffer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.buffer.at.glasses")}</p>
          <p>{t("experiments.buffer.at.drip")}</p>
          <p>{t("experiments.buffer.at.model")}</p>
        </>
      }
      whatHappens={<BufferModel />}
      computed={<BufferComputed />}
      sweetSpot={<BufferTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BufferPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drops falling from the sixtieth on, again and again, for the overview. */
export function BufferPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.buffer as BufferRequest | undefined;
  return start ? <BufferPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the three pH, and which glass has turned sour, and when. */
function statusOf(s: Say, drip: Drip, f: BufferFigures, locale: string) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const now = {
    n: n(drip.drops),
    water: n(f.water.ph, 2),
    lid: n(f.lid.ph, 2),
    lungs: n(f.lungs.ph, 2),
    lid_drop: n(f.lid_neutral_drop),
    lungs_drop: n(f.lungs_neutral_drop),
  };
  if (drip.drops === 0) return s(now.lungs === now.lid ? "start" : "breath", now);
  if (drip.drops >= SPENT) return s("spent", now);
  if (drip.drops >= f.lungs_neutral_drop) return s("both", now);
  return s(drip.drops >= f.lid_neutral_drop ? "lid" : "neither", now);
}

/** The drops and the breath, what is seen and the figures, beside the view. */
function BufferControls({
  drip,
  shown,
  onDrops,
  onBreath,
}: {
  drip: Drip;
  shown: BufferFigures;
  onDrops: (drops: number) => void;
  onBreath: (mmhg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.buffer.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("drops")}
        unit=""
        value={drip.drops}
        min={0}
        max={MOST_DROPS}
        step={1}
        digits={0}
        hint={p("drops_hint")}
        onChange={(v) => onDrops(Math.round(clamp(v, 0, MOST_DROPS)))}
      />
      <SliderField
        label={p("breath")}
        unit="mmHg"
        value={drip.pco2_mmhg}
        min={PCO2_MMHG[0]}
        max={PCO2_MMHG[1]}
        step={0.2}
        digits={1}
        marks={[REST_MMHG]}
        hint={p("breath_hint")}
        onChange={(v) => onBreath(clamp(v, PCO2_MMHG[0], PCO2_MMHG[1]))}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), drip, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "acid", label: p("acid_tile"), value: shown.acid_mmol_l, digits: 2, unit: "mmol/L" },
          {
            key: "bicarbonate",
            label: p("bicarbonate_tile"),
            value: shown.lungs.bicarbonate_mmol_l,
            digits: 1,
            unit: "mmol/L",
          },
          { key: "dioxide", label: p("dioxide_tile"), value: shown.lid.dioxide_mmol_l, digits: 1, unit: "mmol/L" },
          {
            key: "hydrogen",
            label: p("hydrogen_tile"),
            value: 1e6 * shown.lungs.hydrogen_mmol_l,
            digits: 0,
            unit: "nmol/L",
          },
          { key: "lid", label: p("lid_tile"), value: shown.lid.capacity_mmol_l, digits: 1, unit: "mmol/L" },
          { key: "lungs", label: p("lungs_tile"), value: shown.lungs.capacity_mmol_l, digits: 1, unit: "mmol/L" },
        ]}
      />
    </>
  );
}

function BufferPlay({ start, preview = false, paused = false }: { start: Drip } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [breath, setBreath] = useState(start.pco2_mmhg);
  /** The drops fallen and, behind the point, how far the next one has fallen. */
  const [fallen, setFallen] = useState<number>(preview ? PREVIEW.from : start.drops);
  const drip: Drip = { drops: Math.min(Math.floor(fallen), MOST_DROPS), pco2_mmhg: breath };
  const shown = figures(drip);

  useFrameLoop(running, (dt) => {
    const next = fallen + dt * (drip.drops < SINGLE ? SLOW : FAST);
    if (preview) {
      setFallen(next > PREVIEW.to ? PREVIEW.from : next);
      return;
    }
    setFallen(Math.min(next, MOST_DROPS));
    if (next >= MOST_DROPS) setRunning(false);
  });

  /** So many drops, by hand: the tap closes. */
  const setDrops = (drops: number) => {
    setRunning(false);
    setFallen(drops);
  };

  // A check case's "Set it up": its drops and its breath.
  useCheckSetting("buffer", (setting) => {
    if (preview) return false;
    setDrops(Math.round(settingNumber(setting, "drops", drip.drops)));
    setBreath(settingNumber(setting, "pco2_mmhg", breath));
    return true;
  });

  const scene = <SceneView drip={drip} shown={shown} part={fallen - Math.floor(fallen)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.buffer.play.${key}`);
  const full = drip.drops >= MOST_DROPS;
  /** At the last drop, three fresh glasses. */
  const run = (on: boolean) => {
    if (on && full) setFallen(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={drip.drops > 0} />
          <RestartButton onClick={() => setFallen(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={full} onClick={() => setDrops(drip.drops + 1)}>
            {p("one")}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setDrops(SPRINT_DROPS);
              setBreath(SPRINT_MMHG);
            }}
          >
            {p("sprint")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BufferControls drip={drip} shown={shown} onDrops={setDrops} onBreath={setBreath} />
        </div>
      </div>
    </WidgetCard>
  );
}
