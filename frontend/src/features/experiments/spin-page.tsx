import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spin";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  angles,
  burst,
  figures,
  GRADIENT_T_CM,
  KINDS,
  LEAST_OVEN_C,
  MOST_GRADIENT_T_CM,
  MOST_OVEN_C,
  OVEN_C,
  STRIP_MM,
  type Flight,
  type Kind,
  type Setup,
  type SpinFigures,
} from "./simulate/spin";
import { SpinComputed, SpinModel, SpinTrick } from "./spin-sections";
import { PlateView, SceneView } from "./spin-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.spin.play.status",
  widest: {
    atoms: { landed: "0'000", up: "000", down: "000", middle: "00" },
  },
};

/** The atoms of a run, how many leave the oven a second, how many are on their way at once,
 *  and how many the button sends. */
const MOST = 3000;
const RATE = 14;
const FLYING = 18;
const BURST = 500;
/** The preview's two set-ups, one magnet and three, and how long each is shown, s. */
const PREVIEW = { magnets: [1, 3], each: 10 } as const;
const TURNS = ["first_deg", "second_deg", "third_deg"] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** How many atoms have landed once `fired` have left the oven, and the other way round. */
const landedOf = (fired: number) => clamp(Math.floor(fired - FLYING) + 1, 0, MOST);
const firedFor = (landed: number) => landed - 1 + FLYING;

/** What the plate and the magnets have counted. */
interface Counts {
  up: number;
  down: number;
  middle: number;
}

function countsOf(landed: readonly Flight[]): Counts {
  const hits = landed.filter((flight) => flight.place_mm !== null);
  const up = hits.filter((flight) => flight.up).length;
  const middle = hits.filter((flight) => Math.abs(flight.place_mm ?? 1) < STRIP_MM / 2).length;
  return { up, down: hits.length - up, middle };
}

function startOf(start: SpinRequest): Setup {
  const { magnets, first_deg, second_deg, third_deg, kind, gradient_t_cm, oven_c } = start;
  return { magnets, first_deg, second_deg, third_deg, kind, gradient_t_cm, oven_c };
}

/** With magnets in a row the beam is of atoms, the field and the oven 1922's: a weaker field
 *  would not part the beams, and the arrows would need a model of their own. */
function allowed(s: Setup): Setup {
  return s.magnets === 1 ? s : { ...s, kind: "atoms", gradient_t_cm: GRADIENT_T_CM, oven_c: OVEN_C };
}

/** The set-up a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "magnets" | (typeof TURNS)[number] | "gradient_t_cm" | "oven_c") =>
    settingNumber(setting, key, current[key]);
  return allowed({
    magnets: n("magnets"),
    first_deg: n("first_deg"),
    second_deg: n("second_deg"),
    third_deg: n("third_deg"),
    kind: (setting.kind as Kind | undefined) ?? current.kind,
    gradient_t_cm: n("gradient_t_cm"),
    oven_c: n("oven_c"),
  });
}

/**
 * Up or down, never between (`experiments.spin`): silver atoms past one to three magnets onto
 * a plate, from the browser port (`simulate/spin.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spin as SpinRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spin.at.beam")}</p>
          <p>{t("experiments.spin.at.lines")}</p>
          <p>{t("experiments.spin.at.you")}</p>
        </>
      }
      whatHappens={<SpinModel />}
      computed={<SpinComputed />}
      sweetSpot={<SpinTrick />}
    >
      {start ? <SpinPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The atoms past one magnet, then past three, for the overview. */
export function SpinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spin as SpinRequest | undefined;
  return start ? <SpinPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the atoms on the plate answered, and for one magnet how many
 *  of them lie in the middle. */
function useStatus(setup: Setup, landed: number, counts: Counts): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.spin.play.status.${key}`, values);
  if (landed === 0) return s("none");
  const { up, down, middle } = counts;
  if (setup.magnets === 1) {
    if (setup.gradient_t_cm === 0) return s("flat", { landed: n(landed) });
    return s(setup.kind, { landed: n(landed), up: n(up), down: n(down), middle: n(middle) });
  }
  return s("chain", { landed: n(landed), hits: n(up + down), up: n(up), down: n(down) });
}

/** How many magnets, and atoms or little arrows, above the views. */
function SpinChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spin.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("magnets")}
        labelPlacement="above"
        size="sm"
        value={String(setup.magnets)}
        onChange={(value: string) => onSetup({ ...setup, magnets: Number(value) })}
        options={[1, 2, 3].map((value) => ({ value: String(value), label: formatNumber(value, 0, locale) }))}
      />
      {setup.magnets === 1 && (
        <ToggleGroup
          label={p("kind")}
          labelPlacement="above"
          size="sm"
          value={setup.kind}
          onChange={(kind: Kind) => onSetup({ ...setup, kind })}
          options={KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
        />
      )}
    </div>
  );
}

/** The figures under the sliders. */
function SpinFigureTiles({ setup, shown }: { setup: Setup; shown: SpinFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spin.play.${key}`);
  const percent = (key: string, share: number) => ({
    key,
    label: p(key),
    value: 100 * share,
    digits: 1,
    unit: "%",
  });
  if (setup.magnets > 1) {
    return (
      <Figures
        tiles={[
          percent("arrive", shown.arrive),
          percent("plate_up", shown.plate_up),
          percent("plate_down", shown.plate_down),
        ]}
      />
    );
  }
  return (
    <Figures
      tiles={[
        { key: "split", label: p("split"), value: shown.split_mm, digits: 2, unit: "mm" },
        percent("atoms_middle", shown.atoms_middle),
        percent("arrows_middle", shown.arrows_middle),
        { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 0, unit: "m/s" },
        { key: "time", label: p("time"), value: shown.flight_us, digits: 0, unit: "µs" },
        // Three digits: the gradient is not known any better.
        {
          key: "weights",
          label: p("weights"),
          value: Number(shown.force_weights.toPrecision(3)),
          digits: 0,
          unit: "×",
        },
      ]}
    />
  );
}

