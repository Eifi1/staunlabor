import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OrigamiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/origami";
import { ExhibitFrame } from "./exhibit-frame";
import { OrigamiComputed, OrigamiModel, OrigamiTrick } from "./origami-sections";
import { PacketView, SheetView } from "./origami-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PANELS, PULL_PCT, SHEET_MM, SLANT_DEG, figures, type Fold, type OrigamiFigures } from "./simulate/origami";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Per cent of the way a second while the sheet opens or closes by itself. */
const PACE_PCT_S = 30;
/** The slant the page starts with, for "at a slant" after the right angle. */
const SLANTED_DEG = 84;
/** The preview: seconds a round, and how far each side of half open, per cent. */
const PREVIEW = { round_s: 9, swing_pct: 45 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
type Change = (next: Partial<Fold>) => void;

/**
 * Folded, and open in one pull (`experiments.origami`): a map whose cross creases stand at a slant, pulled open and closed, from
 * the browser port (`simulate/origami.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function OrigamiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.origami as OrigamiRequest | undefined;
  const [chosen, setChosen] = useState<Fold | null>(null);
  const fold = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="origami"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.origami.at.map")}</p>
          <p>{t("experiments.origami.at.play")}</p>
        </>
      }
      whatHappens={<OrigamiModel fold={fold} />}
      computed={<OrigamiComputed />}
      sweetSpot={<OrigamiTrick fold={fold} />}
    >
      {defaults.isPending || !fold ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OrigamiPlay fold={fold} onFold={(next) => setChosen((before) => next(before ?? fold))} />
      )}
    </ExhibitFrame>
  );
}

/** The map opened and closed, over and over, for the overview. */
export function OrigamiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.origami as OrigamiRequest | undefined;
  return start ? <OrigamiLoop start={start} paused={paused} /> : <PreviewPending />;
}

function OrigamiLoop({ start, paused = false }: { start: Fold } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const pull_pct = 50 + PREVIEW.swing_pct * Math.sin((2 * Math.PI * clock) / PREVIEW.round_s);
  const fold = { ...start, pull_pct };
  return <SheetView fold={fold} shown={figures(fold)} />;
}

/** Closed, open, both ways at once, or at right angles one way after the other. */
function useStatus(fold: Fold, shown: OrigamiFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const key = () => {
    if (fold.pull_pct === PULL_PCT[0]) return "closed";
    if (fold.pull_pct === PULL_PCT[1]) return "open";
    if (fold.slant_deg < SLANT_DEG[1]) return "both";
    if (fold.pull_pct === 50) return "between";
    return fold.pull_pct < 50 ? "first" : "second";
  };
  return t(`experiments.origami.play.status.${key()}`, {
    width: n(100 * shown.width_share),
    length: n(100 * shown.length_share),
    long: n(shown.packet_mm),
    high: n(shown.packet_high_mm),
  });
}

