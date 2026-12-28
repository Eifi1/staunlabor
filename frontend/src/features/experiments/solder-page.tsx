import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SolderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/solder";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Alloy, type SolderFigures } from "./simulate/solder";
import { SolderComputed, SolderModel, SolderTrick } from "./solder-sections";
import { CurveView, SceneView } from "./solder-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.solder.play.status",
  widest: {
    paste_lead: { crystals: "00.0" },
    halt: { melt: "00.0" },
  },
};

/** Seconds of the crucible's clock to a second of the reader's. */
const PACE = 30;
/** The preview: from the first crystals on, then a rest at the end. */
const PREVIEW = { from_s: 60, rest_s: 90 };
/** The alloys the buttons set, tin in %: lead alone, a plumber's solder, the one that melts first, tin alone. */
const PRESETS = [
  { key: "lead", tin: 0 },
  { key: "forty", tin: 40 },
  { key: "lowest", tin: 62.1 },
  { key: "tin", tin: 100 },
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Together they melt sooner (`experiments.solder`): lead and tin cooling in a crucible, the alloy on its phase diagram and
 * the cooling curve with its halt. From the browser port (`simulate/solder.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function SolderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.solder as SolderRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="solder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.solder.at.crucible")}</p>
          <p>{t("experiments.solder.at.halt")}</p>
          <p>{t("experiments.solder.at.computed")}</p>
        </>
      }
      whatHappens={<SolderModel />}
      computed={<SolderComputed />}
      sweetSpot={<SolderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SolderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The alloy cooling from the melt to the solid, again and again, for the overview. */
export function SolderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.solder as SolderRequest | undefined;
  return start ? <SolderLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SolderLoop({ start, paused = false }: { start: Alloy } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState<number>(PREVIEW.from_s);
  const shown = figures({ ...start, seconds });
  useFrameLoop(running, (dt) => {
    const next = seconds + dt * PACE;
    setSeconds(next > shown.end_s + PREVIEW.rest_s ? PREVIEW.from_s : next);
  });
  return <SceneView tin={start.tin} shown={shown} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how much is melt, how much crystal, and what the temperature does. */
function statusOf(s: Say, f: SolderFigures, locale: string) {
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const now = {
    t: n(f.celsius),
    melt: n(f.melt_g),
    crystals: n(f.crystals_g),
    begins: n(f.begins_c),
    ends: n(f.ends_c),
  };
  if (f.stage === "paste") return s(f.first === "tin" ? "paste_tin" : "paste_lead", now);
  return s(f.stage, now);
}

/** The alloy, the clock, what is seen and the figures, beside the views. */
function SolderControls({
  alloy,
  onAlloy,
  shown,
}: {
  alloy: Alloy;
  onAlloy: (next: Alloy) => void;
  shown: SolderFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.solder.play.${key}`, o);
  const longest = Math.ceil(shown.end_s / 6) / 10;
  return (
    <>
      <SliderField
        label={p("tin")}
        unit="%"
        value={alloy.tin}
        min={0}
        max={100}
        step={0.1}
        digits={1}
        marks={[40, 62.1]}
        hint={p("tin_hint")}
        onChange={(v) => onAlloy({ ...alloy, tin: Math.round(clamp(v, 0, 100) * 10) / 10 })}
      />
      <SliderField
        label={p("minutes")}
        unit="min"
        value={Math.min(alloy.seconds, shown.end_s) / 60}
        min={0}
        max={longest}
        step={0.1}
        digits={1}
        hint={p("minutes_hint")}
        onChange={(v) => onAlloy({ ...alloy, seconds: clamp(v, 0, longest) * 60 })}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "begins", label: p("begins_tile"), value: shown.begins_c, digits: 1, unit: "°C" },
          { key: "ends", label: p("ends_tile"), value: shown.ends_c, digits: 1, unit: "°C" },
          { key: "melt", label: p("melt_tile"), value: shown.melt_g, digits: 1, unit: "g" },
          { key: "halt", label: p("halt_tile"), value: shown.halt_s / 60, digits: 1, unit: "min" },
          { key: "melt_tin", label: p("melt_tin_tile"), value: shown.melt_tin, digits: 1, unit: "%" },
          { key: "crystal_tin", label: p("crystal_tin_tile"), value: shown.crystal_tin, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function SolderPlay({ start }: { start: Alloy }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [alloy, setAlloy] = useState<Alloy>(start);
  const shown = figures(alloy);
  const cold = alloy.seconds >= shown.end_s;

  useFrameLoop(running, (dt) => {
    const seconds = alloy.seconds + dt * PACE;
    setAlloy({ ...alloy, seconds: Math.min(seconds, shown.end_s) });
    if (seconds >= shown.end_s) setRunning(false);
  });

  /** By hand: the clock stands. */
  const change = (next: Alloy) => {
    setRunning(false);
    setAlloy(next);
  };

  // A check case's "Set it up": its alloy and its moment.
  useCheckSetting("solder", (setting) => {
    change({
      tin: settingNumber(setting, "tin", alloy.tin),
      seconds: settingNumber(setting, "seconds", alloy.seconds),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.solder.play.${key}`);
  /** Cold already: the same alloy poured again. */
  const run = (on: boolean) => {
    if (on && cold) setAlloy({ ...alloy, seconds: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={alloy.seconds > 0} />
          <RestartButton onClick={() => change({ ...alloy, seconds: 0 })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PRESETS.map(({ key, tin }) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              aria-pressed={alloy.tin === tin}
              onClick={() => change({ tin, seconds: 0 })}
            >
              {p(`preset.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView tin={alloy.tin} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurveView tin={alloy.tin} seconds={alloy.seconds} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.solder.curve.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SolderControls alloy={alloy} onAlloy={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
