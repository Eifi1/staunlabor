import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MuonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/muon";
import { ExhibitFrame } from "./exhibit-frame";
import { MuonComputed, MuonModel, MuonTrick } from "./muon-sections";
import { FlightView, LeftChart, microDigits, wayDigits } from "./muon-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HEIGHTS_M,
  MADE_M,
  SPEEDS,
  SUMMIT_M,
  SUMMIT_SPEED,
  figures,
  type MuonFigures,
  type Setup,
} from "./simulate/muon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the fall is drawn, seconds, and how long the preview shows the muons arrived. */
const FALL_S = 5;
const PREVIEW_REST_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The clock that runs slow in flight (`experiments.muon`): a hundred muons fall to the ground, as
 * it would be if all clocks ran alike, as it is for us and as it is for them, from the browser port
 * (`simulate/muon.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function MuonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.muon as MuonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="muon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.muon.at.sky")}</p>
          <p>{t("experiments.muon.at.page")}</p>
        </>
      }
      whatHappens={<MuonModel />}
      computed={<MuonComputed />}
      sweetSpot={<MuonTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MuonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hundred falling three times over, again and again, for the overview. */
export function MuonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.muon as MuonRequest | undefined;
  return start ? <MuonPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: at the start, on the way, and once the ground is reached. */
function useStatus(setup: Setup, shown: MuonFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const key = setup.flown === 0 ? "start" : setup.flown < 1 ? "flying" : "arrived";
  return t(`experiments.muon.play.status.${key}`, {
    height: n(setup.height_m, 0),
    percent: n(100 * setup.speed, 2),
    times: n(shown.gamma, 1),
    ours: n(shown.ours_now_s * 1e6, microDigits(shown.ours_now_s)),
    theirs: n(shown.theirs_now_s * 1e6, microDigits(shown.theirs_now_s)),
    left: String(shown.left),
    alike: String(shown.left_alike),
  });
}

function MuonSliders({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.muon.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="%"
        value={100 * setup.speed}
        min={100 * SPEEDS[0]}
        max={100 * SPEEDS[1]}
        step={0.01}
        digits={2}
        marks={[98, 100 * SUMMIT_SPEED]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed: clamp(v / 100, SPEEDS[0], SPEEDS[1]) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        min={HEIGHTS_M[0]}
        max={HEIGHTS_M[1]}
        step={1}
        digits={0}
        log
        marks={[SUMMIT_M, MADE_M]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHTS_M[0], HEIGHTS_M[1]) })}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("flown")}
          unit="%"
          value={100 * setup.flown}
          min={0}
          max={100}
          step={1}
          digits={0}
          hint={p("flown_hint")}
          onChange={(v) => {
            onHold();
            onChange({ flown: clamp(v / 100, 0, 1) });
          }}
        />
      </div>
    </>
  );
}

/** The figures of the whole flight, whatever the moment shown. */
function MuonTiles({ shown }: { shown: MuonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.muon.play.${key}`);
  const micro = (key: string, seconds: number) => ({
    key,
    label: p(key),
    value: seconds * 1e6,
    digits: microDigits(seconds),
    unit: "µs",
  });
  const share = (key: string, value: number) => ({
    key,
    label: p(key),
    value: 100 * value,
    digits: 1,
    unit: "%",
    note: value < 0.0005 ? p("tiny") : undefined,
  });
  return (
    <Figures
      tiles={[
        { key: "gamma", label: p("gamma"), value: shown.gamma, digits: 1 },
        micro("life", shown.life_s),
        micro("ours", shown.ours_s),
        micro("theirs", shown.theirs_s),
        { key: "way", label: p("way"), value: shown.way_m, digits: wayDigits(shown.way_m), unit: "m" },
        share("share", shown.share),
        share("share_alike", shown.share_alike),
      ]}
    />
  );
}

function MuonPlay({ start, preview = false, paused = false }: { start: MuonRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const down = setup.flown >= 1;

  useFrameLoop(running, (dt) => {
    if (!down) setSetup({ ...setup, flown: Math.min(1, setup.flown + dt / FALL_S) });
    else if (!preview) setRunning(false);
    else if (rested < PREVIEW_REST_S) setRested(rested + dt);
    else {
      setRested(0);
      setSetup({ ...setup, flown: 0 });
    }
  });

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && down) change({ flown: 0 });
    setRunning(on);
  };
  /** From where the muons are typically made; whoever wants no motion sees them arrived. */
  const fromTheTop = () => {
    const moves = startsRunning();
    change({ height_m: MADE_M, flown: moves ? 0 : 1 });
    setRunning(moves);
  };

  // A check case's "Set it up": its speed and height, the muons arrived.
  useCheckSetting("muon", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      speed: settingNumber(setting, "speed", setup.speed),
      height_m: settingNumber(setting, "height_m", setup.height_m),
      flown: settingNumber(setting, "flown", 1),
    });
    return true;
  });

  const scene = <FlightView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.muon.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => change({ flown: 0 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={fromTheTop}>
            {p("top")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LeftChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.muon.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MuonSliders setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <MuonTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
