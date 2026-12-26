import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { EggwhiteRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eggwhite";
import { EggwhiteComputed, EggwhiteModel, EggwhiteTrick } from "./eggwhite-sections";
import { GlassView, StressChart } from "./eggwhite-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, WHISK_S, YOLK_DROPS, type Bowl, type FoamFigures } from "./simulate/eggwhite";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons: how many drops of yolk are in the bowl when the whisk starts. */
const SCENES = [
  ["none", 0],
  ["one", 1],
  ["three", 3],
] as const;
/** How many seconds under the whisk pass in one of the reader's. */
const PACE = 90;
const END = WHISK_S[1];
/** From which height on the status says that a lump stands, cm. */
const STANDS_CM = 1;
/** Below half a millimetre a lump would read as "0.0 cm": the status says so in words, cm. */
const BARELY_CM = 0.05;
/** The preview: seconds of whisking a second, and how long the finished foam rests, s. */
const PREVIEW = { pace: 270, rest_s: 2.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.eggwhite.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Egg white turns to snow (`experiments.eggwhite`): the whisk beats air in until the bubbles press on each other, and a drop of yolk takes
 * their skins; from the browser port (`simulate/eggwhite.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function EggwhitePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggwhite as EggwhiteRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="eggwhite"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eggwhite.at.kitchen")}</p>
          <p>{t("experiments.eggwhite.at.you")}</p>
        </>
      }
      whatHappens={<EggwhiteModel />}
      computed={<EggwhiteComputed />}
      sweetSpot={<EggwhiteTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EggwhitePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Egg white beaten to snow, again and again, for the overview. */
export function EggwhitePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggwhite as EggwhiteRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Bowl } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  const beaten = END / PREVIEW.pace;
  useFrameLoop(running, (dt) => setSeconds((was) => (was + dt) % (beaten + PREVIEW.rest_s)));
  // At rest it shows the page's start, the finished foam.
  const whisking = running && seconds < beaten;
  return (
    <GlassView bowl={{ ...start, whisk_s: whisking ? seconds * PREVIEW.pace : start.whisk_s }} whisking={whisking} />
  );
}

type Outcome = "liquid" | "gone" | "runs" | "barely" | "soft" | "stands";

/** Which sentence is true of this foam. */
function outcomeOf(bowl: Bowl, shown: FoamFigures): Outcome {
  if (bowl.whisk_s === 0) return "liquid";
  if (shown.lost === 1) return "gone";
  if (shown.stiff_pa === 0) return "runs";
  if (shown.lump_cm < BARELY_CM) return "barely";
  return shown.lump_cm < STANDS_CM ? "soft" : "stands";
}

function StatusLine({ bowl, shown }: { bowl: Bowl; shown: FoamFigures }) {
  const { p, n } = useWords();
  const values = {
    air: n(100 * shown.air_share, 0),
    lump: n(shown.lump_cm, 1),
    volume: n(shown.volume_ml, 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${outcomeOf(bowl, shown)}`, values)}
    </p>
  );
}

function Tiles({ shown }: { shown: FoamFigures }) {
  const { p, n } = useWords();
  const tiles: Tile[] = [
    { key: "volume", label: p("volume_tile"), value: shown.volume_ml, digits: 0, unit: "mL" },
    { key: "air", label: p("air_tile"), value: 100 * shown.air_share, digits: 0, unit: "%" },
    {
      key: "skin",
      label: p("skin_tile"),
      value: shown.skin_m2,
      digits: 1,
      unit: "m²",
      note: p("skin_note", { fat: n(shown.fat_m2, 1) }),
    },
    {
      key: "protein",
      label: p("protein_tile"),
      value: shown.protein_mg,
      digits: 0,
      unit: "mg",
      note: p("protein_note", { share: n(100 * shown.spent, 1) }),
    },
    { key: "stiff", label: p("stiff_tile"), value: shown.stiff_pa, digits: 1, unit: "Pa", note: p("stiff_note") },
    {
      key: "measured",
      label: p("measured_tile"),
      value: shown.white_pa,
      digits: 1,
      unit: "Pa",
      note: p("measured_note", { whole: n(shown.whole_pa, 1) }),
    },
  ];
  return <Figures tiles={tiles} />;
}

function EggwhitePlay({ start }: { start: Bowl }) {
  const { p } = useWords();
  // The page opens on the finished foam; the whisk waits for the reader.
  const { running, setRunning } = useRunning({ initially: false });
  const [bowl, setBowl] = useState<Bowl>(start);
  const shown = figures(bowl);
  const change = (next: Partial<Bowl>) => setBowl((was) => ({ ...was, ...next }));

  useFrameLoop(running, (dt) => {
    const next = Math.min(END, bowl.whisk_s + dt * PACE);
    change({ whisk_s: next });
    if (next >= END) setRunning(false);
  });

  /** Run and Pause; a foam that is done begins again as liquid. */
  const go = (on: boolean) => {
    if (on && bowl.whisk_s >= END) change({ whisk_s: 0 });
    setRunning(on);
  };
  const scene = (drops: number) => {
    setBowl({ whisk_s: 0, yolk_drops: drops });
    setRunning(true);
  };

  useCheckSetting("eggwhite", (setting) => {
    setRunning(false);
    setBowl({
      whisk_s: clamp(settingNumber(setting, "whisk_s", bowl.whisk_s), WHISK_S),
      yolk_drops: clamp(settingNumber(setting, "yolk_drops", bowl.yolk_drops), YOLK_DROPS),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={bowl.whisk_s > 0 && bowl.whisk_s < END} onRunningChange={go} />
          <RestartButton onClick={() => change({ whisk_s: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SCENES.map(([key, drops]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => scene(drops)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <GlassView bowl={bowl} whisking={running} />
            <figcaption className="text-center text-caption text-muted">{p("caption_glass")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <StressChart bowl={bowl} />
            <figcaption className="text-center text-caption text-muted">{p("caption_stress")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine bowl={bowl} shown={shown} />
          {/* The whisk stops as soon as the reader is in the field, or the next frame would overwrite what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("whisk")}
              unit="s"
              value={Math.round(bowl.whisk_s)}
              min={WHISK_S[0]}
              max={WHISK_S[1]}
              step={1}
              digits={0}
              hint={p("whisk_hint")}
              onChange={(v) => {
                setRunning(false);
                change({ whisk_s: Math.round(clamp(v, WHISK_S)) });
              }}
            />
          </div>
          <SliderField
            label={p("yolk")}
            unit={p("yolk_unit")}
            value={bowl.yolk_drops}
            min={YOLK_DROPS[0]}
            max={YOLK_DROPS[1]}
            step={0.25}
            digits={2}
            hint={p("yolk_hint")}
            onChange={(v) => change({ yolk_drops: clamp(v, YOLK_DROPS) })}
          />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
