import { useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { ForecastRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/forecast";
import { ExhibitFrame } from "./exhibit-frame";
import { ForecastComputed, ForecastModel, ForecastTrick } from "./forecast-sections";
import { PlumeChart, SkiesView } from "./forecast-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  DRIVES,
  ERRORS,
  MEMBERS,
  SEEDS,
  ensemble,
  figures,
  type ForecastFigures,
  type Outlook,
} from "./simulate/forecast";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days ahead that pass in a second: at most two pictures a second, since each stands for six hours. */
const PACE = 0.5;
/** The day the page opens on, tomorrow, and the one the preview begins with, where the fifty disagree. */
const FIRST_DAY = 1;
const PREVIEW_DAY = 8;
/** What the two buttons set the drive to: the source's chaotic air, and the most driven one without chaos. */
const AIRS = { chaotic: 8, ordered: 4 } as const;
type Air = keyof typeof AIRS;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The outlook a check case asks for, over the reader's. */
function outlookFrom(current: Outlook, setting: CheckSetting): Outlook {
  const n = (key: keyof Outlook) => settingNumber(setting, key, current[key]);
  return { error: n("error"), drive: n("drive"), seed: n("seed") };
}

/**
 * Fifty weathers for tomorrow (`experiments.forecast`): a toy atmosphere forecast fifty times from starts that hardly
 * differ, from the browser port (`simulate/forecast.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function ForecastPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.forecast as ForecastRequest | undefined) ?? null;
  const [chosen, setOutlook] = useState<Outlook | null>(null);
  const outlook = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="forecast"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.forecast.at.service")}</p>
          <p>{t("experiments.forecast.at.page")}</p>
        </>
      }
      whatHappens={<ForecastModel />}
      computed={<ForecastComputed />}
      sweetSpot={<ForecastTrick />}
    >
      {defaults.isPending || !outlook ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ForecastPlay outlook={outlook} onOutlook={setOutlook} />
      )}
    </ExhibitFrame>
  );
}

/** The fifty skies from the eighth day on, for the overview. */
export function ForecastPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.forecast as ForecastRequest | undefined;
  return start ? <ForecastPlay outlook={start} preview paused={paused} /> : <PreviewPending />;
}

/** The three sliders: the day looked at, the start's error, the drive. */
function OutlookSliders({
  outlook,
  onOutlook,
  day,
  onDay,
}: {
  outlook: Outlook;
  onOutlook: (next: Outlook) => void;
  day: number;
  onDay: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.forecast.play.${key}`);
  return (
    <>
      <SliderField
        label={p("day")}
        unit={p("days_unit")}
        value={day}
        min={0}
        max={DAYS}
        step={0.25}
        digits={2}
        hint={p("day_hint")}
        onChange={(v) => onDay(clamp(v, [0, DAYS]))}
      />
      <SliderField
        label={p("error")}
        unit="%"
        value={outlook.error}
        min={ERRORS[0]}
        max={ERRORS[1]}
        step={1}
        digits={0}
        marks={[5, 10, 20]}
        hint={p("error_hint")}
        onChange={(v) => onOutlook({ ...outlook, error: clamp(Math.round(v), ERRORS) })}
      />
      <SliderField
        label={p("drive")}
        unit=""
        value={outlook.drive}
        min={DRIVES[0]}
        max={DRIVES[1]}
        step={0.5}
        digits={1}
        marks={[4, 8]}
        hint={p("drive_hint")}
        onChange={(v) => onOutlook({ ...outlook, drive: clamp(Math.round(v * 2) / 2, DRIVES) })}
      />
    </>
  );
}

/** The day's chance of rain and how far the runs disagree; then what holds for the whole forecast. */
function OutlookFigures({ shown }: { shown: ForecastFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.forecast.play.${key}`);
  const days = p("days_unit");
  return (
    <Figures
      tiles={[
        { key: "chance", label: p("chance"), value: shown.wet_percent, digits: 0, unit: "%" },
        { key: "spread", label: p("spread"), value: shown.spread_percent, digits: 0, unit: "%" },
        {
          key: "sees",
          label: p("sees"),
          value: shown.sees_days,
          digits: 2,
          unit: days,
          note: shown.sees_days === null ? p("sees_all") : undefined,
        },
        {
          key: "doubling",
          label: p("doubling"),
          value: shown.doubling_days,
          digits: 2,
          unit: days,
          note: shown.doubling_days === null ? p("no_doubling") : undefined,
        },
        { key: "usual", label: p("usual"), value: shown.usual_wet_percent, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** What the fifty say of the day, and what came. */
function statusOf(p: (key: string, values?: Record<string, string>) => string, shown: ForecastFigures): string {
  const { wet_runs } = shown;
  const said =
    wet_runs === MEMBERS
      ? p("status.all_wet")
      : wet_runs === 0
        ? p("status.all_dry")
        : p("status.some", { n: String(wet_runs), percent: String(Math.round(shown.wet_percent)) });
  return `${said} ${p(shown.rained ? "status.came_wet" : "status.came_dry")}`;
}

function ForecastPlay({
  outlook,
  onOutlook,
  preview = false,
  paused = false,
}: { outlook: Outlook; onOutlook?: (next: Outlook) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [day, setDay] = useState(preview ? PREVIEW_DAY : FIRST_DAY);
  const seen = useMemo(() => ensemble(outlook), [outlook]);
  const shown = useMemo(() => figures(outlook, seen, day), [outlook, seen, day]);

  // Round and round: after the last day today again.
  useFrameLoop(running, (dt) => setDay((now) => (now + PACE * dt) % DAYS));

  // A check case's "Set it up": its outlook and its day, standing still so that the day can be read.
  useCheckSetting("forecast", (setting) => {
    if (preview || !onOutlook) return false;
    onOutlook(outlookFrom(outlook, setting));
    setDay(settingNumber(setting, "day", day));
    setRunning(false);
    return true;
  });

  const p = (key: string, values?: Record<string, string>) => t(`experiments.forecast.play.${key}`, values);
  const skies = <SkiesView seen={seen} shown={shown} day={day} />;
  if (preview || !onOutlook) return skies;

  const air = (Object.keys(AIRS) as Air[]).find((key) => AIRS[key] === outlook.drive);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={day !== FIRST_DAY} />
          <IconAction
            icon={Dices}
            label={p("other")}
            onClick={() => onOutlook({ ...outlook, seed: outlook.seed < SEEDS[1] ? outlook.seed + 1 : SEEDS[0] })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("air")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={air ?? ""}
            onChange={(v: string) => onOutlook({ ...outlook, drive: AIRS[v as Air] })}
            options={(Object.keys(AIRS) as Air[]).map((key) => ({ value: key, label: p(`air_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {skies}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PlumeChart seen={seen} day={day} sees={shown.sees_days} />
            <figcaption className="text-center text-caption text-muted">{p("plume_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OutlookSliders outlook={outlook} onOutlook={onOutlook} day={day} onDay={setDay} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, shown)}
          </p>
          <OutlookFigures shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
