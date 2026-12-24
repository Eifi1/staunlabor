import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LechatelierRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lechatelier";
import { ExhibitFrame } from "./exhibit-frame";
import { LechatelierComputed, LechatelierModel, LechatelierTrick } from "./lechatelier-sections";
import { DenserChart, TubeView } from "./lechatelier-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  PRESSES_S,
  REST_S,
  VOLUMES,
  WALLS_C,
  course,
  figures,
  type Setup,
  type ShiftFigures,
} from "./simulate/lechatelier";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's round, seconds: the gas at rest, then pressed and followed. */
const PREVIEW = { rest: 2, loop: 10 } as const;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The reaction that runs back (`experiments.lechatelier`): brown NO₂ and clear N₂O₄ in a tube under a
 * piston, pressed together and let go, from the browser port (`simulate/lechatelier.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LechatelierPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lechatelier as LechatelierRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lechatelier"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lechatelier.at.tube")}</p>
          <p>{t("experiments.lechatelier.at.gas")}</p>
          <p>{t("experiments.lechatelier.at.poison")}</p>
        </>
      }
      whatHappens={<LechatelierModel />}
      computed={<LechatelierComputed />}
      sweetSpot={<LechatelierTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LechatelierPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The gas pressed together again and again, for the overview. */
export function LechatelierPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lechatelier as LechatelierRequest | undefined;
  return start ? <LechatelierPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: at rest, while the piston moves, while the gas nears the glass's warmth, at the end. */
function useStatus(setup: Setup, shown: ShiftFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const values = {
    celsius: n(shown.celsius, 0),
    share: n(100 * shown.single_share, 0),
    denser: n(shown.denser, 2),
    settled: n(shown.settled, 2),
    extreme: n(shown.extreme, 2),
    extreme_c: n(shown.extreme_c, 0),
  };
  if (setup.seconds === 0) return t("experiments.lechatelier.play.status.rest", values);
  const way = setup.release ? "release" : "press";
  const end = setup.press_s + REST_S;
  const phase = setup.seconds < setup.press_s ? "moving" : setup.seconds < end ? "after" : "end";
  return t(`experiments.lechatelier.play.status.${way}_${phase}`, values);
}

function LechatelierSliders({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lechatelier.play.${key}`);
  const end = setup.press_s + REST_S;
  return (
    <>
      <SliderField
        label={p("wall")}
        unit="°C"
        value={setup.wall_c}
        min={WALLS_C[0]}
        max={WALLS_C[1]}
        step={1}
        digits={0}
        marks={[25]}
        hint={p("wall_hint")}
        onChange={(v) => onChange({ wall_c: clamp(v, WALLS_C) })}
      />
      <SliderField
        label={p("volume")}
        unit="%"
        value={100 * setup.volume}
        min={100 * VOLUMES[0]}
        max={100 * VOLUMES[1]}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("volume_hint")}
        onChange={(v) => onChange({ volume: clamp(v / 100, VOLUMES) })}
      />
      <SliderField
        label={p("press_s")}
        unit="s"
        value={setup.press_s}
        min={PRESSES_S[0]}
        max={PRESSES_S[1]}
        step={0.1}
        digits={1}
        log
        hint={p("press_s_hint")}
        onChange={(v) => onChange({ press_s: clamp(v, PRESSES_S), seconds: 0 })}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("seconds")}
          unit="s"
          value={setup.seconds}
          min={0}
          max={end}
          step={0.1}
          digits={1}
          hint={p("seconds_hint")}
          onChange={(v) => {
            onHold();
            onChange({ seconds: clamp(v, [0, end]) });
          }}
        />
      </div>
    </>
  );
}

/** Digits for a constant that runs from 0.06 to several hundred. */
const constantDigits = (bar: number) => (bar < 1 ? 3 : bar < 100 ? 1 : 0);

function LechatelierTiles({ shown }: { shown: ShiftFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lechatelier.play.${key}`);
  const micro = shown.catching_up_s * 1e6;
  return (
    <Figures
      tiles={[
        { key: "celsius", label: p("celsius"), value: shown.celsius, digits: 1, unit: "°C" },
        { key: "bar", label: p("bar"), value: shown.bar, digits: 2, unit: "bar" },
        { key: "share", label: p("share"), value: 100 * shown.single_share, digits: 0, unit: "%" },
        { key: "denser", label: p("denser"), value: shown.denser, digits: 2 },
        { key: "settled", label: p("settled"), value: shown.settled, digits: 2 },
        { key: "green", label: p("green"), value: 100 * shown.green, digits: 1, unit: "%" },
        {
          key: "constant",
          label: p("constant"),
          value: shown.constant_bar,
          digits: constantDigits(shown.constant_bar),
          unit: "bar",
        },
        { key: "soon", label: p("soon"), value: micro, digits: micro < 1 ? 2 : 1, unit: "µs" },
      ]}
    />
  );
}

/** The play: the tube and its chart, press and let go, the sliders and the figures. */
function LechatelierPlay({ start, preview = false, paused = false }: { start: LechatelierRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const { volume, press_s, wall_c, release } = setup;
  const run = useMemo(
    () => course({ volume, press_s, wall_c, release, seconds: 0 }),
    [volume, press_s, wall_c, release],
  );
  const end = press_s + REST_S;
  const seconds = preview ? clamp((clock % PREVIEW.loop) - PREVIEW.rest, [0, end]) : setup.seconds;
  const now = { ...setup, seconds };
  const shown = figures(now, run);
  const status = useStatus(now, shown);
  const over = setup.seconds >= end;

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  useFrameLoop(running, (dt) => {
    if (preview) setClock(clock + dt);
    else if (over) setRunning(false);
    else change({ seconds: Math.min(end, setup.seconds + dt) });
  });

  /** Run at the end starts the same again. */
  const go = (on: boolean) => {
    if (on && over) change({ seconds: 0 });
    setRunning(on);
  };
  // At rest the next move is the one set; once it has begun, the other way.
  const begun = setup.seconds > 0;
  const letGoNext = begun ? !release : release;
  /** From rest; for whoever wants no motion, at once where the piston stops. */
  const move = () => {
    const moves = startsRunning();
    change({ release: letGoNext, seconds: moves ? 0 : press_s });
    setRunning(moves);
  };

  // A check case's "Set it up": its glass, its volume and piston, its moment.
  useCheckSetting("lechatelier", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup({
      volume: settingNumber(setting, "volume", volume),
      press_s: settingNumber(setting, "press_s", press_s),
      wall_c: settingNumber(setting, "wall_c", wall_c),
      release: false,
      seconds: settingNumber(setting, "seconds", 0),
    });
    return true;
  });

  const scene = <TubeView setup={now} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.lechatelier.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={running} onClick={move}>
            {p(letGoNext ? "let_go" : "press")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} />
          <RestartButton onClick={() => change({ seconds: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DenserChart setup={now} run={run} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lechatelier.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LechatelierSliders setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <LechatelierTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
