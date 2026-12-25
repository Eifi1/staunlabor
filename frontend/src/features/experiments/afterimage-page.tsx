import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AfterimageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AfterimageComputed, AfterimageModel, AfterimageTrick } from "./afterimage-sections";
import { FieldView, PairView, TimeChart } from "./afterimage-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/afterimage";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending } from "./preview-mode";
import { figures, makeStare, nameOf, type AfterimageFigures, type Stare } from "./simulate/afterimage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The crosses the buttons offer, by their hue in degrees. */
const PRESETS = [0, 45, 85, 135, 180, 240, 275] as const;
/** The sliders' ends. */
const HUE = { lowest: 0, highest: 355 } as const;
const STARE_S = { lowest: 1, highest: 60 } as const;
const WALL_M = { lowest: 0.5, highest: 10 } as const;
/** How long the empty field is looked at, s: by then a thirtieth of the afterimage is left. */
const LOOK_S = 20;
/** The three kinds of cones in the engine's order. */
const CONE_KEYS = ["long", "middle", "short"] as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

type Phase = "ready" | "stare" | "blank" | "done";

/** Where a run stands `clock` seconds after its start. */
function phaseOf(clock: number, stareS: number): Phase {
  if (clock <= 0) return "ready";
  if (clock < stareS) return "stare";
  return clock < stareS + LOOK_S ? "blank" : "done";
}

/**
 * The afterimage (`experiments.afterimage`): a coloured cross to stare at, a
 * field left empty after it, and beside it, once asked for or once the empty
 * field has been looked at, what the cones' model expects, from the browser port
 * (`simulate/afterimage.ts`, held to the engine by `simulate.test.ts`). Nothing
 * starts by itself, flickers or is recorded. No route: the start comes with the
 * defaults.
 */
export function AfterimagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.afterimage as AfterimageRequest | undefined) ?? null;
  const [chosen, setStare] = useState<Stare | null>(null);
  const stare = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="afterimage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.afterimage.at.stare")}</p>
          <p>{t("experiments.afterimage.at.blank")}</p>
          <p>{t("experiments.afterimage.at.wall")}</p>
        </>
      }
      whatHappens={<AfterimageModel />}
      computed={<AfterimageComputed />}
      sweetSpot={<AfterimageTrick stare={stare} />}
    >
      {defaults.isPending || !stare ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AfterimagePlay stare={stare} onStare={setStare} />
      )}
    </ExhibitFrame>
  );
}

/** The green cross and what it leaves on the grey, side by side and still, for the overview. */
export function AfterimagePreview() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.afterimage as AfterimageRequest | undefined;
  if (!start) return <PreviewPending />;
  const shown = figures(start);
  const p = (key: string) => t(`experiments.afterimage.pair.${key}`);
  return (
    <PairView
      left={shown.cross_rgb}
      right={shown.after_rgb}
      labels={[p("cross"), p("after")]}
      name={t("experiments.afterimage.view_preview")}
    />
  );
}

