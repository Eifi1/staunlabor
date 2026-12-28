import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShortestnetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shortestnet";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShortestnetComputed, ShortestnetModel, ShortestnetTrick } from "./shortestnet-sections";
import { NetworkView, ValleyChart } from "./shortestnet-views";
import { figures, film, SIDE_KM, WAYS, type NetworkFigures, type Setup, type Way } from "./simulate/shortestnet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How far from 120° the angle may be and still be written 120.0°. */
const REST_DEG = 0.05;
/** How long the preview shows the network at rest, s. */
const PREVIEW_HOLD_S = 1.5;
/** The widest numbers of the sentences that run with the film. */
const ROOM: Room = {
  at: "experiments.shortestnet.play.status",
  widest: {
    close: { length: "000.0", angle: "000.0" },
    wide: { length: "000.0", angle: "000.0" },
    slope: { length: "000.0" },
  },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const alongOf = (s: Setup) => (s.way === "across" ? s.width : s.height);
const otherWay = (way: Way): Way => (way === "across" ? "up" : "across");
/** A setup whose crossings still lie between the towns, after a side or the way has changed. */
const fitted = (s: Setup): Setup => ({ ...s, gap: Math.min(s.gap, alongOf(s)) });

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "width" | "height" | "gap") => settingNumber(setting, key, current[key]);
  return {
    width: n("width"),
    height: n("height"),
    way: WAYS.find((name) => name === setting.way) ?? current.way,
    gap: n("gap"),
  };
}

/**
 * The shortest network (`experiments.shortestnet`): four towns, two crossings that the reader or a soap film moves, and the road it takes, from the
 * browser port (`simulate/shortestnet.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ShortestnetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shortestnet as ShortestnetRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="shortestnet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shortestnet.at.task")}</p>
          <p>{t("experiments.shortestnet.at.page")}</p>
        </>
      }
      whatHappens={<ShortestnetModel />}
      computed={<ShortestnetComputed />}
      sweetSpot={<ShortestnetTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShortestnetPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One crossing parts into two, now side by side, now one above the other, for the overview. */
export function ShortestnetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shortestnet as ShortestnetRequest | undefined;
  return start ? <ShortestnetPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** At a place of rest of its own side: 120° between all roads. */
const atRest = (shown: NetworkFigures) => shown.rest_km !== null && Math.abs(shown.angle_deg - 120) < REST_DEG;

/** Which of the page's sentences fits the network just now. */
function phaseOf(setup: Setup, shown: NetworkFigures): string {
  if (atRest(shown)) return shown.length_km - shown.shortest_km < 0.01 ? "best" : "trap";
  if (setup.gap === 0) return "cross";
  if (shown.rest_km === null) return "slope";
  return shown.pull > 0 ? "close" : "wide";
}

/** How the network does and what would make it shorter. */
function useStatus(setup: Setup, shown: NetworkFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 1, locale);
  const words: Record<string, string> = {
    length: n(shown.length_km),
    angle: n(shown.angle_deg),
    sides: n(shown.sides_km),
    shortest: n(shown.shortest_km),
    saved: n(shown.sides_km - shown.shortest_km),
    more: n(shown.length_km - shown.shortest_km),
  };
  return t(`experiments.shortestnet.play.status.${phaseOf(setup, shown)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** How far apart the crossings are, and the towns' rectangle. */
function Controls({ setup, onHold, onChange }: { setup: Setup; onHold: () => void; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shortestnet.play.${key}`);
  const side = (key: "width" | "height") => (
    <SliderField
      label={p(key)}
      unit="km"
      value={setup[key]}
      min={SIDE_KM[0]}
      max={SIDE_KM[1]}
      step={1}
      digits={0}
      onChange={(v) => onChange({ [key]: clamp(Math.round(v), SIDE_KM[0], SIDE_KM[1]) })}
    />
  );
  return (
    <>
      {/* The film moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("gap")}
          unit="km"
          value={setup.gap}
          min={0}
          max={alongOf(setup)}
          step={0.1}
          digits={1}
          hint={p("gap_hint")}
          onChange={(v) => onChange({ gap: clamp(v, 0, alongOf(setup)) })}
        />
      </div>
      {side("width")}
      {side("height")}
    </>
  );
}

/** The road it takes, the two plain ways to compare it with, and the angle at the crossings. */
function ShortestnetTiles({ shown }: { shown: NetworkFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, unit = "km"): Tile => ({
    key,
    label: t(`experiments.shortestnet.play.tiles.${key}`),
    value,
    digits: 1,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("length", shown.length_km),
        tile("sides", shown.sides_km),
        tile("cross", shown.cross_km),
        tile("angle", shown.angle_deg, "°"),
      ]}
    />
  );
}

function ShortestnetPlay({ start, preview = false, paused = false }: { start: ShortestnetRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The film waits until the reader lets it pull: where the crossings belong is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [held, setHeld] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const done = shown.rest_km !== null && setup.gap === shown.rest_km;

  useFrameLoop(running, (dt) => {
    if (!done) {
      setSetup(film(setup, dt));
      return;
    }
    if (!preview) {
      setRunning(false);
      return;
    }
    // At rest for a moment, then the other way from one crossing again.
    const over = held + dt > PREVIEW_HOLD_S;
    setHeld(over ? 0 : held + dt);
    if (over) setSetup({ ...setup, way: otherWay(setup.way), gap: 0 });
  });

  /** Lets the film pull or stops it; from its rest it begins anew with one crossing. */
  const run = (on: boolean) => {
    if (on && done) setSetup({ ...setup, gap: 0 });
    setRunning(on);
  };
  /** What the reader sets stops the film, or the next frame would overwrite it. */
  const change: Change = (next) => {
    setRunning(false);
    setSetup(fitted({ ...setup, ...next }));
  };

  // A check case's "Set it up": its towns and crossings, at rest.
  useCheckSetting("shortestnet", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <NetworkView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.shortestnet.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.gap > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, gap: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.way}
            onChange={(way: Way) => change({ way })}
            options={WAYS.map((name) => ({ value: name, label: p(`ways.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ValleyChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} onHold={() => setRunning(false)} onChange={change} />
          <ShortestnetTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
