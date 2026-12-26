import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeadonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/headon";
import { ExhibitFrame } from "./exhibit-frame";
import { HeadonComputed, HeadonModel, HeadonTrick } from "./headon-sections";
import { CrashView, SpeedLine } from "./headon-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  moment,
  OTHER_KG,
  OTHER_KMH,
  OWN_KG,
  OWN_KMH,
  WALL_KMH,
  type HeadonFigures,
  type Setup,
} from "./simulate/headon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film runs from shortly before the touch, with a car at 100 km/h still whole in the picture, to shortly after it, in the crash's
 *  own seconds, this many times slowed. */
const FROM_S = -0.055;
const TO_S = 0.1;
const SLOWER = 25;
/** How long the preview rests before it begins again, in the crash's own seconds. */
const PREVIEW_REST_S = 0.06;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * Two cars head on, and the reader's car against a wall (`experiments.headon`): masses, speeds and the speed against the wall are the
 * reader's, both crashes run by one clock; from the browser port (`simulate/headon.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function HeadonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.headon as HeadonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="headon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.headon.at.road")}</p>
          <p>{t("experiments.headon.at.you")}</p>
        </>
      }
      whatHappens={<HeadonModel />}
      computed={<HeadonComputed />}
      sweetSpot={<HeadonTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeadonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same crash again and again, for the overview. */
export function HeadonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.headon as HeadonRequest | undefined;
  return start ? <HeadonPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Phase = "ready" | "runs" | "done";

/** What the reader is told: that the cars wait or drive, then the changes of speed, the wreck, and the wall beside it. */
function useStatus(setup: Setup, shown: HeadonFigures, phase: Phase): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.headon.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (phase !== "done") return s(phase);
  const drift = n(Math.abs(shown.wreck_kmh), 1);
  const way = shown.wreck_kmh > 0 ? "onward" : "back";
  const change = n(shown.own_change_kmh, 1);
  const wall = n(setup.wall_kmh, 1);
  const harder = shown.times >= 1;
  const ratio = harder ? shown.times : 1 / shown.times;
  const times = n(ratio, ratio < 100 ? 1 : 0);
  // The two are compared as they are written: 1.0 times as much is no difference a reader could see.
  const beside = wall === change ? "same" : times === n(1, 1) ? "nearly" : harder ? "harder" : "gentler";
  return [
    s("changes", { own: change, other: n(shown.other_change_kmh, 1) }),
    drift === n(0, 1) ? s("stands") : s(way, { drift }),
    s(beside, { wall, times }),
  ].join(" ");
}

