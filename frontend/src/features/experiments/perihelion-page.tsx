import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PerihelionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/perihelion";
import { ExhibitFrame } from "./exhibit-frame";
import { PerihelionComputed, PerihelionModel, PerihelionTrick } from "./perihelion-sections";
import { BalanceChart, OrbitView } from "./perihelion-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MEASURED, MOST_VULCAN, type Causes, type PerihelionFigures } from "./simulate/perihelion";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many laps Mercury runs in a second of the drawing, and how many are behind it as the page opens: the rosette stands. */
const LAPS_S = 0.5;
const START_LAPS = 12;
/** How much more than in truth the drawn ellipse turns; the last one is the start's and the preview's. */
const ZOOMS = [1, 10_000, 50_000] as const;
type Zoom = (typeof ZOOMS)[number];
const START_ZOOM: Zoom = 50_000;

/** The causes with a switch; Vulcan has the slider. */
const SWITCHES = ["venus", "jupiter", "earth", "others", "einstein"] as const;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.perihelion.play.${key}`, o),
    cause: (key: string) => t(`experiments.perihelion.causes.${key}`),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Mercury's orbit turns (`experiments.perihelion`): what each planet does to it, and the 43 arcseconds a century they leave
 * over, from the browser port (`simulate/perihelion.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function PerihelionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.perihelion as PerihelionRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="perihelion"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.perihelion.at.orbit")}</p>
          <p>{t("experiments.perihelion.at.task")}</p>
        </>
      }
      whatHappens={<PerihelionModel />}
      computed={<PerihelionComputed />}
      sweetSpot={<PerihelionTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PerihelionPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The turning orbit, for the overview. */
export function PerihelionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.perihelion as PerihelionRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Causes } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [laps, setLaps] = useState(START_LAPS);
  useFrameLoop(running, (dt) => setLaps((was) => was + dt * LAPS_S));
  return <OrbitView lapArcsec={figures(start).lap_arcsec} zoom={START_ZOOM} laps={laps} />;
}

/** The causes a check case asks for, over the reader's. */
function causesFrom(was: Causes, setting: CheckSetting): Causes {
  const on = (key: (typeof SWITCHES)[number]) => settingNumber(setting, key, was[key] ? 1 : 0) === 1;
  return {
    venus: on("venus"),
    jupiter: on("jupiter"),
    earth: on("earth"),
    others: on("others"),
    einstein: on("einstein"),
    vulcan: settingNumber(setting, "vulcan", was.vulcan),
  };
}

/** The planets, Vulcan and Einstein: what pulls at Mercury beside the sun. */
function PerihelionCauses({ causes, onChange }: { causes: Causes; onChange: (next: Causes) => void }) {
  const { p, cause } = useWords();
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-1">
        {SWITCHES.map((key) => (
          <Switch
            key={key}
            label={cause(key)}
            description={key === "others" || key === "einstein" ? p(`${key}_hint`) : undefined}
            checked={causes[key]}
            onCheckedChange={(on: boolean) => onChange({ ...causes, [key]: on })}
          />
        ))}
      </div>
      <SliderField
        label={p("vulcan")}
        unit=""
        value={causes.vulcan}
        min={0}
        max={MOST_VULCAN}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("vulcan_hint")}
        onChange={(v) => onChange({ ...causes, vulcan: Math.min(MOST_VULCAN, Math.max(0, v)) })}
      />
    </>
  );
}

function PerihelionTiles({ shown }: { shown: PerihelionFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "total", label: p("total_tile"), value: shown.total, digits: 1, unit: "″" },
        { key: "left", label: p("left_tile"), value: shown.left, digits: 1, unit: "″" },
        { key: "lap", label: p("lap_tile"), value: shown.lap_arcsec, digits: 2, unit: "″" },
        {
          key: "round",
          label: p("round_tile"),
          value: shown.round_years === null ? null : shown.round_years / 1000,
          digits: 0,
          unit: p("thousand_years"),
        },
      ]}
    />
  );
}

function PerihelionPlay({ start }: { start: Causes }) {
  const { p, n } = useWords();
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [causes, setCauses] = useState<Causes>(start);
  const [zoom, setZoom] = useState<Zoom>(START_ZOOM);
  const [laps, setLaps] = useState(START_LAPS);
  const shown = useMemo(() => figures(causes), [causes]);
  useFrameLoop(running, (dt) => setLaps((was) => was + dt * LAPS_S));

  // A check case's "Set it up": its causes, and the orbit goes on from where it is.
  useCheckSetting("perihelion", (setting) => {
    setCauses(causesFrom(causes, setting));
    return true;
  });

  const says = p(`status.${shown.outcome}`, {
    total: n(shown.total, 1),
    measured: n(MEASURED, 1),
    left: n(Math.abs(shown.left), 1),
    mass: n(causes.vulcan, 1),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={laps > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setLaps(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("zoom")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(zoom)}
            onChange={(v: string) => {
              const next = ZOOMS.find((factor) => String(factor) === v);
              if (next) setZoom(next);
            }}
            options={ZOOMS.map((factor) => ({
              value: String(factor),
              label: factor === 1 ? p("true_zoom") : p("times", { factor: n(factor, 0) }),
            }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <OrbitView lapArcsec={shown.lap_arcsec} zoom={zoom} laps={laps} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BalanceChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.perihelion.balance.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <PerihelionCauses causes={causes} onChange={setCauses} />
          <PerihelionTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
