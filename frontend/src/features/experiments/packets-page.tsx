import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PacketsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/packets";
import { ExhibitFrame } from "./exhibit-frame";
import { PacketsComputed, PacketsModel, PacketsTrick } from "./packets-sections";
import { NetView, WindowChart } from "./packets-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, begin, finished, TIMEOUT_MS, toggle, type Setup, type Transfer } from "./simulate/packets";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const LOSS = { lowest: 0, highest: 20 } as const;
const MOST = { lowest: 1, highest: 64 } as const;
/** How much slower than the net the page runs. */
const SPEEDS = [0.02, 0.05, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The two inner lines in the middle, of which one always lies on every way: B to D above and C to E below. */
const UPPER = 4;
const LOWER = 5;
/** "To the end" gives up after so many ms of the net's time: with every way cut there is no end. */
const LONGEST_MS = 20_000;
/** The preview shows the whole picture so long, in ms of the net's time, before it starts again. */
const PREVIEW_REST_MS = 150;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The transfer, and the part of a millisecond that has passed since its clock last moved. */
interface Clock {
  state: Transfer;
  rest: number;
}

const from = (setup: Setup, cut: readonly number[] = []): Clock => ({ state: begin(setup, cut), rest: 0 });
const cutLines = (state: Transfer) => state.cut.flatMap((cut, line) => (cut ? [line] : []));

/** The clock `ms` further; once the picture is whole and the sender knows it, only the rest runs on. */
function further({ state, rest }: Clock, ms: number): Clock {
  if (finished(state)) return { state, rest: rest + ms };
  const whole = Math.floor(rest + ms);
  return { state: advance(state, whole), rest: rest + ms - whole };
}

/**
 * A picture sent in pieces (`experiments.packets`): 144 pieces over a small net, each on the way that is quickest just then;
 * what gets lost goes again, and the sender's window grows with the answers and halves at a loss. From the browser port
 * (`simulate/packets.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PacketsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.packets as PacketsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="packets"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.packets.at.phone")}</p>
          <p>{t("experiments.packets.at.here")}</p>
        </>
      }
      whatHappens={<PacketsModel />}
      computed={<PacketsComputed />}
      sweetSpot={<PacketsTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PacketsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The picture on its way again and again, for the overview. */
export function PacketsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.packets as PacketsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(() => from(start));
  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const next = further(was, 100 * dt);
      return finished(next.state) && next.rest > PREVIEW_REST_MS ? from(start) : next;
    }),
  );
  return <NetView state={clock.state} now={clock.state.time + clock.rest} />;
}

/** Which of the page's sentences holds. */
function verdict(state: Transfer): string {
  if (finished(state)) return state.sent > state.fresh ? "whole" : "clean";
  if (state.whole_ms >= 0) return "last";
  if (state.window === 1 && state.timeout > TIMEOUT_MS) return "silent";
  if (state.time === 0) return "start";
  return state.losses.length > 0 ? "lossy" : "flowing";
}

function Status({ state }: { state: Transfer }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    seconds: formatNumber(state.whole_ms / 1000, 2, locale),
    sent: formatNumber(state.sent, 0, locale),
    wait: formatNumber(state.timeout / 1000, 1, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.packets.play.status.${verdict(state)}`, values)}
    </p>
  );
}

function PacketsSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.packets.play.${key}`);
  return (
    <>
      <SliderField
        label={p("loss")}
        unit="%"
        value={setup.loss_percent}
        min={LOSS.lowest}
        max={LOSS.highest}
        step={0.5}
        digits={1}
        marks={[2]}
        hint={p("loss_hint")}
        onChange={(v) => onChange({ loss_percent: clamp(v, LOSS.lowest, LOSS.highest) })}
      />
      <SliderField
        label={p("most")}
        unit=""
        value={setup.most}
        min={MOST.lowest}
        max={MOST.highest}
        step={1}
        digits={0}
        hint={p("most_hint")}
        onChange={(v) => onChange({ most: Math.round(clamp(v, MOST.lowest, MOST.highest)) })}
      />
    </>
  );
}

function PacketsTiles({ state }: { state: Transfer }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.packets.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "sent", label: p("sent"), value: state.sent, digits: 0 },
        { key: "again", label: p("again"), value: state.sent - state.fresh, digits: 0 },
        { key: "lost", label: p("lost"), value: state.losses.length, digits: 0 },
        { key: "twice", label: p("twice"), value: state.twice, digits: 0 },
        { key: "window", label: p("window"), value: Math.floor(state.window), digits: 0 },
        { key: "way", label: p("way"), value: state.under_way.size, digits: 0 },
      ]}
    />
  );
}

/** The two lines in the middle to cut and mend, and the run to its end at once. */
function NetButtons({ state, onCut, onEnd }: { state: Transfer; onCut: (line: number) => void; onEnd: () => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.packets.play.${key}`);
  return (
    <div className={`${SIDE.top} flex flex-wrap gap-2`}>
      <Button size="sm" onClick={() => onCut(UPPER)}>
        {p(state.cut[UPPER] ? "mend_upper" : "cut_upper")}
      </Button>
      <Button size="sm" onClick={() => onCut(LOWER)}>
        {p(state.cut[LOWER] ? "mend_lower" : "cut_lower")}
      </Button>
      <Button size="sm" disabled={finished(state)} onClick={onEnd}>
        {p("end")}
      </Button>
    </div>
  );
}

function PacketsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.packets.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(() => from(start));
  const [speed, setSpeed] = useState<Speed>(0.05);
  const { state } = clock;
  const setup = state.setup;
  const done = finished(state);

  // A frame moves the pieces only, never the setup, so a number being typed stays as it is.
  useFrameLoop(running && !done, (dt) => setClock((was) => further(was, 1000 * speed * dt)));

  /** Every change of the setting sends the picture anew, over the lines as they are. */
  const change = (some: Partial<Setup>) =>
    setClock((was) => from({ ...was.state.setup, ...some }, cutLines(was.state)));
  const cut = (line: number) => {
    setClock((was) => ({ ...was, state: toggle(was.state, line) }));
    setRunning(true);
  };

  // A check case's "Set it up": its chance, its window and its cut lines.
  useCheckSetting("packets", (setting) => {
    const lines = String(setting.cut ?? "")
      .split(" ")
      .filter(Boolean)
      .map(Number);
    const asked = {
      loss_percent: settingNumber(setting, "loss_percent", setup.loss_percent),
      most: settingNumber(setting, "most", setup.most),
      seed: settingNumber(setting, "seed", setup.seed),
    };
    setClock(from(asked, lines));
    return true;
  });

  const chart = useMemo(() => <WindowChart state={state} />, [state]);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !done}
            started={state.time > 0}
            disabled={done}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => change({})} onRunningChange={setRunning} />
          <IconAction
            icon={Dices}
            label={p("dice")}
            disabled={setup.loss_percent === 0}
            onClick={() => {
              change({ seed: (setup.seed + 1) % 1_000_000 });
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <NetButtons
          state={state}
          onCut={cut}
          onEnd={() => setClock((was) => ({ state: advance(was.state, LONGEST_MS), rest: 0 }))}
        />
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <NetView state={state} now={state.time + (done ? 0 : clock.rest)} onCut={cut} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            {chart}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.packets.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status state={state} />
          <PacketsSliders setup={setup} onChange={change} />
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("speed")}
            labelOf={(s) => `1/${Math.round(1 / s)}`}
          />
          <PacketsTiles state={state} />
        </div>
      </div>
    </WidgetCard>
  );
}
