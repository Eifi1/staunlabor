import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { DoorcloserRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/doorcloser";
import { DoorcloserComputed, DoorcloserModel, DoorcloserTrick } from "./doorcloser-sections";
import { AngleView, DoorView, SLAM_M_S, spanOf } from "./doorcloser-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  KINDS,
  MASS_KG,
  OIL_NMS,
  SPRING_NM,
  figures,
  oilFor,
  type Door,
  type DoorFigures,
  type Kind,
} from "./simulate/doorcloser";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons: the brake as a share of the fitting one. */
const SCENES = [
  ["few", 0.2],
  ["fit", 1],
  ["much", 3],
] as const;
const SPEEDS = [1, 4, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** So close under the fitting brake the page calls it fitting: the slider's own step can miss it by as much. */
const FITS_FROM = 0.995;
/** Under this the edge hardly touches, m/s, and under this a swing door hardly passes the middle, degrees. */
const BARELY = { m_s: 0.001, deg: 0.1 } as const;
/** So little longer than with the fitting brake counts as fitting, s. */
const SAME_S = 0.1;
/** The preview: how fast it runs, and how long it rests at its end, s. */
const PREVIEW = { pace: 1.5, rest_s: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.doorcloser.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** One decimal, and none from `whole` on. */
const digitsOf = (value: number, whole: number) => (value >= whole ? 0 : 1);

/**
 * The door that shuts gently (`experiments.doorcloser`): a spring pulls the door shut and oil slows it, from the browser port
 * (`simulate/doorcloser.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DoorcloserPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.doorcloser as DoorcloserRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="doorcloser"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.doorcloser.at.door")}</p>
          <p>{t("experiments.doorcloser.at.you")}</p>
        </>
      }
      whatHappens={<DoorcloserModel />}
      computed={<DoorcloserComputed />}
      sweetSpot={<DoorcloserTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DoorcloserPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slamming door beside the one with the fitting brake, again and again, for the overview. */
export function DoorcloserPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.doorcloser as DoorcloserRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Door } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const shown = useMemo(() => figures(start), [start]);
  const [clock, setClock] = useState(0);
  const span = spanOf(shown);
  const round = span / PREVIEW.pace + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % round));
  return <DoorView door={start} shown={shown} t_s={Math.min(span, clock * PREVIEW.pace)} />;
}

type Outcome = "slam" | "tap" | "endless" | "over" | "barely" | "fits" | "slow";

/** Which sentence is true of this door. */
function outcomeOf(door: Door, shown: DoorFigures): Outcome {
  if (door.kind === "swing" && shown.shut_s === null) return "endless";
  if (door.kind === "swing" && shown.over_deg >= BARELY.deg) return "over";
  if (shown.slam_m_s >= SLAM_M_S) return "slam";
  if (shown.slam_m_s >= BARELY.m_s) return "tap";
  if (shown.zeta < FITS_FROM) return "barely";
  return (shown.shut_s ?? 0) - shown.critical_s < SAME_S ? "fits" : "slow";
}

