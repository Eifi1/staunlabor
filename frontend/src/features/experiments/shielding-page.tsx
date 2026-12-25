import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useClicks } from "@/shared/lib/use-clicks";
import type { ShieldingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shielding";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShieldingComputed, ShieldingModel, ShieldingTrick } from "./shielding-sections";
import { lengthOf, lengthText, PER_S, SceneView, ShareChart } from "./shielding-views";
import {
  figures,
  LEAST_MM,
  MATERIALS,
  MOST_MM,
  MOST_SENT,
  passed,
  RAYS,
  type MaterialName,
  type Plate,
  type ShieldingFigures,
} from "./simulate/shielding";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = Object.keys(MATERIALS) as MaterialName[];
/** How many rays of each kind the button sends at once. */
const BURST = 1000;
/** The preview's plates one after the other, and its time for each. */
const PREVIEW_PLATES: readonly Plate[] = [
  { material: "paper", thickness_mm: 0.1 },
  { material: "aluminium", thickness_mm: 0.5 },
  { material: "aluminium", thickness_mm: 5 },
  { material: "lead", thickness_mm: 20 },
];
const PREVIEW_S = 3;
/** The rays the preview has already sent at a new plate: its dots show at once what stops them. */
const PREVIEW_SENT = 60;
/** The counter's click, Hz. */
const CLICK_HZ = 1400;
/** From one in so many on, the share is no longer written out. */
const RARE = 1e6;

const clamp = (v: number) => Math.min(MOST_MM, Math.max(LEAST_MM, Number(v.toPrecision(3))));

const plateOf = ({ material, thickness_mm }: ShieldingRequest): Plate => ({ material, thickness_mm });

/**
 * Paper, sheet metal or lead (`experiments.shielding`): alphas, betas and gammas side by side at
 * one plate of the reader's, counted behind it, from the browser port (`simulate/shielding.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ShieldingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shielding as ShieldingRequest | undefined) ?? null;
  const [chosen, setPlate] = useState<Plate | null>(null);
  const plate = chosen ?? (start ? plateOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="shielding"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shielding.at.sources")}</p>
          <p>{t("experiments.shielding.at.plates")}</p>
          <p>{t("experiments.shielding.at.you")}</p>
        </>
      }
      whatHappens={<ShieldingModel />}
      computed={<ShieldingComputed />}
      sweetSpot={<ShieldingTrick />}
    >
      {defaults.isPending || !plate || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShieldingPlay plate={plate} seed={start.seed} onPlate={setPlate} />
      )}
    </ExhibitFrame>
  );
}

/** One plate after the other in the way of the three, for the overview. */
export function ShieldingPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shielding as ShieldingRequest | undefined;
  return start ? <PlatesInTurn seed={start.seed} paused={paused} /> : <PreviewPending />;
}

function PlatesInTurn({ seed, paused }: { seed: number } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const plate = PREVIEW_PLATES[Math.floor(clock / PREVIEW_S) % PREVIEW_PLATES.length];
  const flow = PREVIEW_SENT + (clock % PREVIEW_S) * PER_S;
  const counts = RAYS.map((ray) => passed(ray, plate, Math.floor(flow), seed));
  return <SceneView plate={plate} seed={seed} flow={flow} counts={counts} />;
}

