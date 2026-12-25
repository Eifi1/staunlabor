import { useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { ElninoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/elnino";
import { ElninoComputed, ElninoModel, ElninoTrick } from "./elnino-sections";
import { GapChart, OceanView, RecordChart } from "./elnino-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ECHOES,
  MARK_C,
  SEEDS,
  SHORES_KM,
  WEATHERS,
  course,
  figures,
  warmthAt,
  type ElninoFigures,
  type Sea,
} from "./simulate/elnino";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The years the drawings go through, and how many of them pass in a second. */
const YEARS = 40;
const PACE = 0.5;
/** Where the page starts looking: a cold time, about to turn. */
const FIRST_YEAR = 5.5;
/** What the three buttons set: the echo and the weather. */
const KINDS = {
  weather: { echo: 0.7, weather: 5 },
  calm: { echo: 0.7, weather: 0 },
  no_echo: { echo: 0, weather: 5 },
} as const;
type Kind = keyof typeof KINDS;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The sea a check case asks for, over the reader's. */
function seaFrom(current: Sea, setting: CheckSetting): Sea {
  const n = (key: keyof Sea) => settingNumber(setting, key, current[key]);
  return { shore_km: n("shore_km"), echo: n("echo"), weather: n("weather"), seed: n("seed") };
}

/**
 * The warm water that sloshes back (`experiments.elnino`): the Pacific as a delayed oscillator, from the browser port
 * (`simulate/elnino.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ElninoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.elnino as ElninoRequest | undefined) ?? null;
  const [chosen, setSea] = useState<Sea | null>(null);
  const sea = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="elnino"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.elnino.at.ocean")}</p>
          <p>{t("experiments.elnino.at.page")}</p>
        </>
      }
      whatHappens={<ElninoModel />}
      computed={<ElninoComputed />}
      sweetSpot={<ElninoTrick />}
    >
      {defaults.isPending || !sea ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElninoPlay sea={sea} onSea={setSea} />
      )}
    </ExhibitFrame>
  );
}

/** The page's sea, year after year, for the overview. */
export function ElninoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.elnino as ElninoRequest | undefined;
  return start ? <ElninoPlay sea={start} preview paused={paused} /> : <PreviewPending />;
}

/** The four sliders: the year looked at, and the sea's three. */
function SeaSliders({
  sea,
  onSea,
  year,
  onYear,
  onHold,
}: {
  sea: Sea;
  onSea: (next: Sea) => void;
  year: number;
  onYear: (next: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.elnino.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("year")}
          unit={p("year_unit")}
          value={year}
          min={0}
          max={YEARS}
          step={0.1}
          digits={1}
          hint={p("year_hint")}
          onChange={(v) => onYear(clamp(v, [0, YEARS]))}
        />
      </div>
      <SliderField
        label={p("shore")}
        unit="km"
        value={sea.shore_km}
        min={SHORES_KM[0]}
        max={SHORES_KM[1]}
        step={100}
        digits={0}
        marks={[10600]}
        hint={p("shore_hint")}
        onChange={(v) => onSea({ ...sea, shore_km: clamp(v, SHORES_KM) })}
      />
      <SliderField
        label={p("echo")}
        unit="%"
        value={Math.round(100 * sea.echo)}
        min={100 * ECHOES[0]}
        max={100 * ECHOES[1]}
        step={1}
        digits={0}
        marks={[70]}
        hint={p("echo_hint")}
        onChange={(v) => onSea({ ...sea, echo: clamp(Math.round(v) / 100, ECHOES) })}
      />
      <SliderField
        label={p("weather")}
        unit={p("weather_unit")}
        value={sea.weather}
        min={WEATHERS[0]}
        max={WEATHERS[1]}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("weather_hint")}
        onChange={(v) => onSea({ ...sea, weather: clamp(v, WEATHERS) })}
      />
    </>
  );
}

/** The figures: now, the echo's way, and what 600 years of this sea come to. */
function SeaFigures({ shown, warmth }: { shown: ElninoFigures; warmth: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.elnino.play.${key}`);
  const note = shown.gaps === 0 ? p("no_gaps") : undefined;
  const years = p("year_unit");
  return (
    <Figures
      tiles={[
        { key: "now", label: p("now"), value: warmth, digits: 1, unit: "°C" },
        { key: "delay", label: p("delay"), value: shown.delay_days, digits: 0, unit: p("days_unit") },
        { key: "mean", label: p("mean"), value: shown.mean_years, digits: 1, unit: years, note },
        { key: "shortest", label: p("shortest"), value: shown.shortest_years, digits: 1, unit: years, note },
        { key: "longest", label: p("longest"), value: shown.longest_years, digits: 1, unit: years, note },
        { key: "usual", label: p("usual"), value: shown.usual_percent, digits: 0, unit: "%", note },
        { key: "highest", label: p("highest"), value: shown.highest_c, digits: 1, unit: "°C" },
      ]}
    />
  );
}

function ElninoPlay({
  sea,
  onSea,
  preview = false,
  paused = false,
}: { sea: Sea; onSea?: (next: Sea) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [year, setYear] = useState(FIRST_YEAR);
  const temps = useMemo(() => course(sea), [sea]);
  const shown = useMemo(() => figures(sea, temps), [sea, temps]);
  const warmth = warmthAt(temps, year);

  // Round and round: after the last year the first one again.
  useFrameLoop(running, (dt) => setYear((now) => (now + PACE * dt) % YEARS));

  // A check case's "Set it up": its sea, from the first year looked at.
  useCheckSetting("elnino", (setting) => {
    if (preview || !onSea) return false;
    onSea(seaFrom(sea, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.elnino.play.${key}`);
  const ocean = <OceanView sea={sea} temps={temps} year={year} />;
  if (preview || !onSea) return ocean;

  const kind = (Object.keys(KINDS) as Kind[]).find(
    (key) => Math.abs(KINDS[key].echo - sea.echo) < 1e-9 && KINDS[key].weather === sea.weather,
  );
  const state = warmth > MARK_C ? "nino" : warmth < -MARK_C ? "nina" : "neutral";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={year !== FIRST_YEAR} />
          <IconAction
            icon={Dices}
            label={p("other")}
            disabled={sea.weather === 0}
            onClick={() => onSea({ ...sea, seed: sea.seed < SEEDS[1] ? sea.seed + 1 : SEEDS[0] })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kind ?? ""}
            onChange={(v: string) => onSea({ ...sea, ...KINDS[v as Kind] })}
            options={(Object.keys(KINDS) as Kind[]).map((key) => ({ value: key, label: p(`kind_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {ocean}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RecordChart temps={temps} year={year} years={YEARS} />
            <figcaption className="text-center text-caption text-muted">{p("record_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <GapChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("gaps_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SeaSliders sea={sea} onSea={onSea} year={year} onYear={setYear} onHold={() => setRunning(false)} />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${state}`)}
          </p>
          <SeaFigures shown={shown} warmth={warmth} />
        </div>
      </div>
    </WidgetCard>
  );
}