function OrigamiSliders({ fold, onChange }: { fold: Fold; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.origami.play.${key}`);
  return (
    <>
      <SliderField
        label={p("slant")}
        unit="°"
        value={fold.slant_deg}
        min={SLANT_DEG[0]}
        max={SLANT_DEG[1]}
        step={1}
        digits={0}
        hint={p("slant_hint")}
        onChange={(v) => onChange({ slant_deg: clamp(v, SLANT_DEG) })}
      />
      <SliderField
        label={p("columns")}
        unit=""
        value={fold.columns}
        min={PANELS[0]}
        max={PANELS[1]}
        step={1}
        digits={0}
        hint={p("columns_hint")}
        onChange={(v) => onChange({ columns: Math.round(clamp(v, PANELS)) })}
      />
      <SliderField
        label={p("strips")}
        unit=""
        value={fold.strips}
        min={PANELS[0]}
        max={PANELS[1]}
        step={1}
        digits={0}
        hint={p("strips_hint")}
        onChange={(v) => onChange({ strips: Math.round(clamp(v, PANELS)) })}
      />
      <SliderField
        label={p("sheet")}
        unit="mm"
        value={fold.sheet_mm}
        min={SHEET_MM[0]}
        max={SHEET_MM[1]}
        step={0.01}
        digits={2}
        hint={p("sheet_hint")}
        onChange={(v) => onChange({ sheet_mm: clamp(v, SHEET_MM) })}
      />
    </>
  );
}

function OrigamiTiles({ shown }: { shown: OrigamiFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.origami.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "strip", label: p("strip_angle"), value: shown.strip_deg, digits: 0, unit: "°" },
        { key: "column", label: p("column_angle"), value: shown.column_deg, digits: 0, unit: "°" },
        { key: "smaller", label: p("smaller"), value: shown.smaller, digits: shown.smaller < 9.95 ? 1 : 0, unit: "×" },
        { key: "layers", label: p("layers"), value: shown.layers, digits: 0 },
        { key: "stack", label: p("stack"), value: shown.stack_mm, digits: 1, unit: "mm" },
      ]}
    />
  );
}

/** Open and close; while the sheet moves by itself, only the stop. */
function PullButtons({
  pull,
  moving,
  onGoal,
}: {
  pull: number;
  moving: boolean;
  onGoal: (goal: number | null) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.origami.play.${key}`);
  if (moving) {
    return (
      <Button variant="secondary" size="sm" onClick={() => onGoal(null)}>
        {p("stop")}
      </Button>
    );
  }
  return (
    <>
      <Button variant="default" size="sm" disabled={pull === PULL_PCT[1]} onClick={() => onGoal(PULL_PCT[1])}>
        {p("open")}
      </Button>
      <Button variant="secondary" size="sm" disabled={pull === PULL_PCT[0]} onClick={() => onGoal(PULL_PCT[0])}>
        {p("close")}
      </Button>
    </>
  );
}

/** `onFold` takes a step from the fold before: two frames may fall between two drawings. */
function OrigamiPlay({ fold, onFold }: { fold: Fold; onFold: (next: (before: Fold) => Fold) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.origami.play.${key}`);
  // Where the sheet moves to by itself; there, or without one, it rests.
  const [goal, setGoal] = useState<number | null>(null);
  const moving = goal !== null && goal !== fold.pull_pct;
  const shown = figures(fold);
  const status = useStatus(fold, shown);
  const change: Change = (next) => onFold((before) => ({ ...before, ...next }));

  useFrameLoop(moving, (dt) => {
    if (goal === null) return;
    const step = PACE_PCT_S * dt;
    onFold((before) => ({
      ...before,
      pull_pct:
        before.pull_pct < goal ? Math.min(goal, before.pull_pct + step) : Math.max(goal, before.pull_pct - step),
    }));
  });
  const go = (next: number | null) => {
    // A reader who asked for reduced motion gets the end at once.
    if (next !== null && prefersReducedMotion(false)) change({ pull_pct: next });
    else setGoal(next);
  };

  // A check case's "Set it up": the pull and the creases.
  useCheckSetting("origami", (setting) => {
    setGoal(null);
    change({
      pull_pct: settingNumber(setting, "pull_pct", fold.pull_pct),
      slant_deg: settingNumber(setting, "slant_deg", fold.slant_deg),
      columns: settingNumber(setting, "columns", fold.columns),
      strips: settingNumber(setting, "strips", fold.strips),
      sheet_mm: settingNumber(setting, "sheet_mm", fold.sheet_mm),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<PullButtons pull={fold.pull_pct} moving={moving} onGoal={go} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SheetView fold={fold} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <PacketView fold={fold} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("packet_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={fold.slant_deg < SLANT_DEG[1] ? "slanted" : "right"}
            onChange={(v: string) => change({ slant_deg: v === "right" ? SLANT_DEG[1] : SLANTED_DEG })}
            options={[
              { value: "slanted", label: p("slanted") },
              { value: "right", label: p("right") },
            ]}
          />
          {/* Whoever takes the field or the thumb stops the sheet: the next frame would overwrite what is typed. */}
          <div onFocusCapture={() => setGoal(null)}>
            <SliderField
              label={p("pull")}
              unit="%"
              value={fold.pull_pct}
              min={PULL_PCT[0]}
              max={PULL_PCT[1]}
              step={1}
              digits={0}
              hint={p("pull_hint")}
              onChange={(v) => {
                setGoal(null);
                change({ pull_pct: clamp(v, PULL_PCT) });
              }}
            />
          </div>
          <OrigamiSliders fold={fold} onChange={change} />
          <OrigamiTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
