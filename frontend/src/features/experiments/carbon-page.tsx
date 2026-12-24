import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CarbonRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CarbonChoices, CarbonSliders, CarbonTiles } from "./carbon-controls";
import { CarbonComputed, CarbonModel, CarbonTrick } from "./carbon-sections";
import { datedOf, rounded, said, sampleOf, setupFrom, startOf, type Setup } from "./carbon-setup";
import { CalendarChart, ClockView } from "./carbon-views";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/carbon";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { calibrate, METHODS, run, STEPS, yearBc, type Dated } from "./simulate/carbon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Steps of the measurement a second: five days or 48 minutes in twelve seconds. */
const STEPS_PER_S = 20;
/** The preview counts to the end and rests before it starts again, in steps. */
const PREVIEW_STEPS = 300;

/**
 * How old Ötzi is (`experiments.carbon`): the carbon-14 left in a sample, counted by
 * its decays or atom by atom from a seed, the age and its error, and the calendar
 * years that fit, all from the browser port (`simulate/carbon.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CarbonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carbon as CarbonRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="carbon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.carbon.at.found")}</p>
          <p>{t("experiments.carbon.at.clock")}</p>
          <p>{t("experiments.carbon.at.page")}</p>
        </>
      }
      whatHappens={<CarbonModel />}
      computed={<CarbonComputed />}
      sweetSpot={<CarbonTrick iceman={start ?? null} />}
    >
      {defaults.isPending || !start || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CarbonPlay setup={setup} firstSeed={start.seed} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** Ötzi's carbon being counted, again and again, for the overview. */
export function CarbonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carbon as CarbonRequest | undefined;
  if (!start) return <PreviewPending />;
  return <CarbonPlay setup={startOf(start)} firstSeed={start.seed} preview paused={paused} />;
}

/** What the reader is told: what the count says, and which years of the calendar fit it. */
function useStatus(setup: Setup, dated: Dated | null, running: boolean) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.carbon.play.status.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  // The counter in the drawing runs; a line that changed with every frame would
  // leave a screen reader no time to finish it.
  if (running) return s(`counting_${setup.method}`);
  if (!dated) return s("ready");
  if (dated.kind === "nothing") return s("nothing");
  if (dated.kind === "modern") return s("modern");
  if (dated.kind === "older") return s("older", { age: n(rounded(dated.age, 1000)) });
  const words = said(dated, setup.lab);
  const found = {
    share: formatNumber(100 * dated.share, dated.share < 0.1 ? 1 : 0, locale),
    age: n(words.age),
    error: n(words.error),
  };
  const told = [s(setup.lab ? "lab" : "age", found)];
  const calendar = calibrate(dated.age, dated.age_error);
  if (calendar) {
    // A year is no number of things: "3360", never "3,360".
    const ten = (bp: number) => String(Math.round(yearBc(bp) / 10) * 10);
    const last = calendar.spans[calendar.spans.length - 1];
    told.push(s("calendar", { from: ten(calendar.spans[0].earliest), to: ten(last.latest) }));
  } else told.push(s("no_calendar"));
  return told.join(" ");
}

function CarbonPlay({
  setup,
  firstSeed,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; firstSeed: number; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  /** Steps with their fraction, so that a slow frame loses no time. */
  const [clock, setClock] = useState(0);
  const { who, method, age, grams, fresh_percent, seed, iceman } = setup;
  const counted = useMemo(
    () => run(sampleOf({ who, age, grams, fresh_percent, iceman }), METHODS[method], seed),
    [who, method, age, grams, fresh_percent, seed, iceman],
  );

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((clock + dt * STEPS_PER_S) % PREVIEW_STEPS);
      return;
    }
    const next = Math.min(STEPS, clock + dt * STEPS_PER_S);
    setClock(next);
    onSetup?.({ ...setup, lab: false, steps: Math.floor(next) });
    if (next >= STEPS) setRunning(false);
  });

  /** The setup changed: counted as far as it says, the clock with it. */
  const set = (next: Setup) => {
    setRunning(false);
    setClock(next.steps);
    onSetup?.(next);
  };

  // A check case's "Set it up": its sample counted as long as the case asks, from the page's first seed.
  useCheckSetting("carbon", (setting) => {
    if (preview || !onSetup) return false;
    set(setupFrom(setup, setting, firstSeed));
    return true;
  });

  const shown = preview ? { ...setup, steps: Math.min(STEPS, Math.floor(clock)) } : setup;
  const dated = datedOf(shown, counted);
  const status = useStatus(shown, dated, running);
  const scene = <ClockView setup={shown} counts={counted.counts[shown.steps]} dated={dated} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.carbon.play.${key}`);
  const fresh = { ...setup, steps: 0, lab: false };
  const caption = (key: string) => <figcaption className="text-center text-caption text-muted">{p(key)}</figcaption>;
  /** Run at the end, or after the ETH's value, counts from the start. */
  const go = (on: boolean) => {
    if (on && (setup.lab || setup.steps >= STEPS)) set(fresh);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={setup.steps > 0 && setup.steps < STEPS && !setup.lab}
          />
          <RestartButton disabled={setup.steps === 0 && !setup.lab} onClick={() => set(fresh)} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => {
              set({ ...fresh, seed: Math.floor(Math.random() * 2 ** 32) });
              setRunning(true);
            }}
          />
          {setup.who === "iceman" && (
            <Button size="sm" variant="secondary" onClick={() => set({ ...fresh, lab: true, fresh_percent: 0 })}>
              {p("lab")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <CarbonChoices setup={setup} onChange={(next) => set({ ...fresh, ...next })} />
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            {caption("caption_clock")}
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-2">
            <CalendarChart dated={dated} />
            {caption("caption_calendar")}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CarbonSliders setup={setup} onChange={(next) => set({ ...fresh, ...next })} />
          <CarbonTiles setup={setup} counted={counted} dated={dated} />
        </div>
      </div>
    </WidgetCard>
  );
}
