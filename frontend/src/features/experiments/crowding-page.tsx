import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { CrowdingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/crowding";
import { CrowdingComputed, CrowdingModel, CrowdingTrick } from "./crowding-sections";
import { CrowdingTrial } from "./crowding-trial";
import { GazeView, nearestAngle, widestSpacing } from "./crowding-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ANGLES_DEG,
  FACTORS,
  LETTERS_DEG,
  NEIGHBOURS,
  ROOM_DEG,
  SPACINGS_DEG,
  figures,
  type CrowdingFigures,
  type Setup,
} from "./simulate/crowding";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's letters come nearer to the cross and go again: the middle of their way and its half, °, and its time, s. */
const PREVIEW = { middle: 6, sweep: 2, round_s: 8 } as const;

/** Kept within `lo` and `hi`, in whole tenths of a degree: the bounds of one slider hang on another. */
const tenths = (v: number, lo: number, hi: number) => Math.round(10 * Math.min(hi, Math.max(lo, v))) / 10;

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  const n = (key: "angle_deg" | "spacing_deg" | "letter_deg" | "factor") => settingNumber(setting, key, now[key]);
  return {
    neighbours: NEIGHBOURS.find((where) => where === setting.neighbours) ?? now.neighbours,
    angle_deg: n("angle_deg"),
    spacing_deg: n("spacing_deg"),
    letter_deg: n("letter_deg"),
    factor: n("factor"),
  };
}

/**
 * Crowding (`experiments.crowding`): a letter beside the gaze, alone and between neighbours, and the space it needs by Bouma's
 * rule; then the visitor's own limit. From the browser port (`simulate/crowding.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults; the results stay on the page.
 */
export function CrowdingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.crowding as CrowdingRequest | undefined) ?? null;
  const [mine, setMine] = useState<number | null>(null);
  return (
    <ExhibitFrame
      exhibit="crowding"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crowding.at.look")}</p>
          <p>{t("experiments.crowding.at.test")}</p>
          <p>{t("experiments.crowding.at.private")}</p>
        </>
      }
      whatHappens={<CrowdingModel />}
      computed={<CrowdingComputed />}
      sweetSpot={<CrowdingTrick mine={mine} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GazeCard start={start} />
          <CrowdingTrial onMine={setMine} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The letters coming nearer to the cross until the middle one is free, and going again. */
export function CrowdingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crowding as CrowdingRequest | undefined;
  return start ? <PreviewLetters start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewLetters({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const setup = {
    ...start,
    angle_deg: PREVIEW.middle + PREVIEW.sweep * Math.cos((2 * Math.PI * clock) / PREVIEW.round_s),
  };
  return <GazeView setup={setup} shown={figures(setup)} />;
}

/** The letter's place, its neighbours' spacing, the letters' height and the factor. A slider ends where the letters would
 *  touch one another or the cross. */
function GazeControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crowding.play.${key}`);
  const slider = (key: "angle_deg" | "spacing_deg" | "letter_deg", min: number, max: number) => (
    <SliderField
      label={p(key)}
      unit="°"
      value={setup[key]}
      min={min}
      max={max}
      step={0.1}
      digits={1}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: tenths(v, min, max) })}
    />
  );
  return (
    <>
      {slider("angle_deg", Math.max(ANGLES_DEG[0], nearestAngle(setup.spacing_deg)), ANGLES_DEG[1])}
      {slider(
        "spacing_deg",
        tenths(setup.letter_deg + ROOM_DEG, SPACINGS_DEG[0], SPACINGS_DEG[1]),
        Math.min(SPACINGS_DEG[1], widestSpacing(setup.angle_deg)),
      )}
      {slider("letter_deg", LETTERS_DEG[0], tenths(setup.spacing_deg - ROOM_DEG, LETTERS_DEG[0], LETTERS_DEG[1]))}
      <SliderField
        label={p("factor")}
        unit=""
        value={setup.factor}
        min={FACTORS[0]}
        max={FACTORS[1]}
        step={0.01}
        digits={2}
        marks={[0.24, 0.5]}
        hint={p("factor_hint")}
        onChange={(v) => onChange({ factor: Math.min(FACTORS[1], Math.max(FACTORS[0], v)) })}
      />
    </>
  );
}

function GazeTiles({ shown }: { shown: CrowdingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crowding.play.${key}_tile`);
  return (
    <Figures
      tiles={[
        { key: "needed", label: p("needed"), value: shown.needed_deg, digits: 2, unit: "°" },
        { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2 },
        { key: "free_to", label: p("free_to"), value: shown.free_to_deg, digits: 1, unit: "°" },
        { key: "size_to", label: p("size_to"), value: shown.size_to_deg, digits: 1, unit: "°" },
        { key: "least", label: p("least"), value: shown.least_deg, digits: 2, unit: "°" },
        { key: "span", label: p("span"), value: shown.span, digits: 0 },
      ]}
    />
  );
}

/** The cross with the lone letter and the one among neighbours, and what the model says of them. */
function GazeCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crowding.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const change = (next: Partial<Setup>) => setSetup((now) => ({ ...now, ...next }));
  useCheckSetting("crowding", (setting) => {
    setSetup((now) => setupFrom(now, setting));
    return true;
  });
  const shown = useMemo(() => figures(setup), [setup]);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("neighbours")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.neighbours}
            onChange={(neighbours: Setup["neighbours"]) => change({ neighbours })}
            options={NEIGHBOURS.map((where) => ({ value: where, label: p(`where.${where}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <GazeView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(shown.free ? "status.free" : "status.lost")}
          </p>
          <GazeControls setup={setup} onChange={change} />
          <GazeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