/** The magnets' angles, for one magnet the field and the oven, what is seen and the figures. */
function SpinControls({
  setup,
  onSetup,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SpinFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spin.play.${key}`);
  return (
    <>
      {TURNS.slice(0, setup.magnets).map((key) => (
        <SliderField
          key={key}
          label={p(setup.magnets === 1 ? "turn" : key)}
          unit="°"
          value={setup[key]}
          min={0}
          max={180}
          step={5}
          digits={0}
          marks={[90]}
          hint={p(`${key}_hint`)}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, 0, 180) })}
        />
      ))}
      {setup.magnets === 1 && (
        <>
          <SliderField
            label={p("gradient")}
            unit="T/cm"
            value={setup.gradient_t_cm}
            min={0}
            max={MOST_GRADIENT_T_CM}
            step={0.5}
            digits={1}
            marks={[GRADIENT_T_CM]}
            hint={p("gradient_hint")}
            onChange={(v) => onSetup({ ...setup, gradient_t_cm: clamp(v, 0, MOST_GRADIENT_T_CM) })}
          />
          <SliderField
            label={p("oven")}
            unit="°C"
            value={setup.oven_c}
            min={LEAST_OVEN_C}
            max={MOST_OVEN_C}
            step={10}
            digits={0}
            marks={[OVEN_C]}
            hint={p("oven_hint")}
            onChange={(v) => onSetup({ ...setup, oven_c: clamp(v, LEAST_OVEN_C, MOST_OVEN_C) })}
          />
        </>
      )}
      <StatusLine room={ROOM}>{status}</StatusLine>
      <SpinFigureTiles setup={setup} shown={shown} />
    </>
  );
}

function SpinPlay({ start, preview = false, paused = false }: { start: SpinRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [chosen, setChosen] = useState<Setup>(() => startOf(start));
  // How many atoms have left the oven, with the part of one the clock is into the next.
  const [fired, setFired] = useState(0);
  const [run, setRun] = useState(0);

  const setup = useMemo(
    () => (preview ? { ...chosen, magnets: PREVIEW.magnets[run % PREVIEW.magnets.length] } : chosen),
    [preview, chosen, run],
  );
  const shown = useMemo(() => figures(setup), [setup]);
  const flights = useMemo(() => burst(setup, MOST, start.seed + run), [setup, start.seed, run]);
  const count = landedOf(fired);
  const landed = useMemo(() => flights.slice(0, count), [flights, count]);
  const counts = useMemo(() => countsOf(landed), [landed]);
  const status = useStatus(setup, count, counts);
  const over = count >= MOST;

  useFrameLoop(running && !over, (dt) => {
    const next = fired + dt * RATE;
    if (preview && next > PREVIEW.each * RATE) {
      setFired(0);
      setRun(run + 1);
    } else setFired(next);
  });

  /** Another set-up: an empty plate. */
  const change = (next: Setup) => {
    setChosen(allowed(next));
    setFired(0);
  };
  /** An empty plate and other atoms. */
  const clear = () => {
    setFired(0);
    setRun(run + 1);
  };

  // A check case's "Set it up": its magnets, its beam, its field and its oven.
  useCheckSetting("spin", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const flying = flights
    .slice(count, Math.floor(fired) + 1)
    .map((flight, i) => ({ flight, share: (fired - count - i) / FLYING }))
    .filter(({ share }) => share >= 0 && share < 1);
  const scene = <SceneView setup={setup} shown={shown} landed={landed} flying={flying} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.spin.play.${key}`, o);
  const turned = angles(setup);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) clear();
              setRunning(on);
            }}
            started={fired > 0 && !over}
          />
          <RestartButton onClick={clear} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => setFired(firedFor(Math.min(MOST, count + BURST)))}
          >
            {p("burst", { atoms: formatNumber(BURST, 0, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpinChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(setup.magnets === 1 ? "caption_one" : "caption_chain")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PlateView landed={landed} angle={turned[turned.length - 1]} counts={counts} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spin.plate.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpinControls setup={setup} onSetup={change} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
