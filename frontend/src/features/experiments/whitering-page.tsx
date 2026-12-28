import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WhiteringRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/whitering";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LONGEST_CM,
  SHORTEST_CM,
  STRONGEST_HPA,
  WEAKEST_HPA,
  drift,
  figures,
  pictureAt,
  type Drift,
  type RingFigures,
  type Tube,
} from "./simulate/whitering";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WhiteringComputed, WhiteringModel, WhiteringTrick } from "./whitering-sections";
import { useRingTime } from "./whitering-time";
import { RingChart, TubeView } from "./whitering-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.whitering.play.status",
  widest: {
    before: { time: "000" },
    to_hcl: { time: "000.0" },
  },
};

/** The film: how long it takes to the first ring, s, how long it rests there, so that the ring's appearing can
 *  be read, and by how much the tube's clock then grows a second. */
const FILM = { first: 6, hold: 2, growth: 0.3 } as const;
/** The preview: a loop starts so long after the start and rests so long at its end, s. */
const PREVIEW = { from: 2, rest: 3 } as const;
/** Under which way in a twentieth of the time the ring "hardly moves". */
const STANDS = 0.0002;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The white ring in the tube (`experiments.whitering`): ammonia and hydrogen chloride from the two ends of
 * a tube full of air, from the browser port (`simulate/whitering.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WhiteringPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whitering as WhiteringRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="whitering"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whitering.at.tube")}</p>
          <p>{t("experiments.whitering.at.page")}</p>
        </>
      }
      whatHappens={<WhiteringModel />}
      computed={<WhiteringComputed />}
      sweetSpot={<WhiteringTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhiteringPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The gases meeting and the ring wandering to its last place, again and again, for the overview. */
export function WhiteringPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whitering as WhiteringRequest | undefined;
  return start ? <WhiteringPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The tube's time after `clock` seconds of film: evenly to the first ring, a rest, then faster and faster. */
function tubeSeconds(clock: number, first: number, end: number): number {
  if (clock < FILM.first) return (first * clock) / FILM.first;
  return Math.min(end, first * Math.exp(FILM.growth * Math.max(0, clock - FILM.first - FILM.hold)));
}

/** The film's length, s. */
const filmLength = (first: number, end: number) => FILM.first + FILM.hold + Math.log(end / first) / FILM.growth;

/** Which sentence the reader is told. */
function stateOf(course: Drift, seconds: number, first: number, done: boolean): string {
  if (seconds < first) return "before";
  if (done) return "rest";
  if (seconds === first) return "first";
  const way = pictureAt(course, seconds * 1.05).share - pictureAt(course, seconds).share;
  if (Math.abs(way) < STANDS) return "stands";
  return way > 0 ? "to_hcl" : "to_nh3";
}

function WhiteringSliders({ tube, onChange }: { tube: Tube; onChange: (next: Partial<Tube>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whitering.play.${key}`);
  const source = (key: "nh3_hpa" | "hcl_hpa", label: string) => (
    <SliderField
      label={p(label)}
      unit="hPa"
      value={tube[key]}
      min={WEAKEST_HPA}
      max={STRONGEST_HPA}
      step={1}
      digits={tube[key] < 10 ? 1 : 0}
      log
      hint={p(`${label}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(v, WEAKEST_HPA, STRONGEST_HPA) })}
    />
  );
  return (
    <>
      {source("nh3_hpa", "nh3")}
      {source("hcl_hpa", "hcl")}
      <SliderField
        label={p("length")}
        unit="cm"
        value={tube.length_cm}
        min={SHORTEST_CM}
        max={LONGEST_CM}
        step={5}
        digits={0}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_cm: clamp(v, SHORTEST_CM, LONGEST_CM) })}
      />
    </>
  );
}

function WhiteringTiles({ tube, shown }: { tube: Tube; shown: RingFigures }) {
  const { t } = useTranslation();
  const time = useRingTime();
  const p = (key: string) => t(`experiments.whitering.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "first",
          label: p("first_place"),
          value: shown.first_share * tube.length_cm,
          digits: 1,
          unit: "cm",
          note: time(shown.first_s),
        },
        { key: "last", label: p("last_place"), value: shown.last_share * tube.length_cm, digits: 1, unit: "cm" },
        { key: "ways", label: p("ways"), value: shown.ways, digits: 2 },
        { key: "speeds", label: p("speeds"), value: shown.speed_ratio, digits: 2 },
        { key: "diffusivities", label: p("diffusivities"), value: shown.diffusivity_ratio, digits: 2 },
        {
          key: "flown",
          label: p("flown"),
          value: shown.flown_km,
          digits: shown.flown_km < 100 ? 1 : 0,
          unit: "km",
        },
      ]}
    />
  );
}

function WhiteringPlay({ start, preview = false, paused = false }: { start: WhiteringRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useRingTime();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tube, setTube] = useState<Tube>(start);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const course = useMemo(() => drift(tube), [tube]);
  const shown = figures(tube);
  const end = course.seconds[course.seconds.length - 1];
  const length = filmLength(shown.first_s, end);
  const done = clock >= length;

  useFrameLoop(running && (preview || !done), (dt) => {
    const next = clock + dt;
    if (preview && next > length + PREVIEW.rest) setClock(PREVIEW.from);
    else setClock(next);
  });

  // A check case's "Set it up": the sources and the tube, at the first ring.
  useCheckSetting("whitering", (setting) => {
    if (preview) return false;
    setTube({
      nh3_hpa: settingNumber(setting, "nh3_hpa", tube.nh3_hpa),
      hcl_hpa: settingNumber(setting, "hcl_hpa", tube.hcl_hpa),
      length_cm: settingNumber(setting, "length_cm", tube.length_cm),
    });
    setRunning(false);
    setClock(FILM.first);
    return true;
  });

  const seconds = done ? end : tubeSeconds(clock, shown.first_s, end);
  const picture = pictureAt(course, seconds);
  const scene = (
    <TubeView
      tube={tube}
      shown={shown}
      profile={picture.profile}
      ring={seconds < shown.first_s ? null : picture.share}
      seconds={seconds}
      clock={clock}
    />
  );
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.whitering.play.${key}`, o);
  const cm = (share: number) => formatNumber(share * tube.length_cm, 1, locale);
  /** To a moment of the film, held there. */
  const show = (moment: number) => {
    setRunning(false);
    setClock(moment);
  };
  /** Run at the film's end starts it anew. */
  const run = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => show(FILM.first)}>
            {p("to_first")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => show(length)}>
            {p("to_last")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RingChart tube={tube} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.whitering.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>
            {p(`status.${stateOf(course, seconds, shown.first_s, done)}`, {
              time: time(seconds),
              cm: cm(picture.share),
              other: cm(1 - picture.share),
            })}
          </StatusLine>
          <WhiteringSliders tube={tube} onChange={(next) => setTube({ ...tube, ...next })} />
          <WhiteringTiles tube={tube} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
