import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DeadballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/deadball";
import { DeadballComputed, DeadballModel, DeadballTrick } from "./deadball-sections";
import { BalanceView, NeedChart, SceneView } from "./deadball-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, film, STEP_S, type DeadballFigures, type Setup } from "./simulate/deadball";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The swing is shown this many times slower than in truth. */
const SLOW = 4;
/** How long the preview stays at the end, in seconds shown, before it begins anew. */
const PREVIEW_REST_S = 2;
const NBSP = "\u00a0";

/** The greatest start height, cm: the strings are 30 cm long, and there the balls start out level. */
const MOST_DROP_CM = 30;

type Pair = "real" | "ideal";
const IDEAL = { live: 1, dead: 0 } as const;

/**
 * The two equal balls (`experiments.deadball`): the reader lets both swing against a block and sees which block tips, from the browser port
 * (`simulate/deadball.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DeadballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.deadball as DeadballRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="deadball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.deadball.at.balls")}</p>
          <p>{t("experiments.deadball.at.page")}</p>
        </>
      }
      whatHappens={<DeadballModel />}
      computed={<DeadballComputed />}
      sweetSpot={<DeadballTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DeadballPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both balls swing against their blocks, again and again, for the overview. */
export function DeadballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.deadball as DeadballRequest | undefined;
  if (!start) return <PreviewPending />;
  return <DeadballPlay start={start} preview paused={paused} />;
}

/** Which sentence tells how it ended: which blocks tip, and whether a ball's needed start is one that can be set here. */
function outcomeOf({ live, dead }: DeadballFigures) {
  const reachable = (needed_cm: number) => needed_cm < MOST_DROP_CM;
  if (dead.tips) return "both";
  if (live.tips) return reachable(dead.needed_cm) ? "live" : "live_out";
  if (reachable(dead.needed_cm)) return "none";
  return reachable(live.needed_cm) ? "none_half" : "none_out";
}

/** The question until both balls have done their part, then which block tips and what each ball gave it, in the model. */
function useStatus(setup: Setup, shown: DeadballFigures, ended: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number, unit: string) => `${formatNumber(value, digits, locale)}${NBSP}${unit}`;
  const key = ended ? outcomeOf(shown) : "ready";
  return t(`experiments.deadball.play.status.${key}`, {
    drop: n(setup.drop_cm, 0, "cm"),
    speed: n(shown.speed_m_s, 1, "m/s"),
    live: n(shown.live.push_mns, 1, "mN·s"),
    dead: n(shown.dead.push_mns, 1, "mN·s"),
    live_need: n(shown.live.needed_cm, 1, "cm"),
    dead_need: n(shown.dead.needed_cm, 1, "cm"),
    most: n(MOST_DROP_CM, 0, "cm"),
  });
}

/** The sliders: what is set, its ends, step and digits. Their words stand under the same names. */
const SLIDERS = [
  { key: "drop_cm", unit: "cm", min: 2, max: MOST_DROP_CM, step: 1, digits: 0 },
  { key: "live", unit: "", min: 0.3, max: 1, step: 0.01, digits: 2 },
  { key: "dead", unit: "", min: 0, max: 0.3, step: 0.01, digits: 2 },
  { key: "width_cm", unit: "cm", min: 2, max: 7, step: 0.1, digits: 1 },
  { key: "block_g", unit: "g", min: 200, max: 1000, step: 10, digits: 0 },
  { key: "ball_g", unit: "g", min: 10, max: 60, step: 1, digits: 0 },
] as const;

function DeadballSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SLIDERS.map(({ key, ...slider }) => (
        <SliderField
          key={key}
          label={t(`experiments.deadball.play.${key}`)}
          hint={t(`experiments.deadball.play.${key}_hint`)}
          value={setup[key]}
          onChange={(value) => onChange({ ...setup, [key]: Math.min(slider.max, Math.max(slider.min, value)) })}
          {...slider}
        />
      ))}
    </>
  );
}

function DeadballTiles({ shown }: { shown: DeadballFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.deadball.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 2, unit: "m/s" },
        { key: "ratio", label: p("ratio"), value: shown.push_ratio, digits: 2, unit: "×" },
        { key: "live_need", label: p("live_need"), value: shown.live.needed_cm, digits: 1, unit: "cm" },
        { key: "dead_need", label: p("dead_need"), value: shown.dead.needed_cm, digits: 1, unit: "cm" },
        { key: "times", label: p("times"), value: shown.drop_ratio, digits: 1, unit: "×" },
        { key: "tip", label: p("tip"), value: shown.tip_mj, digits: 1, unit: "mJ" },
        { key: "strike", label: p("strike"), value: shown.strike_cm, digits: 1, unit: "cm" },
        { key: "answers", label: p("answers"), value: shown.answers_g, digits: 0, unit: "g" },
      ]}
    />
  );
}

/** Which of the two pairs of balls is set, if either. */
function pairOf(setup: Setup, start: Setup): Pair | "" {
  const is = (pair: Pick<Setup, "live" | "dead">) => setup.live === pair.live && setup.dead === pair.dead;
  return is(start) ? "real" : is(IDEAL) ? "ideal" : "";
}

function DeadballPlay({ start, preview = false, paused = false }: { start: DeadballRequest } & PreviewMode) {
  const { t } = useTranslation();
  // It waits for the reader: letting go is his.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  const [elapsed, setElapsed] = useState(0);
  const shown = figures(setup);
  const films = useMemo(() => ({ live: film(setup, "live"), dead: film(setup, "dead") }), [setup]);
  const last = Math.max(films.live.ball.length, films.dead.ball.length) - 1;
  const step = Math.min(last, Math.round(elapsed / STEP_S));
  const ended = step >= last;
  const status = useStatus(setup, shown, ended);

  useFrameLoop(running && (preview || !ended), (dt) =>
    setElapsed((before) => {
      const next = before + dt / SLOW;
      return preview && next > last * STEP_S + PREVIEW_REST_S / SLOW ? 0 : next;
    }),
  );

  /** Other balls or another block: both balls are held up again. */
  const change = (next: Setup) => {
    setRunning(false);
    setElapsed(0);
    setSetup(next);
  };

  // A check case's "Set it up": at its end, where the page says what came of it.
  useCheckSetting("deadball", (setting) => {
    if (preview) return false;
    change({
      drop_cm: settingNumber(setting, "drop_cm", setup.drop_cm),
      ball_g: settingNumber(setting, "ball_g", setup.ball_g),
      width_cm: settingNumber(setting, "width_cm", setup.width_cm),
      block_g: settingNumber(setting, "block_g", setup.block_g),
      live: settingNumber(setting, "live", setup.live),
      dead: settingNumber(setting, "dead", setup.dead),
    });
    setElapsed(Infinity);
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} films={films} step={step} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.deadball.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            started={step > 0}
            disabled={ended}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => setElapsed(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("pair")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pairOf(setup, start)}
            onChange={(chosen: string) => {
              const { live, dead } = chosen === "ideal" ? IDEAL : start;
              if (chosen) change({ ...setup, live, dead });
            }}
            options={(["real", "ideal"] as const).map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BalanceView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.deadball.balance.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <NeedChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.deadball.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DeadballSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DeadballTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
