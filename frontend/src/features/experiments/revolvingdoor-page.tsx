import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RevolvingdoorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/revolvingdoor";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RevolvingdoorComputed, RevolvingdoorModel, RevolvingdoorTrick } from "./revolvingdoor-sections";
import { DoorsView, HeatChart } from "./revolvingdoor-views";
import {
  figures,
  film,
  HOLD_S,
  OUTSIDE_C,
  PEOPLE_MIN,
  RPM,
  SHAFT_M,
  SWING_S,
  type DoorFigures,
  type Setup,
} from "./simulate/revolvingdoor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long both doors rest after a passage before the next person comes, in seconds. */
const REST_S = 2;
/** Within a tenth of each other the two doors cost about the same. */
const ALIKE = 0.1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The height of the opening: none below half the lowest one, as the engine takes 0 or 3 m and more. */
const shaftAt = (v: number) => (v < SHAFT_M[0] / 2 ? 0 : clamp(v, SHAFT_M));

/** One person's way through both doors and the rest after it, in seconds. */
const roundS = ({ hold_s, rpm }: Setup) => Math.max(2 * SWING_S + hold_s, 30 / rpm) + REST_S;

/** How far the person at the swing door has come: waiting until it is nearly open, through before it closes. */
function walkedAt({ hold_s }: Setup, seconds: number): number {
  const start = SWING_S - 1;
  return clamp((seconds - start) / (hold_s + 2), [0, 1]);
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    outside_c: n("outside_c"),
    people_min: n("people_min"),
    hold_s: n("hold_s"),
    shaft_m: n("shaft_m"),
    rpm: n("rpm"),
  };
}

/**
 * The revolving door keeps the heat (`experiments.revolvingdoor`): a swing door and a revolving door side by side, the cold air one person lets
 * in through each and the heat that takes, from the browser port (`simulate/revolvingdoor.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RevolvingdoorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.revolvingdoor as RevolvingdoorRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="revolvingdoor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.revolvingdoor.at.doors")}</p>
          <p>{t("experiments.revolvingdoor.at.page")}</p>
        </>
      }
      whatHappens={<RevolvingdoorModel />}
      computed={<RevolvingdoorComputed />}
      sweetSpot={<RevolvingdoorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RevolvingdoorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One person after another through both doors, for the overview. */
export function RevolvingdoorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.revolvingdoor as RevolvingdoorRequest | undefined;
  return start ? <RevolvingdoorPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which door costs how much heat with the people set, and whether they all get through the revolving one. */
function useStatus(setup: Setup, shown: DoorFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const tenths = (value: number) => Math.round(value * 10) / 10;
  const s = (key: string, values: Record<string, string>) => t(`experiments.revolvingdoor.play.status.${key}`, values);
  if (setup.people_min > shown.capacity_min) {
    return s("queue", { people: n(setup.people_min, 0), capacity: n(shown.capacity_min, 0) });
  }
  const [swing, revolving] = [tenths(shown.swing_kw), tenths(shown.revolving_kw)];
  const words = {
    people: n(setup.people_min, 0),
    swing: n(swing),
    revolving: n(revolving),
    difference: n(Math.abs(swing - revolving)),
  };
  // Also where the tenths show no difference: "0.0 kW more" would say nothing.
  if (swing === revolving || Math.abs(shown.swing_kw / shown.revolving_kw - 1) <= ALIKE) return s("alike", words);
  return s(shown.swing_kw > shown.revolving_kw ? "saves" : "costs", words);
}

/** The cold, the building, the people and both doors. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.revolvingdoor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("shaft_m")}
        unit="m"
        value={setup.shaft_m}
        min={0}
        max={SHAFT_M[1]}
        step={1}
        digits={0}
        hint={p("shaft_hint")}
        onChange={(v) => onChange({ shaft_m: shaftAt(v) })}
      />
      <SliderField
        label={p("outside_c")}
        unit="°C"
        value={setup.outside_c}
        min={OUTSIDE_C[0]}
        max={OUTSIDE_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ outside_c: clamp(v, OUTSIDE_C) })}
      />
      <SliderField
        label={p("people_min")}
        unit="1/min"
        value={setup.people_min}
        min={PEOPLE_MIN[0]}
        max={PEOPLE_MIN[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ people_min: Math.round(clamp(v, PEOPLE_MIN)) })}
      />
      <SliderField
        label={p("hold_s")}
        unit="s"
        value={setup.hold_s}
        min={HOLD_S[0]}
        max={HOLD_S[1]}
        step={0.5}
        digits={1}
        hint={p("hold_hint")}
        onChange={(v) => onChange({ hold_s: clamp(v, HOLD_S) })}
      />
      <SliderField
        label={p("rpm")}
        unit="1/min"
        value={setup.rpm}
        min={RPM[0]}
        max={RPM[1]}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("rpm_hint")}
        onChange={(v) => onChange({ rpm: clamp(v, RPM) })}
      />
    </>
  );
}

/** One person's air through each door, the heat of all, the air through a door that stands open, and what the bays carry. */
function DoorTiles({ shown }: { shown: DoorFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.revolvingdoor.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "swing_m3", label: w("swing_m3"), value: shown.swing_m3, digits: 1, unit: "m³" },
        { key: "revolving_m3", label: w("revolving_m3"), value: shown.revolving_m3, digits: 1, unit: "m³" },
        { key: "swing_kw", label: w("swing_kw"), value: shown.swing_kw, digits: 1, unit: "kW" },
        { key: "revolving_kw", label: w("revolving_kw"), value: shown.revolving_kw, digits: 1, unit: "kW" },
        { key: "swing_min", label: w("swing_min"), value: shown.swing_m3_min, digits: 1, unit: "m³/min" },
        { key: "revolving_min", label: w("revolving_min"), value: shown.revolving_m3_min, digits: 1, unit: "m³/min" },
        { key: "open", label: w("open"), value: shown.open_m3_s, digits: 2, unit: "m³/s" },
        { key: "neutral", label: w("neutral"), value: shown.neutral_m, digits: 1, unit: "m" },
        { key: "share", label: w("share"), value: 100 * shown.share, digits: 0, unit: "%" },
        { key: "capacity", label: w("capacity"), value: shown.capacity_min, digits: 0, unit: "1/min" },
      ]}
    />
  );
}

function RevolvingdoorPlay({ start, preview = false, paused = false }: { start: RevolvingdoorRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  // One person after another: the drum has made half a turn by then and looks as at the start.
  useFrameLoop(running, (dt) => setSeconds((s) => (s + dt) % roundS(setup)));

  /** Another setting: the next person sets off anew. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    setSeconds(0);
  };

  // A check case's "Set it up": its house, people and doors.
  useCheckSetting("revolvingdoor", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <DoorsView setup={setup} shown={shown} film={film(setup, seconds)} walked={walkedAt(setup, seconds)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.revolvingdoor.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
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
            <HeatChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={change} />
          <DoorTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
