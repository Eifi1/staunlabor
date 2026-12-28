import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FpuRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fpu";
import { ExhibitFrame } from "./exhibit-frame";
import { FpuComputed, FpuModel, FpuTrick } from "./fpu-sections";
import { ChainView, SharesChart } from "./fpu-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_SWINGS, run, STRONGEST, type Chain, type FpuFigures } from "./simulate/fpu";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.fpu",
  widest: {
    "scene.swing": { value: "000" },
    "play.status.leads": { swing: "000", first: "000" },
    "play.status.out": { swing: "000", first: "00" },
    "play.status.back": { first: "00" },
  },
};

/** Many swings one after the other, or a single one slowly. */
type Pace = "fast" | "slow";
/** Swings that go by in a second of the drawing. */
const SWINGS_S: Record<Pace, number> = { fast: 8, slow: 0.25 };
/** The overview's loop: it opens with the energy on its way over and runs past the return. */
const PREVIEW = { from: 60, to: 160 } as const;

const within = (value: number, most: number) => Math.min(most, Math.max(0, value));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.fpu.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The vibration that comes back (`experiments.fpu`): a row of masses between springs not quite in proportion, let go as one arc, and who
 * holds how much of its energy for 400 swings, from the browser port (`simulate/fpu.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FpuPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fpu as FpuRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="fpu"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fpu.at.chain")}</p>
          <p>{t("experiments.fpu.at.expected")}</p>
        </>
      }
      whatHappens={<FpuModel />}
      computed={<FpuComputed />}
      sweetSpot={<FpuTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FpuPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The row's swings, one after the other, for the overview. */
export function FpuPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fpu as FpuRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Chain } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  const track = useMemo(() => run(start, PREVIEW.to), [start]);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt * SWINGS_S.fast) % PREVIEW.to));
  return <ChainView chain={start} track={track} clock={clock} slow={false} />;
}

/** What the line above the controls says of the present swing. */
function useStatus(chain: Chain, shown: FpuFigures, swing: number): string {
  const { p, n } = useWords();
  const at = n(swing, 0);
  const first = n(100 * shown.first, 0);
  if (chain.strength === 0) return p("status.even", { swing: at });
  if (swing === 0) return p("status.start");
  if (shown.return_swing !== null && shown.return_share !== null) {
    return p("status.back", {
      swing: at,
      back: n(shown.return_swing, 0),
      share: n(100 * shown.return_share, 0),
      first,
    });
  }
  if (shown.strongest === 1) return p("status.leads", { swing: at, first });
  return p("status.out", { swing: at, first, other: n(shown.strongest, 0), most: n(100 * shown.strongest_share, 0) });
}

function FpuTiles({ shown }: { shown: FpuFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "first", label: p("first_tile"), value: 100 * shown.first, digits: 0, unit: "%" },
        { key: "lowest", label: p("lowest_tile"), value: 100 * shown.lowest, digits: 0, unit: "%" },
        {
          key: "second",
          label: p("second_tile"),
          value: 100 * shown.second_most,
          digits: 0,
          unit: "%",
          note: p("at_swing", { swing: n(shown.second_swing, 0) }),
        },
        {
          key: "holders",
          label: p("holders_tile"),
          value: shown.holders,
          digits: 0,
          note: p("even_note", { share: n(100 * shown.even, 1) }),
        },
        {
          key: "back",
          label: p("back_tile"),
          value: shown.return_swing,
          digits: 0,
          note: shown.return_share === null ? p("not_yet") : p("back_note", { share: n(100 * shown.return_share, 0) }),
        },
        { key: "toda", label: p("toda_tile"), value: shown.toda_swings, digits: 0 },
        { key: "energy", label: p("energy_tile"), value: shown.energy, digits: 4 },
      ]}
    />
  );
}

/** How far the springs deviate from proportion, how many, how the time is stepped, and which swing one looks at. */
function FpuControls({
  chain,
  swing,
  onChain,
  onSwing,
}: {
  chain: Chain;
  swing: number;
  onChain: (next: Chain) => void;
  onSwing: (next: number) => void;
}) {
  const { p, n } = useWords();
  return (
    <>
      <SliderField
        label={p("strength")}
        unit=""
        value={chain.strength}
        min={0}
        max={STRONGEST[chain.springs]}
        step={0.05}
        digits={2}
        marks={[0.25]}
        hint={p("strength_hint")}
        onChange={(v) => onChain({ ...chain, strength: within(v, STRONGEST[chain.springs]) })}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={() => onSwing(swing)}>
        <SliderField
          label={p("swing")}
          unit=""
          value={swing}
          min={0}
          max={MOST_SWINGS}
          step={1}
          digits={0}
          marks={[146]}
          hint={p("swing_hint")}
          onChange={(v) => onSwing(Math.round(within(v, MOST_SWINGS)))}
        />
      </div>
      <ToggleGroup
        label={p("springs")}
        labelPlacement="above"
        size="sm"
        value={String(chain.springs)}
        onChange={(v: string) => {
          const springs = v === "16" ? 16 : 32;
          onChain({ ...chain, springs, strength: within(chain.strength, STRONGEST[springs]) });
        }}
        options={[16, 32].map((many) => ({ value: String(many), label: n(many, 0) }))}
      />
      <ToggleGroup
        label={p("method")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={chain.method}
        onChange={(v: string) => onChain({ ...chain, method: v === "maniac" ? "maniac" : "fine" })}
        options={(["fine", "maniac"] as const).map((key) => ({ value: key, label: p(`method_${key}`) }))}
      />
    </>
  );
}

function FpuPlay({ start }: { start: Chain }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [chosen, setChain] = useState<Chain>(start);
  const [pace, setPace] = useState<Pace>("fast");
  const [clock, setClock] = useState(0);
  // Four hundred swings take some hundredths of a second, on a phone more: the slider goes first.
  const chain = useDeferredValue(chosen);
  const track = useMemo(() => run(chain, MOST_SWINGS), [chain]);
  const swing = Math.floor(clock);
  const shown = useMemo(() => figures(chain, track, swing), [chain, track, swing]);
  const says = useStatus(chain, shown, swing);
  useFrameLoop(running, (dt) => {
    const next = Math.min(MOST_SWINGS, clock + dt * SWINGS_S[pace]);
    setClock(next);
    if (next === MOST_SWINGS) setRunning(false);
  });

  // A check case's "Set it up": its chain, standing at the case's swing.
  useCheckSetting("fpu", (setting) => {
    setChain({
      springs: settingNumber(setting, "springs", chosen.springs) === 16 ? 16 : 32,
      strength: settingNumber(setting, "strength", chosen.strength),
      method: setting.method === "maniac" ? "maniac" : "fine",
    });
    setClock(settingNumber(setting, "swings", 0));
    setPace("fast");
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={clock > 0}
            onRunningChange={(on: boolean) => {
              // At the end of the run, "Run" begins it anew.
              if (on && clock >= MOST_SWINGS) setClock(0);
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("pace")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pace}
            onChange={(v: string) => setPace(v === "slow" ? "slow" : "fast")}
            options={(["fast", "slow"] as const).map((key) => ({ value: key, label: p(`pace_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ChainView chain={chain} track={track} clock={clock} slow={pace === "slow"} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${pace}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SharesChart track={track} swing={swing} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fpu.shares.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{says}</StatusLine>
          <FpuControls
            chain={chosen}
            swing={swing}
            onChain={setChain}
            onSwing={(next) => {
              setClock(next);
              setRunning(false);
            }}
          />
          <FpuTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
