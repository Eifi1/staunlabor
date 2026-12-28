import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SeasaltRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seasalt";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SeasaltComputed, SeasaltModel, SeasaltTrick } from "./seasalt-sections";
import { SaltChart, SeaView } from "./seasalt-views";
import {
  AGE_MYR,
  figures,
  LOSSES,
  RIVERS,
  SOLUBLE_G_L,
  STARTS,
  type Loss,
  type SeaFigures,
  type Setup,
  type Start,
} from "./simulate/seasalt";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Millions of years a second: the five hundred pass in twenty-five. */
const MYR_PER_S = 20;
/** The preview's sea: from half salty to nearly as salty as it gets. */
const PREVIEW = { from: 60, to: 360 } as const;
/** The sea counts as settled within this share of the salt it comes to in the end. The year's gain and loss would not do: most of both is lime,
 * which is settled long before the slow table salt. */
const SETTLED = 0.01;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.seasalt.play.status",
  widest: {
    rises: { age: "000", salt: "00.0" },
    level: { age: "000", salt: "00.0" },
    falls: { age: "000", salt: "00.0" },
    kept: { age: "000", salt: "000.0" },
    brine: { age: "000", salt: "0,000" },
    clock: { clock: "000" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    start: STARTS.find((name) => name === setting.start) ?? current.start,
    loss: LOSSES.find((name) => name === setting.loss) ?? current.loss,
    age_myr: settingNumber(setting, "age_myr", current.age_myr),
    rivers: settingNumber(setting, "rivers", current.rivers),
  };
}

/**
 * Where the sea's salt comes from (`experiments.seasalt`): rivers bring salt into a sea for five hundred million years, and a share of it leaves
 * again or none does, from the browser port (`simulate/seasalt.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SeasaltPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seasalt as SeasaltRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="seasalt"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seasalt.at.sea")}</p>
          <p>{t("experiments.seasalt.at.page")}</p>
        </>
      }
      whatHappens={<SeasaltModel />}
      computed={<SeasaltComputed />}
      sweetSpot={<SeasaltTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeasaltPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The sea turns salty, again and again, for the overview. */
export function SeasaltPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seasalt as SeasaltRequest | undefined;
  return start ? (
    <SeasaltPlay start={{ ...start, age_myr: PREVIEW.from }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** Which of the page's sentences fits the sea just now. */
function phaseOf(setup: Setup, shown: SeaFigures): string {
  if (setup.start === "fresh" && setup.rivers === 0) return "dry";
  if (setup.age_myr === 0) return setup.start;
  if (setup.loss === "none") {
    if (setup.rivers === 0) return "still";
    return shown.salt_g_l > SOLUBLE_G_L ? "brine" : "kept";
  }
  const end = setup.rivers * figures({ ...setup, start: "today", age_myr: 0 }).salt_g_l;
  if (Math.abs(end - shown.salt_g_l) <= SETTLED * end) return "level";
  return shown.salt_g_l < end ? "rises" : "falls";
}

/** How salty the sea is and what comes next; for a sea that began fresh also the age Joly's rule would give it. */
function useStatus(setup: Setup, shown: SeaFigures): readonly (string | false)[] {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  // Whole millions that have passed, tenths of the first ten; a hair, so that 72 worked out as 71.999… stays 72.
  const millions = (value: number) =>
    value < 10 ? n(Math.floor(10 * value + 1e-6) / 10, 1) : n(Math.floor(value + 1e-6), 0);
  const phase = phaseOf(setup, shown);
  const clock = setup.start === "fresh" && setup.age_myr > 0 ? shown.clock_years : null;
  const words: Record<string, string> = {
    age: millions(setup.age_myr),
    salt: n(shown.salt_g_l, phase === "brine" ? 0 : 1),
    most: n(SOLUBLE_G_L, 0),
  };
  const w = (key: string, values: Record<string, string>) => t(`experiments.seasalt.play.status.${key}`, values);
  return [w(phase, words), clock !== null && ` ${w("clock", { clock: millions(clock / 1e6) })}`];
}

type Change = (next: Partial<Setup>) => void;

/** What the sea begins with, and whether its salt leaves again. */
function Choices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.seasalt.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("loss")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.loss}
        onChange={(loss: Loss) => onChange({ loss })}
        options={LOSSES.map((name) => ({ value: name, label: p(`losses.${name}`) }))}
      />
      <ToggleGroup
        label={p("start")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.start}
        onChange={(start: Start) => onChange({ start })}
        options={STARTS.map((name) => ({ value: name, label: p(`starts.${name}`) }))}
      />
    </div>
  );
}

/** The time that has passed and the salt in the rivers. */
function Controls({
  setup,
  onHold,
  onAge,
  onChange,
}: {
  setup: Setup;
  onHold: () => void;
  onAge: (ageMyr: number) => void;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.seasalt.play.${key}`);
  return (
    <>
      {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("age")}
          unit={p("age_unit")}
          value={setup.age_myr}
          min={AGE_MYR[0]}
          max={AGE_MYR[1]}
          step={1}
          digits={0}
          readoutClassName="w-52"
          onChange={(v) => onAge(clamp(v, AGE_MYR))}
        />
      </div>
      <SliderField
        label={p("rivers")}
        unit={p("rivers_unit")}
        value={setup.rivers}
        min={RIVERS[0]}
        max={RIVERS[1]}
        step={0.1}
        digits={1}
        readoutClassName="w-44"
        marks={[1]}
        hint={p("rivers_hint")}
        onChange={(v) => onChange({ rivers: clamp(v, RIVERS) })}
      />
    </>
  );
}

/** The salt of the sea and of the rivers, the yearly gain and loss, and Joly's age. */
function SeasaltTiles({ shown }: { shown: SeaFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.seasalt.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: w(`tiles.${key}`),
    value,
    digits,
    unit,
  });
  const { clock_years } = shown;
  return (
    <Figures
      tiles={[
        tile("salt", shown.salt_g_l, 1, "g/L"),
        tile("river", shown.river_g_l, 2, "g/L"),
        tile("in", shown.in_gt, 2, w("gt_unit")),
        tile("out", shown.out_gt, 2, w("gt_unit")),
        tile("sodium", shown.sodium_g_l, 1, "g/L"),
        {
          key: "clock",
          label: w("tiles.clock"),
          value: clock_years === null ? null : clock_years / 1e6,
          digits: 1,
          unit: clock_years === null ? undefined : w("age_unit"),
          note: clock_years === null ? w("no_clock") : undefined,
        },
      ]}
    />
  );
}

function SeasaltPlay({ start, preview = false, paused = false }: { start: SeasaltRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The fresh sea waits until the reader starts it: what becomes of it is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = setup.age_myr + MYR_PER_S * dt;
    if (preview) {
      setSetup({ ...setup, age_myr: next > PREVIEW.to ? PREVIEW.from : next });
      return;
    }
    // A hair short of the end is the end.
    const over = next > AGE_MYR[1] - 1e-6;
    setSetup({ ...setup, age_myr: over ? AGE_MYR[1] : next });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && setup.age_myr >= AGE_MYR[1]) setSetup({ ...setup, age_myr: 0 });
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setAge = (age_myr: number) => {
    setRunning(false);
    setSetup({ ...setup, age_myr });
  };

  // A check case's "Set it up": its sea, at rest.
  useCheckSetting("seasalt", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SeaView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.seasalt.play.${key}`);
  const change: Change = (next) => setSetup({ ...setup, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.age_myr > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, age_myr: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SaltChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} onHold={() => setRunning(false)} onAge={setAge} onChange={change} />
          <SeasaltTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
