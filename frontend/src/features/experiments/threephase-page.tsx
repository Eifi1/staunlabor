import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThreephaseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/threephase";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, MOST_KW, WIRES, type Setup, type ThreephaseFigures, type Wires } from "./simulate/threephase";
import { SIDE } from "./stage";
import { ThreephaseComputed, ThreephaseModel, ThreephaseTrick } from "./threephase-sections";
import { ChainView, CurvesView, WiresView } from "./threephase-views";
import { useExperimentsDefaults } from "./use-experiments";

/** One cycle of 20 ms is shown in so many seconds: 250 times slower. */
const CYCLE_S = 5;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** Where in the cycle the page opens: every wire carries something. */
const START_CYCLES = 0.05;
const HOUSES = ["a_kw", "b_kw", "c_kw"] as const;

const wiresOf = (value: unknown, otherwise: Wires): Wires => WIRES.find((w) => w === value) ?? otherwise;

/** The wires and houses a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    wires: wiresOf(setting.wires, current.wires),
    a_kw: settingNumber(setting, "a_kw", current.a_kw),
    b_kw: settingNumber(setting, "b_kw", current.b_kw),
    c_kw: settingNumber(setting, "c_kw", current.c_kw),
  };
}

/** The cycles gone by, 250 times slower than in the socket. */
function useCycles(running: boolean): [number, (next: number) => void] {
  const [cycles, setCycles] = useState(START_CYCLES);
  useFrameLoop(running, (dt) => setCycles((was) => was + Math.min(dt, MOST_FRAME_S) / CYCLE_S));
  return [cycles, setCycles];
}

/**
 * Three wires instead of six (`experiments.threephase`): three houses on three windings, the ways back of their
 * currents, and what becomes of the voltage without one, from the browser port (`simulate/threephase.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ThreephasePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.threephase as ThreephaseRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="threephase"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.threephase.at.pylon")}</p>
          <p>{t("experiments.threephase.at.you")}</p>
        </>
      }
      whatHappens={<ThreephaseModel />}
      computed={<ThreephaseComputed />}
      sweetSpot={
        <ThreephaseTrick
          chain={
            setup && (
              <figure className="mx-auto w-full max-w-md space-y-1">
                <ChainView setup={setup} />
                <figcaption className="text-center text-caption text-muted">
                  {t("experiments.threephase.chart.chain_caption")}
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
        <ThreephasePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Six wires, four, three, a cycle each, for the overview: the houses are alike, and stay as bright. */
export function ThreephasePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.threephase as ThreephaseRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [cycles] = useCycles(running);
  if (!start) return <PreviewPending />;
  return <WiresView setup={{ ...start, wires: WIRES[Math.floor(cycles) % WIRES.length] }} cycles={cycles} />;
}

const alike = ({ a_kw, b_kw, c_kw }: Setup) => a_kw === b_kw && b_kw === c_kw;

/** The status line: what the way back carries, or what its lack does to the houses. */
function statusKey(setup: Setup): string {
  const { wires } = setup;
  const lit = HOUSES.filter((house) => setup[house] > 0).length;
  if (lit === 0) return "off";
  if (alike(setup)) return `${wires}_alike`;
  if (wires !== "three") return `${wires}_unlike`;
  return lit === 1 ? "three_one" : lit === 2 ? "three_two" : "three_unlike";
}

/** What the wires do now, in words, and the numbers. */
function ThreephaseReadout({ setup, shown }: { setup: Setup; shown: ThreephaseFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.threephase.play.${key}`, o);
  const number = (v: number, digits: number) => formatNumber(v, digits, locale);
  const back = { six: p("back_six"), four: p("back_four"), three: p("back_three") }[setup.wires];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(setup)}`, {
          amps: number(shown.sum_a, 1),
          low: number(shown.lowest_v ?? 0, 0),
          high: number(shown.highest_v ?? 0, 0),
        })}
      </p>
      <Figures
        tiles={[
          { key: "back", label: p("back"), value: shown.sum_a, digits: 1, unit: "A", note: back },
          { key: "power", label: p("power"), value: shown.mean_w / 1000, digits: 1, unit: "kW" },
          {
            key: "swing",
            label: p("swing"),
            value: shown.swing_w / 1000,
            digits: 1,
            unit: "kW",
            note: p("swing_note"),
          },
          {
            key: "heat",
            label: p("heat"),
            value: shown.heat_share === null ? null : 100 * shown.heat_share,
            digits: 0,
            unit: "%",
            note: p("heat_note"),
          },
          {
            key: "between",
            label: p("between"),
            value: shown.between_v,
            digits: 0,
            unit: "V",
            note: p("between_note"),
          },
        ]}
      />
    </>
  );
}

function ThreephasePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.threephase.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [cycles, setCycles] = useCycles(running);
  const shown = useMemo(() => figures(setup), [setup]);

  // A check case's "Set it up": its wires and its houses.
  useCheckSetting("threephase", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={alike(setup)}
            onClick={() => onSetup({ ...setup, b_kw: setup.a_kw, c_kw: setup.a_kw })}
          >
            {p("alike")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setCycles(START_CYCLES)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("wires")}
            labelPlacement="above"
            size="sm"
            value={setup.wires}
            onChange={(v: string) => onSetup({ ...setup, wires: wiresOf(v, setup.wires) })}
            options={WIRES.map((wires) => ({ value: wires, label: p(`wires_${wires}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WiresView setup={setup} cycles={cycles} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CurvesView setup={setup} cycles={cycles} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.threephase.chart.curves_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {HOUSES.map((house) => (
            <SliderField
              key={house}
              label={p(house)}
              unit="kW"
              value={setup[house]}
              min={0}
              max={MOST_KW}
              step={0.5}
              digits={1}
              onChange={(v) => onSetup({ ...setup, [house]: Math.min(MOST_KW, Math.max(0, v)) })}
            />
          ))}
          <ThreephaseReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
