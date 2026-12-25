import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TensegrityRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tensegrity";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  END_M,
  LEAST_DEG,
  MOST_DEG,
  REST_DEG,
  START_TIGHTEN_M,
  STRUT_M,
  figures,
  letGo,
  type Prism,
  type TensegrityFigures,
} from "./simulate/tensegrity";
import { SIDE } from "./stage";
import { TensegrityComputed, TensegrityModel, TensegrityTrick } from "./tensegrity-sections";
import { HAND_DEG, PrismView, TorqueChart, type View } from "./tensegrity-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the prism, the top's twist, whether a hand holds it, how it is seen. */
interface Setup {
  prism: Prism;
  twist: number;
  hand: boolean;
  view: View;
}

/** The top turning back by itself once let go: from where, to where, for how long already. */
interface Spring {
  from: number;
  to: number;
  t: number;
}

/** The sliders' ends: the sticks in mm, the side strings tied shorter in mm. */
const STRUT_MM = { lowest: 110, highest: 300 } as const;
const TIGHTEN_MM = { lowest: -5, highest: 3 } as const;
/** Sticks as long as nine equal strings take: √(1 + 2/√3) times the end strings. */
const EQUAL = Math.sqrt(1 + 2 / Math.sqrt(3));
/** How long the top is drawn turning back, s; the preview's hand: how far and how slowly it turns. */
const SPRING_S = 0.7;
const PREVIEW = { swing: 12, period: 4 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mmOf = (m: number) => m * 1000;

function startOf(start: TensegrityRequest): Setup {
  const prism = { strut_m: start.strut_m, end_m: start.end_m, tighten_m: start.tighten_m };
  return { prism, twist: letGo(prism, REST_DEG), hand: false, view: "side" };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Prism) => settingNumber(setting, key, current.prism[key]);
  const prism = { strut_m: n("strut_m"), end_m: n("end_m"), tighten_m: n("tighten_m") };
  const hand = setting.hand === "held";
  const twist = clamp(settingNumber(setting, "twist_deg", REST_DEG), HAND_DEG.lowest, HAND_DEG.highest);
  return { ...current, prism, hand, twist: hand ? twist : letGo(prism, twist) };
}

/**
 * Sticks standing in the air (`experiments.tensegrity`): the tensegrity
 * prism, three sticks and nine strings, turned by a hand, tied tighter or
 * looser, let go. From the browser port (`simulate/tensegrity.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TensegrityPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tensegrity as TensegrityRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="tensegrity"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tensegrity.at.prism")}</p>
          <p>{t("experiments.tensegrity.at.turn")}</p>
          <p>{t("experiments.tensegrity.at.question")}</p>
        </>
      }
      whatHappens={<TensegrityModel />}
      computed={<TensegrityComputed prism={setup?.prism ?? null} />}
      sweetSpot={<TensegrityTrick prism={setup?.prism ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TensegrityPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A hand turning the top to and fro about 150°, for the overview. */
