import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BraggRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { raysOut, STRONG, TURN, type Exposure } from "./bragg-paint";
import { BraggComputed, BraggModel, BraggTrick } from "./bragg-sections";
import { CrystalView, PowderChart } from "./bragg-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bragg";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  atoms,
  climb,
  COPPER_PM,
  deflectionDeg,
  figures,
  GREEN_PM,
  LEAST_NM,
  LEAST_PM,
  MOST_NM,
  MOST_PM,
  pattern,
  ray,
  rows,
  turnDeg,
  ways,
  type Arrangement,
  type CrystalFigures,
  type Setup,
  type Spot,
} from "./simulate/bragg";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.bragg.play.status",
  widest: {
    ray: { deg: "000.0", pm: "000" },
  },
};

const ARRANGEMENTS: readonly Arrangement[] = ["salt", "graphite", "quasi", "glass"];
/** Degrees a second while the film is being recorded: a full turn in twelve seconds. */
const PACE = 30;
/** Seconds the preview rests on the whole film before it begins another. */
const PREVIEW_REST = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const turnBy = (from: number, by: number) => (((from + by) % TURN) + TURN) % TURN;

/** The place on the film of a dot of the `index`-th rows. */
function placeOf(arrangement: Arrangement, index: number): [number, number] {
  const [pm, way] = [rows(arrangement)[index], (ways(arrangement)[index] * Math.PI) / 180];
  return [Math.cos(way) / pm, Math.sin(way) / pm];
}

/** The first dot of a setup, or none: in glass, and where the wave is too long for it. */
function firstSpot(setup: Setup): Spot | null {
  const pm = rows(setup.arrangement)[0];
  if (pm === undefined || deflectionDeg(pm, setup.wavelength_pm) === null) return null;
  return climb(atoms(setup), setup.wavelength_pm, ...placeOf(setup.arrangement, 0));
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    arrangement: ARRANGEMENTS.find((a) => a === setting.arrangement) ?? current.arrangement,
    wavelength_pm: settingNumber(setting, "wavelength_pm", current.wavelength_pm),
    width_nm: settingNumber(setting, "width_nm", current.width_nm),
  };
}

/**
 * The pattern behind the crystal (`experiments.bragg`): X-rays through a grain of atoms
 * that turns, and the film their rays make, from the browser port (`simulate/bragg.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BraggPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bragg as BraggRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="bragg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bragg.at.film")}</p>
          <p>{t("experiments.bragg.at.play")}</p>
          <p>{t("experiments.bragg.at.real")}</p>
        </>
      }
      whatHappens={<BraggModel />}
      computed={<BraggComputed />}
      sweetSpot={<BraggTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BraggPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The film being recorded while the crystal turns, again and again, for the overview. */
export function BraggPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bragg as BraggRequest | undefined;
  if (!start) return <PreviewPending />;
  return <BraggPlay start={start} preview paused={paused} />;
}

type Say = (key: string, o?: { [name: string]: string }) => string;

/** What the reader is told: whether a ray leaves as the crystal stands, or why none can. */
function statusOf(s: Say, setup: Setup, shown: CrystalFigures, spot: Spot | null, locale: string): string {
  if (setup.wavelength_pm === GREEN_PM) return s("green");
  if (setup.arrangement === "glass") return s("glass");
  if (shown.longest_pm !== null && setup.wavelength_pm > shown.longest_pm)
    return s("too_long", { pm: formatNumber(shown.longest_pm, 0, locale) });
  if (!spot) return s("no_ray");
  return s("ray", {
    deg: formatNumber(spot.deflection_deg, 1, locale),
    pm: formatNumber(spot.rows_pm, 0, locale),
  });
}

