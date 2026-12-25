import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RupertRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rupert";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RupertComputed, RupertModel, RupertTrick } from "./rupert-sections";
import { PassageView, ShadowView, slideRange } from "./rupert-views";
import {
  PASSES,
  SOLIDS,
  figures,
  nieuwland,
  published,
  scene,
  wallis,
  type Passage,
  type RupertFigures,
  type Solid,
} from "./simulate/rupert";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the copy takes through the tunnel, from wholly before the solid to wholly past it, s. */
const SLIDE_S = 4;
/** A copy this close to 1 fits exactly and leaves no rim: the engine's wall of a billionth. */
const EXACT = PASSES - 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Translate = (key: string, values?: Record<string, string>) => string;

/** The passage a check case asks for, over the reader's: its solid, views, turn and shift. */
function setupFrom(current: Passage, setting: CheckSetting): Passage {
  const n = (key: keyof Passage) => settingNumber(setting, key, current[key] as number);
  const solid = SOLIDS.includes(setting.solid as Solid) ? (setting.solid as Solid) : current.solid;
  return {
    solid,
    theta_deg: n("theta_deg"),
    phi_deg: n("phi_deg"),
    copy_theta_deg: n("copy_theta_deg"),
    copy_phi_deg: n("copy_phi_deg"),
    turn_deg: n("turn_deg"),
    shift_x: n("shift_x"),
    shift_y: n("shift_y"),
  };
}

/** What the status line says: through with a rim, exactly with none, or sticking out. */
function statusOf(t: Translate, locale: string, p: Passage, f: RupertFigures): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.rupert.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const rim = n(100 * Math.abs(f.clearance), 1);
  const said = f.passes
    ? s("through", { rim, scale: n(f.scale, 4) })
    : f.scale >= 1 - EXACT
      ? s("exact")
      : s("blocked", { rim });
  const better = !f.passes && f.best_scale > PASSES ? ` ${s("better", { turn: n(f.best_turn_deg, 1) })}` : "";
  const shifted = p.shift_x !== 0 || p.shift_y !== 0 ? ` ${s("shifted")}` : "";
  return `${said}${better}${shifted}`;
}

/**
 * The cube through the cube (`experiments.rupert`): a solid with a straight
 * tunnel and its copy, turned by the reader with five sliders, the shadows
 * along the tunnel, the copy sliding through, and every figure from the
 * browser port (`simulate/rupert.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults. Nothing is held back: "Wallis",
 * "Nieuwland" and "Known way" set the page's answer (the rule of 2026-12-15).
 */
export function RupertPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rupert as RupertRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Passage | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rupert"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rupert.at.cubes")}</p>
          <p>{t("experiments.rupert.at.wager")}</p>
          <p>{t("experiments.rupert.at.here")}</p>
        </>
      }
      whatHappens={<RupertModel />}
      computed={<RupertComputed />}
      sweetSpot={setup ? <RupertTrick passage={setup} /> : null}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RupertPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Nieuwland's cube sliding through its tunnel, again and again, for the overview. */
export function RupertPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.rupert ? <RupertPlay setup={nieuwland()} preview paused={paused} /> : <PreviewPending />;
}

/** The solid, the tunnel's and the copy's views and the copy's turn; the status and the figures. */
function RupertControls({ setup, onSetup, f }: { setup: Passage; onSetup: (next: Passage) => void; f: RupertFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.rupert.play.${key}`, values);
  const angle = (key: keyof Passage, max: number, marks: number[]) => (
    <SliderField
      label={p(key)}
      unit="°"
      value={setup[key] as number}
      min={0}
      max={max}
      step={0.1}
      digits={1}
      marks={marks}
      hint={p(`${key}_hint`)}
      onChange={(v) => onSetup({ ...setup, [key]: clamp(v, 0, max) })}
    />
  );
  return (
    <>
      <ToggleGroup
        label={p("solid")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.solid}
        onChange={(v: Solid) => onSetup({ ...setup, solid: v, shift_x: 0, shift_y: 0 })}
        options={SOLIDS.map((v) => ({ value: v, label: p(`solids.${v}`) }))}
      />
      {angle("theta_deg", 360, [45])}
      {angle("phi_deg", 180, [54.7, 70.5])}
      {angle("copy_theta_deg", 360, [0])}
      {angle("copy_phi_deg", 180, [0])}
      {angle("turn_deg", 360, [f.best_turn_deg])}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, locale, setup, f)}
      </p>
      <Figures
        tiles={[
          { key: "scale", label: p("scale"), value: f.scale, digits: 4 },
          {
            key: "best",
            label: p("best"),
            value: f.best_scale,
            digits: 4,
            note: p("best_note", { turn: formatNumber(f.best_turn_deg, 1, locale) }),
          },
          { key: "rim", label: p("rim"), value: 100 * f.clearance, digits: 1, unit: "%" },
          { key: "omega", label: p("omega"), value: f.turn_angle_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

function RupertPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Passage; onSetup?: (next: Passage) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [slide, setSlide] = useState(0);
  const f = useMemo(() => figures(setup), [setup]);
  const placed = useMemo(() => scene(setup), [setup]);
  const along = f.passes ? slide : 0;

  useFrameLoop(running && f.passes, (dt) => {
    const next = slide + dt / SLIDE_S;
    if (preview) setSlide(next % 1);
    else if (next >= 1) {
      setSlide(1);
      setRunning(false);
    } else setSlide(next);
  });

  /** A new passage: the copy back before the solid, standing still. */
  const set = (next: Passage) => {
    setSlide(0);
    setRunning(false);
    onSetup?.(next);
  };

  // A check case's "Set it up": its solid, its two views, its turn and its shift.
  useCheckSetting("rupert", (setting) => {
    if (preview || !onSetup) return false;
    set(setupFrom(setup, setting));
    return true;
  });

  const [from, to] = slideRange(placed);
  const view = (
    <PassageView
      solid={setup.solid}
      scene={placed}
      inner={f.inner}
      slide={from + (to - from) * along}
      passes={f.passes}
    />
  );
  if (preview || !onSetup) return view;

  /** Run: through the tunnel, from the start again once it is through; at once for reduced motion. */
  const toggle = (next: boolean) => {
    if (!next) return setRunning(false);
    if (!startsRunning()) return setSlide(1);
    if (slide >= 1) setSlide(0);
    setRunning(true);
  };
  const p = (key: string) => t(`experiments.rupert.play.${key}`);
  const cube = setup.solid === "cube";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={slide > 0} disabled={!f.passes} onRunningChange={toggle} />
          <RestartButton
            disabled={!f.passes}
            onClick={() => setSlide(0)}
            onRunningChange={(next) => setRunning(next && startsRunning())}
          />
          <IconAction
            icon={RotateCw}
            label={p("best_turn")}
            disabled={Math.abs(setup.turn_deg - f.best_turn_deg) < 1e-9}
            onClick={() => set({ ...setup, turn_deg: f.best_turn_deg })}
          />
          {cube && (
            <Button variant="secondary" size="sm" onClick={() => set(wallis())}>
              {p("wallis")}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => set(cube ? nieuwland() : published(setup.solid))}>
            {p(cube ? "nieuwland" : "known")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The side view sticks on a phone, the view along the tunnel docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[3fr_2fr]">
              {view}
              <ShadowView outer={f.outer} inner={f.inner} scale={f.scale} passes={f.passes} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RupertControls setup={setup} onSetup={set} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
