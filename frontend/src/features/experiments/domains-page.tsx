import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DomainsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/domains";
import { DomainsComputed, DomainsModel, DomainsTrick } from "./domains-sections";
import { JumpChart, LoopChart, MOST_FIELD, NailView } from "./domains-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  drive,
  FULL_T,
  heated,
  loop,
  magnetisation,
  ownFields,
  struck,
  type Jump,
  type Nail,
} from "./simulate/domains";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How firmly steel holds its domains; soft iron does not hold them at all. */
const STEEL_GRIP = 1.5;
/** The sliders' ends: how different the domains' surroundings are, and how hard neighbours press. */
const SPREAD = { lowest: 0.1, highest: 4 } as const;
const COUPLING = { lowest: 0, highest: 1.5 } as const;
/** How fast the field changes on the page and in the preview, a second, and how far it goes there. */
const RATE = 1.5;
const PREVIEW = { rate: 0.8, field: 3 } as const;
/** The longest way drawn into the loop, in points. */
const TRAIL = 3000;
/** The seed of the first cooling; every blow and every heating takes the next. */
const FIRST = 1;

type Say = (key: string, o?: Record<string, string>) => string;

/** A nail and all that has happened to it. */
interface Iron {
  nail: Nail;
  own: readonly number[];
  regions: readonly number[];
  field: number;
  /** The jumps since the field last turned round, and which way it went. */
  jumps: readonly Jump[];
  way: number;
  trail: readonly [number, number][];
  /** The seed of the last blow or heating. */
  seed: number;
  last: "new" | "ride" | "blow" | "heat";
}