/** The cross's hue, the stare and the wall. */
function AfterimageSliders({ stare, onChange }: { stare: Stare; onChange: (next: Partial<Stare>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.afterimage.play.${key}`);
  return (
    <>
      <SliderField
        label={p("hue")}
        unit="°"
        value={stare.hue_deg}
        min={HUE.lowest}
        max={HUE.highest}
        step={5}
        digits={0}
        hint={p("hue_hint")}
        onChange={(v) => onChange({ hue_deg: clamp(v, HUE) })}
      />
      <SliderField
        label={p("stare")}
        unit="s"
        value={stare.stare_s}
        min={STARE_S.lowest}
        max={STARE_S.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("stare_hint")}
        onChange={(v) => onChange({ stare_s: clamp(v, STARE_S) })}
      />
      <SliderField
        label={p("wall")}
        unit="m"
        value={stare.wall_m}
        min={WALL_M.lowest}
        max={WALL_M.highest}
        step={0.5}
        digits={1}
        hint={p("wall_hint")}
        onChange={(v) => onChange({ wall_m: clamp(v, WALL_M) })}
      />
    </>
  );
}

/** What the model expects: its colour beside the opposite one, in words and in figures. */
function Guess({ stare, shown }: { stare: Stare; shown: AfterimageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.afterimage.play.${key}`, o);
  const pair = (key: string) => t(`experiments.afterimage.pair.${key}`);
  const least = shown.excited.indexOf(Math.min(...shown.excited));
  return (
    <div className="space-y-3">
      <figure className="space-y-1">
        <PairView
          left={shown.after_rgb}
          right={shown.opposite_rgb}
          labels={[pair("model"), pair("opposite")]}
          name={t("experiments.afterimage.view_guess")}
        />
        <figcaption className="text-center text-caption text-muted">{pair("caption")}</figcaption>
      </figure>
      <p className="text-sm font-medium text-primary">
        {p("answer", {
          cross: p(`names.${nameOf(stare.hue_deg)}`),
          after: p(`names.${shown.after_name}`),
          cones: t(`experiments.afterimage.cones.${CONE_KEYS[least]}`),
          percent: formatNumber(100 * (shown.answers[least] - 1), 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "after", label: p("after_tile"), value: shown.after_deg, digits: 0, unit: "°" },
          { key: "off", label: p("off_tile"), value: shown.off_deg, digits: 0, unit: "°" },
          {
            key: "chroma",
            label: p("chroma_tile"),
            value: shown.after_chroma,
            digits: 0,
            note: p("chroma_note", { chroma: formatNumber(shown.chroma, 0, locale) }),
          },
        ]}
      />
    </div>
  );
}

function AfterimagePlay({ stare, onStare }: { stare: Stare; onStare: (next: Stare) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The stare begins when the visitor is ready, never by itself.
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState(0);
  const held = useHeld();
  const shown = useMemo(() => figures(stare), [stare]);
  const end = stare.stare_s + LOOK_S;
  const phase = phaseOf(clock, stare.stare_s);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, clock + dt);
    setClock(next);
    if (next < end) return;
    setRunning(false);
    held.show();
  });

  const restart = () => {
    setRunning(false);
    setClock(0);
  };
  const change = (next: Partial<Stare>) => {
    restart();
    onStare({ ...stare, ...next });
  };
  /** Started again from the end, a run begins with the cross. */
  const run = (on: boolean) => {
    if (on && phase === "done") setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its cross, stare and wall, and the answer it checks.
  useCheckSetting("afterimage", (setting) => {
    restart();
    onStare(
      makeStare({
        hue_deg: settingNumber(setting, "hue_deg", stare.hue_deg),
        stare_s: settingNumber(setting, "stare_s", stare.stare_s),
        wall_m: settingNumber(setting, "wall_m", stare.wall_m),
      }),
    );
    held.show();
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.afterimage.play.${key}`, o);
  const paused = !running && (phase === "stare" || phase === "blank");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0 && phase !== "done"} />
          <RestartButton onClick={restart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("cross")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={PRESETS.some((hue) => hue === stare.hue_deg) ? String(stare.hue_deg) : ""}
            onChange={(v: string) => change({ hue_deg: Number(v) })}
            options={PRESETS.map((hue) => ({ value: String(hue), label: p(`names.${nameOf(hue)}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FieldView cross={phase === "ready" || phase === "stare" ? shown.cross_rgb : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <HeldAnswer held={held}>
            <Guess stare={stare} shown={shown} />
          </HeldAnswer>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${paused ? "paused" : phase}`, { s: formatNumber(stare.stare_s, 0, locale) })}
          </p>
          <AfterimageSliders stare={stare} onChange={change} />
          <Figures
            tiles={[
              { key: "built", label: p("built_tile"), value: 100 * shown.built, digits: 0, unit: "%" },
              { key: "half", label: p("half_tile"), value: shown.half_s, digits: 1, unit: "s" },
              { key: "wall", label: p("wall_tile"), value: shown.wall_scale, digits: 0, unit: "×" },
            ]}
          />
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeChart stareS={stare.stare_s} lookS={LOOK_S} clockS={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.afterimage.time.caption")}
            </figcaption>
          </figure>
        </div>
      </div>
    </WidgetCard>
  );
}
