import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LinkageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/linkage";
import { ExhibitFrame } from "./exhibit-frame";
import { LinkageComputed, LinkageModel, LinkageTrick } from "./linkage-sections";
import { LinkageView } from "./linkage-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEAM_CM,
  COUPLER_CM,
  CRANK_CM,
  figures,
  LONG_CM,
  nearestTurn,
  PIN_CM,
  powerCm2,
  SHORT_CM,
  SLACK_MM,
  type Kind,
  type LinkageFigures,
  type Setup,
} from "./simulate/linkage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.linkage.play.status",
  widest: {
    watt_far: { off: "00.0" },
  },
};

/** Once round in eight seconds, degrees a second. */
const PACE_DEG_S = 45;
/** Below this the pen's error is written as "less than", mm. */
const LEAST_MM = 0.01;

/** A rod's length a reader can change: its ends, its step and its marks. */
interface Rod {
  key: Exclude<keyof Setup, "linkage">;
  ends: readonly [number, number];
  step: number;
  marks: readonly number[];
}

const RODS: Record<Kind, readonly Rod[]> = {
  watt: [
    { key: "beam_cm", ends: BEAM_CM, step: 0.5, marks: [20] },
    { key: "coupler_cm", ends: COUPLER_CM, step: 0.5, marks: [10] },
  ],
  peaucellier: [
    { key: "pin_cm", ends: PIN_CM, step: 0.1, marks: [CRANK_CM] },
    { key: "long_cm", ends: LONG_CM, step: 0.1, marks: [25] },
    { key: "short_cm", ends: SHORT_CM, step: 0.1, marks: [10] },
  ],
};

function startOf(start: LinkageRequest): Setup {
  const { linkage, beam_cm, coupler_cm, long_cm, short_cm, pin_cm } = start;
  return { linkage, beam_cm, coupler_cm, long_cm, short_cm, pin_cm };
}

/** The linkage a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Rod["key"]) => settingNumber(setting, key, current[key]);
  return {
    linkage: setting.linkage === "peaucellier" ? "peaucellier" : "watt",
    beam_cm: n("beam_cm"),
    coupler_cm: n("coupler_cm"),
    long_cm: n("long_cm"),
    short_cm: n("short_cm"),
    pin_cm: n("pin_cm"),
  };
}

/**
 * Straight out of nothing but circles (`experiments.linkage`): Watt's rods and Peaucellier's, the pen
 * taken by hand or driven, from the browser port (`simulate/linkage.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LinkagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.linkage as LinkageRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="linkage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.linkage.at.rods")}</p>
          <p>{t("experiments.linkage.at.watt")}</p>
          <p>{t("experiments.linkage.at.you")}</p>
        </>
      }
      whatHappens={<LinkageModel />}
      computed={<LinkageComputed />}
      sweetSpot={<LinkageTrick setup={start ? startOf(start) : null} />}
    >
      {start ? <LinkagePlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Peaucellier's rods going round, for the overview. */
export function LinkagePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.linkage as LinkageRequest | undefined;
  return start ? <LinkageRound start={start} paused={paused} /> : <PreviewPending />;
}

function LinkageRound({ start, paused = false }: { start: LinkageRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [turn, setTurn] = useState(0);
  const setup = useMemo<Setup>(() => ({ ...startOf(start), linkage: "peaucellier" }), [start]);
  useFrameLoop(running, (dt) => setTurn((now) => (now + PACE_DEG_S * dt) % 360));
  return <LinkageView setup={setup} turn={turn} />;
}

/** What the pen does, in words. */
function useStatus(setup: Setup, shown: LinkageFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.linkage.play.status.${key}`, values);
  const off = Math.abs(shown.off_mm);
  const error =
    off < LEAST_MM
      ? s("least", { mm: formatNumber(LEAST_MM, 2, locale) })
      : s("off", { mm: formatNumber(off, off < 1 ? 2 : 1, locale) });
  if (setup.linkage === "watt") return s(off <= SLACK_MM ? "watt_near" : "watt_far", { off: error });
  if (shown.radius_cm === null) return s("line");
  return s(setup.pin_cm > CRANK_CM ? "circle_far" : "circle_close", {
    pins: formatNumber(Math.abs(setup.pin_cm - CRANK_CM) * 10, 0, locale),
    radius: formatNumber(shown.radius_cm / 100, 1, locale),
    off: error,
  });
}

/** The drive, the rods' lengths, what the pen does and the figures, in the column beside the view. */
function LinkageControls({
  setup,
  onSetup,
  turn,
  onTurn,
  shown,
  running,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  turn: number;
  onTurn: (next: number) => void;
  shown: LinkageFigures;
  running: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const status = useStatus(setup, shown);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.linkage.play.${key}`, o);
  const crank = formatNumber(CRANK_CM, 0, locale);
  return (
    <>
      {/* Not read out while the drive turns: its number runs with it. */}
      <StatusLine room={ROOM} aria-live={running ? "off" : "polite"}>
        {status}
      </StatusLine>
      <SliderField
        label={p("turn")}
        unit="°"
        value={turn}
        min={0}
        max={360}
        step={1}
        digits={0}
        marks={[0, 180, 360]}
        hint={p("turn_hint")}
        onChange={onTurn}
      />
      {RODS[setup.linkage].map(({ key, ends: [least, most], step, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="cm"
          value={setup[key]}
          min={least}
          max={most}
          step={step}
          digits={1}
          marks={marks}
          hint={p(`${key}_hint`, { crank })}
          onChange={(v) => onSetup({ ...setup, [key]: Math.min(most, Math.max(least, Math.round(v * 10) / 10)) })}
        />
      ))}
      <Figures
        tiles={[
          { key: "off", label: p("off"), value: Math.abs(shown.off_mm), digits: 2, unit: "mm" },
          {
            key: "straight",
            label: p("straight", { mm: formatNumber(SLACK_MM, 0, locale) }),
            value: shown.straight_cm,
            digits: 1,
            unit: "cm",
          },
          ...(setup.linkage === "peaucellier"
            ? [
                { key: "near", label: "OC", value: shown.near_cm, digits: 2, unit: "cm" },
                { key: "far", label: "OP", value: shown.far_cm, digits: 2, unit: "cm" },
                { key: "product", label: "OC · OP", value: powerCm2(setup), digits: 1, unit: "cm²" },
              ]
            : []),
        ]}
      />
    </>
  );
}

function LinkagePlay({ start }: { start: LinkageRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(() => startOf(start));
  const [turn, setTurn] = useState(start.turn_deg);
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setup, turn), [setup, turn]);
  useFrameLoop(running, (dt) => setTurn((now) => (now + PACE_DEG_S * dt) % 360));

  /** The reader's hand on the drive: the motor lets go. */
  const drive = (next: number) => {
    setRunning(false);
    setTurn(next);
  };

  // A check case's "Set it up": its linkage, standing still at its place.
  useCheckSetting("linkage", (setting) => {
    setSetup(setupFrom(setup, setting));
    drive(settingNumber(setting, "turn_deg", turn));
    return true;
  });

  const p = (key: string) => t(`experiments.linkage.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("linkage")}
            labelPlacement="above"
            size="sm"
            value={setup.linkage}
            onChange={(linkage: Kind) => setSetup({ ...setup, linkage })}
            options={[
              { value: "watt", label: p("watt") },
              { value: "peaucellier", label: p("peaucellier") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LinkageView setup={setup} turn={turn} onPen={(target) => drive(nearestTurn(setup, turn, target))} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LinkageControls
            setup={setup}
            onSetup={setSetup}
            turn={turn}
            onTurn={drive}
            shown={shown}
            running={running}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
