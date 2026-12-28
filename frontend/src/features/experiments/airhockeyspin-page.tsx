import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AirhockeyspinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AirhockeyspinComputed, AirhockeyspinModel, AirhockeyspinTrick } from "./airhockeyspin-sections";
import { EnergyView, SceneView } from "./airhockeyspin-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/airhockeyspin";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { blow, SHAPES, TRACK_MM, WAYS, WIDE_MM, type Blow, type Setup } from "./simulate/airhockeyspin";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The upper body crosses the picture in this many seconds, whatever its real speed. */
const CROSS_S = 5;
/** How long the hammers come before the blow, in shares of the crossing. */
const LEAD = 0.16;
/** How long the preview stays at the end, in the same shares, before it begins anew. */
const REST = 0.3;
const NBSP = "\u00a0";

/** The sliders: what is set, its ends, step and digits. Their words stand under the same names. */
const SLIDERS = [
  { key: "offset_mm", unit: "mm", min: 0, max: WIDE_MM / 2, step: 1, digits: 0 },
  { key: "hammer_g", unit: "g", min: 2, max: 500, step: 1, digits: 0, log: true },
  { key: "speed_cm_s", unit: "cm/s", min: 20, max: 200, step: 5, digits: 0 },
  { key: "bounce", unit: "", min: 0, max: 1, step: 0.05, digits: 2 },
] as const;

/** The setup a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: (typeof SLIDERS)[number]["key"]) => settingNumber(setting, key, s[key]);
  return {
    shape: SHAPES.find((shape) => shape === setting.shape) ?? s.shape,
    way: WAYS.find((way) => way === setting.way) ?? s.way,
    offset_mm: n("offset_mm"),
    hammer_g: n("hammer_g"),
    speed_cm_s: n("speed_cm_s"),
    bounce: n("bounce"),
  };
}

/** Before the upper body has arrived the question, then how the lower one did beside it. */
function useStatus(setup: Setup, [middle, beside]: readonly [Blow, Blow], ended: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const speed = (v: number) => `${formatNumber(v, 1, locale)}${NBSP}cm/s`;
  const values: Record<string, string> = {
    offset: `${formatNumber(setup.offset_mm, 0, locale)}${NBSP}mm`,
    way: `${formatNumber(TRACK_MM / 10, 0, locale)}${NBSP}cm`,
    speed: speed(middle.flight_cm_s),
    slower: speed(beside.flight_cm_s),
    turns: formatNumber(beside.turns, 1, locale),
    swing: speed(middle.hammer_cm_s),
    faster: speed(beside.hammer_cm_s),
  };
  /** Whether the two speeds the sentence sets against each other differ as they are written. */
  const differ = setup.way === "push" ? values.faster !== values.swing : values.slower !== values.speed;
  const outcome = setup.offset_mm === 0 ? "centre" : `${setup.way}${differ ? "" : "_alike"}`;
  return t(`experiments.airhockeyspin.play.status.${ended ? outcome : `ready_${setup.way}`}`, values);
}

/**
 * The hit that turns (`experiments.airhockeyspin`): two equal bodies on air, one struck in its middle and one beside it, from the browser
 * port (`simulate/airhockeyspin.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AirhockeyspinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.airhockeyspin as AirhockeyspinRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="airhockeyspin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.airhockeyspin.at.table")}</p>
          <p>{t("experiments.airhockeyspin.at.guess")}</p>
        </>
      }
      whatHappens={<AirhockeyspinModel />}
      computed={<AirhockeyspinComputed />}
      sweetSpot={<AirhockeyspinTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AirhockeyspinPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both bodies struck and flying, again and again, for the overview. */
export function AirhockeyspinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.airhockeyspin as AirhockeyspinRequest | undefined;
  return start ? <AirhockeyspinPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is struck, and what is the same for both. */
function Choices({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.airhockeyspin.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(chosen: string) => onChange({ ...setup, way: WAYS.find((way) => way === chosen) ?? setup.way })}
        options={WAYS.map((value) => ({ value, label: p(`ways.${value}`) }))}
      />
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.shape}
        onChange={(chosen: string) =>
          onChange({ ...setup, shape: SHAPES.find((shape) => shape === chosen) ?? setup.shape })
        }
        options={SHAPES.map((value) => ({ value, label: p(`shapes.${value}`) }))}
      />
    </>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SLIDERS.map(({ key, ...slider }) => (
        <SliderField
          key={key}
          label={t(`experiments.airhockeyspin.play.${key}`)}
          hint={t(`experiments.airhockeyspin.play.${key}_hint`)}
          value={setup[key]}
          onChange={(value) => onChange({ ...setup, [key]: Math.min(slider.max, Math.max(slider.min, value)) })}
          {...slider}
        />
      ))}
    </>
  );
}

/** The lower body's figures, and the impulse in the middle beside its own. */
function Tiles({ blows: [middle, beside] }: { blows: readonly [Blow, Blow] }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.airhockeyspin.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("push_middle", middle.push_mns, 1, "mN·s"),
        tile("push_beside", beside.push_mns, 1, "mN·s"),
        tile("hammer", beside.hammer_cm_s, 1, "cm/s"),
        tile("spot", beside.spot_cm_s, 1, "cm/s"),
        tile("turns", beside.turns, 1, "×"),
        tile("answers", beside.answers_g, 1, "g"),
      ]}
    />
  );
}

function AirhockeyspinPlay({ start, preview = false, paused = false }: { start: AirhockeyspinRequest } & PreviewMode) {
  const { t } = useTranslation();
  // It waits for the reader: the guess comes before the blow.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  const [clock, setClock] = useState(-LEAD);
  const blows = useMemo(() => [blow(setup, 0), blow(setup, setup.offset_mm)] as const, [setup]);
  const run = Math.min(1, clock);
  const ended = run >= 1;
  const status = useStatus(setup, blows, ended);

  useFrameLoop(running && (preview || !ended), (dt) =>
    setClock((before) => {
      const next = before + dt / CROSS_S;
      return preview && next > 1 + REST ? -LEAD : next;
    }),
  );

  /** Another blow: both bodies lie at the start again. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(-LEAD);
    setSetup(next);
  };

  // A check case's "Set it up": at its end, where the page says what came of it.
  useCheckSetting("airhockeyspin", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    setClock(1);
    return true;
  });

  const scene = <SceneView setup={setup} blows={blows} run={run} lead={LEAD} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.airhockeyspin.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            started={clock > -LEAD}
            disabled={ended}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => setClock(-LEAD)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { seconds: String(CROSS_S) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyView blows={blows} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.airhockeyspin.energy.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onChange={change} />
          {/* Not a `StatusLine`: its numbers change by the reader's hand and at the end only. */}
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Tiles blows={blows} />
        </div>
      </div>
    </WidgetCard>
  );
}
