import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FirewalkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/firewalk";
import { ExhibitFrame } from "./exhibit-frame";
import { FirewalkComputed, FirewalkModel, FirewalkTrick } from "./firewalk-sections";
import { BedsView, ProfileChart } from "./firewalk-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BED_C, figures, STEP_S, WOOD_KG_M3, type Block, type FirewalkFigures, type Setup } from "./simulate/firewalk";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One step, however long, is drawn out to so many seconds; the preview then rests on its end. */
const RUN_S = 5;
const ROUND_S = 7;
/** The widest numbers of the sentence that runs with the clock. */
const ROOM: Room = {
  at: "experiments.firewalk.play.status",
  widest: { now: { ms: "0000", ember: "00.00", other: "00.00" } },
};
const BLOCKS: readonly Block[] = ["steel", "granite", "aluminium"];

/** Everything the reader sets, and the time since the foot came down, s. */
interface Moment {
  setup: Setup;
  now_s: number;
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    block: BLOCKS.find((name) => name === setting.block) ?? current.block,
    bed_c: settingNumber(setting, "bed_c", current.bed_c),
    step_s: settingNumber(setting, "step_s", current.step_s),
    wood_kg_m3: settingNumber(setting, "wood_kg_m3", current.wood_kg_m3),
  };
}

/**
 * Embers underfoot (`experiments.firewalk`): a bare sole on glowing embers and on a block as hot, for one step in slow motion, from the
 * browser port (`simulate/firewalk.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FirewalkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firewalk as FirewalkRequest | undefined;
  const [chosen, setChosen] = useState<Moment | null>(null);
  const moment = chosen ?? (start ? { setup: start, now_s: 0 } : null);
  return (
    <ExhibitFrame
      exhibit="firewalk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.firewalk.at.beds")}</p>
          <p>{t("experiments.firewalk.at.page")}</p>
          <p>{t("experiments.firewalk.at.burns")}</p>
        </>
      }
      whatHappens={<FirewalkModel />}
      computed={<FirewalkComputed />}
      sweetSpot={<FirewalkTrick setup={moment?.setup ?? null} />}
    >
      {defaults.isPending || !moment ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FirewalkPlay moment={moment} onMoment={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The step in slow motion, again and again, for the overview; held still, at its end. */
export function FirewalkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firewalk as FirewalkRequest | undefined;
  return start ? <FirewalkLoop setup={start} paused={paused} /> : <PreviewPending />;
}

function FirewalkLoop({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(RUN_S);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % ROUND_S));
  const now_s = setup.step_s * Math.min(1, clock / RUN_S);
  return <BedsView setup={setup} now_s={now_s} shown={figures(setup, now_s)} />;
}

