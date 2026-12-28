import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { RopeearthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ropeearth";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { asLength, lengthText } from "./ropeearth-length";
import { RopeearthComputed, RopeearthModel, RopeearthTrick } from "./ropeearth-sections";
import { HeightChart, RopeView } from "./ropeearth-views";
import { EXTRA_M, figures, LIFTS, RADIUS_M, type Ball, type Lift, type Setup } from "./simulate/ropeearth";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const BALLS = Object.keys(RADIUS_M) as Ball[];
/** How long the preview shows each ball, s. */
const SHOWS_S = 2.2;

/** The added rope as the field shows it: whole millimetres within the slider's range. */
const rounded = (metres: number) => Math.round(1000 * Math.min(EXTRA_M[1], Math.max(EXTRA_M[0], metres))) / 1000;

/**
 * One more metre of rope round the Earth (`experiments.ropeearth`): a rope round a ball, a little too long, raised evenly or pulled up at one
 * point, from the browser port (`simulate/ropeearth.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing moves by itself on the page; only the preview goes from ball to ball.
 */
export function RopeearthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ropeearth as RopeearthRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ropeearth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ropeearth.at.rope")}</p>
          <p>{t("experiments.ropeearth.at.page")}</p>
        </>
      }
      whatHappens={<RopeearthModel />}
      computed={<RopeearthComputed />}
      sweetSpot={<RopeearthTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RopeearthPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same metre round one ball after another, evenly and then pulled up, for the overview. */
export function RopeearthPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ropeearth as RopeearthRequest | undefined;
  return start ? <RopeearthTour start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The preview's picture: from the start's ball on, all of them raised evenly, then all pulled up at one point. */
function RopeearthTour({ start, preview, paused }: { start: RopeearthRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused, initially: false });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((now) => (now + dt) % (SHOWS_S * BALLS.length * LIFTS.length)));
  const shown = Math.floor(seconds / SHOWS_S);
  const ball = BALLS[(BALLS.indexOf(start.ball) + shown) % BALLS.length];
  return <RopeView setup={{ ...start, ball, lift: LIFTS[Math.floor(shown / BALLS.length) % LIFTS.length] }} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    ball: BALLS.find((ball) => ball === setting.ball) ?? current.ball,
    extra_m: settingNumber(setting, "extra_m", current.extra_m),
    lift: LIFTS.find((lift) => lift === setting.lift) ?? current.lift,
  };
}

/** The ball, the added rope and how it is raised. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ropeearth.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("lift")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.lift}
        onChange={(lift: Lift) => onChange({ lift })}
        options={LIFTS.map((lift) => ({ value: lift, label: p(`lifts.${lift}`) }))}
      />
      <ToggleGroup
        label={p("ball")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.ball}
        onChange={(ball: Ball) => onChange({ ball })}
        options={BALLS.map((ball) => ({ value: ball, label: p(`balls.${ball}`) }))}
      />
      <SliderField
        label={p("extra")}
        unit="m"
        value={setup.extra_m}
        min={EXTRA_M[0]}
        max={EXTRA_M[1]}
        step={0.001}
        digits={3}
        log
        marks={[1]}
        hint={p("extra_hint")}
        onChange={(v) => onChange({ extra_m: rounded(v) })}
      />
    </>
  );
}

function RopeearthPlay({ start }: { start: RopeearthRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);

  // A check case's "Set it up": its ball, its rope and how it is raised.
  useCheckSetting("ropeearth", (setting) => {
    setSetup((now) => setupFrom(now, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.ropeearth.play.${key}`);
  const tile = (key: string, metres: number) => ({ key, label: p(`tiles.${key}`), ...asLength(metres) });
  const words: Record<string, string> = {
    ball: p(`balls.${setup.ball}`),
    extra: `${formatSig(setup.extra_m, locale)}\u00a0m`,
    height: lengthText(shown.height_m, locale),
    touch: lengthText(shown.touch_m, locale),
  };
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RopeView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <HeightChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.ropeearth.play.status.${setup.lift}`, words)}
          </p>
          <Controls setup={setup} onChange={(next) => setSetup((now) => ({ ...now, ...next }))} />
          <Figures
            tiles={[
              tile("girth", shown.girth_m),
              tile("even", shown.even_m),
              tile("point", shown.pulled_m),
              tile("touch", shown.touch_m),
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