/** How the atoms lie and which rays, above the views. */
function BraggChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bragg.play.${key}`);
  const [xray, setXray] = useState(COPPER_PM);
  const green = setup.wavelength_pm === GREEN_PM;
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("arrangement")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.arrangement}
        onChange={(arrangement: Arrangement) => onSetup({ ...setup, arrangement })}
        options={ARRANGEMENTS.map((value) => ({ value, label: p(value) }))}
      />
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={green ? "green" : "xray"}
        onChange={(light: "xray" | "green") => {
          if (!green) setXray(setup.wavelength_pm);
          onSetup({ ...setup, wavelength_pm: light === "green" ? GREEN_PM : green ? xray : setup.wavelength_pm });
        }}
        options={[
          { value: "xray", label: p("xray") },
          { value: "green", label: p("green_light") },
        ]}
      />
    </div>
  );
}

/** The wavelength, the grain's width and its turn, what is seen and the figures. */
function BraggControls({
  setup,
  onSetup,
  turned,
  onTurn,
  shown,
  spot,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  turned: number;
  onTurn: (deg: number) => void;
  shown: CrystalFigures;
  spot: Spot | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: { [name: string]: string }) => t(`experiments.bragg.play.${key}`, o);
  const green = setup.wavelength_pm === GREEN_PM;
  return (
    <>
      <SliderField
        label={p("wavelength")}
        unit="pm"
        value={green ? MOST_PM : setup.wavelength_pm}
        min={LEAST_PM}
        max={MOST_PM}
        step={1}
        digits={0}
        log
        marks={[71, 154]}
        disabled={green}
        hint={p("wavelength_hint")}
        onChange={(v) => onSetup({ ...setup, wavelength_pm: Math.round(clamp(v, LEAST_PM, MOST_PM)) })}
      />
      <SliderField
        label={p("width")}
        unit="nm"
        value={setup.width_nm}
        min={LEAST_NM}
        max={MOST_NM}
        step={0.1}
        digits={1}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ ...setup, width_nm: Math.round(10 * clamp(v, LEAST_NM, MOST_NM)) / 10 })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={turned}
        min={0}
        max={TURN}
        step={0.5}
        digits={0}
        hint={p("turn_hint")}
        onChange={(v) => onTurn(clamp(v, 0, TURN))}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), setup, shown, spot, locale)}</StatusLine>
      <Figures
        tiles={[
          {
            key: "leaves",
            label: p("leaves_tile"),
            value: spot?.deflection_deg ?? null,
            digits: 1,
            unit: "°",
            note: p("leaves_note"),
          },
          { key: "rows", label: p("rows_tile"), value: spot?.rows_pm ?? null, digits: 0, unit: "pm" },
          {
            key: "dot",
            label: p("dot_tile"),
            value: shown.dot_deg,
            digits: 1,
            unit: "°",
            note: p("dot_note"),
          },
          { key: "longest", label: p("longest_tile"), value: shown.longest_pm, digits: 0, unit: "pm" },
          {
            key: "count",
            label: p("count_tile"),
            value: shown.count,
            digits: 0,
            note: setup.arrangement === "salt" ? p("count_note") : undefined,
          },
        ]}
      />
    </>
  );
}

/** The grain, its film, how the crystal stands and what is recorded; and what the reader may change. */
function useCrystal(start: Setup, startsBlank: boolean) {
  const [setup, setSetup] = useState(start);
  /** The dot the reader asked for; none once the crystal turns on. */
  const [picked, setPicked] = useState(() => firstSpot(start));
  const [turned, setTurned] = useState(() => (picked ? turnDeg(picked.x, picked.y, start.wavelength_pm) : 0));
  const [record, setRecord] = useState<Exposure>(() => ({ from: turned, swept: startsBlank ? 0 : TURN }));
  // A film takes some hundredths of a second: a slider in the hand goes ahead of it.
  const drawn = useDeferredValue(setup);
  const grain = useMemo(() => atoms(drawn), [drawn]);
  const film = useMemo(() => pattern(drawn), [drawn]);
  const rays = useMemo(() => raysOut(film, drawn, turned), [film, drawn, turned]);
  const spot = useMemo(
    () =>
      picked ??
      (rays.length > 0 ? climb(grain, drawn.wavelength_pm, ...ray(turned, rays[0].leaves, drawn.wavelength_pm)) : null),
    [picked, rays, grain, drawn, turned],
  );
  const whole = () => setRecord((old) => ({ ...old, swept: TURN }));
  return {
    ...{ setup, turned, record, rays, spot, drawn, grain, film },
    full: record.swept >= TURN,
    /** The crystal turned on while the film is being recorded. */
    turnOn: (deg: number) => {
      setPicked(null);
      setTurned(turnBy(turned, deg));
      setRecord({ ...record, swept: Math.min(TURN, record.swept + deg) });
    },
    /** Set by hand: the film shows what a full turn gives. */
    turnTo: (deg: number) => {
      setPicked(null);
      setTurned(deg);
      whole();
    },
    /** The crystal turned to a dot's place. */
    meet: (x: number, y: number) => {
      const top = climb(grain, drawn.wavelength_pm, x, y);
      setPicked(rows(drawn.arrangement).length === 0 || top.brightness < STRONG ? null : top);
      setTurned(turnDeg(top.x, top.y, drawn.wavelength_pm));
      whole();
    },
    /** Another setup; `aimed`, the crystal turned to its first dot. */
    change: (next: Setup, aimed = false) => {
      const first = aimed ? firstSpot(next) : null;
      setPicked(first);
      setSetup(next);
      if (first) setTurned(turnDeg(first.x, first.y, next.wavelength_pm));
    },
    /** Nothing more to record: the film shows what a full turn gives. */
    whole,
    /** An empty film. */
    blank: () => setRecord({ from: turned, swept: 0 }),
  };
}

function BraggPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const c = useCrystal(start, running);
  const { setup, record, full } = c;
  const [rested, setRested] = useState(0);
  const [last, setLast] = useState(-1);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running && (preview || !full), (dt) => {
    if (!full) return c.turnOn(PACE * dt);
    setRested(rested > PREVIEW_REST ? 0 : rested + dt);
    if (rested > PREVIEW_REST) c.blank();
  });

  // A check case's "Set it up": its setup, the crystal turned to the first dot.
  useCheckSetting("bragg", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setRunning(false);
    c.change(next, true);
    c.whole();
    setLast(0);
    return true;
  });

  const view = { setup: c.drawn, grain: c.grain, film: c.film, turned: c.turned };
  const scene = { ...view, record, rays: c.rays, spot: c.spot };
  if (preview) return <CrystalView shown={scene} />;

  const p = (key: string) => t(`experiments.bragg.play.${key}`);
  /** The rows whose dots fit on the film, by their number. */
  const seen = rows(setup.arrangement).flatMap((pm, i) => (deflectionDeg(pm, setup.wavelength_pm) === null ? [] : [i]));
  const next = () => {
    const index = seen.find((i) => i > last) ?? seen[0];
    setRunning(false);
    setLast(index);
    c.meet(...placeOf(setup.arrangement, index));
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !full}
            onRunningChange={(on) => {
              if (on && full) c.blank();
              setRunning(on);
            }}
            started={!full && record.swept > 0}
          />
          <RestartButton onClick={c.blank} onRunningChange={setRunning} />
          <Button size="sm" disabled={seen.length === 0} onClick={next}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <BraggChoices
            setup={setup}
            onSetup={(to) => {
              const aimed = !running || full;
              setLast(aimed ? 0 : -1);
              c.change(to, aimed);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CrystalView
              shown={scene}
              onPick={(x, y) => {
                setRunning(false);
                c.meet(x, y);
              }}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PowderChart setup={c.drawn} film={c.film} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BraggControls
            setup={setup}
            onSetup={c.change}
            turned={c.turned}
            onTurn={(deg) => {
              setRunning(false);
              c.turnTo(deg);
            }}
            shown={shown}
            spot={c.spot}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
