import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HalfmoonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/halfmoon";
import { ExhibitFrame } from "./exhibit-frame";
import { HalfmoonComputed, HalfmoonModel, HalfmoonTrick } from "./halfmoon-sections";
import { GrainsView, MonthChart, SceneView, percent } from "./halfmoon-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { MOST_DAY, figures, type HalfmoonFigures, type Night } from "./simulate/halfmoon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.halfmoon.play.status",
  widest: {
    before: { lit: "000", moon: "0.0" },
    surge: { extra: "00" },
    after: { days: "00.0", lit: "000", moon: "0.0" },
  },
};

/** How many days pass in a second while the month runs. */
const DAYS_A_SECOND = 1.5;
/** From this factor on the surge is told: a thousandth is the least the status line can write. */
const SHOWN_SURGE = 1.001;

const clamp = (day: number) => Math.min(MOST_DAY, Math.max(-MOST_DAY, day));

/**
 * Half full is not half as bright (`experiments.halfmoon`): the moon from twelve days before full moon to twelve after,
 * what is lit of it and what light it gives, and the grains that hide their shadows, from the browser port
 * (`simulate/halfmoon.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HalfmoonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.halfmoon as HalfmoonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="halfmoon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.halfmoon.at.sky")}</p>
          <p>{t("experiments.halfmoon.at.page")}</p>
        </>
      }
      whatHappens={<HalfmoonModel />}
      computed={<HalfmoonComputed />}
      sweetSpot={<HalfmoonTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HalfmoonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The month running round and round from the half moon on, for the overview. */
export function HalfmoonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.halfmoon as HalfmoonRequest | undefined;
  return start ? <HalfmoonLoop start={start} paused={paused} /> : <PreviewPending />;
}

function HalfmoonLoop({ start, paused }: { start: Night; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [day, setDay] = useState(start.day);
  useFrameLoop(running, (dt) =>
    setDay((now) => {
      const next = now + dt * DAYS_A_SECOND;
      return next > MOST_DAY ? -MOST_DAY : next;
    }),
  );
  return <SceneView shown={figures({ day })} />;
}

/** The night in words: before or after full moon, what is lit and what light it gives; near full moon the surge too. */
function useStatus(day: number, shown: HalfmoonFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.halfmoon.play.status.${key}`, values);
  const values = {
    days: formatNumber(Math.abs(day), 1, locale),
    lit: percent(shown.lit, locale),
    moon: percent(shown.moon, locale),
  };
  const extra = { extra: percent(shown.surge - 1, locale) };
  if (values.days === formatNumber(0, 1, locale)) return s("full", extra);
  const night = s(day < 0 ? "before" : "after", values);
  return shown.surge >= SHOWN_SURGE ? `${night} ${s("surge", extra)}` : night;
}

/** The nights with a button of their own: the waxing half moon, the night of half the light, full moon. */
function HalfmoonNights({
  start,
  shown,
  onDay,
}: {
  start: Night;
  shown: HalfmoonFigures;
  onDay: (day: number) => void;
}) {
  const { t } = useTranslation();
  const nights = [
    { key: "half", day: start.day },
    { key: "half_light", day: -shown.half_day },
    { key: "full", day: 0 },
  ];
  return (
    <>
      {nights.map(({ key, day }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onDay(day)}>
          {t(`experiments.halfmoon.play.night_${key}`)}
        </Button>
      ))}
    </>
  );
}

function HalfmoonTiles({ shown }: { shown: HalfmoonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.halfmoon.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "phase", label: p("phase"), value: Math.abs(shown.phase_deg), digits: 0, unit: "°" },
        { key: "patch", label: p("patch"), value: 100 * shown.patch, digits: 0, unit: "%", note: p("patch_note") },
        { key: "surge", label: p("surge"), value: 100 * (shown.surge - 1), digits: 0, unit: "%" },
        { key: "lux", label: p("lux"), value: shown.lux, digits: 3, unit: "lx", note: p("lux_note") },
      ]}
    />
  );
}

function HalfmoonPlay({ start }: { start: Night }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [day, setDay] = useState(start.day);
  const shown = useMemo(() => figures({ day }), [day]);
  const status = useStatus(day, shown);
  const p = (key: string) => t(`experiments.halfmoon.play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = Math.min(MOST_DAY, day + dt * DAYS_A_SECOND);
    setDay(next);
    if (next >= MOST_DAY) setRunning(false);
  });

  /** To a night, and stay there. */
  const goTo = (next: number) => {
    setRunning(false);
    setDay(clamp(next));
  };
  /** On from where it is; at the end from the first night again. */
  const go = (on: boolean) => {
    if (on && day >= MOST_DAY) setDay(-MOST_DAY);
    setRunning(on);
  };

  // A check case's "Set it up": its night.
  useCheckSetting("halfmoon", (setting) => {
    goTo(settingNumber(setting, "day", day));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={day !== start.day && day < MOST_DAY} />
          <RestartButton onClick={() => setDay(start.day)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <HalfmoonNights start={start} shown={shown} onDay={goTo} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <GrainsView phase={shown.phase_deg} label={t("experiments.halfmoon.view_grains")} />
            <figcaption className="text-center text-caption text-muted">{p("grains_caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <MonthChart day={day} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.halfmoon.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("day")}
              unit="d"
              value={day}
              min={-MOST_DAY}
              max={MOST_DAY}
              step={0.1}
              digits={2}
              marks={[start.day, 0, -start.day]}
              hint={p("day_hint")}
              onChange={goTo}
            />
          </div>
          <HalfmoonTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