/** What the reader is told of the plate: who is stopped, and how much of the others gets through. */
function useStatus(plate: Plate, f: ShieldingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.shielding.play.status.${key}`, values);
  const percent = (part: number) => {
    const v = 100 * part;
    if (v > 99.9) return s("over", { value: formatNumber(99.9, 1, locale) });
    if (v < 0.1) return s("under", { value: formatNumber(0.1, 1, locale) });
    return s("percent", { value: formatNumber(v, v < 10 || v > 99 ? 1 : 0, locale) });
  };
  const values = {
    plate: s("plate", {
      material: t(`experiments.shielding.materials.${plate.material}`),
      thickness: lengthText(plate.thickness_mm, locale),
    }),
    beta: percent(f.beta_share),
    gamma: percent(f.gamma_share),
  };
  return s(f.alpha_share > 0 ? "all" : f.beta_share > 0 ? "alpha" : "both", values);
}

/** The thickness, the sound, what is seen and the figures, in the column beside the views. */
function ShieldingControls({
  plate,
  onPlate,
  sound,
}: {
  plate: Plate;
  onPlate: (next: Plate) => void;
  sound: { on: boolean; available: boolean; onChange: (on: boolean) => void };
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shielding.play.${key}`);
  const f = useMemo(() => figures(plate), [plate]);
  const status = useStatus(plate, f);
  const lengthTile = (key: "alpha_end" | "beta_end" | "gamma_half"): Tile => ({
    key,
    label: p(key),
    ...lengthOf(f[`${key}_mm`]),
  });
  const mm = plate.thickness_mm;
  const oneIn = 1 / f.gamma_share;
  return (
    <>
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={mm}
        min={LEAST_MM}
        max={MOST_MM}
        step={0.01}
        log
        digits={mm < 0.1 ? 3 : mm < 10 ? 2 : mm < 100 ? 1 : 0}
        hint={p("thickness_hint")}
        onChange={(v) => onPlate({ ...plate, thickness_mm: clamp(v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          lengthTile("alpha_end"),
          lengthTile("beta_end"),
          lengthTile("gamma_half"),
          { key: "halvings", label: p("halvings"), value: f.halvings, digits: f.halvings < 10 ? 2 : 0 },
          {
            key: "one_in",
            label: p("one_in"),
            // Three digits: the coefficients are no better.
            value: oneIn < RARE ? Number(oneIn.toPrecision(3)) : null,
            digits: oneIn < 100 ? 2 : 0,
            note: oneIn < RARE ? undefined : p("rare"),
          },
          {
            key: "mass",
            label: p("mass"),
            value: f.mass_g_cm2,
            digits: f.mass_g_cm2 < 0.1 ? 4 : f.mass_g_cm2 < 10 ? 2 : 0,
            unit: "g/cm²",
          },
        ]}
      />
      <SoundSwitch checked={sound.on} onChange={sound.onChange} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}

/** A click for what the counters caught since the last frame; many at once are one click. */
function useCounterClicks(on: boolean, caught: number): boolean {
  const { available, click } = useClicks(on);
  const heard = useRef(caught);
  useEffect(() => {
    if (caught > heard.current) click(1, CLICK_HZ);
    heard.current = caught;
  }, [caught, click]);
  return available;
}

function ShieldingPlay({ plate, seed, onPlate }: { plate: Plate; seed: number; onPlate: (next: Plate) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  /** How many rays of each kind are through or stopped; its fraction moves those in flight. */
  const [flow, setFlow] = useState(0);
  const [sound, setSound] = useState(false);
  const full = flow >= MOST_SENT;
  const sent = Math.floor(flow);
  const counts = useMemo(() => RAYS.map((ray) => passed(ray, plate, sent, seed)), [plate, sent, seed]);
  const available = useCounterClicks(
    sound,
    counts.reduce((a, b) => a + b, 0),
  );

  useFrameLoop(running && !full, (dt) => setFlow((f) => Math.min(MOST_SENT, f + dt * PER_S)));

  /** Another plate, another count. */
  const change = (next: Plate) => {
    setFlow(0);
    onPlate(next);
  };
  // A check case's "Set it up": its material and thickness.
  useCheckSetting("shielding", (setting) => {
    change({
      material: (setting.material as MaterialName | undefined) ?? plate.material,
      thickness_mm: settingNumber(setting, "thickness_mm", plate.thickness_mm),
    });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.shielding.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} disabled={full} />
          <Button size="sm" disabled={full} onClick={() => setFlow((f) => Math.min(MOST_SENT, f + BURST))}>
            {p("burst", { count: formatNumber(BURST, 0, locale) })}
          </Button>
          <RestartButton labels={{ restart: p("clear") }} onClick={() => setFlow(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("material")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={plate.material}
            onChange={(material: MaterialName) => change({ ...plate, material })}
            options={NAMES.map((value) => ({ value, label: t(`experiments.shielding.materials.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView plate={plate} seed={seed} flow={flow} counts={counts} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart plate={plate} counts={counts} sent={sent} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shielding.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShieldingControls plate={plate} onPlate={change} sound={{ on: sound, available, onChange: setSound }} />
        </div>
      </div>
    </WidgetCard>
  );
}
