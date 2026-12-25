import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SofaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sofa";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { HOLE, MIDDLE, SHAPES, WIDTH_M, figures, type Setup, type SofaFigures } from "./simulate/sofa";
import { SofaComputed, SofaModel, SofaTrick } from "./sofa-sections";
import { CornerView } from "./sofa-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The way round the corner takes this many seconds. */
const PASS_S = 7;
/** The preview begins in the turn, and rests at the end for a share of the way before it comes anew. */
const PREVIEW = { start: 0.35, rest: 1.15 } as const;
/** The hole at which the handset is largest, in corridor widths, and how near to that area counts as largest. */
const BEST_HOLE = 2 / Math.PI;
const BEST = { squares: Math.PI / 2 + BEST_HOLE, near: 5e-4 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
type Say = (key: string, o?: Record<string, string>) => string;

/**
 * The sofa round the corner (`experiments.sofa`): a flat sofa goes round a right-angled bend, and a hole in its front lets it be
 * longer; from the browser port (`simulate/sofa.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SofaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sofa as SofaRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="sofa"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sofa.at.corridor")}</p>
          <p>{t("experiments.sofa.at.shape")}</p>
        </>
      }
      whatHappens={<SofaModel />}
      computed={<SofaComputed />}
      sweetSpot={<SofaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SofaCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Gerver's sofa going round again and again, for the overview; held still, it stands in the middle of its turn. */
export function SofaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sofa as SofaRequest | undefined;
  return start ? <PreviewCorner start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewCorner({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  const setup = useMemo<Setup>(() => ({ ...start, shape: "gerver" }), [start]);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt / PASS_S) % PREVIEW.rest));
  return <CornerView setup={setup} way={Math.min(1, clock)} ride={false} />;
}

/** What the reader is told: whether the sofa gets round, and how much seat it has. */
function statusOf(s: Say, setup: Setup, shown: SofaFigures, locale: string): string {
  const area = formatNumber(shown.area_m2, 2, locale);
  if (setup.shape !== "handset") return s(setup.shape, { area });
  // Neither middle piece nor hole: the handset is the half disc, and there is no hole to speak of.
  if (setup.middle === 0 && setup.hole === 0) return s("halfdisc", { area });
  if (!shown.passes) return s("cut", { cut: formatNumber(100 * shown.cut_m, 1, locale) });
  if (BEST.squares - shown.squares < BEST.near) return s("best", { area });
  return s(setup.hole > setup.middle / 2 + 1e-9 ? "spare" : "fits", { area });
}

/** The way by hand, the handset's two measures, the corridor's width, and what follows from them. */
function Controls({
  setup,
  onSetup,
  way,
  onWay,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  way: number;
  onWay: (way: number) => void;
  shown: SofaFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sofa.play.${key}`);
  const row = (key: "middle" | "hole" | "width_m", name: string, unit: string, range: readonly [number, number]) => (
    <SliderField
      label={p(name)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={0.01}
      digits={2}
      hint={p(`${name}_hint`)}
      onChange={(v) => onSetup({ ...setup, [key]: clamp(v, range) })}
    />
  );
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("way")}
        unit="%"
        value={100 * way}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("way_hint")}
        onChange={(v) => onWay(clamp(v / 100, [0, 1]))}
      />
      {setup.shape === "handset" && row("middle", "middle", "", MIDDLE)}
      {setup.shape === "handset" && row("hole", "hole", "", HOLE)}
      {row("width_m", "width", "m", WIDTH_M)}
      <Figures
        tiles={[
          { key: "area", label: p("area_tile"), value: shown.area_m2, digits: 3, unit: "m²" },
          { key: "squares", label: p("squares_tile"), value: shown.squares, digits: 4, unit: "" },
          { key: "length", label: p("length_tile"), value: shown.length_m, digits: 2, unit: "m" },
          { key: "neck", label: p("neck_tile"), value: 100 * shown.neck_m, digits: 1, unit: "cm" },
          { key: "cut", label: p("cut_tile"), value: 100 * shown.cut_m, digits: 1, unit: "cm" },
        ]}
      />
    </>
  );
}

function SofaCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.sofa.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [ride, setRide] = useState(false);
  const [way, setWay] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = way + dt / PASS_S;
    setWay(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its sofa in the middle of the turn, where the inner corner is deepest in.
  useCheckSetting("sofa", (setting) => {
    setSetup({
      shape: SHAPES.find((shape) => shape === setting.shape) ?? setup.shape,
      width_m: settingNumber(setting, "width_m", setup.width_m),
      middle: settingNumber(setting, "middle", setup.middle),
      hole: settingNumber(setting, "hole", setup.hole),
    });
    setWay(0.5);
    setRunning(false);
    return true;
  });

  /** On with the sofa, or from the start once it is round. */
  const go = (on: boolean) => {
    if (on && way >= 1) setWay(0);
    setRunning(on);
  };
  const status = statusOf((key, o) => t(`experiments.sofa.play.status.${key}`, o ?? {}), setup, shown, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={way > 0 && way < 1}
            labels={{ start: p("push") }}
          />
          {setup.shape === "handset" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSetup({ ...setup, middle: 2 * BEST_HOLE, hole: BEST_HOLE })}
            >
              {p("best")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("shape")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.shape}
            onChange={(v: string) => setSetup({ ...setup, shape: SHAPES.find((shape) => shape === v) ?? setup.shape })}
            options={SHAPES.map((shape) => ({ value: shape, label: p(`shapes.${shape}`) }))}
          />
          <Switch label={p("ride")} description={p("ride_hint")} checked={ride} onCheckedChange={setRide} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CornerView setup={setup} way={way} ride={ride} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls
            setup={setup}
            onSetup={setSetup}
            way={way}
            onWay={(next) => {
              setRunning(false);
              setWay(next);
            }}
            shown={shown}
            status={status}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
