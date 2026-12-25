import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Locate, Minus, Plus, Undo2 } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hattile";
import { ExhibitFrame } from "./exhibit-frame";
import { HattileComputed, HattileModel, HattileTrick } from "./hattile-sections";
import { FloorLegend, FloorView, GOOD, reachOf, type Colours } from "./hattile-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { MOST_STEPS, count, fit, type Count, type Fit, type Floor } from "./simulate/hattile";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the floor and the foil's move, what the colours tell, and the zoom. */
interface Setup extends Floor {
  colours: Colours;
  zoom: number;
}

const COLOURS: readonly Colours[] = ["hands", "turns"];
const ZOOM_MOST = 8;
/** The preview: the floor grown twice, then the foil from one good place to the next, each scene so many seconds. */
const PREVIEW_EVERY_S = 1.2;
const PREVIEW: readonly Floor[] = [
  { steps: 0, columns: 0, rows: 0 },
  { steps: 1, columns: 0, rows: 0 },
  { steps: 2, columns: 0, rows: 0 },
  { steps: 2, columns: 1, rows: 0 },
  { steps: 2, columns: -3, rows: 0 },
  { steps: 2, columns: -4, rows: 1 },
  { steps: 2, columns: -4, rows: 1 },
];

const clamped = (value: number, most: number) => Math.min(most, Math.max(-most, Math.round(value)));

/** The next good place farther out than the foil lies, the nearest one after the last; none on a floor too small to
 *  keep half its hats under the foil. */
function nextGood({ steps, columns, rows }: Floor): readonly [number, number] | null {
  const reach = reachOf(steps);
  const good = GOOD.filter(([c, r]) => {
    if (Math.abs(c) > reach.columns || Math.abs(r) > reach.rows) return false;
    const found = fit({ steps, columns: c, rows: r });
    return found.matched > 0 && 2 * found.inside >= count(steps).hats;
  });
  const now = fit({ steps, columns, rows }).length;
  return good.find(([c, r]) => fit({ steps, columns: c, rows: r }).length > now + 1e-9) ?? good[0] ?? null;
}

type Translate = (key: string, values?: Record<string, string>) => string;

/** What the line under the floor says. */
function statusOf(t: Translate, locale: string, floor: Floor, hats: Count, found: Fit): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.hattile.play.status.${key}`, values);
  const whole = (v: number) => formatNumber(v, 0, locale);
  if (found.length === 0)
    return s("grown", {
      hats: whole(hats.hats),
      mirrored: whole(hats.mirrored),
      ratio: formatNumber(hats.ratio, 2, locale),
    });
  if (found.share === null) return s("away");
  if (found.share === 1) return s("rim", { inside: whole(found.inside) });
  return s("moved", {
    length: formatNumber(found.length, 1, locale),
    inside: whole(found.inside),
    matched: whole(found.matched),
    share: formatNumber(100 * found.share, 1, locale),
  });
}

/**
 * The hat that never repeats (`experiments.hattile`): the floor grown step by step by the browser port
 * (`simulate/hattile.ts`, held to the engine by `simulate.test.ts`), its mirrored hats counted, and a copy on foil
 * moved over it by the arrow, the sliders or from one good place to the next, its hats on hats counted. No route.
 * Nothing is held back: the reader moves the foil and sees the answer for himself. Nothing runs by itself.
 */
export function HattilePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.hattile;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup: Setup | null = chosen ?? (first ? { ...first, colours: "hands", zoom: 1 } : null);
  // A check case's "Set it up": the steps grown, and the foil back on the floor.
  useCheckSetting("hattile", (asked: CheckSetting) => {
    if (!setup) return false;
    const steps = Math.min(MOST_STEPS, Math.max(0, Math.round(settingNumber(asked, "steps", setup.steps))));
    setSetup({ ...setup, steps, columns: 0, rows: 0, zoom: 1 });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="hattile"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hattile.at.tile")}</p>
          <p>{t("experiments.hattile.at.foil")}</p>
          <p>{t("experiments.hattile.at.try")}</p>
        </>
      }
      whatHappens={<HattileModel />}
      computed={<HattileComputed />}
      sweetSpot={<HattileTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FloorCard setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** The floor grown to so many steps, the foil back on it. */
const grown = (setup: Setup, steps: number): Setup => ({
  ...setup,
  steps: Math.min(MOST_STEPS, Math.max(0, Math.round(steps))),
  columns: 0,
  rows: 0,
});

/** The card's buttons: a step more, or the last one taken up again. */
function FloorActions({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hattile.play.${key}`);
  return (
    <>
      <Button size="sm" disabled={setup.steps >= MOST_STEPS} onClick={() => onSetup(grown(setup, setup.steps + 1))}>
        <Plus className="size-4" aria-hidden />
        {p("grow")}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={setup.steps <= 0}
        onClick={() => onSetup(grown(setup, setup.steps - 1))}
      >
        <Minus className="size-4" aria-hidden />
        {p("shrink")}
      </Button>
    </>
  );
}

