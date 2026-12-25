import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { BananaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BananaComputed, BananaModel, BananaTrick } from "./banana-sections";
import { DoseLadder, SceneView, timeText } from "./banana-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/banana";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COUNT,
  decays,
  figures,
  HALF_H,
  MASS_G,
  MINUTE_S,
  PERSON_KG,
  SEED,
  type BananaFigures,
  type Meal,
} from "./simulate/banana";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** After the meal the clock passes so many of the surplus's half-times a second, and stops after so many. */
const HALVES_S = 0.5;
const LAST_HALVES = 8;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Where the clock stands: the second of the counted minute, which minute, and the half-times since the meal. */
interface Moment {
  clock: number;
  seed: number;
  halves: number | null;
}

const START: Moment = { clock: 0, seed: SEED, halves: null };

const isOver = ({ clock, halves }: Moment) => (halves === null ? clock >= MINUTE_S : halves >= LAST_HALVES);

function step(was: Moment, dt: number): Moment {
  if (was.halves === null) return { ...was, clock: Math.min(MINUTE_S, was.clock + dt) };
  // The person ticks on, minute after minute.
  const halves = Math.min(LAST_HALVES, was.halves + dt * HALVES_S);
  return { ...was, clock: (was.clock + dt) % MINUTE_S, halves };
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    locale,
    p: (key: string, o?: Record<string, string>) => t(`experiments.banana.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * How radioactive a banana is (`experiments.banana`): the potassium atoms that decay in bananas on a plate and in the person
 * who eats them, and the dose the meal adds, beside others, from the browser port (`simulate/banana.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BananaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.banana as BananaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="banana"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.banana.at.plate")}</p>
          <p>{t("experiments.banana.at.eat")}</p>
        </>
      }
      whatHappens={<BananaModel />}
      computed={<BananaComputed />}
      sweetSpot={<BananaTrick meal={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BananaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The banana and the person ticking away, for the overview. */
export function BananaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.banana as BananaRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Meal } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(5);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % MINUTE_S));
  return <SceneView meal={start} clock={clock} seed={SEED} halves={null} />;
}

/** What the reader is told once the clock stands: what was counted, or what is left of the surplus and what it did. */
function useStatus(meal: Meal, shown: BananaFigures, moment: Moment, running: boolean): string {
  const { p, n, locale } = useWords();
  const { clock, seed, halves } = moment;
  if (halves !== null) {
    if (running) return p("status.leaving");
    return p("status.eaten", {
      time: timeText(halves * meal.half_h * 3600, locale),
      left: formatSig(100 * 2 ** -halves, locale, 2),
      like: timeText(shown.like_own_s, locale),
    });
  }
  if (running) return p("status.running");
  if (clock === 0) return p("status.start", { plate: n(shown.plate_bq, 0), person: n(shown.body_bq, 0) });
  const count = decays(shown.plate_bq, seed).filter((time) => time <= clock).length;
  return p("status.counted", {
    seconds: n(clock, 1),
    count: n(count, 0),
    mean: n(shown.plate_bq * clock, 0),
  });
}

function BananaSliders({ meal, onMeal }: { meal: Meal; onMeal: (change: Partial<Meal>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("count")}
        unit=""
        value={meal.count}
        min={COUNT[0]}
        max={COUNT[1]}
        step={1}
        digits={0}
        onChange={(v) => onMeal({ count: Math.round(clamp(v, COUNT)) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={meal.mass_g}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={1}
        digits={0}
        marks={[118]}
        hint={p("mass_hint")}
        onChange={(v) => onMeal({ mass_g: clamp(v, MASS_G) })}
      />
      <SliderField
        label={p("person_kg")}
        unit="kg"
        value={meal.person_kg}
        min={PERSON_KG[0]}
        max={PERSON_KG[1]}
        step={1}
        digits={0}
        hint={p("person_hint")}
        onChange={(v) => onMeal({ person_kg: clamp(v, PERSON_KG) })}
      />
      <SliderField
        label={p("half")}
        unit="h"
        value={meal.half_h}
        min={HALF_H[0]}
        max={HALF_H[1]}
        step={1}
        digits={0}
        log
        marks={[5, 720]}
        hint={p("half_hint")}
        onChange={(v) => onMeal({ half_h: clamp(v, HALF_H) })}
      />
    </>
  );
}

function BananaTiles({ shown }: { shown: BananaFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "plate", label: p("plate_tile"), value: shown.plate_bq, digits: 1, unit: "Bq" },
        { key: "body", label: p("body_tile"), value: shown.body_bq, digits: 0, unit: "Bq" },
        { key: "potassium", label: p("potassium_tile"), value: shown.plate_g, digits: 2, unit: "g" },
        { key: "own", label: p("own_tile"), value: shown.body_g, digits: 0, unit: "g" },
        { key: "k40", label: p("k40_tile"), value: shown.body_k40_mg, digits: 0, unit: "mg" },
        { key: "extra", label: p("extra_tile"), value: shown.extra_usv * 1000, digits: 2, unit: "nSv" },
      ]}
    />
  );
}

function BananaPlay({ start }: { start: Meal }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const [meal, setMeal] = useState<Meal>(start);
  const [moment, setMoment] = useState<Moment>(START);
  const shown = figures(meal);
  const eaten = moment.halves !== null;
  const over = isOver(moment);
  const running = wanted && !over;
  const status = useStatus(meal, shown, moment, running);

  useFrameLoop(running, (dt) => setMoment((was) => step(was, dt)));

  /** A setting moved. Other bananas tick otherwise, so their count begins anew. */
  const change = (part: Partial<Meal>) => {
    setMeal((was) => ({ ...was, ...part }));
    if (part.count !== undefined || part.mass_g !== undefined) {
      setMoment((was) => (was.halves === null ? { ...was, clock: 0 } : was));
    }
  };
  /** Full plate, and the next minute: other moments, the same mean. */
  const restart = () => setMoment((was) => ({ ...START, seed: was.seed + 1 }));
  const eat = () => {
    setMoment((was) => ({ ...was, halves: 0 }));
    setRunning(true);
  };
  const run = (next: boolean) => {
    if (next && over) restart();
    setRunning(next);
  };
  useCheckSetting("banana", (setting) => {
    setMeal({
      mass_g: settingNumber(setting, "mass_g", meal.mass_g),
      count: settingNumber(setting, "count", meal.count),
      person_kg: settingNumber(setting, "person_kg", meal.person_kg),
      half_h: settingNumber(setting, "half_h", meal.half_h),
    });
    setMoment(START);
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={(eaten || moment.clock > 0) && !over} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button size="sm" disabled={eaten} onClick={eat}>
            {p("eat")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView meal={meal} {...moment} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <DoseLadder shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.banana.ladder.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BananaSliders meal={meal} onMeal={change} />
          <BananaTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
