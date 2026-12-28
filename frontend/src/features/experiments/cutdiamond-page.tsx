import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CutdiamondRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cutdiamond";
import { CutdiamondComputed, CutdiamondModel, CutdiamondTrick } from "./cutdiamond-sections";
import { CurveChart, StoneView } from "./cutdiamond-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LIGHT_DEG, PAVILION_DEG, type CutFigures, type Setup, type Stone } from "./simulate/cutdiamond";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const STONE_NAMES: readonly Stone[] = ["diamond", "zirconia", "glass"];
/** The swinging lamp: how far to each side, degrees, and how long there and back, s. */
const SWING_DEG = 20;
const SWING_S = 16;
/** For a reader who asked for reduced motion: how far one press moves the lamp, degrees. */
const STEP_DEG = 5;

/** As the lamp swings, the shares at the top and at the bottom go from one digit to two: room for two from the start. The gloss and
 *  the marked ray's share keep their digits. */
const TWO_DIGITS = { front: "88", bottom: "88" } as const;
const ROOM: Room = {
  at: "experiments.cutdiamond.play.status",
  widest: { front: TWO_DIGITS, bottom: TWO_DIGITS },
};

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * Why a brilliant sparkles (`experiments.cutdiamond`): rays through the section of a cut stone whose lower facets, lamp and material the
 * reader sets, from the browser port (`simulate/cutdiamond.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function CutdiamondPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cutdiamond as CutdiamondRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cutdiamond"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cutdiamond.at.stone")}</p>
          <p>{t("experiments.cutdiamond.at.page")}</p>
        </>
      }
      whatHappens={<CutdiamondModel />}
      computed={<CutdiamondComputed />}
      sweetSpot={<CutdiamondTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CutdiamondPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lamp swinging over the stone, for the overview. */
export function CutdiamondPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cutdiamond as CutdiamondRequest | undefined;
  return start ? <CutdiamondPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The pavilion's angle, the lamp's and the stone. The lamp's field holds the lamp: a number typed there is not overwritten by the swing. */
function Controls({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cutdiamond.play.${key}`);
  return (
    <>
      <SliderField
        label={p("pavilion")}
        unit="°"
        value={setup.pavilion_deg}
        min={PAVILION_DEG[0]}
        max={PAVILION_DEG[1]}
        step={0.25}
        digits={2}
        marks={[40.75]}
        hint={p("pavilion_hint")}
        onChange={(v) => onChange({ pavilion_deg: clamp(v, PAVILION_DEG) })}
      />
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("lamp")}
          unit="°"
          value={setup.light_deg}
          min={LIGHT_DEG[0]}
          max={LIGHT_DEG[1]}
          step={0.25}
          digits={2}
          marks={[0]}
          hint={p("lamp_hint")}
          onChange={(v) => onChange({ light_deg: clamp(v, LIGHT_DEG) })}
        />
      </div>
      <ToggleGroup
        label={p("stone")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.stone}
        onChange={(v: string) => onChange({ stone: STONE_NAMES.find((name) => name === v) ?? setup.stone })}
        options={STONE_NAMES.map((name) => ({ value: name, label: t(`experiments.cutdiamond.stones.${name}`) }))}
      />
    </>
  );
}

function Tiles({ shown }: { shown: CutFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: t(`experiments.cutdiamond.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("critical", shown.critical_deg, 1, "°"),
        tile("first", shown.first_deg, 1, "°"),
        tile("second", shown.second_deg, 1, "°"),
        tile("out", shown.out_deg, 1, "°"),
        tile("spread", shown.spread_deg, 2, "°"),
        tile("height", shown.height_pct, 1, "%"),
      ]}
    />
  );
}

function CutdiamondPlay({ start, preview = false, paused = false }: { start: CutdiamondRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** Where the lamp is in its swing, radians. */
  const [phase, setPhase] = useState(0);

  useFrameLoop(running, (dt) => {
    const next = (phase + (2 * Math.PI * dt) / SWING_S) % (2 * Math.PI);
    setPhase(next);
    setSetup({ ...setup, light_deg: SWING_DEG * Math.sin(next) });
  });

  /** Swings on from where the lamp stands, or stops. For a reader who asked for reduced motion one press is one step. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      const next = setup.light_deg + STEP_DEG;
      setSetup({ ...setup, light_deg: next > SWING_DEG ? -SWING_DEG : next });
      return;
    }
    if (on) setPhase(Math.asin(clamp(setup.light_deg / SWING_DEG, [-1, 1])));
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => {
    if (next.light_deg !== undefined) setRunning(false);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its cut, its lamp and its stone, at rest.
  useCheckSetting("cutdiamond", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup({
      pavilion_deg: settingNumber(setting, "pavilion_deg", setup.pavilion_deg),
      light_deg: settingNumber(setting, "light_deg", setup.light_deg),
      stone: STONE_NAMES.find((name) => name === setting.stone) ?? setup.stone,
    });
    return true;
  });

  const scene = <StoneView setup={setup} />;
  if (preview) return scene;

  const shown = figures(setup);
  const p = (key: string) => t(`experiments.cutdiamond.play.${key}`);
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const status = t(`experiments.cutdiamond.play.status.${shown.exit_front ? "front" : "bottom"}`, {
    front: percent(shown.front),
    bottom: percent(shown.bottom),
    gloss: percent(shown.gloss),
    share: percent(shown.exit_share),
    hit: formatNumber(shown.exit_hit, 0, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.light_deg !== 0} onRunningChange={go} />
          <RestartButton
            onClick={() => {
              setPhase(0);
              setSetup(start);
            }}
            onRunningChange={(on) => setRunning(on && startsRunning())}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <CurveChart stone={setup.stone} pavilionDeg={setup.pavilion_deg} />
            <figcaption className="text-center text-caption text-muted">{p("curve_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM} aria-live={running ? "off" : "polite"}>
            {status}
          </StatusLine>
          <Controls setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
