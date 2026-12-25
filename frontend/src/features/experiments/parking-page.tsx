import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ParkingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/parking";
import { ExhibitFrame } from "./exhibit-frame";
import { ParkingComputed, ParkingModel, ParkingTrick } from "./parking-sections";
import { SceneView } from "./parking-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AHEAD_M,
  ANGLE_DEG,
  CIRCLE_M,
  drive,
  figures,
  FRONT_M,
  GAP_M,
  leastCircleM,
  PARKED_M,
  WHEELBASE_M,
  type Drive,
  type Parking,
  type ParkingFigures,
} from "./simulate/parking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The small car's measures, a Smart Fortwo's (auto-data.net); the compact car's come with the defaults. */
const SMALL = { circle_m: 6.95, wheelbase_m: 1.873, front_m: 0.424, rear_m: 0.398, width_m: 1.663 } as const;
type Model = "compact" | "small";

/** The whole way in takes so many seconds, and in the preview, in this gap, rests so long at its end. */
const DRIVE_S = 7;
const PREVIEW = { gap_m: 6.2, rest: 2 } as const;
/** No farther from the kerb than this counts as parked, metres. */
const NEAR_M = 0.3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The same car and gap, driven on the line that fits. */
function fitted(p: Parking): Parking {
  const { fit_deg, fit_ahead_m } = figures(p);
  return { ...p, angle_deg: clamp(fit_deg, ANGLE_DEG), ahead_m: clamp(fit_ahead_m, AHEAD_M) };
}

/** The tightest turning circle the slider offers this car, to the decimetre above. */
const tightest = (p: Parking) => Math.max(CIRCLE_M[0], Math.ceil(10 * leastCircleM(p.wheelbase_m, p.width_m)) / 10);

