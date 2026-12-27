import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EcgRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ecg";
import { EcgComputed, EcgModel, EcgTrick } from "./ecg-sections";
import { HeartView, LEAD_NAMES, LeadsView, ShadowsView } from "./ecg-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BEAT_MS, figures, type Cables, type EcgFigures, type Setup } from "./simulate/ecg";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The beat is shown so many times slower. */
const SLOWER = 8;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** Where in the beat the overview's card sets out: shortly before the spike. */
const PREVIEW_MS = 150;
/** As the toggle offers them. */
const CABLES: readonly Cables[] = ["right", "arms", "right_leg", "left_leg"];

const cablesOf = (value: unknown, otherwise: Cables): Cables => CABLES.find((c) => c === value) ?? otherwise;

/** The direction and the cables a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    axis_deg: settingNumber(setting, "axis_deg", current.axis_deg),
    cables: cablesOf(setting.cables, current.cables),
  };
}

/** The moment in the beat, which begins anew when it is over. */
function useBeat(running: boolean, start: number): [number, (next: number) => void] {
  const [ms, setMs] = useState(start);
  useFrameLoop(running, (dt) => setMs((was) => (was + (1000 * Math.min(dt, MOST_FRAME_S)) / SLOWER) % BEAT_MS));
  return [ms, setMs];
}

/**
 * One heart, three views (`experiments.ecg`): the heart's electric arrow and its shadows between two arms and a leg, from
 * the browser port (`simulate/ecg.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function EcgPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ecg as EcgRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ecg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ecg.at.heart")}</p>
          <p>{t("experiments.ecg.at.you")}</p>
          <p>{t("experiments.ecg.at.model")}</p>
        </>
      }
      whatHappens={<EcgModel />}
      computed={<EcgComputed />}
      sweetSpot={
        <EcgTrick
          chart={
            setup && (
              <figure className="mx-auto w-full max-w-xl space-y-1">
                <ShadowsView axis_deg={setup.axis_deg} />
                <figcaption className="text-center text-caption text-muted">
                  {t("experiments.ecg.chart.trick_caption")}
                </figcaption>
              </figure>
            )
          }
        />
      }
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EcgPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The arrow and its shadows, for the overview. */
export function EcgPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ecg as EcgRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [ms] = useBeat(running, PREVIEW_MS);
  return start ? <HeartView setup={start} ms={ms} /> : <PreviewPending />;
}

/** The status line: which lead lies nearest to the arrow, or what the swapped cables make of its direction. */
function useStatus(setup: Setup, shown: EcgFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const degrees = (v: number) => `${formatNumber(Math.round(v), 0, locale)}°`;
  const p = (key: string, o: Record<string, string>) => t(`experiments.ecg.play.status.${key}`, o);
  const axis = degrees(setup.axis_deg);
  if (setup.cables !== "right") {
    return shown.off_deg < 1e-6 ? p("same", { axis }) : p("wrong", { axis, read: degrees(shown.read_deg) });
  }
  const sizes = shown.shares.map(Math.abs);
  const flat = sizes.findIndex((size) => size < 1e-9);
  if (flat >= 0) return p("across", { axis, lead: LEAD_NAMES[flat] });
  const most = sizes.indexOf(Math.max(...sizes));
  return p(shown.shares[most] > 0 ? "up" : "down", { axis, lead: LEAD_NAMES[most] });
}

/** What the setting does, in words, and the numbers of the whole beat. */
function EcgReadout({ setup, shown }: { setup: Setup; shown: EcgFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.ecg.play.${key}`, o);
  const status = useStatus(setup, shown);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          ...LEAD_NAMES.map((lead, k) => ({
            key: lead,
            label: p("lead", { lead }),
            value: Math.round(100 * shown.shares[k]),
            digits: 0,
            unit: "%",
            note: p("share_note"),
          })),
          {
            key: "read",
            label: p("read"),
            value: Math.round(shown.read_deg),
            digits: 0,
            unit: "°",
            note: p("read_note"),
          },
        ]}
      />
    </>
  );
}

function EcgPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ecg.play.${key}`);
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setup), [setup]);
  // The page opens at the arrow's longest: there is something to see even where nothing moves.
  const [ms, setMs] = useBeat(running, shown.longest_ms);

  // A check case's "Set it up": its direction and its cables.
  useCheckSetting("ecg", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMs(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("cables")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.cables}
            onChange={(v: string) => onSetup({ ...setup, cables: cablesOf(v, setup.cables) })}
            options={CABLES.map((cables) => ({ value: cables, label: p(`cables_${cables}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HeartView setup={setup} ms={ms} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LeadsView setup={setup} ms={ms} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ecg.chart.leads_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("axis")}
            unit="°"
            value={setup.axis_deg}
            min={-180}
            max={180}
            step={1}
            digits={0}
            hint={p("axis_hint")}
            onChange={(v) => onSetup({ ...setup, axis_deg: Math.round(Math.min(180, Math.max(-180, v))) })}
          />
          <SliderField
            label={p("moment")}
            unit="ms"
            value={Math.round(ms)}
            min={0}
            max={BEAT_MS}
            step={1}
            digits={0}
            hint={p("moment_hint")}
            onChange={(v) => {
              setRunning(false);
              setMs(Math.round(Math.min(BEAT_MS, Math.max(0, v))));
            }}
          />
          <EcgReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
