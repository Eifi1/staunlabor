import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PlanetaryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/planetary";
import { ExhibitFrame } from "./exhibit-frame";
import { PlanetaryComputed, PlanetaryModel, PlanetaryTrick } from "./planetary-sections";
import { GearView, WaysChart } from "./planetary-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GEARS,
  mostPlanets,
  PARTS,
  PLANET_TEETH,
  SUN_TEETH,
  LEAST_PLANETS,
  type Gear,
  type Part,
  type PlanetaryFigures,
} from "./simulate/planetary";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The hub's three gears, as the buttons name them. */
const HUB = ["low", "middle", "high"] as const;
type HubGear = (typeof HUB)[number];

/** How fast the driver turns, turns a minute: the slider's ends, the page's start and the preview's. */
const RPM = { lowest: 2, highest: 12, start: 6, preview: 10 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

const third = (held: Part, driver: Part): Part => PARTS.find((p) => p !== held && p !== driver) ?? "carrier";

/** The part held, and the others' roles kept as far as they can be: straight through stays so. */
function withHeld(g: Gear, held: Part): Gear {
  const driver = g.driver === held ? g.held : g.driver;
  return { ...g, held, driver, output: g.output === g.driver ? driver : third(held, driver) };
}

function withDriver(g: Gear, driver: Part): Gear {
  return { ...g, driver, output: g.output === g.driver ? driver : third(g.held, driver) };
}

/** The teeth changed, and no more planets than find room. */
function withTeeth(g: Gear, change: Partial<Gear>): Gear {
  const next = { ...g, ...change };
  return { ...next, planets: clamp(next.planets, LEAST_PLANETS, mostPlanets(next.sun, next.planet)) };
}

const partOf = (value: unknown, fallback: Part): Part => PARTS.find((p) => p === value) ?? fallback;

/** The gear a check case asks for, over the reader's. */
function gearFrom(g: Gear, setting: CheckSetting): Gear {
  return {
    sun: settingNumber(setting, "sun", g.sun),
    planet: settingNumber(setting, "planet", g.planet),
    planets: settingNumber(setting, "planets", g.planets),
    held: partOf(setting.held, g.held),
    driver: partOf(setting.driver, g.driver),
    output: partOf(setting.output, g.output),
  };
}

const hubGearOf = (g: Gear): HubGear | undefined =>
  HUB.find((name) => GEARS[name].every((part, k) => part === [g.held, g.driver, g.output][k]));

/**
 * Three gears in one hub (`experiments.planetary`): a sun, planets on a carrier
 * and a ring, one held, one driven, one taken as the output, from the browser
 * port (`simulate/planetary.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function PlanetaryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.planetary as PlanetaryRequest | undefined) ?? null;
  const [chosen, setGear] = useState<Gear | null>(null);
  const gear = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="planetary"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.planetary.at.parts")}</p>
          <p>{t("experiments.planetary.at.play")}</p>
          <p>{t("experiments.planetary.at.real")}</p>
        </>
      }
      whatHappens={<PlanetaryModel />}
      computed={<PlanetaryComputed />}
      sweetSpot={<PlanetaryTrick gear={gear} />}
    >
      {defaults.isPending || !gear ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PlanetaryPlay gear={gear} onGear={setGear} />
      )}
    </ExhibitFrame>
  );
}

/** The hub's low gear turning, for the overview. */
export function PlanetaryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.planetary as PlanetaryRequest | undefined;
  return start ? <PlanetaryShow gear={start} paused={paused} /> : <PreviewPending />;
}

function PlanetaryShow({ gear, paused }: { gear: Gear } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [turns, setTurns] = useState(0);
  useFrameLoop(running, (dt) => setTurns((now) => now + (dt * RPM.preview) / 60));
  return <GearView gear={gear} shown={figures(gear)} turns={turns} />;
}

