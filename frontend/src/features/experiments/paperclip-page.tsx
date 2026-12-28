import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PaperclipRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/paperclip";
import { ExhibitFrame } from "./exhibit-frame";
import { PaperclipComputed, PaperclipModel, PaperclipTrick } from "./paperclip-sections";
import { LifeChart, SceneView } from "./paperclip-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  bend,
  figures,
  left,
  LENGTH_MM,
  NEW_CLIP,
  WIRE_MM,
  type Clip,
  type ClipFigures,
  type Setup,
  type Sides,
} from "./simulate/paperclip";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing takes for one bend, s, and how long the preview shows the broken wire. */
const BEND_S = 0.6;
const REST_S = 2.5;
/** A wire is bent to pieces in at most so many swings of the drawing: one that lasts longer gets ten, a hundred … bends a swing. */
const MOST_SWINGS = 60;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));
/** How many bends one swing of the drawing stands for, for a wire that lasts `total`. */
const bendsPerSwing = (total: number) => 10 ** Math.max(0, Math.ceil(Math.log10(total / MOST_SWINGS)));

/**
 * The bent paper clip (`experiments.paperclip`): a wire bent to and fro until it breaks, and how much of its life each bend uses up, from
 * the browser port (`simulate/paperclip.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PaperclipPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.paperclip as PaperclipRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="paperclip"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.paperclip.at.clip")}</p>
          <p>{t("experiments.paperclip.at.page")}</p>
        </>
      }
      whatHappens={<PaperclipModel />}
      computed={<PaperclipComputed />}
      sweetSpot={<PaperclipTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PaperclipPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One wire after another bent until it breaks, for the overview. */
export function PaperclipPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.paperclip as PaperclipRequest | undefined;
  return start ? <PaperclipPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The wire, the life used up after every swing of the drawing, and how far the next swing has come, 0 to 1. */
interface Work {
  clip: Clip;
  marks: readonly number[];
  swing: number;
}
const FRESH: Work = { clip: NEW_CLIP, marks: [], swing: 0 };

const worked = (setup: Setup, work: Work, count: number): Work => {
  const clip = bend(setup, work.clip, count);
  return { clip, marks: [...work.marks, clip.used], swing: 0 };
};

/** The wire after so many bends in one go, its life used up in one slice. */
const after = (setup: Setup, bends: number): Work => (bends > 0 ? worked(setup, FRESH, bends) : FRESH);

/** Bent on, swing by swing, until it breaks. */
function finished(setup: Setup, from: Work, count: number): Work {
  let work = from;
  while (work.clip.used < 1) work = worked(setup, work, count);
  return work;
}

/** Where the drawing's next swing leads: to the other end, or there and back when an even number of bends ends where it began. */
function swingOf(setup: Setup, clip: Clip, count: number) {
  const end = bend(setup, clip, count).at_deg;
  const back = Math.abs(end - clip.at_deg) < 1e-6 && clip.used < 1;
  return { back, far: back ? bend(setup, clip, 1).at_deg : end };
}

/** The wire's angle in the drawing, somewhere on its next swing. */
function drawnDeg(setup: Setup, { clip, swing }: Work, count: number): number {
  const { back, far } = swingOf(setup, clip, count);
  const way = (1 - Math.cos((back ? 2 : 1) * Math.PI * swing)) / 2;
  return clip.at_deg + (far - clip.at_deg) * way;
}

/** The life used up, per cent: cut off, never rounded up to a hundred before the wire breaks, and never naught once it was bent. */
function useUsed(clip: Clip): string {
  const locale = useLocale();
  if (clip.used >= 1 || clip.bends === 0) return formatNumber(100 * clip.used, 0, locale);
  const tenths = Math.floor(1000 * clip.used) / 10;
  return tenths < 0.1 ? `<\u00a0${formatNumber(0.1, 1, locale)}` : formatNumber(tenths, 1, locale);
}

