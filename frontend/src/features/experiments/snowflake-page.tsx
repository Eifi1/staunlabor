import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SnowflakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/snowflake";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { GIVEN, MOST_UNEVEN_PCT, MOST_VAPOUR, type Air } from "./simulate/snowflake";
import { useFlake, type FlakeRun, type FlakeShown } from "./snowflake-run";
import { SnowflakeComputed, SnowflakeModel, SnowflakeTrick } from "./snowflake-sections";
import { FlakeView, ReachChart } from "./snowflake-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock takes the flake on so many times a second. */
const GOES_S = 15;
/** In a hurry, so many goes a time: in the driest air a tenth of a second's work. */
const HURRY = 15;
/** The words for the three amounts from outside the plane. */
const GIVEN_NAMES = ["little", "some", "much"] as const;
const [LITTLE, , MUCH] = GIVEN;
/** The preview: a broad core, then arms from this size on, then a fern; each stands so long, s. */
const PREVIEW_CORE = 12;
const PREVIEW_REST_S = 3;

const clamp = (v: number, most: number) => Math.min(most, Math.max(0, v));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * The snowflake (`experiments.snowflake`): Reiter's rule on a grid of hexagons, one grain of ice
 * in humid air, and a weather the visitor changes while it grows. From the browser port
 * (`simulate/snowflake.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function SnowflakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.snowflake as SnowflakeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="snowflake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.snowflake.at.flake")}</p>
          <p>{t("experiments.snowflake.at.play")}</p>
        </>
      }
      whatHappens={<SnowflakeModel />}
      computed={<SnowflakeComputed />}
      sweetSpot={<SnowflakeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SnowflakePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A flake with a broad core and arms, and a fern, one after the other, for the overview. */
export function SnowflakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.snowflake as SnowflakeRequest | undefined;
  return start ? <PreviewFlake start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewFlake({ start, paused }: { start: SnowflakeRequest; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const broad = { ...airOf(start), added: MUCH };
  const flake = useFlake(broad, start.seed);
  const waited = useRef(0);
  /** Whether the flake now growing began broad. */
  const [cored, setCored] = useState(true);
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    const { done, look, air } = flake.shown;
    if (waited.current < (done ? PREVIEW_REST_S : 1 / GOES_S)) return;
    waited.current = 0;
    if (done) {
      flake.begin(cored ? { ...broad, added: LITTLE } : broad, start.seed);
      setCored(!cored);
    } else if (cored && air.added === MUCH && look.arms[0] >= PREVIEW_CORE) flake.add(LITTLE);
    else flake.advance();
  });
  return <FlakeView shown={flake.shown} />;
}

function airOf({ vapour, added, uneven_pct }: SnowflakeRequest): Air {
  return { vapour, added, uneven_pct };
}

/** Whether the ice is a full hexagon: every cell up to its corners, none beyond. */
const isHexagon = (ice: number, arm: number) => ice === 1 + 3 * arm * (arm + 1);

/** What the reader is told of the flake; while it grows, without a number that runs. */
function flakeStatus(s: Say, { look, done }: FlakeShown, running: boolean, locale: string): string {
  if (running) return s("growing");
  if (look.ice === 1) return s("grain");
  const n = (v: number) => formatNumber(v, 0, locale);
  const [low, high] = [Math.min(...look.arms), Math.max(...look.arms)];
  const counted = s("counted", { ice: n(look.ice), steps: n(look.steps) });
  let form: string;
  if (isHexagon(look.ice, high)) form = s("hexagon", { arm: n(high) });
  else if (look.alike_pct === 100) form = s("alike", { arm: n(high) });
  else {
    // Rounded down, or a flake with one cell astray would be told as alike by 100 %.
    const share = n(Math.floor(look.alike_pct));
    form =
      low === high ? s("unlike_same", { arm: n(high), share }) : s("unlike", { low: n(low), high: n(high), share });
  }
  return [counted, form, ...(done ? [s("done")] : [])].join(" ");
}

/** The weather, the status and the figures. More from outside goes to the flake as it stands, or, once it is
 *  done, to the next. */
function Controls({
  flake,
  running,
  begin,
}: {
  flake: FlakeRun;
  running: boolean;
  begin: (change: Partial<Air>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { shown } = flake;
  const { air, look } = shown;
  const p: Say = (key, o) => t(`experiments.snowflake.play.${key}`, o);
  return (
    <>
      <ToggleGroup
        label={p("given")}
        labelPlacement="above"
        size="sm"
        value={String(air.added)}
        onChange={(next: string) => (shown.done ? begin({ added: Number(next) }) : flake.add(Number(next)))}
        options={GIVEN.map((added, k) => ({ value: String(added), label: p(GIVEN_NAMES[k]) }))}
      />
      <p className="text-caption text-muted">{p("given_hint")}</p>
      <SliderField
        label={p("vapour")}
        unit=""
        value={air.vapour}
        min={0}
        max={MOST_VAPOUR}
        step={0.1}
        digits={1}
        hint={p("vapour_hint")}
        onChange={(v) => begin({ vapour: clamp(Math.round(100 * v) / 100, MOST_VAPOUR) })}
      />
      <SliderField
        label={p("uneven")}
        unit="%"
        value={air.uneven_pct}
        min={0}
        max={MOST_UNEVEN_PCT}
        step={1}
        digits={0}
        hint={p("uneven_hint")}
        onChange={(v) => begin({ uneven_pct: clamp(Math.round(v), MOST_UNEVEN_PCT) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {flakeStatus((key, o) => p(`status.${key}`, o), shown, running, locale)}
      </p>
      <Figures
        tiles={[
          { key: "steps", label: p("steps"), value: look.steps, digits: 0 },
          { key: "ice", label: p("ice"), value: look.ice, digits: 0 },
          { key: "longest", label: p("longest"), value: Math.max(...look.arms), digits: 0, unit: p("cells") },
          { key: "shortest", label: p("shortest"), value: Math.min(...look.arms), digits: 0, unit: p("cells") },
          { key: "share", label: p("share"), value: look.alike_pct, digits: 0, unit: "%", note: p("share_note") },
        ]}
      />
    </>
  );
}

function SnowflakePlay({ start }: { start: SnowflakeRequest }) {
  const { t } = useTranslation();
  const flake = useFlake(airOf(start), start.seed);
  const { shown } = flake;
  const { running, setRunning } = useRunning({});
  const [hurry, setHurry] = useState(false);
  const waited = useRef(0);
  const stop = () => {
    setRunning(false);
    setHurry(false);
  };

  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < 1 / GOES_S) return;
    waited.current = 0;
    if (shown.done) stop();
    else flake.advance(hurry ? HURRY : 1);
  });

  /** Another air is another flake, grown from its grain. */
  const begin = (change: Partial<Air>, seed = shown.seed) => {
    flake.begin({ ...shown.air, ...change }, seed);
    setHurry(false);
    setRunning(true);
  };

  // A check case's "Set it up": its air and its steps, standing.
  useCheckSetting("snowflake", (setting) => {
    stop();
    const air: Air = {
      vapour: settingNumber(setting, "vapour", shown.air.vapour),
      added: settingNumber(setting, "added", shown.air.added),
      uneven_pct: settingNumber(setting, "uneven_pct", shown.air.uneven_pct),
    };
    flake.begin(air, shown.seed, settingNumber(setting, "steps", 0));
    return true;
  });

  const p = (key: string) => t(`experiments.snowflake.play.${key}`);
  const caption = "text-center text-caption text-muted";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              if (!next) stop();
              else if (shown.done) begin({});
              else setRunning(true);
            }}
            started={!shown.done && shown.look.steps > 0}
          />
          <RestartButton
            onClick={() => {
              stop();
              flake.begin(shown.air, shown.seed);
            }}
            disabled={shown.look.steps === 0}
          />
          <Button
            size="sm"
            disabled={shown.done || hurry}
            onClick={() => {
              setHurry(true);
              setRunning(true);
            }}
          >
            {p("finish")}
          </Button>
          <IconAction
            icon={Dices}
            label={p("other_air")}
            variant="secondary"
            disabled={shown.air.uneven_pct === 0}
            onClick={() => begin({}, (shown.seed + 1) % 2 ** 32)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FlakeView shown={shown} />
            <figcaption className={caption}>{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ReachChart shown={shown} />
            <figcaption className={caption}>{t("experiments.snowflake.chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls flake={flake} running={running} begin={begin} />
        </div>
      </div>
    </WidgetCard>
  );
}