function StatusLine({ door, shown }: { door: Door; shown: DoorFigures }) {
  const { p, n } = useWords();
  const shut = shown.shut_s ?? 0;
  const speed = 100 * shown.slam_m_s;
  const values = {
    hit: n(shown.slam_s ?? 0, 1),
    speed: n(speed, digitsOf(speed, 10)),
    shut: n(shut, digitsOf(shut, 100)),
    critical: n(shown.critical_s, 1),
    over: n(shown.over_deg, digitsOf(shown.over_deg, 10)),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${door.kind}.${outcomeOf(door, shown)}`, values)}
    </p>
  );
}

function Controls({ door, onChange }: { door: Door; onChange: (change: Partial<Door>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("oil")}
        unit="N·m·s/rad"
        value={door.oil_nms}
        min={OIL_NMS[0]}
        max={OIL_NMS[1]}
        step={0.1}
        digits={1}
        hint={p("oil_hint")}
        onChange={(v) => onChange({ oil_nms: clamp(v, OIL_NMS) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={door.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: Math.round(clamp(v, MASS_KG)) })}
      />
      <SliderField
        label={p("spring")}
        unit="N·m/rad"
        value={door.spring_nm}
        min={SPRING_NM[0]}
        max={SPRING_NM[1]}
        step={0.5}
        digits={1}
        hint={p("spring_hint")}
        onChange={(v) => onChange({ spring_nm: clamp(v, SPRING_NM) })}
      />
    </>
  );
}

function Tiles({ door, shown }: { door: Door; shown: DoorFigures }) {
  const { p, n } = useWords();
  const swing = door.kind === "swing";
  const endless = shown.shut_s === null;
  const own: Tile[] = swing
    ? [
        { key: "over", label: p("over_tile"), value: shown.over_deg, digits: 1, unit: "°" },
        { key: "quick", label: p("quick_tile"), value: shown.quickest_nms, digits: 1, unit: "N·m·s/rad" },
      ]
    : [
        {
          key: "blow",
          label: p("blow_tile"),
          value: shown.slam_s === null ? null : 100 * shown.slam_m_s,
          digits: digitsOf(100 * shown.slam_m_s, 10),
          unit: "cm/s",
          note: shown.slam_s === null ? p("no_blow") : undefined,
        },
        { key: "rule", label: p("rule_tile"), value: shown.rule_s, digits: 1, unit: "s", note: p("rule_note") },
      ];
  return (
    <Figures
      tiles={[
        {
          key: "shut",
          label: p(swing ? "rest_tile" : "shut_tile"),
          value: shown.shut_s,
          digits: digitsOf(shown.shut_s ?? 0, 100),
          unit: "s",
          note: endless ? p("never") : p("shut_note", { critical: n(shown.critical_s, 1) }),
        },
        ...own,
        { key: "ratio", label: p("ratio_tile"), value: 100 * shown.zeta, digits: 0, unit: "%", note: p("ratio_note") },
        { key: "fit", label: p("fit_tile"), value: shown.critical_nms, digits: 1, unit: "N·m·s/rad" },
      ]}
    />
  );
}

/** A check case's door. */
function doorFrom(was: Door, setting: CheckSetting): Door {
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? was.kind,
    mass_kg: clamp(settingNumber(setting, "mass_kg", was.mass_kg), MASS_KG),
    spring_nm: clamp(settingNumber(setting, "spring_nm", was.spring_nm), SPRING_NM),
    oil_nms: clamp(settingNumber(setting, "oil_nms", was.oil_nms), OIL_NMS),
  };
}

function DoorcloserPlay({ start }: { start: Door }) {
  const { p } = useWords();
  // The door stands open until the reader lets it go.
  const { running, setRunning } = useRunning({ initially: false });
  const [door, setDoor] = useState<Door>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  /** Since letting go, s. */
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(door), [door]);
  const span = spanOf(shown);

  useFrameLoop(running, (dt) => {
    const next = Math.min(span, clock + dt * speed);
    setClock(next);
    if (next >= span) setRunning(false);
  });

  /** Run and Pause; a door that has shut is opened again first. */
  const go = (on: boolean) => {
    if (on && clock >= span) setClock(0);
    setRunning(on);
  };
  /** Another door or brake: it stands open again and waits. */
  const change = (next: Partial<Door>) => {
    setDoor((was) => ({ ...was, ...next }));
    setClock(0);
    setRunning(false);
  };
  /** One of the three brakes, and the door is let go. */
  const scene = (share: number) => {
    change({ oil_nms: clamp(oilFor(door, share), OIL_NMS) });
    setRunning(true);
  };

  useCheckSetting("doorcloser", (setting) => {
    change(doorFrom(door, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < span} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {SCENES.map(([key, share]) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => scene(share)}>
                {p(key)}
              </Button>
            ))}
          </div>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={door.kind}
            onChange={(kind: Kind) => change({ kind })}
            options={KINDS.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <DoorView door={door} shown={shown} t_s={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption_door")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <AngleView door={door} shown={shown} t_s={clock} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${door.kind}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine door={door} shown={shown} />
          <Controls door={door} onChange={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Tiles door={door} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