/** What the wire has behind it and before it. */
function Status({ setup, clip, shown, used }: { setup: Setup; clip: Clip; shown: ClipFigures; used: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const at = "experiments.paperclip.play.status";
  const room: Room = {
    at,
    widest: { going: { bends: n(shown.bends), used: n(99.9, 1), left: n(shown.bends) } },
  };
  const line =
    clip.used >= 1
      ? t(`${at}.broken`, { bends: n(clip.bends) })
      : clip.bends === 0
        ? t(`${at}.ready`, { total: n(shown.bends) })
        : t(`${at}.going`, { bends: n(clip.bends), used, left: n(left(setup, clip)) });
  return <StatusLine room={room}>{line}</StatusLine>;
}

/** Which way it is bent, how far, how thick the wire is and over what length it bends. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.paperclip.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("sides")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.sides}
        onChange={(sides: Sides) => onChange({ sides })}
        options={[
          { value: "both", label: p("both") },
          { value: "one", label: p("one") },
        ]}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("wire")}
        unit="mm"
        value={setup.wire_mm}
        min={WIRE_MM[0]}
        max={WIRE_MM[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("wire_hint")}
        onChange={(v) => onChange({ wire_mm: clamp(v, WIRE_MM) })}
      />
      <SliderField
        label={p("length")}
        unit="mm"
        value={setup.length_mm}
        min={LENGTH_MM[0]}
        max={LENGTH_MM[1]}
        step={1}
        digits={0}
        marks={[6]}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_mm: clamp(v, LENGTH_MM) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: ClipFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.paperclip.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  const share = 100 * shown.share;
  return (
    <Figures
      tiles={[
        tile("strain", 100 * shown.strain, share < 0.1 ? 2 : 1, "%"),
        tile("plastic", 100 * shown.plastic, 0, "%"),
        tile("share", share, share < 0.01 ? 5 : share < 1 ? 3 : 1, "%"),
        tile("bends", shown.bends, 0),
      ]}
    />
  );
}

function PaperclipPlay({ start, preview = false, paused = false }: { start: PaperclipRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [work, setWork] = useState<Work>(FRESH);
  // A single bend by the button: the drawing swings once and stops.
  const [once, setOnce] = useState(false);
  const shown = figures(setup);
  const count = bendsPerSwing(shown.bends);
  const { clip } = work;
  const broken = clip.used >= 1;
  const used = useUsed(clip);

  useFrameLoop(running || once, (dt) => {
    const back = swingOf(setup, clip, count).back;
    const swing = work.swing + dt / (broken ? REST_S : back ? 2 * BEND_S : BEND_S);
    if (swing < 1) {
      setWork({ ...work, swing });
      return;
    }
    setOnce(false);
    if (broken) {
      // Only the preview's clock runs on over a broken wire: it takes a new one.
      setWork(FRESH);
      return;
    }
    const next = worked(setup, work, count);
    setWork(next);
    if (next.clip.used >= 1 && !preview) setRunning(false);
  });

  /** Bends on from `from`, a broken wire replaced; for a reader who asked for reduced motion the wire is broken at once. */
  const go = (on: boolean, from: Work = broken ? FRESH : work) => {
    setOnce(false);
    if (!on) {
      setRunning(false);
      return;
    }
    const still = !startsRunning();
    setWork(still ? finished(setup, from, count) : from);
    setRunning(!still);
  };
  const bendOnce = () => {
    if (startsRunning()) setOnce(true);
    else setWork(worked(setup, work, count));
  };

  // A check case's "Set it up": its wire, bent as often as the case says, at rest.
  useCheckSetting("paperclip", (setting) => {
    if (preview) return false;
    const next: Setup = {
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      wire_mm: settingNumber(setting, "wire_mm", setup.wire_mm),
      length_mm: settingNumber(setting, "length_mm", setup.length_mm),
      sides: setting.sides === "one" ? "one" : "both",
    };
    setRunning(false);
    setOnce(false);
    setSetup(next);
    setWork(after(next, settingNumber(setting, "bends", 0)));
    return true;
  });

  const deg = broken ? clip.at_deg : drawnDeg(setup, work, count);
  const scene = <SceneView setup={setup} clip={clip} deg={deg} marks={work.marks} shown={shown} used={used} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.paperclip.play.${key}`, values);
  const many = formatNumber(count, 0, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clip.bends > 0 && !broken} onRunningChange={(on) => go(on)} />
          <RestartButton onClick={() => setWork(FRESH)} onRunningChange={(on) => go(on, FRESH)} />
          <Button variant="secondary" size="sm" disabled={running || once || broken} onClick={bendOnce}>
            {count === 1 ? p("bend_once") : p("bend_many", { times: many })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption")} {count > 1 && p("batch", { times: many })}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LifeChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} clip={clip} shown={shown} used={used} />
          <Controls setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
