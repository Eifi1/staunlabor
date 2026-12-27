import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { PixelsRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pixels";
import { ExhibitFrame } from "./exhibit-frame";
import { PixelsComputed, PixelsModel, PixelsTrick } from "./pixels-sections";
import { leftOf, PictureView, WavesView } from "./pixels-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { firstWaves, picture, saved, WAVES, type Result } from "./simulate/pixels";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const PICTURES = ["lake", "face", "letters", "one"] as const;
const BLOCKS = ["wikipedia", "wallace", "edge", "ramp"] as const;
/** Run adds a wave this often, in seconds. */
const BEAT = 0.3;
/** Where the page opens: the curtain in the middle, and a block where snow meets rock. */
const OPEN = { cut: 0.5, picked: 154 } as const;
/** The overview's round: so many waves in turn, each for a beat. */
const PREVIEW = { beat: 1.2, waves: [3, 6, 10, 21, 64, 1] } as const;

const thinned = ({ picture: name, way, quality, waves }: PixelsRequest): Result =>
  way === "quality" ? saved(name, quality) : firstWaves(name, waves);
type Name = PixelsRequest["picture"];
/** Which of the four choices a picture belongs to: the single blocks stand under one. */
const choiceOf = (name: Name) => PICTURES.find((choice) => choice === name) ?? "one";

/**
 * A picture made of waves (`experiments.pixels`): a picture the site draws itself, cut into
 * blocks of 8 by 8 points and written as waves, which the reader rounds as a file does or adds
 * one by one, from the browser port (`simulate/pixels.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. A picture of the reader's own
 * is not asked for, so none can leave the browser.
 */
export function PixelsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pixels as PixelsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pixels"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pixels.at.file")}</p>
          <p>{t("experiments.pixels.at.page")}</p>
          <p>{t("experiments.pixels.at.history")}</p>
        </>
      }
      whatHappens={<PixelsModel />}
      computed={<PixelsComputed />}
      sweetSpot={<PixelsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PixelsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lake, its right half made of more and more waves, for the overview. */
export function PixelsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.pixels ? <PreviewLake paused={paused} /> : <PreviewPending />;
}

function PreviewLake({ paused }: Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const waves = PREVIEW.waves[Math.floor(clock / PREVIEW.beat) % PREVIEW.waves.length];
  const result = useMemo(() => firstWaves("lake", waves), [waves]);
  return <PictureView name="lake" samples={result.samples} cut={OPEN.cut} />;
}

/** What the setting did, the slider and the figures. */
function Column({
  setup,
  result,
  onSetup,
}: {
  setup: PixelsRequest;
  result: Result;
  onSetup: (change: Partial<PixelsRequest>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.pixels.play.${key}`, values);
  const points = result.samples.length;
  const size = result.bits === null ? null : (100 * result.bits) / (8 * points);
  const { way, waves } = setup;
  const line = way === "quality" ? "rounded" : waves === 1 ? "mean" : waves === WAVES ? "all" : "waves";
  const said = (value: number) => formatNumber(value, 1, locale);
  return (
    <>
      <StatusLine>
        {p(`status.${line}`, { share: said(100 * result.share), size: said(size ?? 0), waves: String(waves) })}
      </StatusLine>
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        value={way}
        onChange={(next: PixelsRequest["way"]) => onSetup({ way: next })}
        options={(["quality", "waves"] as const).map((value) => ({ value, label: p(`ways.${value}`) }))}
      />
      {way === "quality" ? (
        <SliderField
          label={p("quality")}
          hint={p("quality_hint")}
          unit=""
          value={setup.quality}
          min={1}
          max={100}
          step={1}
          digits={0}
          onChange={(quality) => onSetup({ quality: Math.round(Math.min(100, Math.max(1, quality))) })}
        />
      ) : (
        <SliderField
          label={p("waves")}
          hint={p("waves_hint")}
          unit=""
          value={waves}
          min={1}
          max={WAVES}
          step={1}
          digits={0}
          onChange={(next) => onSetup({ waves: Math.round(Math.min(WAVES, Math.max(1, next))) })}
        />
      )}
      <Figures
        tiles={[
          { key: "share", label: p("share"), value: 100 * result.share, digits: 1, unit: "%", note: p("share_note") },
          {
            key: "size",
            label: p("size"),
            value: size,
            digits: 1,
            unit: "%",
            note: p(size === null ? "size_none" : "size_note"),
          },
          { key: "bits", label: p("bits"), value: result.bits, digits: 0, note: p("bits_note") },
          { key: "error", label: p("error"), value: result.error, digits: 2, note: p("error_note") },
        ]}
      />
    </>
  );
}

/** Holds the state itself: kept by the page, every change would set the text and its formulas anew. */
function PixelsPlay({ start }: { start: PixelsRequest }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.pixels.play.${key}`, values);
  const [setup, setSetup] = useState(start);
  const [cut, setCut] = useState<number>(OPEN.cut);
  const [picked, setPicked] = useState<number>(OPEN.picked);
  const [clock, setClock] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const result = useMemo(() => thinned(setup), [setup]);
  const change = (next: Partial<PixelsRequest>) => {
    setRunning(false);
    setSetup((s) => ({ ...s, ...next }));
  };
  useCheckSetting("pixels", (setting) => {
    change(setting as Partial<PixelsRequest>);
    return true;
  });
  useFrameLoop(running, (dt) => {
    const beats = Math.floor((clock + dt) / BEAT);
    setClock(clock + dt - beats * BEAT);
    if (!beats) return;
    const waves = Math.min(WAVES, setup.waves + beats);
    setSetup({ ...setup, waves });
    if (waves === WAVES) setRunning(false);
  });
  const run = (on: boolean) => {
    // From the first wave where none is left to add, or where they were being rounded.
    if (on && (setup.way === "quality" || setup.waves === WAVES)) setSetup({ ...setup, way: "waves", waves: 1 });
    setClock(0);
    setRunning(on);
  };
  const choice = choiceOf(setup.picture);
  const one = choice === "one";
  const block = one ? 0 : picked;
  const untouched = !running && JSON.stringify(setup) === JSON.stringify(start) && cut === OPEN.cut;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} labels={{ run: p("run") }} />
          <RestartButton
            disabled={untouched && picked === OPEN.picked}
            onClick={() => {
              change(start);
              setCut(OPEN.cut);
              setPicked(OPEN.picked);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("picture")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={choice}
            onChange={(name: (typeof PICTURES)[number]) => change({ picture: name === "one" ? "wikipedia" : name })}
            options={PICTURES.map((value) => ({ value, label: p(`pictures.${value}`) }))}
          />
          {one && (
            <ToggleGroup
              label={p("which")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={setup.picture}
              onChange={(name: Name) => change({ picture: name })}
              options={BLOCKS.map((value) => ({ value, label: p(`blocks.${value}`) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PictureView
              name={setup.picture}
              samples={result.samples}
              cut={cut}
              onCut={setCut}
              picked={picked}
              onPick={setPicked}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(one ? "caption_block" : "caption", { width: String(picture("lake").width) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <WavesView name={setup.picture} block={block} result={result} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption_waves", { left: String(leftOf(result.kept[block])) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Column setup={setup} result={result} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
