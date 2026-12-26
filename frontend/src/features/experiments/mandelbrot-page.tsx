import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MandelbrotRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mandelbrot";
import { ExhibitFrame } from "./exhibit-frame";
import { MandelbrotComputed, MandelbrotModel, MandelbrotTrick } from "./mandelbrot-sections";
import { MapView, PlaneView } from "./mandelbrot-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  IM,
  LIMIT,
  LONG,
  RE,
  SHOWN,
  TALL,
  widthOf,
  ZEROS,
  type MandelbrotFigures,
  type Setup,
} from "./simulate/mandelbrot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Rounds a second: the first ones one by one, then faster. */
const PACE = { first: 1.6, growth: 0.3 } as const;
/** From so many noughts on the place's own sliders rest: their steps would come near the computer's last digits. */
const FINE = 12;
/** From so many noughts on the page says how many of the computer's numbers a picture point has. */
const COUNTED = 10;
/** Where the map begins, and where it is back at no magnification. */
const HOME = { at_re: -0.5, at_im: 0 } as const;
/** The centre of a spiral between the heart and the disc (M₂₃,₂ of the literature), to the last digit a double has. */
const SPIRAL = {
  re: -0.7756837680090538,
  im: 0.1364673682946901,
  at_re: -0.7756837680090538,
  at_im: 0.1364673682946901,
};
/** The middle of a small copy on the spike to the left: there `z` is back at naught after three rounds. */
const COPY = { re: -1.7548776662466927, im: 0, at_re: -1.7548776662466927, at_im: 0 };

type Look = Omit<Setup, "shown">;
const LOOKS = [
  { key: "whole", look: { re: -0.123, im: 0.745, ...HOME, zeros: 0, limit: 200 } },
  { key: "valley", look: { re: -0.745, im: 0.1, at_re: -0.745, at_im: 0.1, zeros: 2, limit: 400 } },
  { key: "spiral", look: { ...SPIRAL, zeros: 4, limit: 500 } },
  { key: "copy", look: { ...COPY, zeros: 1.7, limit: 300 } },
  { key: "end", look: { ...SPIRAL, zeros: 14.7, limit: 1000 } },
] as const satisfies readonly { key: string; look: Look }[];
/** What the preview shows in turn, so many seconds each. */
const PREVIEW = [LOOKS[0], LOOKS[2], LOOKS[3]] as const;
const PREVIEW_ROUND_S = 5;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** Another magnification: the place keeps its spot on the map; without any the whole set is back. */
function magnified(setup: Look, zeros: number): Partial<Look> {
  if (zeros === 0) return { zeros, ...HOME };
  const nearer = widthOf(zeros) / widthOf(setup.zeros);
  return {
    zeros,
    at_re: clamp(setup.re + (setup.at_re - setup.re) * nearer, RE),
    at_im: clamp(setup.im + (setup.at_im - setup.im) * nearer, IM),
  };
}

/** A place off the map, typed by hand, takes the map with it. */
function inSight(setup: Look): Look {
  const half = widthOf(setup.zeros) / 2;
  return {
    ...setup,
    at_re: Math.abs(setup.re - setup.at_re) > half ? setup.re : setup.at_re,
    at_im: Math.abs(setup.im - setup.at_im) > TALL * half ? setup.im : setup.at_im,
  };
}

/**
 * The Mandelbrot set (`experiments.mandelbrot`): square, add `c`, again and again; from the browser port (`simulate/mandelbrot.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MandelbrotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mandelbrot as MandelbrotRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="mandelbrot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mandelbrot.at.rule")}</p>
          <p>{t("experiments.mandelbrot.at.map")}</p>
          <p>{t("experiments.mandelbrot.at.history")}</p>
        </>
      }
      whatHappens={<MandelbrotModel />}
      computed={<MandelbrotComputed />}
      sweetSpot={<MandelbrotTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MandelbrotCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The whole set, a spiral on its edge and a small copy, one after the other, for the overview. */
export function MandelbrotPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  const defaults = useExperimentsDefaults();
  useFrameLoop(running, (dt) => setTime((before) => before + dt));
  if (!defaults.data?.mandelbrot) return <PreviewPending />;
  const { look } = PREVIEW[Math.floor(time / PREVIEW_ROUND_S) % PREVIEW.length];
  return <MapView setup={{ ...look, shown: 0 }} marked={false} />;
}

/** Which line tells what the place does; its words are `experiments.mandelbrot.play.status.<key>`. */
function statusKey({ flown, sure, places }: MandelbrotFigures): string {
  if (flown !== null) return "flies";
  if (places === null) return sure ? "sure" : "open";
  const ends = places === 1 ? "one" : "many";
  return sure ? `sure_${ends}` : `still_${ends}`;
}

