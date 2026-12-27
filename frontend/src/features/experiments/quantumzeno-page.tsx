import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QuantumzenoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quantumzeno";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { QuantumzenoComputed, QuantumzenoModel, QuantumzenoTrick } from "./quantumzeno-sections";
import { AtomsView, ShareChart } from "./quantumzeno-views";
import {
  ATOMS,
  FIELD_MS,
  figures,
  found,
  KINDS,
  LOOKS,
  moment,
  PULSE_MS,
  TURN_DEG,
  type Kind,
  type Setup,
  type ZenoFigures,
} from "./simulate/quantumzeno";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The 256 ms of the field are shown in so many seconds. */
const RUN_S = 8;
const MS_PER_S = FIELD_MS / RUN_S;
/** The preview: from a little before the second of four looks to the end, and a rest there, in seconds. */
const PREVIEW = { from: 3, rest: 3 } as const;
const FIRST_SEED = 1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.quantumzeno.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * Looking keeps it still (`experiments.quantumzeno`): a hundred atoms on their way from one state into another, looked at
 * once or up to 64 times, from the browser port (`simulate/quantumzeno.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function QuantumzenoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quantumzeno as QuantumzenoRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="quantumzeno"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quantumzeno.at.atoms")}</p>
          <p>{t("experiments.quantumzeno.at.look")}</p>
          <p>{t("experiments.quantumzeno.at.guess")}</p>
        </>
      }
      whatHappens={<QuantumzenoModel />}
      computed={<QuantumzenoComputed />}
      sweetSpot={<QuantumzenoTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QuantumzenoPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The atoms at the page's start, from the second look to the end again and again, for the overview. */
export function QuantumzenoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quantumzeno as QuantumzenoRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const atoms = useMemo(() => found(start, FIRST_SEED), [start]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const seconds = Math.min(RUN_S, PREVIEW.from + (clock % (RUN_S - PREVIEW.from + PREVIEW.rest)));
  return <AtomsView now={moment(start, seconds * MS_PER_S)} atoms={atoms} looks={start.looks} />;
}

/** The run a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    looks: settingNumber(setting, "looks", was.looks),
    turn_deg: settingNumber(setting, "turn_deg", was.turn_deg),
    kind: KINDS.find((kind) => kind === setting.kind) ?? was.kind,
  };
}

/** How often one looks, how long a look takes, and how far the field turns. */
function QuantumzenoControls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p, locale } = useWords();
  return (
    <>
      <SliderField
        label={p("looks")}
        unit=""
        value={setup.looks}
        min={LOOKS[0]}
        max={LOOKS[1]}
        step={1}
        digits={0}
        log
        marks={[1, 2, 4, 8, 16, 32, 64]}
        hint={p("looks_hint")}
        onChange={(v) => onChange({ looks: Math.round(clamp(v, LOOKS)) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={setup.turn_deg}
        min={TURN_DEG[0]}
        max={TURN_DEG[1]}
        step={5}
        digits={0}
        marks={[180]}
        hint={p("turn_hint")}
        onChange={(v) => onChange({ turn_deg: Math.round(clamp(v, TURN_DEG)) })}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.kind}
        onChange={(kind: Kind) => onChange({ kind })}
        options={KINDS.map((kind) => ({
          value: kind,
          label: p(`kinds.${kind}`, { length: formatNumber(PULSE_MS, 1, locale) }),
        }))}
      />
    </>
  );
}

/** What the model expects of the run. */
function QuantumzenoTiles({ shown }: { shown: ZenoFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "turned", label: p("turned_tile"), value: 100 * shown.turned, digits: 1, unit: "%" },
        { key: "tilt", label: p("tilt_tile"), value: shown.tilt_deg, digits: 1, unit: "°" },
        { key: "chance", label: p("chance_tile"), value: 100 * shown.chance, digits: 2, unit: "%" },
        { key: "never", label: p("never_tile"), value: 100 * shown.never, digits: 1, unit: "%" },
      ]}
    />
  );
}

function QuantumzenoPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, locale } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [seed, setSeed] = useState(FIRST_SEED);
  const atoms = useMemo(() => found(setup, seed), [setup, seed]);
  const shown = useMemo(() => figures(setup), [setup]);
  const end = shown.end_ms;
  // For a reader who asked for reduced motion the run stands at its end from the start.
  const [ms, setMs] = useState(() => (startsRunning() ? 0 : figures(start).end_ms));
  const done = ms >= end;
  const now = moment(setup, ms);

  useFrameLoop(running, (dt) => {
    const next = ms + dt * MS_PER_S;
    setMs(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Begins the run of `next` over; under reduced motion it is at its end at once. */
  const go = (next: Setup) => {
    const moves = startsRunning();
    setSetup(next);
    setMs(moves ? 0 : figures(next).end_ms);
    setRunning(moves);
  };
  const again = () => {
    setSeed(seed + 1);
    go(setup);
  };

  useCheckSetting("quantumzeno", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  const onRun = (on: boolean) => {
    if (on && (done || !startsRunning())) go(setup);
    else setRunning(on);
  };
  const dark = atoms.filter((states) => states[now.looks]).length;
  const says = done
    ? p("status.done", {
        dark: formatNumber(dark, 0, locale),
        atoms: formatNumber(ATOMS, 0, locale),
        share: formatNumber(ATOMS * shown.turned, 1, locale),
      })
    : p("status.running");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={ms > 0 && !done} onRunningChange={onRun} />
          <RestartButton onClick={() => setMs(0)} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} label={p("again")} variant="secondary" onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <AtomsView now={now} atoms={atoms} looks={setup.looks} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { field: formatNumber(FIELD_MS, 0, locale), seconds: formatNumber(RUN_S, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart setup={setup} ms={ms} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.quantumzeno.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <QuantumzenoControls setup={setup} onChange={(change) => go({ ...setup, ...change })} />
          <QuantumzenoTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
