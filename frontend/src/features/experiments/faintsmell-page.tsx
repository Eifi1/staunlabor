import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { FaintsmellRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/faintsmell";
import { ExhibitFrame } from "./exhibit-frame";
import { amount, count, molecules, written } from "./faintsmell-format";
import { FaintsmellComputed, FaintsmellModel, FaintsmellTrick } from "./faintsmell-sections";
import { CubeView, LadderView, verdict } from "./faintsmell-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  MOST_TENTHS,
  NAMES,
  ROOM_M3,
  SUBSTANCES,
  type Setup,
  type SmellFigures,
  type SubstanceName,
} from "./simulate/faintsmell";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.faintsmell",
  widest: {
    "play.in_sniff": { n: "000'000" },
    "play.status.smelled": { over: "0.00" },
    "play.status.lost": { under: "000'000" },
  },
};

/** While it runs, half a step of a tenth a second. */
const PACE = 0.5;
/** The preview thins out from here to here, and begins again. */
const PREVIEW = { from: 3, to: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The substance, the steps and the room a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    substance: NAMES.find((name) => name === setting.substance) ?? now.substance,
    tenths: settingNumber(setting, "tenths", now.tenths),
    room_m3: settingNumber(setting, "room_m3", now.room_m3),
  };
}

/**
 * One in a hundred billion (`experiments.faintsmell`): seven substances thinned out by steps of a tenth in a room or a bottle
 * of wine until trained noses lose them, from the browser port (`simulate/faintsmell.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FaintsmellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.faintsmell as FaintsmellRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="faintsmell"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.faintsmell.at.cork")}</p>
          <p>{t("experiments.faintsmell.at.here")}</p>
        </>
      }
      whatHappens={<FaintsmellModel />}
      computed={<FaintsmellComputed />}
      sweetSpot={<FaintsmellTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FaintsmellPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The warning smell thinned out until the nose loses it, over and over, for the overview. */
export function FaintsmellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.faintsmell as FaintsmellRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [tenths, setTenths] = useState(start.tenths);
  useFrameLoop(running, (dt) => {
    setTenths((was) => (was >= PREVIEW.to ? PREVIEW.from : Math.min(PREVIEW.to, was + dt * PACE)));
  });
  const setup = useMemo(() => ({ ...start, tenths }), [start, tenths]);
  const shown = useMemo(() => figures(setup), [setup]);
  return <CubeView setup={setup} shown={shown} />;
}

function Status({ setup, shown }: { setup: Setup; shown: SmellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.faintsmell.play.${key}`, values);
  const state = verdict(shown.times);
  // Of propane not even the whole gram is enough, in the smallest room either.
  const never = state === "lost" && shown.least_tenths < 0;
  const values: Record<string, string> = {
    over: count(shown.times, locale),
    under: count(1 / shown.times, locale),
    least: written(amount(shown.least_g), locale),
  };
  return (
    <StatusLine room={ROOM}>
      {p(`status.${never ? "never" : state}`, values)}{" "}
      {p(SUBSTANCES[setup.substance].wine ? "in_sip" : "in_sniff", { n: count(shown.sample, locale) })}
    </StatusLine>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.faintsmell.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tenths")}
        unit=""
        value={setup.tenths}
        min={0}
        max={MOST_TENTHS}
        step={0.1}
        digits={1}
        marks={[3, 6, 9]}
        hint={p("tenths_hint")}
        onChange={(v) => onChange({ tenths: clamp(v, 0, MOST_TENTHS) })}
      />
      <SliderField
        label={p("room")}
        unit="m³"
        value={setup.room_m3}
        min={ROOM_M3[0]}
        max={ROOM_M3[1]}
        step={1}
        digits={0}
        log
        marks={[50, 200]}
        disabled={SUBSTANCES[setup.substance].wine}
        hint={p("room_hint")}
        onChange={(v) => onChange({ room_m3: clamp(v, ROOM_M3[0], ROOM_M3[1]) })}
      />
    </>
  );
}

function SmellTiles({ setup, shown }: { setup: Setup; shown: SmellFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.faintsmell.play.${key}`);
  const from = SUBSTANCES[setup.substance].wine ? "sip" : "sniff";
  return (
    <Figures
      tiles={[
        { key: "amount", label: p("amount"), ...amount(shown.mass_g) },
        { key: "least", label: p("least"), ...amount(shown.least_g) },
        { key: "sample", label: p(from), ...molecules(shown.sample) },
        { key: "least_sample", label: p(`least_${from}`), ...molecules(shown.least_sample) },
      ]}
    />
  );
}

function FaintsmellPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.faintsmell.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [begun, setBegun] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);

  /** The reader's hand on a control stops the thinning, so that no frame writes over it. */
  const change = (some: Partial<Setup>) => {
    setRunning(false);
    setSetup((was) => ({ ...was, ...some }));
  };
  const run = (on: boolean) => {
    if (on && setup.tenths >= MOST_TENTHS) setSetup({ ...setup, tenths: 0 });
    setBegun(true);
    setRunning(on);
  };
  useFrameLoop(running, (dt) => {
    const tenths = Math.min(MOST_TENTHS, setup.tenths + dt * PACE);
    setSetup({ ...setup, tenths });
    if (tenths >= MOST_TENTHS) setRunning(false);
  });

  // A check case's "Set it up": its substance, steps and room.
  useCheckSetting("faintsmell", (setting) => {
    setRunning(false);
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={begun} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.tenths >= MOST_TENTHS}
            onClick={() => change({ tenths: Math.min(MOST_TENTHS, setup.tenths + 1) })}
          >
            {p("tenth")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.least_tenths < 0}
            onClick={() => change({ tenths: clamp(shown.least_tenths, 0, MOST_TENTHS) })}
          >
            {p("to_threshold")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("substance")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.substance}
            onChange={(name: string) => change({ substance: name as SubstanceName })}
            options={NAMES.map((name) => ({ value: name, label: t(`experiments.faintsmell.substances.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CubeView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LadderView now={{ setup, share: shown.share }} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.faintsmell.ladder.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          {/* A field entered while it runs is the reader's: the thinning stops. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Sliders setup={setup} onChange={change} />
          </div>
          <SmellTiles setup={setup} shown={shown} />
          <p className="text-caption text-muted">{p("trained")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
