import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KnotsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/knots";
import { ExhibitFrame } from "./exhibit-frame";
import { ColoursCard } from "./knots-colours";
import { KnotsComputed, KnotsModel, KnotsTrick } from "./knots-sections";
import { KnotView, ShareChart } from "./knots-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, FRICTION, HELD_N, PULL_N, type Knot, type KnotFigures, type Setup } from "./simulate/knots";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a knot takes to come undone on the screen, and how long a holding one is tugged at, in seconds. */
const SLIP_S = 6;
const TUG_S = 1.5;
/** The preview: the reef knot tugged at, then the granny knot coming undone. */
const PREVIEW = { reef: 3, loop: 10 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const tugAt = (seconds: number) => Math.sin((Math.PI * seconds) / TUG_S) ** 2;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "tight" | "friction" | "pull_n" | "held_n") => settingNumber(setting, key, current[key]);
  return {
    knot: (["reef", "granny"] as const).find((knot) => knot === setting.knot) ?? current.knot,
    tight: n("tight"),
    friction: n("friction"),
    pull_n: n("pull_n"),
    held_n: n("held_n"),
    diagram: (["trefoil", "ring"] as const).find((diagram) => diagram === setting.diagram) ?? current.diagram,
  };
}

/** As many digits as a force needs to be read. */
const digitsOf = (newtons: number) => (newtons >= 1 ? 1 : newtons >= 0.1 ? 2 : 3);

/**
 * What holds a knot (`experiments.knots`): a reef knot and a granny knot under pull, held by their own friction, and a
 * closed rope that needs none, from the browser port (`simulate/knots.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function KnotsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.knots as KnotsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="knots"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.knots.at.ropes")}</p>
          <p>{t("experiments.knots.at.turn")}</p>
          <p>{t("experiments.knots.at.computed")}</p>
        </>
      }
      whatHappens={<KnotsModel />}
      computed={<KnotsComputed />}
      sweetSpot={<KnotsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KnotsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The reef knot holding and the granny knot coming undone, again and again, for the overview. */
export function KnotsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.knots as KnotsRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  const slipping = clock > PREVIEW.reef;
  return (
    <KnotView
      setup={{ ...start, knot: slipping ? "granny" : "reef" }}
      slipped={slipping ? Math.min(1, (clock - PREVIEW.reef) / SLIP_S) : 0}
      tug={slipping ? 0 : tugAt(clock)}
    />
  );
}

/** What the reader is told: whether the knot holds, by itself or by the hand. */
function Status({ setup, shown, undone }: { setup: Setup; shown: KnotFigures; undone: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const key = shown.locks ? "locks" : shown.holds ? "held" : undone ? "undone" : "slips";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.knots.play.status.${key}`, {
        mu: n(setup.friction, 2),
        need: n(shown.needed_n, digitsOf(shown.needed_n)),
        threshold: n(shown.threshold, 3),
      })}
    </p>
  );
}

/** Friction, tightness, the pull and the hand, in the column beside the views. */
function KnotSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.knots.play.${key}`);
  const hand = [HELD_N[0], Math.min(HELD_N[1], setup.pull_n)] as const;
  return (
    <>
      <SliderField
        label={p("friction")}
        unit=""
        value={setup.friction}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        marks={[0.08, 0.22]}
        hint={p("friction_hint")}
        onChange={(v) => onSetup({ friction: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("tight")}
        unit="%"
        value={100 * setup.tight}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("tight_hint")}
        onChange={(v) => onSetup({ tight: clamp(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("pull")}
        unit="N"
        value={setup.pull_n}
        min={PULL_N[0]}
        max={PULL_N[1]}
        step={10}
        digits={0}
        marks={[100]}
        hint={p("pull_hint")}
        onChange={(v) => {
          const pull_n = clamp(v, PULL_N);
          onSetup({ pull_n, held_n: Math.min(setup.held_n, pull_n) });
        }}
      />
      <SliderField
        label={p("held")}
        unit="N"
        value={setup.held_n}
        min={hand[0]}
        max={hand[1]}
        step={1}
        digits={0}
        hint={p("held_hint")}
        onChange={(v) => onSetup({ held_n: clamp(v, hand) })}
      />
    </>
  );
}

function KnotsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** How far the free ends have run into the knot, 0 to 1, and how long a holding knot has been tugged at. */
  const [slipped, setSlipped] = useState(0);
  const [tugged, setTugged] = useState(0);
  const shown = figures(setup);
  const undone = slipped >= 1;

  useFrameLoop(running, (dt) => {
    if (!shown.holds && !undone) setSlipped(Math.min(1, slipped + dt / SLIP_S));
    else if (shown.holds && tugged < TUG_S) setTugged(Math.min(TUG_S, tugged + dt));
    else setRunning(false);
  });

  const back = () => {
    setSlipped(0);
    setTugged(0);
  };
  /** A slider leaves the rope where it has slipped to; one that has come undone is tied again. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    setTugged(0);
    if (undone) setSlipped(0);
  };
  /** Another knot is tied afresh, and pulled at once. */
  const tie = (knot: Knot) => {
    setSetup({ ...setup, knot });
    back();
    if (startsRunning()) setRunning(true);
  };
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && undone) setSlipped(0);
    if (on) setTugged(0);
    setRunning(on);
  };

  // A check case's "Set it up": its knot, its friction and its forces, not yet pulled.
  useCheckSetting("knots", (setting) => {
    setSetup(setupFrom(setup, setting));
    back();
    setRunning(false);
    return true;
  });

  const p = (key: string) => t(`experiments.knots.play.${key}`);
  return (
    <>
      <WidgetCard
        title={p("title")}
        hint={p("hint")}
        actions={
          <>
            <RunPauseButton running={running} onRunningChange={run} started={(slipped > 0 && !undone) || tugged > 0} />
            <RestartButton onClick={back} onRunningChange={setRunning} />
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
          <div className={SIDE.top}>
            <ToggleGroup
              label={p("knot")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={setup.knot}
              onChange={(knot: Knot) => tie(knot)}
              options={(["reef", "granny"] as const).map((value) => ({ value, label: p(`knots.${value}`) }))}
            />
          </div>
          <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
            <figure className="space-y-2">
              <KnotView setup={setup} slipped={slipped} tug={tugAt(tugged)} />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
            <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
              <ShareChart setup={setup} shown={shown} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.knots.chart.caption")}
              </figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <Status setup={setup} shown={shown} undone={undone} />
            <KnotSliders setup={setup} onSetup={change} />
            <Figures
              tiles={[
                { key: "needed", label: p("needed"), value: shown.needed_n, digits: 1, unit: "N" },
                { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
                { key: "threshold", label: p("threshold"), value: shown.threshold, digits: 3 },
                { key: "wrap", label: p("wrap"), value: shown.wrap_rad / (2 * Math.PI), digits: 2 },
              ]}
            />
          </div>
        </div>
      </WidgetCard>
      <ColoursCard diagram={setup.diagram} onDiagram={(diagram) => setSetup({ ...setup, diagram })} />
    </>
  );
}