/** Where the field is on its way to, and whether it then turns round. */
interface Goal {
  to: number;
  cycle: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A nail just cooled, in no field. */
function fresh(nail: Nail): Iron {
  const own = ownFields(nail);
  const regions = heated(nail, own, 0, FIRST);
  const trail: [number, number][] = [[0, magnetisation(regions)]];
  return { nail, own, regions, field: 0, jumps: [], way: 0, trail, seed: FIRST, last: "new" };
}

/** The way drawn into the loop, a few points longer. */
const longer = (iron: Iron, points: [number, number][]): readonly [number, number][] =>
  [...iron.trail, ...points].slice(-TRAIL);

/** The field brought slowly to `field`; the way drawn goes through every jump. */
function moved(iron: Iron, field: number): Iron {
  if (field === iron.field) return iron;
  const way = Math.sign(field - iron.field);
  const { regions, jumps } = drive(iron.nail, iron.own, iron.regions, iron.field, field);
  const before = way === iron.way ? iron.jumps : [];
  let m = magnetisation(iron.regions);
  const points = jumps.map((jump): [number, number] => {
    m += (2 * way * jump.size) / regions.length;
    return [jump.field, m];
  });
  const trail = longer(iron, [...points, [field, magnetisation(regions)]]);
  return { ...iron, regions, field, way, jumps: [...before, ...jumps], trail, last: "ride" };
}

/** The nail after a blow or a heating in the field there is. */
function shaken(iron: Iron, last: "blow" | "heat"): Iron {
  const { nail, own, field } = iron;
  const seed = iron.seed + 1;
  const regions = last === "blow" ? struck(nail, own, iron.regions, field, seed) : heated(nail, own, field, seed);
  return { ...iron, regions, jumps: [], way: 0, trail: longer(iron, [[field, magnetisation(regions)]]), seed, last };
}

/** The nail a check case asks for, over the reader's; a field of the case's is reached from far on the other side. */
function ironFrom(nail: Nail, setting: CheckSetting): Iron {
  const n = (key: keyof Nail) => settingNumber(setting, key, nail[key]);
  const next = {
    rows: n("rows"),
    cols: n("cols"),
    spread: n("spread"),
    coupling: n("coupling"),
    grip: n("grip"),
    seed: n("seed"),
  };
  const field = settingNumber(setting, "field", 0);
  return field === 0 ? fresh(next) : moved(moved(fresh(next), -MOST_FIELD), field);
}

/** One frame towards the goal: the field a little further, and the goal behind it if the field has arrived. */
function step(iron: Iron, goal: Goal, by: number): { iron: Iron; goal: Goal | null } {
  const next = goal.to > iron.field ? Math.min(goal.to, iron.field + by) : Math.max(goal.to, iron.field - by);
  const arrived = next === goal.to;
  return { iron: moved(iron, next), goal: !arrived ? goal : goal.cycle ? { ...goal, to: -goal.to } : null };
}

/**
 * Iron's hidden magnets (`experiments.domains`): a nail of small regions in a coil, each fully magnetic one way or the
 * other, turned over in jumps, from the browser port (`simulate/domains.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function DomainsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.domains as DomainsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="domains"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.domains.at.nail")}</p>
          <p>{t("experiments.domains.at.play")}</p>
        </>
      }
      whatHappens={<DomainsModel />}
      computed={<DomainsComputed />}
      sweetSpot={<DomainsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DomainsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The nail turned over and back, again and again, for the overview. */
export function DomainsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.domains as DomainsRequest | undefined;
  return start ? <PreviewNail start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewNail({ start, paused }: { start: DomainsRequest } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [now, setNow] = useState<{ iron: Iron; goal: Goal | null }>(() => ({
    iron: fresh(start),
    goal: { to: PREVIEW.field, cycle: true },
  }));
  useFrameLoop(running, (dt) => setNow((was) => (was.goal ? step(was.iron, was.goal, PREVIEW.rate * dt) : was)));
  const { nail, regions, field } = now.iron;
  return <NailView rows={nail.rows} cols={nail.cols} regions={regions} field={field} />;
}

/** The magnetisation in whole per cent, never "−0". */
const percentOf = (m: number) => Math.round(100 * m) || 0;

/** What the reader is told: how the nail came to where it is, and how magnetic it is. */
function statusOf(p: Say, iron: Iron, locale: string): string {
  const whole = (value: number) => formatNumber(value, 0, locale);
  const m = whole(percentOf(magnetisation(iron.regions)));
  if (iron.last === "new") {
    const right = iron.regions.filter((s) => s > 0).length;
    return p("status.new", { right: whole(right), all: whole(iron.regions.length), m });
  }
  if (iron.last !== "ride") return p(`status.${iron.last}`, { m });
  if (iron.field === 0) return p("status.off", { m });
  if (iron.jumps.length === 0) return p("status.quiet", { m });
  const largest = iron.jumps.reduce((most, jump) => Math.max(most, jump.size), 0);
  return p("status.field", { m, jumps: whole(iron.jumps.length), largest: whole(largest) });
}

/** What the nail is made of, and the coil switched on and off. */
function DomainsChoices({
  nail,
  onNail,
  onGoal,
}: {
  nail: Nail;
  onNail: (next: Nail) => void;
  onGoal: (field: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.domains.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("material")}
        labelPlacement="above"
        size="sm"
        value={nail.grip > 0 ? "steel" : "soft"}
        onChange={(v: string) => onNail({ ...nail, grip: v === "steel" ? STEEL_GRIP : 0 })}
        options={[
          { value: "soft", label: p("soft") },
          { value: "steel", label: p("steel") },
        ]}
      />
      <Button size="sm" onClick={() => onGoal(MOST_FIELD)}>
        {p("on")}
      </Button>
      <Button size="sm" onClick={() => onGoal(0)}>
        {p("off")}
      </Button>
    </div>
  );
}

/** The field by hand, and what the iron is like inside. */
function DomainsControls({
  iron,
  onField,
  onNail,
}: {
  iron: Iron;
  onField: (field: number) => void;
  onNail: (next: Nail) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.domains.play.${key}`);
  const { nail } = iron;
  return (
    <>
      <SliderField
        label={p("field")}
        unit=""
        value={iron.field}
        min={-MOST_FIELD}
        max={MOST_FIELD}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p("field_hint")}
        onChange={(v) => onField(clamp(v, -MOST_FIELD, MOST_FIELD))}
      />
      <SliderField
        label={p("spread")}
        unit=""
        value={nail.spread}
        min={SPREAD.lowest}
        max={SPREAD.highest}
        step={0.1}
        digits={1}
        marks={[0.3, 2]}
        hint={p("spread_hint")}
        onChange={(v) => onNail({ ...nail, spread: clamp(v, SPREAD.lowest, SPREAD.highest) })}
      />
      <SliderField
        label={p("coupling")}
        unit=""
        value={nail.coupling}
        min={COUPLING.lowest}
        max={COUPLING.highest}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("coupling_hint")}
        onChange={(v) => onNail({ ...nail, coupling: clamp(v, COUPLING.lowest, COUPLING.highest) })}
      />
    </>
  );
}

function DomainsPlay({ start }: { start: DomainsRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [iron, setIron] = useState<Iron>(() => fresh(start));
  const [goal, setGoal] = useState<Goal | null>(null);
  const { nail, regions, field, jumps, trail } = iron;
  const lap = useMemo(() => loop(nail), [nail]);
  const m = magnetisation(regions);

  useFrameLoop(goal !== null, (dt) => {
    if (!goal) return;
    const next = step(iron, goal, RATE * dt);
    setIron(next.iron);
    setGoal(next.goal);
  });

  /** Any change by hand: the field stops where it is. */
  const change = (next: Iron) => {
    setGoal(null);
    setIron(next);
  };
  /** The coil switched on or off: slowly, or at once for a reader who asked for reduced motion. */
  const switchTo = (to: number) => {
    if (startsRunning() && to !== field) setGoal({ to, cycle: false });
    else change(moved(iron, to));
  };

  // A check case's "Set it up": its nail, and the field it is looked at in.
  useCheckSetting("domains", (setting) => {
    change(ironFrom(nail, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.domains.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={goal !== null}
            started={iron.last !== "new"}
            onRunningChange={(on) =>
              setGoal(on ? { to: iron.way < 0 && field > -MOST_FIELD ? -MOST_FIELD : MOST_FIELD, cycle: true } : null)
            }
          />
          <RestartButton onClick={() => change(fresh(nail))} />
          <Button variant="secondary" size="sm" onClick={() => change(shaken(iron, "blow"))}>
            {p("blow")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change(shaken(iron, "heat"))}>
            {p("heat")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <DomainsChoices nail={nail} onNail={(next) => change(fresh(next))} onGoal={switchTo} />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {goal ? p("status.moving") : statusOf(p, iron, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <NailView rows={nail.rows} cols={nail.cols} regions={regions} field={field} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LoopChart loop={lap} trail={trail} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.domains.chart.loop_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <JumpChart jumps={jumps} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.domains.chart.jumps_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DomainsControls
            iron={iron}
            onField={(to) => change(moved(iron, to))}
            onNail={(next) => change(fresh(next))}
          />
          <Figures
            tiles={[
              { key: "each", label: p("each_tile"), value: FULL_T, digits: 2, unit: "T" },
              { key: "mean", label: p("mean_tile"), value: percentOf(m) === 0 ? 0 : m * FULL_T, digits: 2, unit: "T" },
              { key: "stays", label: p("stays_tile"), value: percentOf(lap.remanence), digits: 0, unit: "%" },
              { key: "against", label: p("against_tile"), value: Math.max(0, lap.coercivity), digits: 2 },
              { key: "jumps", label: p("jumps_tile"), value: lap.jumps, digits: 0 },
              { key: "largest", label: p("largest_tile"), value: lap.largest, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
