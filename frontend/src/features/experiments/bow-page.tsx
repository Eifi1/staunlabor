import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BowComputed, BowModel, BowTrick } from "./bow-sections";
import { DrawChart, FlightChart, SceneView, SEEN_M, type Shot } from "./bow-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bow";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DRAW_S,
  figures,
  fly,
  JAVELIN_M,
  KINDS,
  push,
  speedMs,
  type Kind,
  type Setup,
  type ShotFigures,
} from "./simulate/bow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the greatest force, N, the draw, cm, the arrow, g. */
const FORCE = { lowest: 60, highest: 300 } as const;
const DRAW_CM = { lowest: 30, highest: 60 } as const;
const ARROW_G = { lowest: 10, highest: 60 } as const;
/** From the release until the arrow has left the picture the clock runs at a fiftieth of the real speed. */
const SLOW = 0.02;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function worked(setup: Setup): Shot {
  const way = push(setup);
  const flight = fly(speedMs(setup), setup.arrow_kg);
  return { setup, way, flight, shown: figures(setup, way, flight) };
}

/** When the arrow has left the picture, and when it is down, s after the arm began. */
const goneAt = ({ shown }: Shot) => DRAW_S + shown.push_s + SEEN_M / shown.speed;
const landing = ({ shown }: Shot) => DRAW_S + shown.push_s + shown.flight_s;

/** `dt` real seconds on: the arm in real time, the string and the arrow beside it slowly, the flight in real time. */
function onward(shot: Shot, t: number, dt: number): number {
  if (t < DRAW_S) return Math.min(DRAW_S, t + dt);
  if (t < goneAt(shot)) return t + SLOW * dt;
  return Math.min(landing(shot), t + dt);
}

const kindOf = (asked: unknown, fallback: Kind): Kind => KINDS.find((kind) => kind === asked) ?? fallback;

/**
 * Work laid by (`experiments.bow`): a bow whose kind, strength, draw and arrow the reader sets, drawn in
 * a second and emptied in slow motion from the browser port (`simulate/bow.ts`, held to the engine by
 * `simulate.test.ts`), with the energy under its draw curve and the arrow's flight. No route: the start
 * comes with the defaults.
 */
export function BowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bow as BowRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bow.at.bow")}</p>
          <p>{t("experiments.bow.at.puzzle")}</p>
          <p>{t("experiments.bow.at.you")}</p>
        </>
      }
      whatHappens={<BowModel />}
      computed={<BowComputed />}
      sweetSpot={<BowTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BowPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The bow drawn and let go over and over, for the overview. */
export function BowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bow as BowRequest | undefined;
  return start ? <BowPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The bow's strength, the draw and the arrow. */
function BowSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bow.play.${key}`);
  return (
    <>
      <SliderField
        label={p("mass")}
        unit="g"
        value={setup.arrow_kg * 1000}
        min={ARROW_G.lowest}
        max={ARROW_G.highest}
        step={0.1}
        digits={1}
        hint={p("mass_hint")}
        onChange={(v) => onSetup({ arrow_kg: clamp(v, ARROW_G.lowest, ARROW_G.highest) / 1000 })}
      />
      <SliderField
        label={p("force")}
        unit="N"
        value={setup.force_n}
        min={FORCE.lowest}
        max={FORCE.highest}
        step={1}
        digits={0}
        hint={p("force_hint")}
        onChange={(v) => onSetup({ force_n: clamp(v, FORCE.lowest, FORCE.highest) })}
      />
      <SliderField
        label={p("draw")}
        unit="cm"
        value={setup.draw_m * 100}
        min={DRAW_CM.lowest}
        max={DRAW_CM.highest}
        step={0.1}
        digits={1}
        hint={p("draw_hint")}
        onChange={(v) => onSetup({ draw_m: clamp(v, DRAW_CM.lowest, DRAW_CM.highest) / 100 })}
      />
    </>
  );
}

/** What the shot does, in a sentence and in numbers. */
function BowReadout({ shown }: { shown: ShotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.bow.play.${key}`);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const status = shown.range_m > JAVELIN_M ? "far" : "short";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.bow.play.status.${status}`, {
          push: n(1000 * shown.push_s),
          speed: n(shown.speed),
          range: n(shown.range_m),
        })}
      </p>
      <Figures
        tiles={[
          { key: "stored", label: p("stored"), value: shown.stored_j, digits: 1, unit: "J" },
          { key: "energy", label: p("energy"), value: shown.arrow_j, digits: 1, unit: "J" },
          { key: "share", label: p("share"), value: 100 * shown.share, digits: 0, unit: "%" },
          { key: "speed", label: p("speed"), value: shown.speed, digits: 1, unit: "m/s" },
          { key: "push", label: p("push"), value: 1000 * shown.push_s, digits: 1, unit: "ms" },
          { key: "arm", label: p("arm"), value: shown.arm_w, digits: 0, unit: "W", note: p("arm_note") },
          { key: "string", label: p("string"), value: shown.string_w / 1000, digits: 1, unit: "kW" },
          { key: "hold", label: p("hold"), value: shown.hold_n, digits: 0, unit: "N" },
          { key: "range", label: p("range"), value: shown.range_m, digits: 0, unit: "m", note: p("range_note") },
        ]}
      />
    </>
  );
}

function BowPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  // The bow stands fully drawn until the reader shoots.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const shot = useMemo(() => worked(setup), [setup]);
  const [now, setNow] = useState(preview ? 0 : DRAW_S);
  const end = landing(shot);

  useFrameLoop(running, (dt) => {
    if (preview && now >= goneAt(shot)) {
      setNow(0);
      return;
    }
    const next = onward(shot, now, dt);
    setNow(next);
    if (!preview && next >= end) setRunning(false);
  });

  /** Another shot, shown fully drawn. */
  const show = (wanted: Setup) => {
    setNow(DRAW_S);
    setRunning(false);
    onSetup?.(wanted);
  };

  useCheckSetting("bow", (setting) => {
    if (preview || !onSetup) return false;
    show({
      bow: kindOf(setting.bow, setup.bow),
      force_n: settingNumber(setting, "force_n", setup.force_n),
      draw_m: settingNumber(setting, "draw_m", setup.draw_m),
      arrow_kg: settingNumber(setting, "arrow_kg", setup.arrow_kg),
    });
    return true;
  });

  const scene = <SceneView shot={shot} t={now} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.bow.play.${key}`);
  const shoot = () => {
    setNow(0);
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={shoot}>
            {p("shoot")}
          </Button>
          <RunPauseButton
            running={running}
            // Landed, the button shoots again.
            onRunningChange={(on: boolean) => (on && now >= end ? shoot() : setRunning(on))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={setup.bow}
            onChange={(bow: Kind) => show({ ...setup, bow })}
            options={KINDS.map((kind) => ({ value: kind, label: p(`kind_${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DrawChart shot={shot} t={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bow.chart.draw_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FlightChart shot={shot} t={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bow.chart.flight_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BowSliders setup={setup} onSetup={(next) => show({ ...setup, ...next })} />
          <BowReadout shown={shot.shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
