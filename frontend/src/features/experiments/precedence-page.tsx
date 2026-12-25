import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PrecedenceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/precedence";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PrecedenceComputed, PrecedenceModel, PrecedenceTrick } from "./precedence-sections";
import { useTwoSpeakers, type SoundKind } from "./precedence-sound";
import { PICTURES, RoomView, STRIP_MS } from "./precedence-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DELAY_MS, figures, LEVEL_DB, SPEED, type Echo, type EchoFigures } from "./simulate/precedence";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's clock runs this many times slower than the speech: a syllable a second, more or less, no flicker. */
const SLOWER = 5;
/** The preview shows the page's start for this long, s, and as long the echo that comes too late. */
const PREVIEW_S = 6;
/** The preview's first picture, ms: the first loudspeaker in the middle of a syllable. */
const PREVIEW_AT = 60;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The place on the strip after `clock` seconds. */
const placeOf = (clock: number) => ((clock * 1000) / SLOWER) % STRIP_MS;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.precedence.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The first sound wins (`experiments.precedence`): two loudspeakers say the same, the right one a little later, and what is
 * heard of it, from the browser port (`simulate/precedence.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults. Nothing sounds until the reader asks, and nothing is stored.
 */
export function PrecedencePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.precedence as PrecedenceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="precedence"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.precedence.at.room")}</p>
          <p>{t("experiments.precedence.at.you")}</p>
        </>
      }
      whatHappens={<PrecedenceModel />}
      computed={<PrecedenceComputed />}
      sweetSpot={<PrecedenceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PrecedencePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One voice, then an echo, and back, for the overview. */
export function PrecedencePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.precedence as PrecedenceRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Echo } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState((PREVIEW_AT * SLOWER) / 1000);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (2 * PREVIEW_S)));
  const { delay_ms, level_db } = clock < PREVIEW_S ? start : PICTURES[2];
  return <RoomView echo={{ delay_ms, level_db, speed: start.speed }} at={placeOf(clock)} />;
}

function Sliders({ echo, onChange }: { echo: Echo; onChange: (change: Partial<Echo>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("delay")}
        unit="ms"
        value={echo.delay_ms}
        min={DELAY_MS[0]}
        max={DELAY_MS[1]}
        step={0.1}
        digits={1}
        log
        marks={[30, 68]}
        hint={p("delay_hint")}
        onChange={(v) => onChange({ delay_ms: clamp(v, DELAY_MS) })}
      />
      <SliderField
        label={p("level")}
        unit="dB"
        value={echo.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={0.5}
        digits={1}
        marks={[0, 10]}
        hint={p("level_hint")}
        onChange={(v) => onChange({ level_db: clamp(v, LEVEL_DB) })}
      />
      <SliderField
        label={p("speed")}
        unit={p("speed_unit")}
        value={echo.speed}
        min={SPEED[0]}
        max={SPEED[1]}
        step={0.1}
        digits={1}
        marks={[5.3]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed: clamp(v, SPEED) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: EchoFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "detour", label: p("detour_tile"), value: shown.detour_m, digits: 1, unit: "m", note: p("detour_note") },
        {
          key: "louder",
          label: p("louder_tile"),
          value: shown.louder_db,
          digits: 1,
          unit: "dB",
          note: p("louder_note"),
        },
        {
          key: "disturbed",
          label: p("disturbed_tile"),
          value: 100 * shown.disturbed,
          digits: 0,
          unit: "%",
          note: p("disturbed_note"),
        },
        { key: "lag", label: p("lag_tile"), value: 100 * shown.lag, digits: 0, unit: "%", note: p("lag_note") },
      ]}
    />
  );
}

/** The sound switch and, beside it, what is played: speech of a sort or single clicks. */
function Sound({ echo }: { echo: Echo }) {
  const { p } = useWords();
  const [on, setOn] = useState(false);
  const [kind, setKind] = useState<SoundKind>("speech");
  const { available } = useTwoSpeakers(on, kind, echo);
  return (
    <div className="space-y-3">
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      <ToggleGroup<SoundKind>
        label={p("sound_kind")}
        labelPlacement="above"
        size="sm"
        value={kind}
        onChange={setKind}
        options={(["speech", "click"] as const).map((value) => ({ value, label: p(`sound_${value}`) }))}
      />
      <p className="text-caption text-muted">{p("click_note")}</p>
    </div>
  );
}

function PrecedencePlay({ start }: { start: Echo }) {
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [echo, setEcho] = useState<Echo>(start);
  const [clock, setClock] = useState(0);
  const shown = figures(echo);

  useFrameLoop(running, (dt) => setClock((was) => was + dt));

  // A check case's "Set it up": its delay, its level, its speed.
  useCheckSetting("precedence", (setting) => {
    setEcho({
      delay_ms: clamp(settingNumber(setting, "delay_ms", echo.delay_ms), DELAY_MS),
      level_db: clamp(settingNumber(setting, "level_db", echo.level_db), LEVEL_DB),
      speed: clamp(settingNumber(setting, "speed", echo.speed), SPEED),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={clock > 0} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PICTURES.map(({ key, delay_ms, level_db }) => (
            <Button
              key={key}
              variant="secondary"
              size="sm"
              onClick={() => setEcho({ delay_ms, level_db, speed: start.speed })}
            >
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RoomView echo={echo} at={placeOf(clock)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${shown.kind}`, { louder: n(shown.louder_db, 1) })}
          </p>
          <p className="text-sm text-muted">
            {shown.critical_ms === null ? p("critical_none") : p("critical", { ms: n(shown.critical_ms, 0) })}
          </p>
          <Sliders echo={echo} onChange={(change) => setEcho((was) => ({ ...was, ...change }))} />
          <Tiles shown={shown} />
          <Sound echo={echo} />
        </div>
      </div>
    </WidgetCard>
  );
}