/** What the reader is told: who is held, who drives, who drives on, and how the output turns. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  gear: Gear,
  shown: PlanetaryFigures,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.planetary.play.status.${key}`, o);
  const name = (part: Part) => t(`experiments.planetary.parts.${part}`);
  const { ratio } = shown;
  const kind =
    gear.output === gear.driver ? "direct" : `${ratio < 0 ? "back" : "on"}_${Math.abs(ratio) < 1 ? "slow" : "fast"}`;
  const said = [
    s("roles", { held: name(gear.held), driver: name(gear.driver), output: name(gear.output) }),
    s(kind, {
      turns: formatNumber(Math.abs(ratio), 2, locale),
      torque: formatNumber(Math.abs(shown.torque), 2, locale),
    }),
  ];
  if (!shown.even) said.push(s("uneven", { n: String(gear.planets), places: String(gear.sun + shown.ring) }));
  return said.join(" ");
}

/** The bicycle's three gears, and who is held, who drives and who drives on. */
function PlanetaryRoles({ gear, onGear }: { gear: Gear; onGear: (next: Gear) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.planetary.play.${key}`);
  const option = (part: Part) => ({ value: part, label: t(`experiments.planetary.parts.${part}`) });
  const free = PARTS.filter((part) => part !== gear.held).map(option);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup<string>
        label={p("hub")}
        labelPlacement="above"
        size="sm"
        value={hubGearOf(gear) ?? ""}
        onChange={(name) => {
          const [held, driver, output] = GEARS[name as HubGear];
          onGear({ ...gear, held, driver, output });
        }}
        options={HUB.map((name) => ({ value: name, label: p(`gears.${name}`) }))}
      />
      <ToggleGroup<Part>
        label={p("held")}
        labelPlacement="above"
        size="sm"
        value={gear.held}
        onChange={(held) => onGear(withHeld(gear, held))}
        options={PARTS.map(option)}
      />
      <ToggleGroup<Part>
        label={p("driver")}
        labelPlacement="above"
        size="sm"
        value={gear.driver}
        onChange={(driver) => onGear(withDriver(gear, driver))}
        options={free}
      />
      <ToggleGroup<Part>
        label={p("output")}
        labelPlacement="above"
        size="sm"
        value={gear.output}
        onChange={(output) => onGear({ ...gear, output })}
        options={free}
      />
    </div>
  );
}

/** The teeth, the planets, the driver's speed, what is seen and the figures. */
function PlanetaryControls({
  gear,
  onGear,
  rpm,
  onRpm,
  shown,
}: {
  gear: Gear;
  onGear: (next: Gear) => void;
  rpm: number;
  onRpm: (rpm: number) => void;
  shown: PlanetaryFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.planetary.play.${key}`, o);
  const way = (v: number) => (v === 0 ? p("no_hold") : p(v > 0 ? "with_driver" : "against_driver"));
  return (
    <>
      <SliderField
        label={p("sun")}
        unit=""
        value={gear.sun}
        min={SUN_TEETH[0]}
        max={SUN_TEETH[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("sun_hint")}
        onChange={(v) => onGear(withTeeth(gear, { sun: clamp(v, SUN_TEETH[0], SUN_TEETH[1]) }))}
      />
      <SliderField
        label={p("planet")}
        unit=""
        value={gear.planet}
        min={PLANET_TEETH[0]}
        max={PLANET_TEETH[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("planet_hint")}
        onChange={(v) => onGear(withTeeth(gear, { planet: clamp(v, PLANET_TEETH[0], PLANET_TEETH[1]) }))}
      />
      <SliderField
        label={p("planets")}
        unit=""
        value={gear.planets}
        min={LEAST_PLANETS}
        max={shown.most_planets}
        step={1}
        digits={0}
        hint={p("planets_hint")}
        onChange={(v) => onGear(withTeeth(gear, { planets: Math.round(v) }))}
      />
      <SliderField
        label={p("rpm")}
        unit={p("rpm_unit")}
        value={rpm}
        min={RPM.lowest}
        max={RPM.highest}
        step={1}
        digits={0}
        onChange={(v) => onRpm(clamp(v, RPM.lowest, RPM.highest))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, gear, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2, unit: "×" },
          { key: "torque", label: p("torque"), value: Math.abs(shown.torque), digits: 2, unit: "×" },
          { key: "hold", label: p("hold"), value: Math.abs(shown.hold), digits: 2, unit: "×", note: way(shown.hold) },
          { key: "ring", label: p("ring"), value: shown.ring, digits: 0 },
          { key: "spin", label: p("spin"), value: shown.spin, digits: 2, unit: "×" },
          { key: "out", label: p("out_rpm"), value: shown.ratio * rpm, digits: 1, unit: p("rpm_unit") },
        ]}
      />
    </>
  );
}

function PlanetaryPlay({ gear, onGear }: { gear: Gear; onGear: (next: Gear) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [turns, setTurns] = useState(0);
  /** Where the driver stops by itself after "one turn"; none while it runs on. */
  const [until, setUntil] = useState<number | null>(null);
  const [rpm, setRpm] = useState<number>(RPM.start);
  const shown = figures(gear);

  useFrameLoop(running, (dt) => {
    const next = turns + (dt * rpm) / 60;
    if (until !== null && next >= until) {
      setTurns(until);
      setUntil(null);
      setRunning(false);
    } else setTurns(next);
  });

  /** Another gear starts with every mark at the top again. */
  const change = (next: Gear) => {
    setTurns(0);
    setUntil(null);
    onGear(next);
  };
  const restart = () => {
    setTurns(0);
    setUntil(null);
  };
  /** The driver round exactly once, from the start; for a reader who asked for reduced motion at once. */
  const once = () => {
    if (startsRunning()) {
      setTurns(0);
      setUntil(1);
      setRunning(true);
    } else {
      setRunning(false);
      setUntil(null);
      setTurns(1);
    }
  };

  // A check case's "Set it up": its teeth and the parts' roles.
  useCheckSetting("planetary", (setting) => {
    change(gearFrom(gear, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.planetary.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              setUntil(null);
              setRunning(next);
            }}
          />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button size="sm" onClick={once}>
            {p("once")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <PlanetaryRoles gear={gear} onGear={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <GearView gear={gear} shown={shown} turns={turns} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WaysChart gear={gear} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.planetary.ways.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PlanetaryControls gear={gear} onGear={change} rpm={rpm} onRpm={setRpm} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
