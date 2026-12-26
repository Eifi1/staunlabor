import { useMemo, useState } from "react";
import { Droplet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AtommilkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AtommilkComputed, AtommilkModel, AtommilkTrick } from "./atommilk-sections";
import { CowView, WeekView } from "./atommilk-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/atommilk";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MOST_EVERY_H, WEEK_H, bestWait, course, figures, kinds, type Cow, type CowFigures } from "./simulate/atommilk";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The week runs so many hours a second. */
const HOURS_PER_S = 3;
/** From this share of the round's most on the column counts as full. */
const FULL = 0.99;

const clamp = (value: number, most: number) => Math.min(most, Math.max(0, value));

/**
 * Milking atoms (`experiments.atommilk`): technetium-99m grows back beside its mother and is washed out, by the clock or by hand,
 * from the browser port (`simulate/atommilk.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function AtommilkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.atommilk as AtommilkRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="atommilk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.atommilk.at.clinic")}</p>
          <p>{t("experiments.atommilk.at.page")}</p>
        </>
      }
      whatHappens={<AtommilkModel />}
      computed={<AtommilkComputed />}
      sweetSpot={<AtommilkTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AtommilkPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The week running, milked every day, for the overview. */
export function AtommilkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.atommilk as AtommilkRequest | undefined;
  return start ? <AtommilkPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how long ago the last milking was, and whether the column is still filling, full or past it. */
function useStatus({ since, count, portion, fullness }: CowFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.atommilk.play.status.${key}`, values);
  if (since === 0) return count > 0 ? s("milked", { portion: n(portion) }) : s("start");
  const waited = s(count > 0 ? "since_milking" : "since_start", { hours: n(since) });
  const best = bestWait();
  if (fullness >= FULL) return `${waited} ${s("full")}`;
  const share = { p: n(100 * fullness, 0) };
  if (since < best) return `${waited} ${s("growing", { ...share, left: n(best - since) })}`;
  return `${waited} ${s("past", share)}`;
}

function CowTiles({ shown }: { shown: CowFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.atommilk.play.${key}`);
  return (
    <Figures
      tiles={(["mother", "column", "portion", "flask", "total"] as const).map((key) => ({
        key,
        label: p(key),
        value: shown[key],
        digits: 1,
        unit: "GBq",
      }))}
    />
  );
}

function CowSliders({
  cow,
  onEvery,
  onHours,
}: {
  cow: Cow;
  onEvery: (next: number) => void;
  onHours: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.atommilk.play.${key}`);
  return (
    <>
      <SliderField
        label={p("every")}
        unit="h"
        value={cow.every}
        min={0}
        max={MOST_EVERY_H}
        step={1}
        digits={0}
        hint={p("every_hint")}
        onChange={(next) => onEvery(clamp(Math.round(next), MOST_EVERY_H))}
      />
      <SliderField
        label={p("hours")}
        unit="h"
        value={cow.hours}
        min={0}
        max={WEEK_H}
        step={0.5}
        digits={1}
        hint={p("hours_hint")}
        onChange={(next) => onHours(clamp(next, WEEK_H))}
      />
    </>
  );
}

function AtommilkPlay({ start, preview = false, paused = false }: { start: Cow } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [every, setEvery] = useState(start.every);
  const [hours, setHours] = useState(start.hours);
  const [byHand, setByHand] = useState<readonly number[]>([]);
  const [seed, setSeed] = useState(1);
  const cow = useMemo(() => ({ every, hours }), [every, hours]);
  const shown = useMemo(() => figures(cow, byHand), [cow, byHand]);
  const atoms = useMemo(() => kinds(cow, byHand, seed), [cow, byHand, seed]);
  const moments = useMemo(() => course(every, byHand), [every, byHand]);
  const status = useStatus(shown);
  const ended = hours >= WEEK_H;
  const passing = running && (preview || !ended);

  // The preview begins the week again at its end; on the page it rests there.
  // A frame still under way when the end is reached must not begin it again there.
  useFrameLoop(passing, (dt) =>
    setHours((h) => (h < WEEK_H ? Math.min(WEEK_H, h + HOURS_PER_S * dt) : preview ? 0 : h)),
  );

  // A check case's "Set it up": the clock's pace and the hour, nothing milked by hand.
  useCheckSetting("atommilk", (setting) => {
    if (preview) return false;
    setRunning(false);
    setByHand([]);
    setEvery(clamp(Math.round(settingNumber(setting, "every", every)), MOST_EVERY_H));
    setHours(clamp(settingNumber(setting, "hours", hours), WEEK_H));
    return true;
  });

  const view = <CowView atoms={atoms} />;
  if (preview) return view;

  const p = (key: string) => t(`experiments.atommilk.play.${key}`);
  /** A new column: washed, unmilked, other atoms. */
  const fresh = () => {
    setHours(0);
    setByHand([]);
    setSeed((was) => was + 1);
  };
  const run = (on: boolean) => {
    if (on && ended) fresh();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={shown.since === 0} onClick={() => setByHand((was) => [...was, hours])}>
            <Droplet className="size-4" aria-hidden />
            {p("milk")}
          </Button>
          <RunPauseButton running={passing} onRunningChange={run} started={hours > 0 && !ended} />
          <RestartButton onClick={fresh} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <WeekView moments={moments} hours={hours} mother={shown.mother} column={shown.column} />
            <figcaption className="text-center text-caption text-muted">{p("week_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A number typed while the week runs would be overwritten by the next frame. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <CowSliders cow={cow} onEvery={setEvery} onHours={setHours} />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CowTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