/** The foil: its two sliders, the next good place, and back. */
function FoilControls({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hattile.play.${key}`);
  const reach = reachOf(setup.steps);
  const good = nextGood(setup);
  return (
    <>
      <SliderField
        label={p("columns")}
        unit=""
        value={setup.columns}
        min={-reach.columns}
        max={reach.columns}
        step={1}
        digits={0}
        hint={p("columns_hint")}
        onChange={(v) => onSetup({ ...setup, columns: clamped(v, reach.columns) })}
      />
      <SliderField
        label={p("rows")}
        unit=""
        value={setup.rows}
        min={-reach.rows}
        max={reach.rows}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, rows: clamped(v, reach.rows) })}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={!good}
          onClick={() => good && onSetup({ ...setup, columns: good[0], rows: good[1] })}
        >
          <Locate className="size-4" aria-hidden />
          {p("good")}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={setup.columns === 0 && setup.rows === 0}
          onClick={() => onSetup({ ...setup, columns: 0, rows: 0 })}
        >
          <Undo2 className="size-4" aria-hidden />
          {p("back")}
        </Button>
      </div>
    </>
  );
}

/** What the colours tell, and the zoom. */
function Looks({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hattile.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("colours")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.colours}
        onChange={(c: Colours) => onSetup({ ...setup, colours: c })}
        options={COLOURS.map((c) => ({ value: c, label: p(`colours_of.${c}`) }))}
      />
      <SliderField
        label={p("zoom")}
        unit="×"
        value={setup.zoom}
        min={1}
        max={ZOOM_MOST}
        step={0.01}
        digits={1}
        log
        hint={p("zoom_hint")}
        onChange={(v) => onSetup({ ...setup, zoom: Math.min(ZOOM_MOST, Math.max(1, v)) })}
      />
    </>
  );
}

/** The floor: the drawing, the status, the steps, the foil, the looks and the figures. */
function FloorCard({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hats = count(setup.steps);
  const found = fit(setup);
  const moving = found.length > 0;
  const p = (key: string) => t(`experiments.hattile.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")} actions={<FloorActions setup={setup} onSetup={onSetup} />}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FloorView
              floor={setup}
              colours={setup.colours}
              zoom={setup.zoom}
              onMove={(to) => onSetup({ ...setup, ...to })}
            />
            <FloorLegend colours={setup.colours} moving={moving} />
            <figcaption className="text-center text-caption text-muted">
              {p(moving ? "caption_foil" : `caption_${setup.colours}`)}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, setup, hats, found)}
          </p>
        </div>
        <div className={SIDE.column}>
          <FoilControls setup={setup} onSetup={onSetup} />
          <SliderField
            label={p("steps")}
            unit=""
            value={setup.steps}
            min={0}
            max={MOST_STEPS}
            step={1}
            digits={0}
            hint={p("steps_hint")}
            onChange={(v) => onSetup(grown(setup, v))}
          />
          <Looks setup={setup} onSetup={onSetup} />
          <Figures
            tiles={[
              { key: "hats", label: p("hats"), value: hats.hats, digits: 0 },
              { key: "mirrored", label: p("mirrored"), value: hats.mirrored, digits: 0 },
              { key: "ratio", label: p("ratio"), value: hats.ratio, digits: 3 },
              { key: "length", label: p("length"), value: found.length, digits: 1 },
              { key: "inside", label: p("inside"), value: found.inside, digits: 0 },
              { key: "matched", label: p("matched"), value: found.matched, digits: 0 },
              {
                key: "share",
                label: p("share"),
                value: found.share === null ? null : 100 * found.share,
                digits: 1,
                unit: "%",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The floor grown twice and the foil moved over it, from one good place to the next, then from the start. */
export function HattilePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.hattile ? <HattilePreviewPlay paused={paused} /> : <PreviewPending />;
}

function HattilePreviewPlay({ paused }: { paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  return <FloorView floor={PREVIEW[Math.floor(time / PREVIEW_EVERY_S) % PREVIEW.length]} />;
}
