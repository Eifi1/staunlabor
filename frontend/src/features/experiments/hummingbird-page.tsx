import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { HummingbirdRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hummingbird";
import { ExhibitFrame } from "./exhibit-frame";
import { HummingbirdComputed, HummingbirdModel, HummingbirdTrick } from "./hummingbird-sections";
import { BIRD_KEYS, SceneView, useBirdWords, WorkChart } from "./hummingbird-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BIRDS, figures, MASS_G, SPAN_CM, WIDTH_CM, type Bird, type HoverFigures } from "./simulate/hummingbird";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How much slower than the bird the drawing beats, and the most beats a second it draws. */
const SLOWER = 20;
const MOST_HZ = 3;
/** Where the wings stand at first: stretched out sideways. */
const SPREAD = 0.25;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const inside = (v: number, [lo, hi]: readonly [number, number]) => lo <= v && v <= hi;
const drawnHz = (f: HoverFigures) => Math.min(f.beats_hz / SLOWER, MOST_HZ);

/** The bird a check case asks for, over the reader's. */
function birdFrom(current: Bird, setting: CheckSetting): Bird {
  return {
    mass_g: settingNumber(setting, "mass_g", current.mass_g),
    span_cm: settingNumber(setting, "span_cm", current.span_cm),
    width_cm: settingNumber(setting, "width_cm", current.width_cm),
  };
}

/** The same shape so many times as long, and so its mass times the cube; none where that leaves the sliders. */
function resized(bird: Bird, times: number): Bird | null {
  const next = { mass_g: bird.mass_g * times ** 3, span_cm: bird.span_cm * times, width_cm: bird.width_cm * times };
  const fits = inside(next.mass_g, MASS_G) && inside(next.span_cm, SPAN_CM) && inside(next.width_cm, WIDTH_CM);
  return fits ? next : null;
}

/**
 * The bird that stands still (`experiments.hummingbird`): what one wingbeat asks of the muscle, from a hummingbird to a swan; from
 * the browser port (`simulate/hummingbird.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HummingbirdPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hummingbird as HummingbirdRequest | undefined) ?? null;
  const [chosen, setBird] = useState<Bird | null>(null);
  const bird = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hummingbird"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hummingbird.at.bird")}</p>
          <p>{t("experiments.hummingbird.at.page")}</p>
        </>
      }
      whatHappens={<HummingbirdModel />}
      computed={<HummingbirdComputed />}
      sweetSpot={<HummingbirdTrick />}
    >
      {defaults.isPending || !bird ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HummingbirdPlay bird={bird} onBird={setBird} />
      )}
    </ExhibitFrame>
  );
}

/** The hovering hummingbird, for the overview. */
export function HummingbirdPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const bird = defaults.data?.hummingbird as HummingbirdRequest | undefined;
  const [phase, setPhase] = useState(SPREAD);
  const f = useMemo(() => (bird ? figures(bird) : null), [bird]);
  useFrameLoop(!paused && f !== null, (dt) => setPhase((p) => (f ? (p + dt * drawnHz(f)) % 1 : p)));
  if (!bird || !f) return <PreviewPending />;
  return <SceneView bird={bird} f={f} phase={phase} />;
}

interface ControlsProps {
  bird: Bird;
  onBird: (next: Bird) => void;
  f: HoverFigures;
}

/** The mass, the wings, longer or shorter, what follows and the figures. */
function BirdControls({ bird, onBird, f }: ControlsProps) {
  const { say } = useBirdWords();
  const p = (key: string) => say(`play.${key}`);
  const shorter = resized(bird, 0.5);
  const longer = resized(bird, 2);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={!longer} onClick={() => longer && onBird(longer)}>
          {p("longer")}
        </Button>
        <Button variant="secondary" size="sm" disabled={!shorter} onClick={() => shorter && onBird(shorter)}>
          {p("shorter")}
        </Button>
      </div>
      <SliderField
        label={p("mass")}
        unit="g"
        value={bird.mass_g}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={1}
        digits={1}
        log
        hint={p("mass_hint")}
        onChange={(v) => onBird({ ...bird, mass_g: clamp(v, MASS_G) })}
      />
      <SliderField
        label={p("span")}
        unit="cm"
        value={bird.span_cm}
        min={SPAN_CM[0]}
        max={SPAN_CM[1]}
        step={1}
        digits={1}
        log
        hint={p("span_hint")}
        onChange={(v) => onBird({ ...bird, span_cm: clamp(v, SPAN_CM) })}
      />
      <SliderField
        label={p("width")}
        unit="cm"
        value={bird.width_cm}
        min={WIDTH_CM[0]}
        max={WIDTH_CM[1]}
        step={0.1}
        digits={2}
        log
        hint={p("width_hint")}
        onChange={(v) => onBird({ ...bird, width_cm: clamp(v, WIDTH_CM) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {say(`play.status.${f.verdict}`)}
      </p>
      <Figures
        tiles={[
          { key: "beats", label: p("beats_tile"), value: f.beats_hz, digits: 1, unit: "1/s" },
          { key: "power", label: p("power_tile"), value: f.power_w_kg, digits: 1, unit: "W/kg" },
          { key: "work", label: p("work_tile"), value: f.work_j_kg, digits: 1, unit: "J/kg" },
          { key: "room", label: p("room_tile"), value: f.room, digits: 1, unit: "×" },
          {
            key: "nectar",
            label: p("nectar_tile"),
            value: f.nectar_g,
            digits: 1,
            unit: "g",
            note: f.nectar_g === null ? p("nectar_note") : undefined,
          },
        ]}
      />
    </>
  );
}

function HummingbirdPlay({ bird, onBird }: { bird: Bird; onBird: (next: Bird) => void }) {
  const { say } = useBirdWords();
  const { running, setRunning } = useRunning({});
  const [phase, setPhase] = useState(SPREAD);
  const f = useMemo(() => figures(bird), [bird]);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => setPhase((before) => (before + dt * drawnHz(f)) % 1));

  // A check case's "Set it up": its bird.
  useCheckSetting("hummingbird", (setting) => {
    onBird(birdFrom(bird, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={phase !== SPREAD} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {BIRD_KEYS.map((key) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => onBird(BIRDS[key])}>
              {say(`birds.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView bird={bird} f={f} phase={phase} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <WorkChart bird={bird} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BirdControls bird={bird} onBird={onBird} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
