import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { JellyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/jelly";
import { ExhibitFrame } from "./exhibit-frame";
import { JellyComputed, JellyModel, JellyTrick } from "./jelly-sections";
import { JellyView, MeltChart } from "./jelly-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  figures,
  HOTTEST_C,
  LEAST_G,
  MOST_G,
  WARMEST_SET_C,
  type Jelly,
  type JellyFigures,
} from "./simulate/jelly";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Warming by itself: how fast on the screen, °C a second, and to where; every jelly here is liquid by then. */
const WARMING = 2.5;
const WARM_C = 40;
/** The preview's warmest, and how long it stands before and lies after, s. */
const PREVIEW_C = 32;
const HOLD_S = 3;

/** The page's three jellies: out of the fridge, with too little gelatine, set in the room. */
const PRESETS: readonly (readonly [string, Jelly])[] = [
  ["fridge", { gelatine_g: 2, set_c: 5, now_c: 5 }],
  ["thin", { gelatine_g: 0.4, set_c: 5, now_c: 5 }],
  ["room", { gelatine_g: 2, set_c: 20, now_c: 20 }],
];

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Water that stands (`experiments.jelly`): a jelly of the visitor's amount of gelatine, set in the cold and warmed until
 * its net falls apart, from the browser port (`simulate/jelly.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function JellyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jelly as JellyRequest | undefined;
  const [chosen, setJelly] = useState<Jelly | null>(null);
  const jelly = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="jelly"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jelly.at.piece")}</p>
          <p>{t("experiments.jelly.at.play")}</p>
        </>
      }
      whatHappens={<JellyModel />}
      computed={<JellyComputed />}
      sweetSpot={jelly ? <JellyTrick jelly={jelly} /> : null}
    >
      {defaults.isPending || !jelly ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JellyPlay jelly={jelly} onJelly={setJelly} />
      )}
    </ExhibitFrame>
  );
}

/** The jelly standing, then warmed until it runs, over and over, for the overview. */
export function JellyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const start = defaults.data?.jelly as JellyRequest | undefined;
  if (!start) return <PreviewPending />;
  const warming = (PREVIEW_C - start.set_c) / WARMING;
  const into = (clock % (2 * HOLD_S + warming)) - HOLD_S;
  const now = { ...start, now_c: clamp(start.set_c + WARMING * into, start.set_c, PREVIEW_C) };
  return <JellyView jelly={now} shown={figures(now)} />;
}

/** What the reader is told: whether it stands, slumps or runs, and why. */
function statusOf(p: Say, jelly: Jelly, shown: JellyFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.runs_c === null)
    return p("status.never", {
      grams: n(jelly.gelatine_g, 2),
      set: n(jelly.set_c, 1),
      least: n(shown.least_g, 2),
    });
  const helices = n(shown.helices_g, 2);
  if (shown.state === "liquid") return p("status.liquid", { helices, runs: n(shown.runs_c, 1) });
  if (shown.state === "soft" || shown.sag === null) return p("status.soft", { helices });
  return p("status.stands", { helices, sag: n(100 * shown.sag, 1) });
}

/** The gelatine, the temperature it set at and the one it has. A jelly is never colder than where it set: colder, it
 *  sets further, so the two sliders push each other along. */
function JellySliders({ jelly, onJelly }: { jelly: Jelly; onJelly: (next: Jelly) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jelly.play.${key}`);
  const setAt = (v: number) => {
    const set_c = clamp(v, COLDEST_C, WARMEST_SET_C);
    onJelly({ ...jelly, set_c, now_c: Math.max(set_c, jelly.now_c) });
  };
  const nowAt = (v: number) => {
    const now_c = clamp(v, COLDEST_C, HOTTEST_C);
    onJelly({ ...jelly, now_c, set_c: Math.min(now_c, jelly.set_c) });
  };
  return (
    <>
      <SliderField
        label={p("gelatine")}
        unit="g"
        value={jelly.gelatine_g}
        min={LEAST_G}
        max={MOST_G}
        step={0.1}
        digits={2}
        log
        marks={[2]}
        hint={p("gelatine_hint")}
        onChange={(v) => onJelly({ ...jelly, gelatine_g: clamp(v, LEAST_G, MOST_G) })}
      />
      <SliderField
        label={p("set")}
        unit="°C"
        value={jelly.set_c}
        min={COLDEST_C}
        max={WARMEST_SET_C}
        step={0.5}
        digits={1}
        hint={p("set_hint")}
        onChange={setAt}
      />
      <SliderField
        label={p("now")}
        unit="°C"
        value={jelly.now_c}
        min={COLDEST_C}
        max={HOTTEST_C}
        step={0.5}
        digits={1}
        marks={[37]}
        hint={p("now_hint")}
        onChange={nowAt}
      />
    </>
  );
}

function JellyTiles({ shown }: { shown: JellyFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jelly.play.${key}`);
  const none = (value: number | null) => (value === null ? p("none") : undefined);
  return (
    <Figures
      tiles={[
        { key: "helices", label: p("helices_tile"), value: shown.helices_g, digits: 2, unit: "g" },
        { key: "stiffness", label: p("stiffness_tile"), value: shown.stiffness_pa, digits: 0, unit: "Pa" },
        { key: "runs", label: p("runs_tile"), value: shown.runs_c, digits: 1, unit: "°C", note: none(shown.runs_c) },
        { key: "least", label: p("least_tile"), value: shown.least_g, digits: 2, unit: "g" },
        { key: "mesh", label: p("mesh_tile"), value: shown.mesh_nm, digits: 0, unit: "nm", note: none(shown.mesh_nm) },
        { key: "free", label: p("free_tile"), value: shown.free_g, digits: 1, unit: "g" },
      ]}
    />
  );
}

function JellyPlay({ jelly, onJelly }: { jelly: Jelly; onJelly: (next: Jelly) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [running, setRunning] = useState(false);
  const warming = running && jelly.now_c < WARM_C;
  const shown = figures(jelly);

  useFrameLoop(warming, (dt) => onJelly({ ...jelly, now_c: Math.min(WARM_C, jelly.now_c + WARMING * dt) }));

  /** Another jelly: it stops warming by itself. */
  const change = (next: Jelly) => {
    setRunning(false);
    onJelly(next);
  };
  /** Warmer from where it stands; from the cold again where it is as warm as it gets. */
  const run = (on: boolean) => {
    if (on && jelly.now_c >= WARM_C) onJelly({ ...jelly, now_c: jelly.set_c });
    setRunning(on);
  };

  // A check case's "Set it up": its whole jelly.
  useCheckSetting("jelly", (setting) => {
    const n = (key: keyof Jelly) => settingNumber(setting, key, jelly[key]);
    change({ gelatine_g: n("gelatine_g"), set_c: n("set_c"), now_c: n("now_c") });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.jelly.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={warming}
          onRunningChange={run}
          started={jelly.now_c > jelly.set_c && jelly.now_c < WARM_C}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map(([key, preset]) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => change(preset)}>
                {p(key)}
              </Button>
            ))}
          </div>
          <StatusLine className="min-h-16 text-sm font-medium text-primary">
            {statusOf(p, jelly, shown, locale)}
          </StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <JellyView jelly={jelly} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <MeltChart jelly={jelly} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.jelly.melt.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <JellySliders jelly={jelly} onJelly={change} />
          <JellyTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
