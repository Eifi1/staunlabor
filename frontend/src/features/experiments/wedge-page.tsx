import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WedgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wedge";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ANGLE,
  DEPTH,
  figures,
  FRICTION,
  MAUL_DEG,
  PUSH,
  THIN_DEG,
  type Setup,
  type WedgeFigures,
} from "./simulate/wedge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WedgeComputed, WedgeModel, WedgeTrick } from "./wedge-sections";
import { LogView, SideChart } from "./wedge-views";

/** How long the wedge goes in and comes out in the drawing, seconds: free, the model has no time. */
const IN_S = 0.4;
const OUT_S = 0.9;
/** The preview, seconds: the wedge driven in and pushed on, let go, and from the start again. */
const PREVIEW = { let_go: 4, again: 7 } as const;

/** Below this, newtons, whole numbers would read naught close to the limit of sticking. */
const LITTLE_N = 0.5;

/** Whether the blow is on or the wedge has been let go, and since how long. */
interface Motion {
  pushed: boolean;
  seconds: number;
}
const DRIVEN: Motion = { pushed: true, seconds: IN_S };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How far of its depth the wedge is in the wood. */
function shareOf({ pushed, seconds }: Motion, holds: boolean): number {
  if (pushed) return Math.min(1, seconds / IN_S);
  return holds ? 1 : Math.max(0, 1 - seconds / OUT_S);
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { angle_deg: n("angle_deg"), friction: n("friction"), push_n: n("push_n"), depth_mm: n("depth_mm") };
}

/**
 * The wedge that splits (`experiments.wedge`): a wedge in the end of a log, pushed and let go, from the browser port (`simulate/wedge.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WedgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wedge as WedgeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wedge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wedge.at.wood")}</p>
          <p>{t("experiments.wedge.at.page")}</p>
        </>
      }
      whatHappens={<WedgeModel />}
      computed={<WedgeComputed />}
      sweetSpot={<WedgeTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WedgePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wedge driven in, let go and stuck, again and again, for the overview. */
export function WedgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wedge as WedgeRequest | undefined;
  return start ? <WedgeLoop start={start} paused={paused} /> : <PreviewPending />;
}

function WedgeLoop({ start, paused = false }: { start: WedgeRequest; paused?: boolean }) {
  const [seconds, setSeconds] = useState(IN_S);
  useFrameLoop(!paused, (dt) => setSeconds((seconds + dt) % PREVIEW.again));
  const shown = figures(start);
  const pushed = seconds < PREVIEW.let_go;
  const motion = { pushed, seconds: pushed ? seconds : seconds - PREVIEW.let_go };
  return <LogView setup={start} shown={shown} share={shareOf(motion, shown.holds)} pushed={pushed} />;
}

/** What the wedge does: how it pushes, or whether it stays in the wood by itself. */
function useStatus(setup: Setup, shown: WedgeFigures, pushed: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.wedge.play.status.${key}`, values);
  if (pushed) {
    const [side, smooth] = [n(shown.side_n / 1000, 1), n(shown.smooth_side_n / 1000, 1)];
    const values = { push: n(setup.push_n / 1000, 1), side, smooth };
    return s(side === smooth ? "pushed_smooth" : "pushed", values);
  }
  // Two more digits where one would show the wedge's angle and the limit alike.
  const digits = Math.abs(setup.angle_deg - shown.stick_deg) < 0.1 ? 3 : 1;
  const values = {
    angle: n(setup.angle_deg, digits),
    stick: n(shown.stick_deg, digits),
    pull: Math.abs(shown.pull_n) < LITTLE_N ? s("little", {}) : n(Math.abs(shown.pull_n), 0),
  };
  return s(shown.holds ? "holds" : "out", values);
}

type Change = (next: Partial<Setup>) => void;

/** The wedge's angle, how rough it is, the push and the depth. */
function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wedge.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE[0]}
        max={ANGLE[1]}
        step={1}
        digits={0}
        marks={[THIN_DEG, MAUL_DEG]}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={setup.friction}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        marks={[0.3, 0.5]}
        hint={p("friction_hint")}
        onChange={(v) => onChange({ friction: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("push")}
        unit="kN"
        value={setup.push_n / 1000}
        min={PUSH[0] / 1000}
        max={PUSH[1] / 1000}
        step={0.1}
        digits={1}
        hint={p("push_hint")}
        onChange={(v) => onChange({ push_n: clamp(Math.round(v * 1000), PUSH) })}
      />
      <SliderField
        label={p("depth")}
        unit="mm"
        value={setup.depth_mm}
        min={DEPTH[0]}
        max={DEPTH[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ depth_mm: clamp(v, DEPTH) })}
      />
    </>
  );
}

/** What the push does to the wood, and what becomes of the wedge once it is let go. */
function WedgeTiles({ shown }: { shown: WedgeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wedge.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "side", label: p("side"), value: shown.side_n / 1000, digits: 1, unit: "kN" },
        { key: "smooth", label: p("smooth"), value: shown.smooth_side_n / 1000, digits: 1, unit: "kN" },
        { key: "face", label: p("face"), value: shown.normal_n / 1000, digits: 1, unit: "kN" },
        { key: "gap", label: p("gap"), value: shown.opening_mm, digits: 1, unit: "mm" },
        { key: "opens", label: p("opens"), value: 100 * shown.opens, digits: 0, unit: "%" },
        { key: "stick", label: p("stick"), value: shown.stick_deg, digits: 1, unit: "°" },
        {
          key: "pull",
          label: p("pull"),
          value: shown.holds ? shown.pull_n : null,
          digits: shown.pull_n < LITTLE_N ? 1 : 0,
          unit: "N",
          note: shown.holds ? undefined : p("pull_none"),
        },
      ]}
    />
  );
}

function WedgePlay({ start }: { start: WedgeRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const [motion, setMotion] = useState<Motion>(DRIVEN);
  const shown = figures(setup);
  const status = useStatus(setup, shown, motion.pushed);

  const lasts = motion.pushed ? IN_S : OUT_S;
  useFrameLoop(motion.seconds < lasts, (dt) => setMotion({ ...motion, seconds: motion.seconds + dt }));

  /** The blow or the letting go, for a reader with reduced motion at once at its end. */
  const move = (pushed: boolean) => {
    const seconds = prefersReducedMotion(false) ? (pushed ? IN_S : OUT_S) : 0;
    setMotion({ pushed, seconds });
  };
  /** Any change: the wedge under its push again. */
  const change: Change = (next) => {
    setMotion(DRIVEN);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its wedge, under its push.
  useCheckSetting("wedge", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.wedge.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => move(true)}>
            {p("strike")}
          </Button>
          <Button size="sm" variant="secondary" disabled={!motion.pushed} onClick={() => move(false)}>
            {p("let_go")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" variant="secondary" onClick={() => change({ angle_deg: THIN_DEG })}>
            {p("thin")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change({ angle_deg: MAUL_DEG })}>
            {p("maul")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LogView setup={setup} shown={shown} share={shareOf(motion, shown.holds)} pushed={motion.pushed} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SideChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={change} />
          <WedgeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