export function TensegrityPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tensegrity as TensegrityRequest | undefined;
  return start ? <TensegrityPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: held by the hand, standing, just fitting or loose; and sticks that would cross. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: TensegrityFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tensegrity.play.status.${key}`, values);
  const now = shown.now;
  const touch = shown.gap_m < 0 ? ` ${s("touch")}` : "";
  if (setup.hand) {
    const twist = n(now.twist_deg, 1);
    const held = now.slack
      ? s("held_free", { twist })
      : s("held", { twist, torque: n(Math.abs(now.torque_nm) * 1000, 1) });
    return held + touch;
  }
  if (shown.free_range_deg) {
    const [lo, hi] = shown.free_range_deg;
    return s("loose", { lo: n(Math.max(lo, LEAST_DEG), 1), hi: n(Math.min(hi, MOST_DEG), 1) }) + touch;
  }
  // Tied exactly to fit: no pull, though the top may rest a hair off 150°, where the halving stopped.
  if (setup.prism.tighten_m === 0) return s("fits") + touch;
  return s("rest", { side: n(now.side_n, 2), strut: n(now.strut_n, 2) }) + touch;
}

/** The prism's sliders, what is seen and the figures, in the column beside the views. */
function TensegrityControls({
  setup,
  onChange,
  shown,
}: {
  setup: Setup;
  onChange: (next: Setup) => void;
  shown: TensegrityFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.tensegrity.play.${key}`, o);
  const { prism } = setup;
  const withPrism = (next: Partial<Prism>) => {
    const changed = { ...prism, ...next };
    onChange({ ...setup, prism: changed, twist: setup.hand ? setup.twist : letGo(changed, setup.twist) });
  };
  const now = shown.now;
  const free = shown.free_range_deg;
  const naught = String(shown.zero_modes);
  return (
    <>
      <SliderField
        label={p("twist")}
        unit="°"
        value={setup.twist}
        min={HAND_DEG.lowest}
        max={HAND_DEG.highest}
        step={0.5}
        digits={1}
        marks={[REST_DEG]}
        hint={p("twist_hint")}
        onChange={(v) => onChange({ ...setup, hand: true, twist: clamp(v, HAND_DEG.lowest, HAND_DEG.highest) })}
      />
      <SliderField
        label={p("tighten")}
        unit="mm"
        value={mmOf(prism.tighten_m)}
        min={TIGHTEN_MM.lowest}
        max={TIGHTEN_MM.highest}
        step={0.1}
        digits={1}
        marks={[0, mmOf(START_TIGHTEN_M)]}
        hint={p("tighten_hint")}
        onChange={(v) => withPrism({ tighten_m: clamp(v, TIGHTEN_MM.lowest, TIGHTEN_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("strut")}
        unit="mm"
        value={mmOf(prism.strut_m)}
        min={STRUT_MM.lowest}
        max={STRUT_MM.highest}
        step={0.5}
        digits={1}
        marks={[mmOf(EQUAL * END_M), mmOf(STRUT_M)]}
        hint={p("strut_hint")}
        onChange={(v) => withPrism({ strut_m: clamp(v, STRUT_MM.lowest, STRUT_MM.highest) / 1000 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "twist", label: p("twist_tile"), value: now.twist_deg, digits: 1, unit: "°" },
          { key: "height", label: p("height_tile"), value: mmOf(now.height_m), digits: 1, unit: "mm" },
          { key: "side", label: p("side_tile"), value: now.side_n, digits: 2, unit: "N" },
          { key: "end", label: p("end_tile"), value: now.end_n, digits: 2, unit: "N" },
          { key: "strut", label: p("strut_tile"), value: now.strut_n, digits: 2, unit: "N" },
          { key: "torque", label: p("torque_tile"), value: Math.abs(now.torque_nm) * 1000, digits: 1, unit: "mN·m" },
          { key: "stiffness", label: p("stiffness_tile"), value: shown.stiffness_nm, digits: 3, unit: "N·m/rad" },
          {
            key: "mode",
            label: p("mode_tile"),
            value: shown.twist_mode,
            digits: 1,
            unit: "N/m",
            note: p("mode_note", { n: naught }),
          },
          { key: "gap", label: p("gap_tile"), value: mmOf(shown.gap_m), digits: 1, unit: "mm" },
          {
            key: "free",
            label: p("free_tile"),
            value: free ? Math.min(180, (free[1] - free[0]) / 2) : 0,
            digits: 1,
            unit: "°",
            note: free
              ? p("free_note", {
                  lo: formatNumber(Math.max(free[0], LEAST_DEG), 1, locale),
                  hi: formatNumber(Math.min(free[1], MOST_DEG), 1, locale),
                })
              : undefined,
          },
        ]}
      />
    </>
  );
}

function TensegrityPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [spring, setSpring] = useState<Spring | null>(null);
  const eased = spring ? 1 - (1 - Math.min(1, spring.t / SPRING_S)) ** 3 : 0;
  const twist = preview
    ? REST_DEG + PREVIEW.swing * Math.sin((2 * Math.PI * clock) / PREVIEW.period)
    : spring
      ? spring.from + (spring.to - spring.from) * eased
      : setup.twist;
  const shown = figures(setup.prism, twist);

  useFrameLoop(preview ? running : spring !== null, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    if (!spring) return;
    const next = { ...spring, t: spring.t + dt };
    setSpring(next.t >= SPRING_S ? null : next);
  });

  const change = (next: Setup) => {
    setSpring(null);
    onSetup?.(next);
  };
  /** The hand lets go: the top turns back to where no string pulls it on, drawn turning unless motion is reduced. */
  const release = () => {
    const to = letGo(setup.prism, setup.twist);
    if (startsRunning()) setSpring({ from: setup.twist, to, t: 0 });
    onSetup?.({ ...setup, hand: false, twist: to });
  };

  // A check case's "Set it up": its prism, and the hand holding the top or not.
  useCheckSetting("tensegrity", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const turn = (deg: number) => change({ ...setup, hand: true, twist: deg });
  const handShown = preview || (setup.hand && !spring);
  const scene = (
    <PrismView
      prism={setup.prism}
      shown={handShown ? shown.now : { ...shown.now, torque_nm: 0 }}
      view={setup.view}
      onTurn={preview || !onSetup ? undefined : turn}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.tensegrity.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" disabled={!setup.hand} onClick={release}>
          {p("let_go")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("view")}
            labelPlacement="above"
            size="sm"
            value={setup.view}
            onChange={(v: View) => onSetup({ ...setup, view: v })}
            options={[
              { value: "side", label: p("view_side") },
              { value: "top", label: p("view_top") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TorqueChart prism={setup.prism} shown={shown.now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tensegrity.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TensegrityControls setup={setup} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
