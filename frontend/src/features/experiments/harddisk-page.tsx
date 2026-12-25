import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { HarddiskRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/harddisk";
import { ExhibitFrame } from "./exhibit-frame";
import { HarddiskComputed, HarddiskModel, HarddiskTrick } from "./harddisk-sections";
import { HeadView, SceneView, shownSeconds } from "./harddisk-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  fetchPiece,
  figures,
  HIGHEST_NM,
  LOWEST_NM,
  MOST_PIECES,
  type DiskFigures,
  type Setup,
} from "./simulate/harddisk";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a fetched piece is shown before the next one, s. */
const HOLD_S = 0.6;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the play is: which piece, for how many screen seconds, and how long the disc has turned altogether, s. */
interface Clock {
  number: number;
  seconds: number;
  spun: number;
}

const START: Clock = { number: 0, seconds: 0, spun: 0 };

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    pieces: settingNumber(setting, "pieces", current.pieces),
    used_percent: settingNumber(setting, "used_percent", current.used_percent),
    height_nm: settingNumber(setting, "height_nm", current.height_nm),
  };
}

/**
 * The head that flies over the disc (`experiments.harddisk`): a hard disk's arm swings to a track, waits for the piece and
 * reads it, one after another, from the browser port (`simulate/harddisk.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function HarddiskPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.harddisk as HarddiskRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="harddisk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.harddisk.at.disc")}</p>
          <p>{t("experiments.harddisk.at.head")}</p>
          <p>{t("experiments.harddisk.at.you")}</p>
        </>
      }
      whatHappens={<HarddiskModel />}
      computed={<HarddiskComputed />}
      sweetSpot={<HarddiskTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HarddiskPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The arm fetching piece after piece, for the overview. */
export function HarddiskPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.harddisk as HarddiskRequest | undefined;
  return start ? <HarddiskPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The pieces, the part of the disc they lie on, and the head's height. */
function HarddiskSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.harddisk.play.${key}`);
  return (
    <>
      <SliderField
        label={p("pieces")}
        unit=""
        value={setup.pieces}
        min={1}
        max={MOST_PIECES}
        step={1}
        digits={0}
        log
        marks={[10, 100, 1000]}
        hint={p("pieces_hint")}
        onChange={(v) => onSetup({ pieces: Math.round(clamp(v, 1, MOST_PIECES)) })}
      />
      <SliderField
        label={p("used")}
        unit="%"
        value={setup.used_percent}
        min={1}
        max={100}
        step={1}
        digits={0}
        marks={[10, 50]}
        hint={p("used_hint")}
        onChange={(v) => onSetup({ used_percent: clamp(v, 1, 100) })}
      />
      <SliderField
        label={p("height")}
        unit="nm"
        value={setup.height_nm}
        min={LOWEST_NM}
        max={HIGHEST_NM}
        step={0.1}
        digits={1}
        log
        marks={[3, 10]}
        hint={p("height_hint")}
        onChange={(v) => onSetup({ height_nm: clamp(v, LOWEST_NM, HIGHEST_NM) })}
      />
    </>
  );
}

/** How it stands, in words, and the averages in numbers. */
function HarddiskReadout({ shown }: { shown: DiskFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.harddisk.play.${key}`, o);
  const digits = (v: number) => (v < 1 ? 2 : v < 100 ? 1 : 0);
  const share = 100 * shown.searching;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p("status", {
          find: formatNumber(shown.find_ms, 1, locale),
          read: formatNumber(shown.read_ms, digits(shown.read_ms), locale),
          share: formatNumber(share, share < 10 || share > 99 ? 1 : 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "total", label: p("total"), value: shown.total_s, digits: digits(shown.total_s), unit: "s" },
          {
            key: "together",
            label: p("together"),
            value: shown.together_s,
            digits: 2,
            unit: "s",
            note: p("together_note"),
          },
          { key: "swing", label: p("swing"), value: shown.swing_ms, digits: 1, unit: "ms", note: p("mean") },
          { key: "wait", label: p("wait"), value: shown.wait_ms, digits: 1, unit: "ms", note: p("wait_note") },
          {
            key: "even",
            label: p("even"),
            value: shown.even_pieces,
            digits: 0,
            unit: p("even_unit"),
            note: p("even_note"),
          },
          {
            key: "signal",
            label: p("signal"),
            value: 100 * shown.signal,
            digits: shown.signal < 0.0995 ? 1 : 0,
            unit: "%",
            note: p("signal_note"),
          },
        ]}
      />
    </>
  );
}

function HarddiskPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState<Clock>(START);
  const shown = useMemo(() => figures(setup), [setup]);
  const piece = useMemo(() => fetchPiece(setup, clock.number), [setup, clock.number]);
  const long = shownSeconds(piece);

  useFrameLoop(running, (dt) => {
    const step = Math.min(dt, MOST_FRAME_S);
    const seconds = clock.seconds + step;
    const spun = clock.spun + step;
    setClock(seconds > long + HOLD_S ? { number: clock.number + 1, seconds: 0, spun } : { ...clock, seconds, spun });
  });

  /** On to the next piece: in motion, or for reduced motion straight to its end. */
  const next = () => {
    const number = clock.number + 1;
    const moves = startsRunning();
    setClock({ ...clock, number, seconds: moves ? 0 : shownSeconds(fetchPiece(setup, number)) });
    if (moves) setRunning(true);
  };
  /** Other pieces lie elsewhere: the first one again. */
  const change = (part: Partial<Setup>) => {
    onSetup?.({ ...setup, ...part });
    if (!("height_nm" in part)) setClock({ ...clock, number: 0, seconds: 0 });
  };

  useCheckSetting("harddisk", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    setClock(START);
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView piece={piece} seconds={clock.seconds} spun={clock.spun} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.harddisk.play.${key}`, o);
  const kb = 100_000 / setup.pieces;
  const size = p(kb < 1000 ? "size_kb" : "size_mb", { value: formatSig(kb < 1000 ? kb : kb / 1000, locale, 3) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={next}>
            {p("next")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(START)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { number: formatNumber(clock.number + 1, 0, locale), size })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            <HeadView heightNm={setup.height_nm} signal={shown.signal} />
            <figcaption className="text-center text-caption text-muted">{p("head_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HarddiskSliders setup={setup} onSetup={change} />
          <HarddiskReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