/** A length to the centimetre above: a gap rounded down would be too short. */
const roundedUp = (metres: number) => Math.ceil(100 * metres) / 100;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.parking.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * How small the gap may be (`experiments.parking`): a car the reader backs into a gap on two arcs, from the browser port
 * (`simulate/parking.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ParkingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.parking as ParkingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="parking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.parking.at.gap")}</p>
          <p>{t("experiments.parking.at.page")}</p>
        </>
      }
      whatHappens={<ParkingModel />}
      computed={<ParkingComputed />}
      sweetSpot={<ParkingTrick parking={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ParkingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The car backing in on the line that fits, again and again, for the overview. */
export function ParkingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.parking as ParkingRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Parking } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (DRIVE_S + PREVIEW.rest)));
  const parking = useMemo(() => fitted({ ...start, gap_m: PREVIEW.gap_m }), [start]);
  const ends = useMemo(() => drive(parking), [parking]);
  return <SceneView parking={parking} ends={ends} share={Math.min(ends.share, clock / DRIVE_S)} />;
}

/** What the reader is told: where the car is on its way, or how the way ended. */
function useStatus(parking: Parking, shown: ParkingFigures, ends: Drive, share: number) {
  const { p, n } = useWords();
  if (share <= 0) return p("status.waiting");
  if (share < ends.share) return p(share <= 0.5 ? "status.first" : "status.second");
  if (ends.ends === "front") {
    const short = 100 * (shown.least_m - parking.gap_m);
    return short > 0 ? p("status.short", { cm: n(Math.ceil(short), 0) }) : p("status.front");
  }
  if (ends.ends !== "through") return p(`status.${ends.ends}`);
  if (ends.kerb_m > NEAR_M) return p("status.far", { kerb: n(ends.kerb_m, 2) });
  // A touch under a millimetre counts as none, and is no room below naught either.
  const room = (metres: number) => n(Math.max(0, metres), 2);
  return p("status.parked", {
    kerb: n(Math.max(0, 100 * ends.kerb_m), 0),
    ahead: room(ends.ahead_m),
    behind: room(ends.behind_m),
  });
}

/** Which car, and the two buttons that set the line. */
function ParkingChoices({
  model,
  onModel,
  onFit,
  onLeast,
}: {
  model: Model;
  onModel: (model: Model) => void;
  onFit: () => void;
  onLeast: () => void;
}) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("car")}
        labelPlacement="above"
        size="sm"
        value={model}
        onChange={(v: Model) => onModel(v)}
        options={[
          { value: "compact", label: p("compact") },
          { value: "small", label: p("small") },
        ]}
      />
      <Button variant="secondary" size="sm" onClick={onFit}>
        {p("fit")}
      </Button>
      <Button variant="secondary" size="sm" onClick={onLeast}>
        {p("least")}
      </Button>
    </div>
  );
}

/** The drive: the gap, where the car starts and when the wheel goes over, and how far it has come. */
function DriveSliders({
  parking,
  share,
  end,
  onChange,
  onShare,
}: {
  parking: Parking;
  share: number;
  end: number;
  onChange: (change: Partial<Parking>) => void;
  onShare: (share: number) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("gap")}
        unit="m"
        value={parking.gap_m}
        min={GAP_M[0]}
        max={GAP_M[1]}
        step={0.05}
        digits={2}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_m: clamp(v, GAP_M) })}
      />
      <SliderField
        label={p("ahead")}
        unit="m"
        value={parking.ahead_m}
        min={AHEAD_M[0]}
        max={AHEAD_M[1]}
        step={0.05}
        digits={2}
        hint={p("ahead_hint")}
        onChange={(v) => onChange({ ahead_m: clamp(v, AHEAD_M) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={parking.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("way")}
        unit="%"
        value={100 * share}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("way_hint")}
        onChange={(v) => onShare(clamp(v / 100, [0, end]))}
      />
    </>
  );
}

/** The car's own measures and the parked cars' width. */
function CarSliders({ parking, onChange }: { parking: Parking; onChange: (change: Partial<Parking>) => void }) {
  const { p } = useWords();
  const least = tightest(parking);
  return (
    <>
      <SliderField
        label={p("circle")}
        unit="m"
        value={parking.circle_m}
        min={least}
        max={CIRCLE_M[1]}
        step={0.05}
        digits={2}
        hint={p("circle_hint")}
        onChange={(v) => onChange({ circle_m: clamp(v, [least, CIRCLE_M[1]]) })}
      />
      <SliderField
        label={p("wheelbase")}
        unit="m"
        value={parking.wheelbase_m}
        min={WHEELBASE_M[0]}
        max={WHEELBASE_M[1]}
        step={0.01}
        digits={2}
        hint={p("wheelbase_hint")}
        onChange={(v) => {
          const wheelbase_m = clamp(v, WHEELBASE_M);
          // A longer car cannot keep a circle whose centre would come too near it.
          onChange({ wheelbase_m, circle_m: Math.max(parking.circle_m, tightest({ ...parking, wheelbase_m })) });
        }}
      />
      <SliderField
        label={p("front")}
        unit="m"
        value={parking.front_m}
        min={FRONT_M[0]}
        max={FRONT_M[1]}
        step={0.01}
        digits={2}
        hint={p("front_hint")}
        onChange={(v) => onChange({ front_m: clamp(v, FRONT_M) })}
      />
      <SliderField
        label={p("parked")}
        unit="m"
        value={parking.parked_m}
        min={PARKED_M[0]}
        max={PARKED_M[1]}
        step={0.01}
        digits={2}
        hint={p("parked_hint")}
        onChange={(v) => onChange({ parked_m: clamp(v, PARKED_M) })}
      />
    </>
  );
}

function ParkingTiles({ shown }: { shown: ParkingFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        {
          key: "least",
          label: p("least_tile"),
          value: roundedUp(shown.least_m),
          digits: 2,
          unit: "m",
          note: p("least_note"),
        },
        { key: "extra", label: p("extra_tile"), value: shown.extra_m, digits: 2, unit: "m" },
        { key: "long", label: p("long_tile"), value: shown.long_m, digits: 2, unit: "m" },
        { key: "angle", label: p("fit_tile"), value: shown.fit_deg, digits: 1, unit: "°" },
        { key: "swing", label: p("swing_tile"), value: shown.swing_m, digits: 2, unit: "m" },
        { key: "nose", label: p("nose_tile"), value: shown.nose_m, digits: 2, unit: "m" },
      ]}
    />
  );
}

function ParkingPlay({ start }: { start: Parking }) {
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({ initially: false });
  const [parking, setParking] = useState<Parking>(start);
  const [driven, setDriven] = useState(0);
  const shown = figures(parking);
  const ends = useMemo(() => drive(parking), [parking]);
  // Driven to its end the car stays there, so a changed slider shows at once how the new way ends.
  const share = Math.min(driven, ends.share);
  const over = driven >= ends.share;
  const running = wanted && !over;
  const status = useStatus(parking, shown, ends, share);
  useFrameLoop(running, (dt) => {
    const next = driven + dt / DRIVE_S;
    setDriven(next >= ends.share ? 1 : next);
    if (next >= ends.share) setRunning(false);
  });

  /** Sets a line and drives it, or for a reader who asked for reduced motion shows its end. */
  const go = (next: Parking) => {
    const moves = startsRunning();
    setParking(next);
    setDriven(moves ? 0 : 1);
    setRunning(moves);
  };
  /** The least gap, to the centimetre above, and the line that fits it. */
  const least = () => go(fitted({ ...parking, gap_m: clamp(roundedUp(shown.least_m), GAP_M) }));
  const pick = (model: Model) => {
    const { gap_m, angle_deg, ahead_m, parked_m } = parking;
    setParking({ ...start, ...(model === "small" ? SMALL : {}), gap_m, angle_deg, ahead_m, parked_m });
  };
  // A check case's "Set it up": its car, gap and line, and the car at the end of its way.
  useCheckSetting("parking", (setting) => {
    const next = { ...parking };
    for (const key of Object.keys(parking) as (keyof Parking)[]) next[key] = settingNumber(setting, key, parking[key]);
    setParking(next);
    setDriven(1);
    setRunning(false);
    return true;
  });

  const change = (next: Partial<Parking>) => setParking({ ...parking, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={share > 0} disabled={over} onRunningChange={setRunning} />
          <RestartButton onClick={() => setDriven(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ParkingChoices
            model={parking.width_m === SMALL.width_m ? "small" : "compact"}
            onModel={pick}
            onFit={() => go(fitted(parking))}
            onLeast={least}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView parking={parking} ends={ends} share={share} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DriveSliders
            parking={parking}
            share={share}
            end={ends.share}
            onChange={change}
            onShare={(next) => {
              setRunning(false);
              setDriven(next >= ends.share ? 1 : next);
            }}
          />
          <CarSliders parking={parking} onChange={change} />
          <ParkingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
