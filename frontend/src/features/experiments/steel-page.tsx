import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SteelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/steel";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  history,
  LAYERS,
  LEAST_MM,
  MEDIA,
  MOST_MM,
  STEPS,
  type Blade,
  type History,
  type Medium,
  type SteelFigures,
} from "./simulate/steel";
import { SIDE } from "./stage";
import { SteelComputed, SteelModel, SteelTrick } from "./steel-sections";
import { CutView, RaceChart } from "./steel-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the film of a cooling takes, whatever it took, and how long the preview then shows the cold blade, s. */
const FILM_S = 8;
const HOLD_S = 3;
/** The thick plate: its middle comes too late, and only its skin gets hard. */
const THICK: Blade = { medium: "water", thickness_mm: 25 };
/** Up to so much pearlite in the middle the blade is called hard right through. */
const HARD_THROUGH = 0.1;
/** Up to this share of the way to the middle the hard layer is called a skin. */
const SKIN = 0.25;

type Say = (key: string, o?: Record<string, string>) => string;

const isMedium = (value: unknown): value is Medium => MEDIA.some((medium) => medium === value);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The blade a check case asks for, over the reader's. */
function bladeFrom(current: Blade, setting: CheckSetting): Blade {
  return {
    medium: isMedium(setting.medium) ? setting.medium : current.medium,
    thickness_mm: settingNumber(setting, "thickness_mm", current.thickness_mm),
  };
}

/** The step of the cooling `at` seconds into the film; null is the cold blade. */
const stepAt = (at: number | null): number => (at === null ? STEPS : Math.round(STEPS * clamp(at / FILM_S, 0, 1)));

/**
 * Hard by quenching (`experiments.steel`): a glowing blade cut through while it cools in the
 * furnace, in air, in oil or in water, from the browser port (`simulate/steel.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SteelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.steel as SteelRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="steel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.steel.at.blade")}</p>
          <p>{t("experiments.steel.at.play")}</p>
        </>
      }
      whatHappens={<SteelModel />}
      computed={<SteelComputed />}
      sweetSpot={<SteelTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SteelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

let thick: History | null = null;
/** The thick plate's cooling, reckoned once, for the overview's card. */
const thickWhole = (): History => (thick ??= history(THICK));

/** The thick plate cold, then cooling in water, again and again, for the overview. */
export function SteelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const into = (time % (HOLD_S + FILM_S)) - HOLD_S;
  const whole = thickWhole();
  return <CutView blade={THICK} whole={whole} step={stepAt(into < 0 ? null : into)} shown={figures(THICK, whole)} />;
}

/** What the reader is told of the cold blade: hard throughout, partly, outside or as a skin only, or too slow. */
function statusOf(p: Say, blade: Blade, shown: SteelFigures, locale: string): string {
  const [middle, face] = [shown.hrc[0], shown.hrc[LAYERS]].map((hrc) => formatNumber(hrc, 0, locale));
  const share = formatNumber(100 * shown.pearlite[0], 0, locale);
  const mm = formatNumber(shown.hard_mm, 1, locale);
  if (shown.pearlite[0] < HARD_THROUGH) return p("status.hard", { middle, face });
  if (shown.pearlite[0] < 0.5) return p("status.part", { middle, face, share });
  if (shown.hard_mm > (SKIN * blade.thickness_mm) / 2) return p("status.deep", { middle, face, mm, share });
  if (shown.hard_mm > 0) return p("status.skin", { middle, face, mm });
  return p("status.soft", { middle, share });
}

function SteelTiles({ shown }: { shown: SteelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steel.play.${key}`);
  const rate = shown.middle_k_s;
  return (
    <Figures
      tiles={[
        { key: "face", label: p("face_tile"), value: shown.hrc[LAYERS], digits: 0, unit: "HRC" },
        { key: "middle", label: p("middle_tile"), value: shown.hrc[0], digits: 0, unit: "HRC" },
        { key: "pearlite", label: p("pearlite_tile"), value: 100 * shown.pearlite[0], digits: 0, unit: "%" },
        { key: "rate", label: p("rate_tile"), value: rate, digits: rate < 1 ? 2 : rate < 100 ? 1 : 0, unit: "K/s" },
        { key: "critical", label: p("critical_tile"), value: shown.critical_k_s, digits: 0, unit: "K/s" },
        { key: "half", label: p("half_tile"), value: shown.half_k_s, digits: 0, unit: "K/s" },
      ]}
    />
  );
}

/** What the blade goes into, and how thick it is. */
function SteelControls({ blade, onBlade }: { blade: Blade; onBlade: (next: Blade) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steel.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("medium")}
        labelPlacement="above"
        size="sm"
        value={blade.medium}
        onChange={(medium: Medium) => onBlade({ ...blade, medium })}
        options={MEDIA.map((medium) => ({ value: medium, label: t(`experiments.steel.media.${medium}`) }))}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={blade.thickness_mm}
        min={LEAST_MM}
        max={MOST_MM}
        step={0.1}
        digits={1}
        marks={[4, 25]}
        hint={p("thickness_hint")}
        onChange={(v) => onBlade({ ...blade, thickness_mm: clamp(v, LEAST_MM, MOST_MM) })}
      />
    </>
  );
}

function SteelPlay({ start }: { start: SteelRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [blade, setBlade] = useState<Blade>(start);
  /** Seconds into the film; null once the blade is cold, which is how the page opens. */
  const [at, setAt] = useState<number | null>(null);
  const cooling = at !== null && at < FILM_S;
  const step = stepAt(cooling ? at : null);
  const whole = useMemo(() => history(blade), [blade]);
  const shown = useMemo(() => figures(blade, whole), [blade, whole]);

  useFrameLoop(cooling, (dt) => setAt((s) => (s === null ? null : s + dt)));

  /** Another blade: cold at once, no film left running for the one before. */
  const change = (next: Blade) => {
    setAt(null);
    setBlade(next);
  };

  // A check case's "Set it up": its whole blade.
  useCheckSetting("steel", (setting) => {
    change(bladeFrom(blade, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.steel.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={() => setAt(cooling ? null : 0)}>
          {p(cooling ? "skip" : "cool")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => change(start)}>
              {p("thin")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change(THICK)}>
              {p("thick")}
            </Button>
          </div>
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {cooling ? p("status.cooling") : statusOf(p, blade, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CutView blade={blade} whole={whole} step={step} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RaceChart whole={whole} step={step} medium={blade.medium} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.steel.race.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SteelControls blade={blade} onBlade={change} />
          <SteelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
