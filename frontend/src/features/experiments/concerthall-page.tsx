import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ConcerthallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/concerthall";
import { ConcerthallComputed, ConcerthallModel, ConcerthallTrick } from "./concerthall-sections";
import { HallView, KIND_HUE, PICTURES } from "./concerthall-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FOCUS_DB,
  HEIGHT_M,
  lastSeatM,
  LENGTH_M,
  REVERB_S,
  SEAT_M,
  SOUND_M_S,
  WIDTH_M,
  type Hall,
  type HallFigures,
} from "./simulate/concerthall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sound flies this many times slower than it does. */
const SLOWER = 25;
/** After the last reflection the picture stands this long, ms of the sound's time, then the next clap. */
const PAUSE_MS = 60;
/** The preview's first picture, ms after the clap: the sound between the walls. */
const PREVIEW_AT = 45;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The bounds of every slider; the seat's end is the hall's too. */
const seatBounds = (length: number): [number, number] => [SEAT_M[0], Math.min(SEAT_M[1], lastSeatM(length))];
/** A hall within the sliders, its seat within the hall. */
function fitted(h: Hall): Hall {
  const length_m = clamp(h.length_m, LENGTH_M);
  return {
    length_m,
    width_m: clamp(h.width_m, WIDTH_M),
    height_m: clamp(h.height_m, HEIGHT_M),
    reverb_s: clamp(h.reverb_s, REVERB_S),
    seat_m: clamp(h.seat_m, seatBounds(length_m)),
    focus_db: clamp(h.focus_db, FOCUS_DB),
  };
}

/** `clock` seconds of the picture, as ms after the last clap. */
function sinceClap(clock: number, shown: HallFigures): number {
  const longest = Math.max(...shown.reflections.map((one) => one.path_m));
  return ((clock * 1000) / SLOWER) % ((1000 * longest) / SOUND_M_S + PAUSE_MS);
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.concerthall.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The hall that wraps you in (`experiments.concerthall`): a clap on the stage, what the walls throw back within 80 ms and what
 * later, from the browser port (`simulate/concerthall.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing sounds and nothing is stored.
 */
export function ConcerthallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.concerthall as ConcerthallRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="concerthall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.concerthall.at.hall")}</p>
          <p>{t("experiments.concerthall.at.you")}</p>
        </>
      }
      whatHappens={<ConcerthallModel />}
      computed={<ConcerthallComputed />}
      sweetSpot={<ConcerthallTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ConcerthallPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The clap in the page's first hall, again and again, for the overview. */
export function ConcerthallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.concerthall as ConcerthallRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Hall } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState((PREVIEW_AT * SLOWER) / 1000);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <HallView hall={start} at={sinceClap(clock, figures(start))} />;
}

function Sliders({ hall, onChange }: { hall: Hall; onChange: (change: Partial<Hall>) => void }) {
  const { p } = useWords();
  const rows: { key: keyof Hall; bounds: [number, number]; unit: string; step: number; marks?: number[] }[] = [
    { key: "seat_m", bounds: seatBounds(hall.length_m), unit: "m", step: 0.5 },
    { key: "width_m", bounds: WIDTH_M, unit: "m", step: 0.1 },
    { key: "length_m", bounds: LENGTH_M, unit: "m", step: 0.1 },
    { key: "height_m", bounds: HEIGHT_M, unit: "m", step: 0.1 },
    { key: "reverb_s", bounds: REVERB_S, unit: "s", step: 0.1, marks: [1.8, 2.2] },
    { key: "focus_db", bounds: FOCUS_DB, unit: "dB", step: 0.5 },
  ];
  return (
    <>
      {rows.map(({ key, bounds, unit, step, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={hall[key]}
          min={bounds[0]}
          max={bounds[1]}
          step={step}
          digits={1}
          marks={marks}
          hint={p(`${key}_hint`)}
          onChange={(value) => onChange({ [key]: value })}
        />
      ))}
    </>
  );
}

function Tiles({ shown }: { shown: HallFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        {
          key: "clarity",
          label: p("clarity"),
          value: shown.clarity_db,
          digits: 1,
          unit: "dB",
          note: p("clarity_note"),
        },
        {
          key: "early",
          label: p("early"),
          value: 100 * shown.early_share,
          digits: 0,
          unit: "%",
          note: p("early_note"),
        },
        {
          key: "strength",
          label: p("strength"),
          value: shown.strength_db,
          digits: 1,
          unit: "dB",
          note: p("strength_note"),
        },
        { key: "loner", label: p("loner"), value: shown.loner_db, digits: 1, unit: "dB", note: p("loner_note") },
      ]}
    />
  );
}

/** The five walls in the order of their numbers: when each answers, how loud, and as what it counts. */
function Returns({ shown }: { shown: HallFigures }) {
  const { p, n } = useWords();
  const hue = useChartHue();
  return (
    <table className="w-full text-sm tabular-nums">
      <thead className="text-left text-caption text-muted">
        <tr>
          <th className="py-1 pr-2 font-normal">{p("table.wall")}</th>
          <th className="py-1 pr-2 text-right font-normal">ms</th>
          <th className="py-1 pr-2 text-right font-normal">dB</th>
          <th className="py-1 font-normal">{p("table.counts")}</th>
        </tr>
      </thead>
      <tbody>
        {shown.reflections.map((one, i) => (
          <tr key={one.wall} className="border-t border-subtle">
            <td className="py-1 pr-2">
              {i + 1} {p(`walls.${one.wall}`)}
            </td>
            <td className="py-1 pr-2 text-right">{n(one.delay_ms, 0)}</td>
            <td className="py-1 pr-2 text-right">{n(one.level_db, 1)}</td>
            <td className="py-1">
              <span
                aria-hidden
                className="mr-1.5 inline-block size-2.5 rounded-full"
                style={{ backgroundColor: hue(KIND_HUE[one.kind]) }}
              />
              {p(`kinds.${one.kind}`)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ConcerthallPlay({ start }: { start: Hall }) {
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [hall, setHall] = useState<Hall>(start);
  const [clock, setClock] = useState(0);
  const shown = figures(hall);
  const loner = shown.loner === null ? null : shown.reflections[shown.loner];

  useFrameLoop(running, (dt) => setClock((was) => was + dt));

  // A check case's "Set it up": its hall and its seat.
  useCheckSetting("concerthall", (setting) => {
    const at = (key: keyof Hall) => settingNumber(setting, key, hall[key]);
    setHall(
      fitted({
        length_m: at("length_m"),
        width_m: at("width_m"),
        height_m: at("height_m"),
        reverb_s: at("reverb_s"),
        seat_m: at("seat_m"),
        focus_db: at("focus_db"),
      }),
    );
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PICTURES.map((picture) => (
            <Button key={picture.key} variant="secondary" size="sm" onClick={() => setHall(picture.hall)}>
              {p(picture.key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HallView hall={hall} at={clock > 0 ? sinceClap(clock, shown) : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${shown.kind}`, {
              wall: loner ? p(`walls.${loner.wall}`) : "",
              ms: loner ? n(loner.delay_ms, 0) : "",
            })}
          </p>
          <Returns shown={shown} />
          <Sliders hall={hall} onChange={(change) => setHall((was) => fitted({ ...was, ...change }))} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
