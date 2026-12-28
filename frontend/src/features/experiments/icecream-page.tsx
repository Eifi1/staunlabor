import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IcecreamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/icecream";
import { ExhibitFrame } from "./exhibit-frame";
import { IcecreamComputed, IcecreamModel, IcecreamTrick } from "./icecream-sections";
import { GrowthChart, IceCreamView } from "./icecream-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  FELT_UM,
  figures,
  OVERRUN,
  START_UM,
  SUGAR,
  WARM_C,
  type IceCreamFigures,
  type Setup,
} from "./simulate/icecream";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many days pass in a second: the four weeks in forty. */
const DAYS_A_SECOND = 0.7;
/** The preview's days: from many small crystals to a few large ones, and again. */
const PREVIEW_TO = 14;
/** The widest numbers of the sentences that run with the clock. */
const WIDEST = { days: "00.0", count: "000.0", size: "000.0" };
const ROOM: Room = { at: "experiments.icecream.play.status", widest: { fine: WIDEST, coarse: WIDEST } };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    sugar: n("sugar"),
    overrun: n("overrun"),
    start_um: n("start_um"),
    warm_c: n("warm_c"),
    days: n("days"),
  };
}

/**
 * Why ice cream is creamy (`experiments.icecream`): a litre of it in its parts, and its ice crystals over four weeks, at rest or with warm hours
 * every day, from the browser port (`simulate/icecream.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function IcecreamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.icecream as IcecreamRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="icecream"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.icecream.at.tub")}</p>
          <p>{t("experiments.icecream.at.page")}</p>
        </>
      }
      whatHappens={<IcecreamModel />}
      computed={<IcecreamComputed />}
      sweetSpot={<IcecreamTrick page={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IcecreamPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The crystals grow fewer and larger, again and again, for the overview. */
export function IcecreamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.icecream as IcecreamRequest | undefined;
  return start ? <IcecreamPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The crystals' number and size, and whether that is still fine. */
function useStatus(setup: Setup, shown: IceCreamFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  // As rounded for the reader, or the sentence would call 50.0 µm less than 50.
  const fine = Number(shown.cold_um.toFixed(1)) < FELT_UM;
  const phase = `${setup.days === 0 ? "fresh_" : ""}${fine ? "fine" : "coarse"}`;
  return t(`experiments.icecream.play.status.${phase}`, {
    days: n(setup.days, 1),
    count: n(shown.millions, shown.millions < 1 ? 2 : 1),
    size: n(shown.cold_um, 1),
  });
}

type Edit = (next: Partial<Setup>) => void;

/** The days, the warm hours, the crystals at the start, the air and the sugar. */
function Controls({
  setup,
  onDays,
  onDaysFocus,
  onEdit,
}: {
  setup: Setup;
  onDays: (days: number) => void;
  /** The reader is in the days' field: a running clock would type over him. */
  onDaysFocus: () => void;
  onEdit: Edit;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.icecream.play.${key}`);
  return (
    <>
      <div onFocusCapture={onDaysFocus}>
        <SliderField
          label={p("days")}
          unit="d"
          value={setup.days}
          min={DAYS[0]}
          max={DAYS[1]}
          step={0.1}
          digits={1}
          marks={[7, 14, 21]}
          onChange={(v) => onDays(clamp(v, DAYS))}
        />
      </div>
      <SliderField
        label={p("warm")}
        unit="°C"
        value={setup.warm_c}
        min={WARM_C[0]}
        max={WARM_C[1]}
        step={0.5}
        digits={1}
        hint={p("warm_hint")}
        onChange={(v) => onEdit({ warm_c: clamp(v, WARM_C) })}
      />
      <SliderField
        label={p("start")}
        unit="µm"
        value={setup.start_um}
        min={START_UM[0]}
        max={START_UM[1]}
        step={1}
        digits={0}
        marks={[45, 50]}
        hint={p("start_hint")}
        onChange={(v) => onEdit({ start_um: clamp(v, START_UM) })}
      />
      <SliderField
        label={p("overrun")}
        unit="%"
        value={setup.overrun}
        min={OVERRUN[0]}
        max={OVERRUN[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("overrun_hint")}
        onChange={(v) => onEdit({ overrun: clamp(v, OVERRUN) })}
      />
      <SliderField
        label={p("sugar")}
        unit="g/100 g"
        value={setup.sugar}
        min={SUGAR[0]}
        max={SUGAR[1]}
        step={1}
        digits={0}
        marks={[12]}
        hint={p("sugar_hint")}
        onChange={(v) => onEdit({ sugar: clamp(v, SUGAR) })}
      />
    </>
  );
}

/** The ice cream in figures: its ice, its crystals, its weight, and what an hour of its warm time counts for. */
function IceCreamTiles({ shown }: { shown: IceCreamFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.icecream.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "frozen", label: w("tiles.frozen"), value: 100 * shown.frozen, digits: 0, unit: "%" },
        { key: "millions", label: w("tiles.millions"), value: shown.millions, digits: 2, unit: "10⁶/g" },
        { key: "now", label: w("tiles.now"), value: shown.size_um, digits: 1, unit: "µm" },
        {
          key: "felt",
          label: w("tiles.felt"),
          value: shown.felt_days,
          digits: 1,
          unit: "d",
          note: shown.felt_days === null ? w("already") : undefined,
        },
        { key: "hour", label: w("tiles.hour"), value: shown.warm_hour, digits: 1, unit: "h" },
        { key: "litre", label: w("tiles.litre"), value: shown.litre_g, digits: 0, unit: "g" },
        { key: "freezing", label: w("tiles.freezing"), value: shown.freezing_c, digits: 1, unit: "°C" },
      ]}
    />
  );
}

function IcecreamPlay({ start, preview = false, paused = false }: { start: IcecreamRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The ice cream waits until the reader starts it: what becomes of its crystals is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = setup.days + dt * DAYS_A_SECOND;
    if (preview) {
      setSetup({ ...setup, days: next > PREVIEW_TO ? 0 : next });
      return;
    }
    // A hair short of the end is the end.
    const over = next > DAYS[1] - 1e-6;
    setSetup({ ...setup, days: over ? DAYS[1] : next });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && setup.days >= DAYS[1]) setSetup({ ...setup, days: 0 });
    setRunning(on);
  };
  /** Days set by hand stop the clock, or the next frame would overwrite them. */
  const setDays = (days: number) => {
    setRunning(false);
    setSetup({ ...setup, days });
  };

  // A check case's "Set it up": its ice cream, at rest.
  useCheckSetting("icecream", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <IceCreamView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.icecream.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.days > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, days: 0 })} onRunningChange={setRunning} />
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
            <GrowthChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onDays={setDays}
            onDaysFocus={() => setRunning(false)}
            onEdit={(next) => setSetup({ ...setup, ...next })}
          />
          <IceCreamTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
