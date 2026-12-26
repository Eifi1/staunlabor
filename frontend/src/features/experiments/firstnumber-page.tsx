import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { FirstnumberRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/firstnumber";
import { ExhibitFrame } from "./exhibit-frame";
import { OwnCard } from "./firstnumber-own";
import { FirstnumberComputed, FirstnumberModel, FirstnumberTrick } from "./firstnumber-sections";
import { GroupsView, HIGH_HUE, LOW_HUE, MeasuredView, NUMBER_HUE } from "./firstnumber-views";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  HIGH_LEAST,
  LOW_MOST,
  PEOPLE_LEAST,
  PEOPLE_MOST,
  PULL_MOST,
  SIDES,
  STUDENTS,
  WHEEL,
  groups,
  measured,
  type Groups,
  type Side,
} from "./simulate/firstnumber";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the pull swings between nought and twice `middle`, once in `period` seconds, a few whole per cent at a time. */
const PREVIEW = { middle: 40, period: 12, step: 2 } as const;

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * The first number pulls (`experiments.firstnumber`): the reader estimates before and after a wheel of fortune
 * (`firstnumber-own.tsx`); two groups of invented people see another number each; 236 students did. Everything from the browser port
 * (`simulate/firstnumber.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function FirstnumberPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.firstnumber;
  const [here, setHere] = useState<FirstnumberRequest | null>(null);
  const setup = here ?? data ?? null;
  const found = useMemo(() => (setup ? groups(setup) : null), [setup]);
  useCheckSetting("firstnumber", (asked) => {
    if (!setup || asked.low === undefined) return false;
    setHere({
      ...setup,
      low: settingNumber(asked, "low", setup.low),
      high: settingNumber(asked, "high", setup.high),
      pull_pct: settingNumber(asked, "pull_pct", setup.pull_pct),
      people: settingNumber(asked, "people", setup.people),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="firstnumber"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.firstnumber.at.wheel")}</p>
          <p>{t("experiments.firstnumber.at.question")}</p>
        </>
      }
      whatHappens={<FirstnumberModel />}
      computed={<FirstnumberComputed />}
      sweetSpot={found && setup ? <FirstnumberTrick found={found} setup={setup} /> : null}
    >
      {!data || !setup || !found ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <OwnCard seed={data.seed} />
          <GroupsCard setup={setup} found={found} onSetup={setHere} />
          <StudentsCard />
        </>
      )}
    </ExhibitFrame>
  );
}

interface GroupsProps {
  setup: FirstnumberRequest;
  found: Groups;
  onSetup: (next: FirstnumberRequest) => void;
}

/** Two groups of invented people: the number each sees, how strongly it pulls, and what their medians show of that. */
function GroupsCard({ setup, found, onSetup }: GroupsProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = (key: string, values?: Record<string, string>) => t(`experiments.firstnumber.groups.${key}`, values);
  const n = (value: number) => formatNumber(value, 1, locale);
  const { low, high, index, unprompted } = found;
  const slider = (key: "pull_pct" | "low" | "high" | "people", least: number, most: number, unit: string) => (
    <SliderField
      label={g(key)}
      unit={unit}
      value={setup[key]}
      min={least}
      max={most}
      step={1}
      digits={key === "pull_pct" ? 1 : 0}
      onChange={(value) => {
        const next = within(value, least, most);
        onSetup({ ...setup, [key]: key === "pull_pct" ? next : Math.round(next) });
      }}
    />
  );
  // The wheel of 1974: its two numbers, and the pull that its two groups show.
  const [wheelLow, wheelHigh, saidLow, saidHigh] = WHEEL;
  const pull_pct = Math.round((1000 * (saidHigh - saidLow)) / (wheelHigh - wheelLow)) / 10;
  return (
    <WidgetCard
      title={g("title")}
      hint={g("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup({ ...setup, low: wheelLow, high: wheelHigh, pull_pct })}>
            {g("wheel")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={g("other")}
            variant="secondary"
            onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) >>> 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <GroupsView setup={setup} found={found} />
            <GroupsLegend />
            <figcaption className="text-center text-caption text-muted">{g("caption")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary">
            {g(high.median > low.median ? "shows" : "hides", {
              gap: n(Math.abs(high.median - low.median)),
              apart: formatNumber(setup.high - setup.low, 0, locale),
              pull: n(100 * index),
              set: n(setup.pull_pct),
            })}
          </p>
        </div>
        <div className={SIDE.column}>
          {slider("pull_pct", 0, PULL_MOST, "%")}
          {slider("low", 0, LOW_MOST, "%")}
          {slider("high", HIGH_LEAST, 100, "%")}
          {slider("people", PEOPLE_LEAST, PEOPLE_MOST, "")}
          <Figures
            tiles={[
              { key: "low", label: g("median_low"), value: low.median, digits: 1, unit: "%" },
              { key: "high", label: g("median_high"), value: high.median, digits: 1, unit: "%" },
              { key: "index", label: g("index"), value: 100 * index, digits: 1, unit: "%" },
              { key: "own", label: g("unprompted"), value: unprompted, digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function GroupsLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (key: string, colour: number) => ({
    key,
    label: t(`experiments.firstnumber.legend.${key}`),
    color: hue(colour),
  });
  return (
    <StaticLegend
      entries={[
        entry("low", LOW_HUE),
        entry("high", HIGH_HUE),
        { ...entry("number", NUMBER_HUE), marker: "dot" as const },
        { ...entry("median", 0), color: "var(--text-primary)", marker: "stroke" as const, dash: 1 },
      ]}
    />
  );
}

/** What 236 students did, for numbers above their own estimates, below them, or both. */
function StudentsCard() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.firstnumber.students.${key}`, values);
  const [side, setSide] = useState<Side>("both");
  const found = useMemo(() => measured(side), [side]);
  useCheckSetting("firstnumber", (asked) => {
    const next = SIDES.find((one) => one === asked.side);
    if (!next) return false;
    setSide(next);
    return true;
  });
  return (
    <WidgetCard title={s("title")} hint={s("hint", { people: formatNumber(STUDENTS, 0, locale) })}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={s("side")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={side}
            onChange={(value: string) => setSide(SIDES.find((one) => one === value) ?? side)}
            options={SIDES.map((one) => ({ value: one, label: s(`sides.${one}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <MeasuredView found={found} />
            <StaticLegend
              entries={[
                { key: "taken", label: s("taken"), color: hue(NUMBER_HUE), marker: "stroke", dash: "6 4" },
                { key: "half", label: s("half"), color: "currentColor", marker: "stroke", dash: "2 4" },
              ]}
            />
            <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Figures tiles={[{ key: "mean", label: s("mean"), value: found.mean, digits: 1, unit: "%" }]} />
          <p>{s("trimmed")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The two groups drawn apart by a pull that comes and goes. */
export function FirstnumberPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firstnumber;
  const { running } = useRunning({ preview: true, paused });
  const time = useRef(0);
  const [pull_pct, setPull] = useState<number>(PREVIEW.middle);
  useFrameLoop(running, (dt) => {
    time.current += dt;
    const swung = PREVIEW.middle * (1 + Math.sin((2 * Math.PI * time.current) / PREVIEW.period));
    setPull(PREVIEW.step * Math.round(swung / PREVIEW.step));
  });
  const setup = useMemo(() => (start ? { ...start, people: PEOPLE_MOST, pull_pct } : null), [start, pull_pct]);
  const found = useMemo(() => (setup ? groups(setup) : null), [setup]);
  if (!setup || !found) return <PreviewPending />;
  return <GroupsView setup={setup} found={found} />;
}
