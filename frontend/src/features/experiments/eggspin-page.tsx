import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EggspinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eggspin";
import { EggspinComputed, EggspinModel, EggspinTrick } from "./eggspin-sections";
import { HoldChart, SceneView, SpeedChart } from "./eggspin-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEFORE_S,
  figures,
  FREE_S,
  HOLD_S,
  momentAt,
  RADIUS_M,
  spin,
  VISCOSITIES_PA_S,
  type Egg,
  type EggspinFigures,
} from "./simulate/eggspin";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The run is shown from this long before the stop, or from the start of the turning if that is later. */
const LEAD_S = 0.5;
/** Real time and a quarter of it, which a hold of a fifth of a second needs. */
const SPEEDS = [1, 0.25] as const;
/** The preview: at a quarter speed, begun just before the stop, over and over with a rest at the end. */
const PREVIEW = { from: -0.25, speed: 0.25, rest: 0.25 } as const;
/** Under this part of its speed a raw egg can hardly be told from a boiled one. */
const HARDLY = 0.02;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const leadOf = (egg: Egg) => Math.min(LEAD_S, egg.before_s);
const endOf = (egg: Egg) => egg.hold_s + FREE_S;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.eggspin.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The raw and the boiled egg (`experiments.eggspin`): both turn, a hand holds them for a moment and lets go;
 * from the browser port (`simulate/eggspin.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function EggspinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggspin as EggspinRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="eggspin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eggspin.at.turn")}</p>
          <p>{t("experiments.eggspin.at.look")}</p>
        </>
      }
      whatHappens={<EggspinModel />}
      computed={<EggspinComputed />}
      sweetSpot={<EggspinTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EggspinPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Turned, held, let go, again and again, for the overview. */
export function EggspinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggspin as EggspinRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Egg } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * PREVIEW.speed));
  const run = useMemo(() => spin(start), [start]);
  const end = endOf(start);
  const t = Math.min(end, PREVIEW.from + (clock % (end - PREVIEW.from + PREVIEW.rest)));
  return <SceneView run={run} egg={start} t={t} />;
}

/** The egg a check case asks for, over the reader's. */
function eggFrom(was: Egg, setting: CheckSetting): Egg {
  const n = (key: keyof Egg) => settingNumber(setting, key, was[key]);
  return {
    before_s: n("before_s"),
    hold_s: n("hold_s"),
    viscosity_pa_s: n("viscosity_pa_s"),
    radius_m: n("radius_m"),
  };
}

/** How long it is turned and held, how thick its inside is, how large it is. */
function EggspinSliders({ egg, onChange }: { egg: Egg; onChange: (change: Partial<Egg>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("hold")}
        unit="s"
        value={egg.hold_s}
        min={HOLD_S[0]}
        max={HOLD_S[1]}
        step={0.01}
        digits={2}
        hint={p("hold_hint")}
        onChange={(v) => onChange({ hold_s: clamp(v, HOLD_S) })}
      />
      <SliderField
        label={p("before")}
        unit="s"
        value={egg.before_s}
        min={BEFORE_S[0]}
        max={BEFORE_S[1]}
        step={0.1}
        digits={1}
        log
        hint={p("before_hint")}
        onChange={(v) => onChange({ before_s: clamp(v, BEFORE_S) })}
      />
      <SliderField
        label={p("viscosity")}
        unit="Pa·s"
        value={egg.viscosity_pa_s}
        min={VISCOSITIES_PA_S[0]}
        max={VISCOSITIES_PA_S[1]}
        step={0.001}
        digits={3}
        log
        hint={p("viscosity_hint")}
        onChange={(v) => onChange({ viscosity_pa_s: clamp(v, VISCOSITIES_PA_S) })}
      />
      <SliderField
        label={p("radius")}
        unit="mm"
        value={egg.radius_m * 1000}
        min={RADIUS_M[0] * 1000}
        max={RADIUS_M[1] * 1000}
        step={1}
        digits={0}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_m: clamp(v / 1000, RADIUS_M) })}
      />
    </>
  );
}

function EggspinTiles({ shown }: { shown: EggspinFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "back", label: p("back_tile"), value: 100 * shown.back, digits: 0, unit: "%" },
        { key: "end", label: p("end_tile"), value: shown.end_rad_s, digits: 2, unit: "rad/s" },
        { key: "spun", label: p("spun_tile"), value: 100 * shown.spun, digits: 0, unit: "%" },
        { key: "kept", label: p("kept_tile"), value: 100 * shown.kept, digits: 0, unit: "%" },
        { key: "layer", label: p("layer_tile"), value: 100 * shown.layer, digits: 0, unit: "%" },
        { key: "fade", label: p("fade_tile"), value: shown.fade_s, digits: 2, unit: "s" },
        { key: "full", label: p("full_tile"), value: 1000 * shown.full_j, digits: 2, unit: "mJ" },
        { key: "rest", label: p("rest_tile"), value: 1000 * shown.end_j, digits: 2, unit: "mJ" },
      ]}
    />
  );
}

function EggspinPlay({ start }: { start: Egg }) {
  const { t: words } = useTranslation();
  const { p, n } = useWords();
  // The two turn, but the hand waits, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [egg, setEgg] = useState<Egg>(start);
  const [t, setT] = useState(() => -leadOf(start));
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.25);
  const shown = useMemo(() => figures(egg), [egg]);
  const run = useMemo(() => spin(egg), [egg]);
  const lead = leadOf(egg);
  const end = endOf(egg);

  useFrameLoop(running, (dt) => {
    const next = t + dt * speed;
    setT(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another egg starts over, before the stop; a running one runs on from there. */
  const change = (next: Partial<Egg>) => {
    const now = { ...egg, ...next };
    setEgg(now);
    setT(-leadOf(now));
  };

  /** Runs `next` from before the stop; for a reader who asked for reduced motion it stands at its end at once. */
  const go = (next: Egg) => {
    const moves = startsRunning();
    setEgg(next);
    setT(moves ? -leadOf(next) : endOf(next));
    setRunning(moves);
  };

  // A check case's "Set it up": its egg, turned, held and let go.
  useCheckSetting("eggspin", (setting) => {
    go(eggFrom(egg, setting));
    return true;
  });

  const toggle = (on: boolean) => {
    if (on && (t >= end || !startsRunning())) go(egg);
    else setRunning(on);
  };
  const status = () => {
    if (t < 0) return p("status.turning");
    if (t < egg.hold_s) return p("status.held", { left: n(100 * momentAt(run, t).liquid, 0) });
    if (shown.back < HARDLY) return p("status.hardly", { hold: n(egg.hold_s, 2) });
    return p("status.free", { back: n(100 * shown.back, 0) });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={t > -lead && t < end} onRunningChange={toggle} />
          <RestartButton onClick={() => setT(-lead)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView run={run} egg={egg} t={t} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SpeedChart run={run} egg={egg} t={t} lead={lead} />
            <figcaption className="text-center text-caption text-muted">
              {words("experiments.eggspin.speed.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <HoldChart egg={egg} />
            <figcaption className="text-center text-caption text-muted">
              {words("experiments.eggspin.hold.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status()}
          </p>
          <EggspinSliders egg={egg} onChange={change} />
          <EggspinTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
