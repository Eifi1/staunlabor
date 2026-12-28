import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NewtonprismRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/newtonprism";
import { ExhibitFrame } from "./exhibit-frame";
import { NewtonprismComputed, NewtonprismModel, NewtonprismTrick } from "./newtonprism-sections";
import { SceneView, StripView, TurnChart } from "./newtonprism-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ARRANGEMENTS,
  figures,
  LIGHT_NM,
  WIDTH_MM,
  type Arrangement,
  type PrismFigures,
  type Setup,
} from "./simulate/newtonprism";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Running, the slit goes to and fro between these colours, nm, so many nm a second. */
const SWEEP = { from: 420, to: 680, pace: 32.5 } as const;
/** The preview: the slit already in the bluish green, so that a still one shows colour, too. */
const PREVIEW = { arrangement: "again", nm: 500, width_mm: 3 } as const;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));
/** The two arrangements in which some of the light is picked out: only there the colour and the width mean something. */
const picks = (arrangement: Arrangement) => arrangement === "again" || arrangement === "without";

/**
 * White is not a pure light (`experiments.newtonprism`): a white beam through one prism, a slit's light through a second one, and all the
 * colours brought together again, from the browser port (`simulate/newtonprism.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function NewtonprismPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.newtonprism as NewtonprismRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="newtonprism"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.newtonprism.at.beam")}</p>
          <p>{t("experiments.newtonprism.at.page")}</p>
        </>
      }
      whatHappens={<NewtonprismModel />}
      computed={<NewtonprismComputed />}
      sweetSpot={<NewtonprismTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NewtonprismPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slit going along the fan, for the overview. */
export function NewtonprismPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.newtonprism ? <NewtonprismPlay start={PREVIEW} preview paused={paused} /> : <PreviewPending />;
}

/** What stands on the board, the wall or the paper now, and the running sentence with the widest number it comes to. */
function useStatus(setup: Setup, shown: PrismFigures): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const say = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.newtonprism.play.status.${key}`, values);
  const { arrangement, width_mm } = setup;
  const longest = useMemo(
    () => Math.max(...[400, 450, 500, 550, 600].map((nm) => figures({ arrangement: "again", nm, width_mm }).shown_mm)),
    [width_mm],
  );
  const band = { from: n(shown.band_nm[0]), to: n(shown.band_nm[1]) };
  const widest = arrangement === "again" ? [say("again", { ...band, mm: n(longest) })] : [];
  if (arrangement === "fan")
    return { status: say("fan", { mm: n(shown.fan_mm), deg: n(shown.spread_deg, 1) }), widest };
  if (arrangement === "again") return { status: say("again", { ...band, mm: n(shown.shown_mm) }), widest };
  if (arrangement === "joined") return { status: say("joined"), widest };
  return { status: say(shown.tinted ? "without" : "without_little", band), widest };
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.newtonprism.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("arrangement")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.arrangement}
        onChange={(v: string) => onChange({ arrangement: v as Arrangement })}
        options={ARRANGEMENTS.map((value) => ({ value, label: p(`arrangements.${value}`) }))}
      />
      {picks(setup.arrangement) && (
        <>
          <SliderField
            label={p("nm")}
            unit="nm"
            value={setup.nm}
            min={LIGHT_NM[0]}
            max={LIGHT_NM[1]}
            step={5}
            digits={0}
            hint={p("nm_hint")}
            onChange={(v) => onChange({ nm: Math.round(clamp(v, LIGHT_NM)) })}
          />
          <SliderField
            label={p("width")}
            unit="mm"
            value={setup.width_mm}
            min={WIDTH_MM[0]}
            max={WIDTH_MM[1]}
            step={1}
            digits={0}
            hint={p("width_hint")}
            onChange={(v) => onChange({ width_mm: Math.round(clamp(v, WIDTH_MM)) })}
          />
        </>
      )}
    </>
  );
}

function Tiles({ setup, shown }: { setup: Setup; shown: PrismFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.newtonprism.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("fan", shown.fan_mm, 0, "mm"),
        tile("spread", shown.spread_deg, 1, "°"),
        ...(picks(setup.arrangement)
          ? [
              tile("turned", shown.turned_deg, 1, "°"),
              tile("index", shown.index, 3, ""),
              tile("band", shown.band_pct, 1, "%"),
            ]
          : []),
      ]}
    />
  );
}

function NewtonprismPlay({ start, preview = false, paused = false }: { start: NewtonprismRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** Whether the slit is on its way to red. */
  const [redward, setRedward] = useState(true);
  const shown = useMemo(() => figures(setup), [setup]);
  const { status, widest } = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = setup.nm + (redward ? 1 : -1) * SWEEP.pace * dt;
    if (redward ? next >= SWEEP.to : next <= SWEEP.from) setRedward(!redward);
    setSetup({ ...setup, nm: clamp(next, LIGHT_NM) });
  });

  /** The reader's hand stops the run: a number he types is not carried on. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setSetup({ ...setup, nm: Math.round(setup.nm), ...next });
  };

  // A check case's "Set it up": its arrangement, at rest.
  useCheckSetting("newtonprism", (setting) => {
    if (preview) return false;
    change({
      arrangement: ARRANGEMENTS.find((a) => a === setting.arrangement) ?? setup.arrangement,
      nm: settingNumber(setting, "nm", setup.nm),
      width_mm: settingNumber(setting, "width_mm", setup.width_mm),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.newtonprism.play.${key}`);
  // Each caption names only what its drawing has now: the first board has no circle, no second band and no frame.
  const sceneCaption = p(setup.arrangement === "fan" ? "caption" : "caption_circle");
  const stripCaption = p(`strip_captions.${setup.arrangement}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={running}
          started={false}
          disabled={!picks(setup.arrangement)}
          onRunningChange={setRunning}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{sceneCaption}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <StripView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{stripCaption}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <TurnChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("turn_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          {/* The run moves the slit: it stands once the reader is in a field, or it would type over him. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Controls setup={setup} onChange={change} />
          </div>
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
