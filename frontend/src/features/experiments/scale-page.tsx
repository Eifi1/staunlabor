import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ScaleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/scale";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ScaleComputed, ScaleModel, ScaleTrick } from "./scale-sections";
import { SceneView } from "./scale-views";
import { G } from "./simulate/constants";
import {
  HG_LENGTH_M,
  HG_MASS_KG,
  chainOf,
  figures,
  moment,
  samples,
  type ChainScaleFigures,
  type Moment,
} from "./simulate/scale";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.scale.play.status",
  widest: {
    falling: { pile: "00", reading: "000" },
  },
};

/** The sliders' ends: the chain's length in m, its mass in g. */
const LENGTH_M = { lowest: 0.2, highest: 3 } as const;
const MASS_G = { lowest: 10, highest: 1000 } as const;
/** How fast the twin's clock runs: a tenth, a quarter and real time (the shared set's labels). */
const SPEEDS = [0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The run: a free fall's time and a quarter more, so the reading's drop shows. */
const WINDOW_SHARE = 1.25;
/** The preview: a tenth of real time, a moment's rest on the pan before the chain hangs again. */
const PREVIEW_SPEED = 0.1;
const PREVIEW_REST_S = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The chain a check case asks for, over the reader's; and its clock, naught if it says none. */
function setupFrom(current: ScaleRequest, setting: CheckSetting): { start: ScaleRequest; clock: number } {
  const kind = setting.chain === "ball" || setting.chain === "ideal" ? setting.chain : current.chain;
  return {
    start: {
      chain: kind,
      length_m: settingNumber(setting, "length_m", current.length_m),
      mass_kg: settingNumber(setting, "mass_kg", current.mass_kg),
    },
    clock: settingNumber(setting, "t_s", 0),
  };
}

/**
 * The chain falling on a scale (`experiments.scale`): a chain hung with its
 * foot on a scale's pan is let go, and the scale reads three times what lies on
 * it, from the browser port (`simulate/scale.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ScalePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.scale as ScaleRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<ScaleRequest | null>(null);
  const request = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="scale"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.scale.at.hang")}</p>
          <p>{t("experiments.scale.at.fall")}</p>
          <p>{t("experiments.scale.at.question")}</p>
        </>
      }
      whatHappens={<ScaleModel />}
      computed={<ScaleComputed />}
      sweetSpot={<ScaleTrick request={request} />}
    >
      {defaults.isPending || !request ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ScalePlay request={request} onRequest={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The page's chain falling again and again, for the overview. */
export function ScalePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.scale as ScaleRequest | undefined;
  return start ? <ScalePlay request={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: ready, falling with the reading against the pile, or landed. */
function statusOf(
  say: Say,
  request: ScaleRequest,
  shown: ChainScaleFigures,
  now: Moment,
  clock: number,
  locale: string,
) {
  const grams = (n: number) => formatNumber((n / G) * 1000, 0, locale);
  if (clock <= 0) {
    return say("ready", {
      length: formatNumber(request.length_m, 2, locale),
      mass: formatNumber(request.mass_kg * 1000, 0, locale),
    });
  }
  if (now.landed) return say("landed", { end: grams(shown.end_n), rest: grams(shown.weight_n) });
  return say("falling", {
    pile: grams(now.pile_n),
    reading: grams(now.reading_n),
    ratio: formatNumber(now.pile_n > 0 ? now.reading_n / now.pile_n : 0, 2, locale),
  });
}

/** The chain's length and mass, the status and the figures, in the column beside the views. */
function ScaleControls({
  request,
  onRequest,
  shown,
  status,
}: {
  request: ScaleRequest;
  onRequest: (next: ScaleRequest) => void;
  shown: ChainScaleFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.scale.play.${key}`);
  return (
    <>
      <SliderField
        label={p("length")}
        unit="m"
        value={request.length_m}
        min={LENGTH_M.lowest}
        max={LENGTH_M.highest}
        step={0.01}
        digits={2}
        marks={[1, HG_LENGTH_M]}
        hint={p("length_hint")}
        onChange={(v) => onRequest({ ...request, length_m: clamp(v, LENGTH_M.lowest, LENGTH_M.highest) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={request.mass_kg * 1000}
        min={MASS_G.lowest}
        max={MASS_G.highest}
        step={1}
        digits={1}
        log
        marks={[HG_MASS_KG * 1000, 100]}
        hint={p("mass_hint")}
        onChange={(v) => onRequest({ ...request, mass_kg: clamp(v, MASS_G.lowest, MASS_G.highest) / 1000 })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "fall", label: p("fall_tile"), value: shown.fall_s, digits: 3, unit: "s" },
          { key: "early", label: p("early_tile"), value: 1000 * shown.early_s, digits: 1, unit: "ms" },
          { key: "end", label: p("end_tile"), value: shown.end_g, digits: 0, unit: "g" },
          { key: "weights", label: p("weights_tile"), value: shown.end_weights, digits: 2 },
          { key: "speed", label: p("speed_tile"), value: shown.end_speed_m_s, digits: 2, unit: "m/s" },
          { key: "half", label: p("half_tile"), value: shown.half_ratio, digits: 2 },
          { key: "rest", label: p("rest_tile"), value: shown.rest_g, digits: 1, unit: "g" },
        ]}
      />
    </>
  );
}

/** Which chain, and the clock's speed, above the views. */
function ScaleChoices({
  request,
  onRequest,
  speed,
  onSpeed,
}: {
  request: ScaleRequest;
  onRequest: (next: ScaleRequest) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={t("experiments.scale.play.chain")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={request.chain}
        onChange={(v: string) => onRequest({ ...request, chain: v === "ball" ? "ball" : "ideal" })}
        options={[
          { value: "ideal", label: t("experiments.scale.play.ideal") },
          { value: "ball", label: t("experiments.scale.play.ball") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function ScalePlay({
  request,
  onRequest,
  preview = false,
  paused = false,
}: { request: ScaleRequest; onRequest?: (next: ScaleRequest) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(0.1);
  const chain = useMemo(
    () => chainOf(request.chain, request.length_m, request.mass_kg),
    [request.chain, request.length_m, request.mass_kg],
  );
  const shown = useMemo(() => figures(chain), [chain]);
  const course = useMemo(() => samples(chain), [chain]);
  const end = WINDOW_SHARE * shown.free_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW_SPEED) % (end + PREVIEW_REST_S));
      return;
    }
    // The clock stops a quarter past a free fall's end, the chain lying on the pan.
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its chain, at its moment and held there, or let go afresh.
  useCheckSetting("scale", (setting) => {
    if (preview || !onRequest) return false;
    const { start, clock: at } = setupFrom(request, setting);
    onRequest(start);
    setClock(at);
    setRunning(at <= 0);
    return true;
  });

  const now = moment(chain, clock);
  const scene = <SceneView chain={chain} shown={shown} course={course} now={now} clock={clock} />;
  if (preview || !onRequest) return scene;

  const p = (key: string) => t(`experiments.scale.play.${key}`);
  const say: Say = (key, o) => t(`experiments.scale.play.status.${key}`, o);
  /** Let go again where the run has ended. */
  const go = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };
  /** Any change hangs the chain up again. */
  const change = (next: ScaleRequest) => {
    onRequest(next);
    setClock(0);
    setRunning(false);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ScaleChoices request={request} onRequest={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ScaleControls
            request={request}
            onRequest={change}
            shown={shown}
            status={statusOf(say, request, shown, now, clock, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