/** The line itself, where the place lies, how near the map looks, and what follows. */
function Controls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: MandelbrotFigures;
  onSetup: (change: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.mandelbrot.play.${key}`);
  const values: Record<string, string> = {
    rounds: formatNumber(shown.flown ?? LONG, 0, locale),
    places: formatNumber(shown.places ?? 0, 0, locale),
  };
  const digits = Math.min(FINE, Math.floor(setup.zeros)) + 3;
  const half = shown.width / 2;
  /** The place's own two sliders reach as far as the map does. */
  const slider = (key: "re" | "im", at: number, reach: number, range: readonly [number, number]) => (
    <SliderField
      label={p(key)}
      unit=""
      value={setup[key]}
      min={Math.max(range[0], at - reach)}
      max={Math.min(range[1], at + reach)}
      step={10 ** -digits}
      digits={digits}
      hint={p(`${key}_hint`)}
      disabled={setup.zeros > FINE}
      readoutClassName={digits > 6 ? "w-48" : undefined}
      onChange={(v) => onSetup({ [key]: clamp(v, range) })}
    />
  );
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.mandelbrot.play.status.${statusKey(shown)}`, values)}
      </p>
      {shown.grain < 1 && <p className="text-sm text-secondary">{p("blocks")}</p>}
      {slider("re", setup.at_re, half, RE)}
      {slider("im", setup.at_im, TALL * half, IM)}
      <SliderField
        label={p("zeros")}
        unit=""
        value={setup.zeros}
        min={ZEROS[0]}
        max={ZEROS[1]}
        step={0.1}
        digits={1}
        hint={p("zeros_hint")}
        onChange={(v) => onSetup(magnified(setup, clamp(v, ZEROS)))}
      />
      <SliderField
        label={p("limit")}
        unit=""
        value={setup.limit}
        min={LIMIT[0]}
        max={LIMIT[1]}
        step={10}
        digits={0}
        hint={p("limit_hint")}
        onChange={(v) => onSetup({ limit: Math.round(clamp(v, LIMIT)) })}
      />
      {/* The rounds stop as soon as the reader is in the field, or the next frame would overwrite what is typed. */}
      <div onFocusCapture={() => onSetup({ shown: setup.shown })}>
        <SliderField
          label={p("shown")}
          unit=""
          value={setup.shown}
          min={SHOWN[0]}
          max={SHOWN[1]}
          step={1}
          digits={0}
          hint={p("shown_hint")}
          onChange={(v) => onSetup({ shown: Math.round(clamp(v, SHOWN)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "distance", label: p("distance_tile"), value: shown.distance, digits: 3, unit: "" },
          ...(shown.flown === null
            ? []
            : [{ key: "flown", label: p("flown_tile"), value: shown.flown, digits: 0, unit: "" }]),
          ...(setup.zeros < COUNTED
            ? []
            : [
                {
                  key: "grain",
                  label: p("grain_tile"),
                  value: shown.grain,
                  digits: shown.grain < 10 ? 2 : 0,
                  unit: "",
                },
              ]),
        ]}
      />
    </>
  );
}

function MandelbrotCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mandelbrot.play.${key}`);
  const { shown: first, ...rest } = start;
  const [look, setLook] = useState<Look>(rest);
  // With its fraction, or the slow first rounds would never add up to one.
  const [grown, setGrown] = useState<number>(first);
  const { running, setRunning } = useRunning({ initially: false });
  const count = Math.floor(grown);
  const setup: Setup = useMemo(() => ({ ...look, shown: count }), [look, count]);
  const shown = useMemo(() => figures(setup), [setup]);
  // A place that has flown off has no further rounds to draw.
  const last = Math.min(SHOWN[1], shown.flown ?? SHOWN[1]);
  const done = setup.shown >= last;

  useFrameLoop(running && !done, (dt) =>
    setGrown((before) => Math.min(last, before + dt * (PACE.first + PACE.growth * before))),
  );

  const change = ({ shown: to, ...part }: Partial<Setup>) => {
    if (to !== undefined) {
      // Or the next frame would write over it.
      setRunning(false);
      setGrown(to);
    }
    if (Object.keys(part).length > 0) setLook((before) => inSight({ ...before, ...part }));
  };

  useCheckSetting("mandelbrot", (setting) => {
    const value = (key: keyof Setup) => settingNumber(setting, key, start[key]);
    setRunning(false);
    setGrown(value("shown"));
    setLook({
      re: value("re"),
      im: value("im"),
      at_re: value("at_re"),
      at_im: value("at_im"),
      zeros: value("zeros"),
      limit: value("limit"),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !done}
            onRunningChange={setRunning}
            started={setup.shown > 0}
            disabled={done}
          />
          <RestartButton onClick={() => setGrown(0)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" disabled={done} onClick={() => change({ shown: setup.shown + 1 })}>
            {p("one")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`} role="group" aria-label={p("looks")}>
          {LOOKS.map((one) => (
            <Button key={one.key} size="sm" variant="secondary" onClick={() => setLook(one.look)}>
              {p(`look.${one.key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <MapView setup={setup} marked onPick={([re, im]) => change({ re: clamp(re, RE), im: clamp(im, IM) })} />
            <figcaption className="text-center text-caption text-muted">{p("caption_map")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <PlaneView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {p(shown.flown === null ? "caption_whole" : "caption_dust")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} shown={shown} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
