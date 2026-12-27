import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GaslimitsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gaslimits";
import { ExhibitFrame } from "./exhibit-frame";
import { GaslimitsComputed, GaslimitsModel, GaslimitsTrick } from "./gaslimits-sections";
import { LimitsView, RoomView } from "./gaslimits-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  airedPct,
  figures,
  NAMES,
  ROOM_M3,
  SHARE_PCT,
  type GasName,
  type LimitFigures,
  type Setup,
} from "./simulate/gaslimits";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** While the room is aired, this many rooms full of fresh air a second. */
const PACE = 0.4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The room a moment later, aired down to where the gas is just to be smelled and no further. */
function aired(setup: Setup, dt: number): Setup {
  const end = Math.min(setup.share_pct, figures(setup).smell_pct);
  return { ...setup, share_pct: Math.max(end, airedPct(setup.share_pct, dt * PACE)) };
}
const isAired = (setup: Setup) => setup.share_pct <= figures(setup).smell_pct;

/** The gas, its share and the room a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    gas: NAMES.find((name) => name === setting.gas) ?? now.gas,
    share_pct: settingNumber(setting, "share_pct", now.share_pct),
    room_m3: settingNumber(setting, "room_m3", now.room_m3),
  };
}

/**
 * When a gas will light (`experiments.gaslimits`): four gases mixed into the air of a room, the band in which a flame runs
 * through them, and fresh air that thins them out, from the browser port (`simulate/gaslimits.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GaslimitsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gaslimits as GaslimitsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gaslimits"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gaslimits.at.known")}</p>
          <p>{t("experiments.gaslimits.at.here")}</p>
        </>
      }
      whatHappens={<GaslimitsModel />}
      computed={<GaslimitsComputed />}
      sweetSpot={<GaslimitsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GaslimitsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The room aired from too much gas through the band in which it burns, over and over, for the overview. */
export function GaslimitsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gaslimits as GaslimitsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState(start);
  useFrameLoop(running, (dt) => {
    setSetup((was) => (isAired(was) ? start : aired(was, dt)));
  });
  const shown = useMemo(() => figures(setup), [setup]);
  return <RoomView setup={setup} shown={shown} airing />;
}

function Status({ setup, shown }: { setup: Setup; shown: LimitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.gaslimits.play.${key}`, values);
  const state = shown.verdict === "lean" && setup.share_pct < shown.smell_pct ? "faint" : shown.verdict;
  const share = (pct: number) => formatNumber(pct, pct < 1 ? 2 : 1, locale);
  return (
    <StatusLine>
      {p(`status.${state}`)}{" "}
      {p("parts", {
        gas: share(setup.share_pct),
        oxygen: share(shown.oxygen_pct),
        burnable: share(shown.burnable_pct),
      })}
    </StatusLine>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gaslimits.play.${key}`);
  return (
    <>
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share_pct}
        min={SHARE_PCT[0]}
        max={SHARE_PCT[1]}
        step={0.1}
        digits={1}
        log
        marks={[1, 10]}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share_pct: clamp(v, SHARE_PCT[0], SHARE_PCT[1]) })}
      />
      <SliderField
        label={p("room")}
        unit="m³"
        value={setup.room_m3}
        min={ROOM_M3[0]}
        max={ROOM_M3[1]}
        step={1}
        digits={0}
        marks={[40, 100]}
        hint={p("room_hint")}
        onChange={(v) => onChange({ room_m3: clamp(v, ROOM_M3[0], ROOM_M3[1]) })}
      />
    </>
  );
}

function RoomTiles({ shown }: { shown: LimitFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gaslimits.play.${key}`);
  const litres = (value: number) => ({ value, digits: 0, unit: "L" });
  return (
    <Figures
      tiles={[
        { key: "smell", label: p("smell"), ...litres(shown.smell_l) },
        { key: "lower", label: p("lower"), ...litres(shown.lower_l) },
        { key: "upper", label: p("upper"), ...litres(shown.upper_l) },
        { key: "airing", label: p("airing"), value: shown.airing, digits: 1 },
      ]}
    />
  );
}

function GaslimitsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.gaslimits.play.${key}`, values);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The share the airing began at: what Restart brings back. */
  const [from, setFrom] = useState(start.share_pct);
  const shown = useMemo(() => figures(setup), [setup]);
  const done = isAired(setup);

  /** The reader's hand on a control stops the airing, so that no frame writes over it. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
    setFrom(next.share_pct);
  };
  useFrameLoop(running, (dt) => {
    const next = aired(setup, dt);
    setSetup(next);
    if (isAired(next)) setRunning(false);
  });

  // A check case's "Set it up": its gas, share and room.
  useCheckSetting("gaslimits", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={setup.share_pct < from}
            disabled={done}
          />
          <RestartButton
            onClick={() => setSetup({ ...setup, share_pct: from })}
            onRunningChange={setRunning}
            disabled={setup.share_pct === from}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("gas")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.gas}
            onChange={(name: string) => change({ ...setup, gas: name as GasName })}
            options={NAMES.map((name) => ({ value: name, label: t(`experiments.gaslimits.gases.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RoomView setup={setup} shown={shown} airing={running} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LimitsView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gaslimits.limits.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          {/* A field entered while it runs is the reader's: the airing stops. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Sliders setup={setup} onChange={(some) => change({ ...setup, ...some })} />
          </div>
          <RoomTiles shown={shown} />
          <p className="text-caption text-muted">{p("spot", { spot: formatNumber(shown.spot_l, 0, locale) })}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
