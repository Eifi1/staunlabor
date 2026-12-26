import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { DownjacketRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/downjacket";
import { DownjacketComputed, DownjacketModel, DownjacketTrick } from "./downjacket-sections";
import { hoursText, MeltChart, SceneView, spanH, useJacketWords } from "./downjacket-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { AIR_C, figures, THICKNESS_CM, type Filling, type JacketFigures, type Setup } from "./simulate/downjacket";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const FILLINGS: readonly Filling[] = ["dry", "wet"];
/** The buttons' air, °C: a room and a frosty day. */
const ROOM_C = 20;
const FROST_C = -10;
/** The clock runs through the whole chart, however many hours it has, in this time, s. */
const RUN_S = 12;
/** Where the preview starts, and stands still where it may not move: two thirds of the bare ice gone, most of the other left. */
const STILL = 0.18;
/** The preview's clock goes this far past the end before it starts anew. */
const REST = 1.1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The jacket and air a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    air_c: settingNumber(setting, "air_c", current.air_c),
    thickness_cm: settingNumber(setting, "thickness_cm", current.thickness_cm),
    filling: FILLINGS.find((filling) => filling === setting.filling) ?? current.filling,
  };
}

/**
 * The jacket that does not warm (`experiments.downjacket`): the same layer of down round a person, a lump of ice and a
 * thermometer; from the browser port (`simulate/downjacket.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function DownjacketPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.downjacket as DownjacketRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="downjacket"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.downjacket.at.jacket")}</p>
          <p>{t("experiments.downjacket.at.page")}</p>
        </>
      }
      whatHappens={<DownjacketModel />}
      computed={<DownjacketComputed />}
      sweetSpot={<DownjacketTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DownjacketPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The ice melting in the jacket and beside it, again and again, for the overview. */
export function DownjacketPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = defaults.data?.downjacket as DownjacketRequest | undefined;
  const [share, setShare] = useState(STILL);
  useFrameLoop(!paused, (dt) => setShare((s) => (s + dt / RUN_S) % REST));
  if (!setup) return <PreviewPending />;
  const f = figures(setup);
  return <SceneView setup={setup} f={f} hours={Math.min(1, share) * spanH(f)} />;
}

/** How the person fares: the skin settles between 31.5 and 35.5 °C over 4 K of air, and all of that is comfortable. */
function personIs(setup: Setup, f: JacketFigures): "even" | "cold" | "comfortable" | "warm" {
  const ratio = f.loss_w / f.spare_w;
  // Within a fiftieth both read alike: "96 W, but only 96 W" would say nothing.
  if (Math.abs(ratio - 1) < 0.02) return "even";
  if (ratio > 1) return "cold";
  return setup.air_c <= f.warm_c ? "comfortable" : "warm";
}

/** What the reader is told: whether the person stays warm, and how long the ice lasts. */
function useStatus(setup: Setup, f: JacketFigures): string {
  const { say, locale } = useJacketWords();
  const watts = { loss: formatNumber(f.loss_w, 0, locale), spare: formatNumber(f.spare_w, 0, locale) };
  const first = say(`play.status.person_${personIs(setup, f)}`, watts);
  if (f.melt_h === null || f.bare_melt_h === null) {
    return `${first} ${say("play.status.ice_frozen", { air: formatNumber(setup.air_c, 0, locale) })}`;
  }
  const hours = { melt: hoursText(f.melt_h, locale), bare: hoursText(f.bare_melt_h, locale) };
  return `${first} ${say(setup.thickness_cm > 0 ? "play.status.ice_wrapped" : "play.status.ice_bare", hours)}`;
}

/** The air, the filling's thickness, dry or wet, what follows and the figures. */
function JacketControls({ setup, onSetup, f }: ControlsProps) {
  const { say } = useJacketWords();
  const status = useStatus(setup, f);
  const p = (key: string) => say(`play.${key}`);
  return (
    <>
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("air_hint")}
        onChange={(v) => onSetup({ air_c: clamp(v, AIR_C) })}
      />
      <SliderField
        label={p("thickness")}
        unit="cm"
        value={setup.thickness_cm}
        min={THICKNESS_CM[0]}
        max={THICKNESS_CM[1]}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("thickness_hint")}
        onChange={(v) => onSetup({ thickness_cm: clamp(v, THICKNESS_CM) })}
      />
      <ToggleGroup
        label={p("filling")}
        labelPlacement="above"
        size="sm"
        value={setup.filling}
        onChange={(filling: Filling) => onSetup({ filling })}
        options={FILLINGS.map((value) => ({ value, label: p(value) }))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "holds", label: p("holds_tile"), value: f.holds_c, digits: 0, unit: "°C" },
          { key: "clo", label: p("clo_tile"), value: f.clo, digits: 1, unit: "clo" },
          { key: "loss", label: p("loss_tile"), value: f.loss_w, digits: 0, unit: "W" },
          { key: "bare_loss", label: p("bare_loss_tile"), value: f.bare_loss_w, digits: 0, unit: "W" },
          { key: "ice", label: p("ice_tile"), value: f.ice_w, digits: 1, unit: "W" },
          { key: "bare_ice", label: p("bare_ice_tile"), value: f.bare_ice_w, digits: 1, unit: "W" },
        ]}
      />
    </>
  );
}

interface ControlsProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
  f: JacketFigures;
}

function DownjacketPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { say } = useJacketWords();
  const { running, setRunning } = useRunning({ initially: false });
  // The clock as a share of the chart, so that it ends where the chart does.
  const [share, setShare] = useState(0);
  const f = useMemo(() => figures(setup), [setup]);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = Math.min(1, share + dt / RUN_S);
    setShare(next);
    if (next >= 1) setRunning(false);
  });

  /** Another jacket or another air: two whole lumps of ice again, and the clock at rest. */
  const set = (next: Partial<Setup>) => {
    setRunning(false);
    setShare(0);
    onSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its jacket and air, at rest.
  useCheckSetting("downjacket", (setting) => {
    set(setupFrom(setup, setting));
    return true;
  });

  /** On from where it is; at the chart's end with new ice. */
  const go = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={share > 0 && share < 1} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set({ air_c: ROOM_C })}>
            {p("room")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ air_c: FROST_C })}>
            {p("frost")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ thickness_cm: 0 })}>
            {p("off")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} f={f} hours={share * spanH(f)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <MeltChart f={f} hours={share * spanH(f)} />
            <figcaption className="text-center text-caption text-muted">{say("melt.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <JacketControls setup={setup} onSetup={set} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