function useStatus({ setup, now_s }: Moment, shown: FirewalkFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.firewalk.play.status.${key}`, values);
  if (now_s === 0) return s("start", { bed: n(setup.bed_c) });
  return s("now", {
    ms: n(Math.max(1, 1000 * now_s)),
    ember: n(shown.ember.heat_j_m2 / 1e4, 2),
    block: t(`experiments.firewalk.play.blocks.${setup.block}`),
    other: n(shown.block.heat_j_m2 / 1e4, 2),
    times: n(shown.times, 1),
  });
}

/** The sliders after the clock's: each one's bounds are the engine's. */
const SLIDERS = [
  { key: "step_s", unit: "s", ends: STEP_S, step: 0.1, digits: 1 },
  { key: "bed_c", unit: "°C", ends: BED_C, step: 10, digits: 0 },
  { key: "wood_kg_m3", unit: "kg/m³", ends: WOOD_KG_M3, step: 10, digits: 0 },
] as const;

function Controls({
  moment: { setup, now_s },
  onTime,
  onChange,
}: {
  moment: Moment;
  onTime: (now_s: number) => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.firewalk.play.${key}`);
  return (
    <>
      {/* A number typed while the clock runs would be overwritten by the next frame: the clock stops. */}
      <div onFocusCapture={() => onTime(now_s)}>
        <SliderField
          label={p("time")}
          unit="ms"
          value={1000 * now_s}
          min={0}
          max={1000 * setup.step_s}
          step={1}
          digits={0}
          onChange={(v) => onTime(clamp(v / 1000, [0, setup.step_s]))}
        />
      </div>
      {SLIDERS.map(({ key, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

/** What the skin has come to by now on either bed, how deep the heat was drawn from, and what the block would have to be to do as the embers do. */
function FirewalkTiles({ moment: { setup, now_s }, shown }: { moment: Moment; shown: FirewalkFigures }) {
  const { t } = useTranslation();
  const block = t(`experiments.firewalk.play.blocks.${setup.block}`);
  const embers = t("experiments.firewalk.play.embers");
  // Before the foot is down there is nothing to say, and the page's question is still open.
  const tile = (key: string, name: string, value: number, digits: number, unit: string): Tile => ({
    key: `${key}_${name === embers ? "ember" : "block"}`,
    label: t(`experiments.firewalk.play.tiles.${key}`, { name }),
    value: now_s > 0 ? value : null,
    digits,
    unit: now_s > 0 ? unit : undefined,
  });
  return (
    <Figures
      tiles={[
        tile("below", embers, shown.ember.below_c, 0, "°C"),
        tile("below", block, shown.block.below_c, 0, "°C"),
        tile("drawn", embers, 1000 * shown.ember.drawn_m, 1, "mm"),
        tile("drawn", block, 1000 * shown.block.drawn_m, 1, "mm"),
        tile("same_s", block, 1000 * shown.same_s, 0, "ms"),
        tile("same_c", block, shown.same_c, 0, "°C"),
      ]}
    />
  );
}

function FirewalkPlay({ moment, onMoment }: { moment: Moment; onMoment: (next: Moment) => void }) {
  const { t } = useTranslation();
  // The feet hang over the beds until the reader starts the clock: what each bed gives is the question.
  const { running, setRunning } = useRunning({ preview: false, paused: false, initially: false });
  const { setup, now_s } = moment;
  const shown = figures(setup, now_s);
  const status = useStatus(moment, shown);
  const setNow = (next: number) => onMoment({ setup, now_s: next });

  useFrameLoop(running, (dt) => {
    const next = now_s + (dt * setup.step_s) / RUN_S;
    // A hair short of the end is the end.
    const over = next > setup.step_s * (1 - 1e-9);
    setNow(over ? setup.step_s : next);
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const go = (on: boolean) => {
    if (on && now_s >= setup.step_s) setNow(0);
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setTime = (next: number) => {
    setRunning(false);
    setNow(next);
  };
  /** A finished step stays finished when its length changes; a running one is at most as long as the new. */
  const change = (next: Partial<Setup>) => {
    const changed = { ...setup, ...next };
    const done = now_s >= setup.step_s;
    onMoment({ setup: changed, now_s: done ? changed.step_s : Math.min(now_s, changed.step_s) });
  };

  // A check case's "Set it up": its beds, and the step at its end.
  useCheckSetting("firewalk", (setting) => {
    setRunning(false);
    const asked = setupFrom(setup, setting);
    onMoment({ setup: asked, now_s: asked.step_s });
    return true;
  });

  const p = (key: string) => t(`experiments.firewalk.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={now_s > 0} onRunningChange={go} />
          <RestartButton onClick={() => setNow(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("block")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.block}
            onChange={(block: Block) => change({ block })}
            options={BLOCKS.map((name) => ({ value: name, label: p(`blocks.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <BedsView setup={setup} now_s={now_s} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ProfileChart setup={setup} now_s={now_s} />
            <figcaption className="text-center text-caption text-muted">{p("profile_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls moment={moment} onTime={setTime} onChange={change} />
          <FirewalkTiles moment={moment} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