/** The figures of both crashes, once they have happened. */
function HeadonTiles({ shown }: { shown: HeadonFigures | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.headon.play.${key}`);
  const cm = (metres: number | undefined) => (metres === undefined ? null : 100 * metres);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "own_change", label: p("own_change"), value: shown?.own_change_kmh ?? null, digits: 1, unit: "km/h" },
        { key: "own_kj", label: p("own_kj"), value: shown?.own_kj ?? null, digits: 1, unit: "kJ" },
        { key: "own_crush", label: p("own_crush"), value: cm(shown?.own_crush_m), digits: 0, unit: "cm" },
        {
          key: "other_change",
          label: p("other_change"),
          value: shown?.other_change_kmh ?? null,
          digits: 1,
          unit: "km/h",
        },
        { key: "other_kj", label: p("other_kj"), value: shown?.other_kj ?? null, digits: 1, unit: "kJ" },
        { key: "other_crush", label: p("other_crush"), value: cm(shown?.other_crush_m), digits: 0, unit: "cm" },
        { key: "wall_kj", label: p("wall_kj"), value: shown?.wall_kj ?? null, digits: 1, unit: "kJ" },
        { key: "wall_crush", label: p("wall_crush"), value: cm(shown?.wall_crush_m), digits: 0, unit: "cm" },
      ]}
    />
  );
}

/** The two cars, and the speed against the wall. */
function HeadonControls({ setup, onSetup }: { setup: Setup; onSetup: (change: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.headon.play.${key}`);
  return (
    <>
      <SliderField
        label={p("own_kg")}
        unit="kg"
        value={setup.own_kg}
        min={OWN_KG[0]}
        max={OWN_KG[1]}
        step={50}
        digits={0}
        onChange={(v) => onSetup({ own_kg: Math.round(clamp(v, OWN_KG)) })}
      />
      <SliderField
        label={p("own_kmh")}
        unit="km/h"
        value={setup.own_kmh}
        min={OWN_KMH[0]}
        max={OWN_KMH[1]}
        step={5}
        digits={0}
        onChange={(v) => onSetup({ own_kmh: clamp(v, OWN_KMH) })}
      />
      <SliderField
        label={p("other_kg")}
        unit="kg"
        value={setup.other_kg}
        min={OTHER_KG[0]}
        max={OTHER_KG[1]}
        step={50}
        digits={0}
        log
        hint={p("other_kg_hint")}
        onChange={(v) => onSetup({ other_kg: Math.round(clamp(v, OTHER_KG)) })}
      />
      <SliderField
        label={p("other_kmh")}
        unit="km/h"
        value={setup.other_kmh}
        min={OTHER_KMH[0]}
        max={OTHER_KMH[1]}
        step={5}
        digits={0}
        hint={p("other_kmh_hint")}
        onChange={(v) => onSetup({ other_kmh: clamp(v, OTHER_KMH) })}
      />
      <SliderField
        label={p("wall_kmh")}
        unit="km/h"
        value={setup.wall_kmh}
        min={WALL_KMH[0]}
        max={WALL_KMH[1]}
        step={1}
        digits={1}
        hint={p("wall_kmh_hint")}
        onChange={(v) => onSetup({ wall_kmh: clamp(v, WALL_KMH) })}
      />
    </>
  );
}

function HeadonPlay({ start, preview = false, paused = false }: { start: HeadonRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [time, setTime] = useState(FROM_S);
  const shown = useMemo(() => figures(setup), [setup]);
  const now = useMemo(() => moment(setup, time), [setup, time]);
  const over = time >= shown.stop_s;
  const ended = time >= TO_S;
  const started = time > FROM_S;
  const status = useStatus(setup, shown, over ? "done" : started || running ? "runs" : "ready");

  useFrameLoop(running, (dt) => {
    const next = time + dt / SLOWER;
    if (preview) setTime(next > TO_S + PREVIEW_REST_S ? FROM_S : next);
    else {
      setTime(Math.min(next, TO_S));
      if (next >= TO_S) setRunning(false);
    }
  });

  /** For a reader who asked for reduced motion the crash is over at once. */
  const run = (next: boolean) => {
    if (next && !startsRunning()) setTime(TO_S);
    else setRunning(next);
  };
  const change = (part: Partial<Setup>) => setSetup((held) => ({ ...held, ...part }));

  useCheckSetting("headon", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      own_kg: settingNumber(setting, "own_kg", setup.own_kg),
      other_kg: settingNumber(setting, "other_kg", setup.other_kg),
      own_kmh: settingNumber(setting, "own_kmh", setup.own_kmh),
      other_kmh: settingNumber(setting, "other_kmh", setup.other_kmh),
    });
    setTime(TO_S);
    return true;
  });

  const scene = <CrashView setup={setup} moment={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.headon.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={started} disabled={ended} onRunningChange={run} />
          <RestartButton
            onClick={() => {
              setRunning(false);
              setTime(FROM_S);
            }}
          />
          <Button
            size="sm"
            disabled={!over}
            onClick={() => change({ wall_kmh: clamp(Math.round(10 * shown.own_change_kmh) / 10, WALL_KMH) })}
          >
            {p("play.match")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedLine setup={setup} shown={over ? shown : null} />
            <figcaption className="text-center text-caption text-muted">{p("line.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HeadonControls setup={setup} onSetup={change} />
          <HeadonTiles shown={over ? shown : null} />
        </div>
      </div>
    </WidgetCard>
  );
}
