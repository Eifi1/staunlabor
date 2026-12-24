import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HammerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hammer";
import { ExhibitFrame } from "./exhibit-frame";
import { HammerComputed, HammerModel, HammerTrick } from "./hammer-sections";
import { ForceChart, FROM_S, SceneView, TO_S, type Pair } from "./hammer-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FACE_KEYS, figures, solidOf, strike, type Face, type Setup } from "./simulate/hammer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the shot, per cent of the head, its free way, mm, and what a blow gives back, per cent. */
const SHARE = { lowest: 0, highest: 70 } as const;
const GAP_MM = { lowest: 2, highest: 20 } as const;
const BACK = { lowest: 20, highest: 95 } as const;
/** The picture runs 250 times slower than the blow. */
const SLOW = 0.004;
/** The preview starts here, s after the blow, so that its picture has the solid head well up. */
const PREVIEW_FROM_S = 0.008;
/** The head counts as still when it goes slower than this, m/s. */
const STILL = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function worked(setup: Setup): Pair {
  const [blow, solid] = [strike(setup), solidOf(setup)];
  return { setup, blow, solid, shown: figures(setup, blow, solid) };
}

const faceOf = (asked: unknown, fallback: Face): Face => FACE_KEYS.find((face) => face === asked) ?? fallback;

/** What became of the kick. After a second blow the speed the shot went on with decides, not what is left of it. */
function verdict({ setup, shown }: Pair): "solid" | "early" | "still" | "second" | "kick" {
  if (setup.share === 0) return "solid";
  if (shown.pressed) return "early";
  if (shown.strikes > 1) return shown.rebound / setup.restitution < STILL ? "still" : "second";
  return shown.rebound < STILL ? "still" : "kick";
}

/**
 * The hammer without a kick (`experiments.hammer`): a solid head and one with loose shot strike an anvil
 * side by side, slowed 250 times, from the browser port (`simulate/hammer.ts`, held to the engine by
 * `simulate.test.ts`); how much shot, its free way, the face and its spring are the reader's. No route:
 * the start comes with the defaults.
 */
export function HammerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hammer as HammerRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hammer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hammer.at.heads")}</p>
          <p>{t("experiments.hammer.at.you")}</p>
        </>
      }
      whatHappens={<HammerModel />}
      computed={<HammerComputed />}
      sweetSpot={<HammerTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HammerPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The two hammers striking over and over, for the overview. */
export function HammerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hammer as HammerRequest | undefined;
  return start ? <HammerPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** How much shot, how far it has to go, and how springy the blow is. */
function HammerSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hammer.play.${key}`);
  return (
    <>
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share * 100}
        min={SHARE.lowest}
        max={SHARE.highest}
        step={1}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onSetup({ share: clamp(v, SHARE.lowest, SHARE.highest) / 100 })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_m * 1000}
        min={GAP_MM.lowest}
        max={GAP_MM.highest}
        step={1}
        digits={0}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ gap_m: clamp(v, GAP_MM.lowest, GAP_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("back")}
        unit="%"
        value={setup.restitution * 100}
        min={BACK.lowest}
        max={BACK.highest}
        step={1}
        digits={0}
        hint={p("back_hint")}
        onChange={(v) => onSetup({ restitution: clamp(v, BACK.lowest, BACK.highest) / 100 })}
      />
    </>
  );
}

/** What became of the kick, in a sentence and in numbers beside the solid head's. */
function HammerReadout({ pair }: { pair: Pair }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.hammer.play.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { shown } = pair;
  const beside = (value: string) => t("experiments.hammer.play.beside", { value });
  const landed =
    shown.landed_s === null
      ? []
      : [{ key: "landed", label: p("landed"), value: 1000 * shown.landed_s, digits: 1, unit: "ms" }];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.hammer.play.status.${verdict(pair)}`, {
          speed: n(shown.rebound, 1),
          solid: n(shown.solid_rebound, 1),
          ms: n(1000 * (shown.second_s ?? 0), 1),
        })}
      </p>
      <Figures
        tiles={[
          {
            key: "rebound",
            label: p("rebound"),
            value: shown.rebound,
            digits: 1,
            unit: "m/s",
            note: beside(`${n(shown.solid_rebound, 1)} m/s`),
          },
          {
            key: "jump",
            label: p("jump"),
            value: 100 * shown.jump_m,
            digits: 0,
            unit: "cm",
            note: beside(`${n(100 * shown.solid_jump_m, 0)} cm`),
          },
          {
            key: "peak",
            label: p("peak"),
            value: shown.peak_n / 1000,
            digits: 1,
            unit: "kN",
            note: beside(`${n(shown.solid_peak_n / 1000, 1)} kN`),
          },
          {
            key: "push",
            label: p("push"),
            value: 1000 * shown.push_s,
            digits: 2,
            unit: "ms",
            note: beside(`${n(1000 * shown.solid_push_s, 2)} ms`),
          },
          {
            key: "impulse",
            label: p("impulse"),
            value: shown.impulse_ns,
            digits: 1,
            unit: "N·s",
            note: beside(`${n(shown.solid_impulse_ns, 1)} N·s`),
          },
          ...landed,
          { key: "in_shot", label: p("in_shot"), value: shown.shot_j, digits: 1, unit: "J" },
          {
            key: "struck",
            label: p("struck"),
            value: shown.struck_j,
            digits: 1,
            unit: "J",
            note: beside(`${n(shown.solid_struck_j, 1)} J`),
          },
          {
            key: "quiet",
            label: p("quiet"),
            value: 100 * shown.quiet_share,
            digits: 0,
            unit: "%",
            note: p("quiet_note"),
          },
        ]}
      />
    </>
  );
}

function HammerPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  // The heads hang over the anvil until the reader strikes.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const pair = useMemo(() => worked(setup), [setup]);
  const [now, setNow] = useState(preview ? PREVIEW_FROM_S : FROM_S);

  useFrameLoop(running, (dt) => {
    if (preview && now >= TO_S) {
      setNow(FROM_S);
      return;
    }
    const next = Math.min(TO_S, now + SLOW * dt);
    setNow(next);
    if (!preview && next >= TO_S) setRunning(false);
  });

  /** Another hammer, shown at the end of its blow. */
  const show = (wanted: Setup) => {
    setNow(TO_S);
    setRunning(false);
    onSetup?.(wanted);
  };

  useCheckSetting("hammer", (setting) => {
    if (preview || !onSetup) return false;
    show({
      share: settingNumber(setting, "share", setup.share),
      gap_m: settingNumber(setting, "gap_m", setup.gap_m),
      restitution: settingNumber(setting, "restitution", setup.restitution),
      face: faceOf(setting.face, setup.face),
    });
    return true;
  });

  const scene = <SceneView pair={pair} t={now} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.hammer.play.${key}`);
  const hit = () => {
    setNow(FROM_S);
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={hit}>
            {p("strike")}
          </Button>
          <RunPauseButton
            running={running}
            // At the end the button strikes again.
            onRunningChange={(on: boolean) => (on && now >= TO_S ? hit() : setRunning(on))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("face")}
            labelPlacement="above"
            size="sm"
            value={setup.face}
            onChange={(face: Face) => show({ ...setup, face })}
            options={FACE_KEYS.map((face) => ({ value: face, label: p(`face_${face}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForceChart pair={pair} t={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hammer.chart.force_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HammerSliders setup={setup} onSetup={(next) => show({ ...setup, ...next })} />
          <HammerReadout pair={pair} />
        </div>
      </div>
    </WidgetCard>
  );
}
