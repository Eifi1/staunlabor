import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BlockchainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BlockchainComputed, BlockchainModel, BlockchainTrick } from "./blockchain-sections";
import { ChainView, RaceChart, type Working } from "./blockchain-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blockchain";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ENTRIES,
  figures,
  FINGERPRINT_BITS,
  LEAST_SHARE,
  MOST_BEHIND,
  MOST_BITS,
  MOST_SHARE,
  stages,
  type Block,
  type Setup,
} from "./simulate/blockchain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Say = (key: string, o?: Record<string, string>) => string;

/** The forger here makes so many tries a second, and is at a block at least as long as so many take. */
const TRIES_PER_S = 1000;
const FEWEST_SHOWN = 700;
/** Run with nothing forged yet: he takes this entry. The preview's too. */
const FIRST_FORGED = 2;
/** The preview: the chain whole, forged, then a block made anew every so many seconds, and a rest, s. */
const PREVIEW = { whole: 1.5, forged: 2, block: 1.6, rest: 4 };
/** Below this a chance is only said to be smaller. */
const LEAST_CHANCE = 1e-6;

/**
 * The chain of blocks (`experiments.blockchain`): five entries of a cash book, each block naming the fingerprint of the one before; an
 * entry forged, the crack it makes, the blocks made anew one by one until the crack has left the chain, and the forger's race against
 * everybody else. All from the browser port (`simulate/blockchain.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults; nothing is stored or sent.
 */
export function BlockchainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.blockchain as BlockchainRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="blockchain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blockchain.at.book")}</p>
          <p>{t("experiments.blockchain.at.here")}</p>
        </>
      }
      whatHappens={<BlockchainModel />}
      computed={<BlockchainComputed />}
      sweetSpot={<BlockchainTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlockchainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** An entry forged and the crack driven out of the chain, again and again, for the overview. */
export function BlockchainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((before) => before + dt));
  const start = defaults.data?.blockchain as BlockchainRequest | undefined;
  const bits = start?.bits;
  const chains = useMemo(() => (bits === undefined ? null : stages({ bits, altered: FIRST_FORGED })), [bits]);
  if (!chains) return <PreviewPending />;
  const last = chains.length - 1;
  const begun = PREVIEW.whole + PREVIEW.forged;
  const within = clock % (begun + (last - 1) * PREVIEW.block + PREVIEW.rest);
  const mended = Math.max(0, Math.floor((within - begun) / PREVIEW.block));
  const at = within < PREVIEW.whole ? 0 : Math.min(last, 1 + mended);
  return <ChainView chain={chains[at]} forged={at > 0 ? FIRST_FORGED : 0} end={chains[0][ENTRIES.length - 1].own} />;
}

/** The chain's state: what the reader set, how many blocks the forger has made anew, and his tries at the next one. */
function useChain(start: BlockchainRequest) {
  const [setup, setSetup] = useState<Setup>(start);
  const [mended, setMended] = useState(0);
  const [tried, setTried] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const { bits, altered } = setup;
  const chains = useMemo(() => stages({ bits, altered }), [bits, altered]);
  // chains[0] is the untouched one, chains[1] the forged one, chains[1 + m] that with m blocks made anew.
  const most = altered > 0 ? chains.length - 2 : 0;
  const done = altered > 0 && mended === most;

  /** The block he makes as his `m`-th, from 0, as it will stand. */
  const making = (m: number): Block => chains[m + 2][altered - 1 + m];

  useFrameLoop(running, (dt) => {
    let at = mended;
    let left = tried + dt * TRIES_PER_S;
    while (at < most && left >= Math.max(FEWEST_SHOWN, making(at).nonce + 1)) {
      left -= Math.max(FEWEST_SHOWN, making(at).nonce + 1);
      at += 1;
    }
    setMended(at);
    setTried(at < most ? left : 0);
    if (at >= most) setRunning(false);
  });

  const again = () => {
    setRunning(false);
    setMended(0);
    setTried(0);
  };
  /** Another chain begins untouched by the forger's work; his race does not touch the chain. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    if ("bits" in next || "altered" in next) again();
  };
  const run = (go: boolean) => {
    if (go && altered === 0) change({ altered: FIRST_FORGED });
    if (go && done) again();
    setRunning(go);
  };
  /** The next block made anew at once. */
  const step = () => {
    setRunning(false);
    setTried(0);
    setMended(Math.min(most, mended + 1));
  };
  const working: Working | null =
    tried > 0 && mended < most
      ? { number: altered + mended, nonce: Math.min(Math.floor(tried), making(mended).nonce) }
      : null;
  return {
    setup,
    change,
    worth: figures(setup, chains),
    chain: chains[altered > 0 ? 1 + mended : 0],
    end: chains[0][ENTRIES.length - 1].own,
    /** His tries at the blocks made anew so far. */
    spent: Array.from({ length: mended }, (_, m) => making(m).nonce + 1).reduce((sum, tries) => sum + tries, 0),
    working,
    begun: mended > 0 || tried > 0,
    done,
    running,
    setRunning,
    run,
    step,
    /** The forgery undone. */
    undo: () => change({ altered: 0 }),
  };
}
type ChainState = ReturnType<typeof useChain>;

/** What the reader is told of the chain as it stands: from its blocks, so that it holds at every setting. */
function statusOf(p: Say, { setup, chain, end, spent, working }: ChainState, count: (value: number) => string): string {
  if (working) return p("status.working", { block: count(working.number), tries: count(working.nonce + 1) });
  const idle = chain.findIndex((block) => !block.worked);
  if (idle >= 0) return p("status.idle", { block: count(idle + 1) });
  const crack = chain.findIndex((block) => !block.linked);
  if (crack >= 0) return p("status.crack", { block: count(crack + 1), old: count(crack) });
  if (chain[chain.length - 1].own === end) return p("status.whole");
  // Nothing names the last block, and without zeros it fits at once: there never was a crack to mend.
  if (setup.bits === 0 && setup.altered === ENTRIES.length) return p("status.last");
  return p("status.forged", { tries: count(spent) });
}

/** How likely the forger is to draw level, in a sentence. */
function raceOf(p: Say, { setup, worth }: ChainState, locale: string): string {
  const values = {
    share: formatNumber(100 * setup.share, 0, locale),
    blocks: formatNumber(setup.behind, 0, locale),
  };
  if (setup.behind === 0) return p("race.level");
  if (setup.share >= 0.5) return p("race.sure", values);
  const percent = 100 * worth.chance;
  if (worth.chance < LEAST_CHANCE) {
    return p("race.below", { ...values, chance: formatNumber(100 * LEAST_CHANCE, 4, locale) });
  }
  const digits = percent >= 10 ? 1 : Math.min(5, 1 - Math.floor(Math.log10(percent)));
  return p("race.chance", { ...values, chance: formatNumber(percent, digits, locale) });
}

/** How much work a block takes, and the race: the forger's share and the others' blocks. */
function Sliders({ setup, change }: { setup: Setup; change: ChainState["change"] }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.blockchain.play.${key}`);
  const whole = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));
  return (
    <>
      <SliderField
        label={p("bits")}
        unit="bit"
        value={setup.bits}
        min={0}
        max={MOST_BITS}
        step={1}
        digits={0}
        hint={p("bits_hint")}
        onChange={(v) => change({ bits: whole(v, 0, MOST_BITS) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={Math.round(100 * setup.share)}
        min={Math.round(100 * LEAST_SHARE)}
        max={Math.round(100 * MOST_SHARE)}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("share_hint")}
        onChange={(v) => change({ share: whole(v, 100 * LEAST_SHARE, 100 * MOST_SHARE) / 100 })}
      />
      <SliderField
        label={p("behind")}
        unit=""
        value={setup.behind}
        min={0}
        max={MOST_BEHIND}
        step={1}
        digits={0}
        hint={p("behind_hint")}
        onChange={(v) => change({ behind: whole(v, 0, MOST_BEHIND) })}
      />
    </>
  );
}

function BlockchainPlay({ start }: { start: BlockchainRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const state = useChain(start);
  const { setup, change, worth, chain, end, spent, working, begun, done, running, setRunning, run, step, undo } = state;
  const p: Say = (key, o) => t(`experiments.blockchain.play.${key}`, o);
  const count = (value: number) => formatNumber(value, 0, locale);

  // A check case's "Set it up": the zeros asked for, the entry forged, the race.
  useCheckSetting("blockchain", (setting) => {
    change({
      bits: settingNumber(setting, "bits", setup.bits),
      altered: settingNumber(setting, "altered", setup.altered),
      share: settingNumber(setting, "share", setup.share),
      behind: settingNumber(setting, "behind", setup.behind),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={begun && !done} onRunningChange={run} />
          <RestartButton onClick={undo} onRunningChange={setRunning} disabled={setup.altered === 0} />
          <Button size="sm" variant="secondary" disabled={setup.altered === 0 || done} onClick={step}>
            {p("step")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("altered")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(setup.altered)}
            onChange={(entry: string) => change({ altered: Number(entry) })}
            options={[0, ...ENTRIES.map((_, k) => k + 1)].map((entry) => ({
              value: String(entry),
              label: entry === 0 ? p("none") : count(entry),
            }))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, state, count)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <ChainView chain={chain} forged={setup.altered} end={end} working={working} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <RaceChart share={setup.share} behind={setup.behind} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.blockchain.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} change={change} />
          <p className="text-sm font-medium text-primary" data-testid="race">
            {raceOf(p, state, locale)}
          </p>
          <Figures
            tiles={[
              { key: "mean", label: p("tries_mean"), value: worth.tries_mean, digits: 0 },
              { key: "remake", label: p("to_remake"), value: worth.to_remake, digits: 0 },
              { key: "spent", label: p("spent"), value: spent, digits: 0 },
              { key: "all", label: p("tries_forged"), value: worth.tries_forged, digits: 0 },
              {
                key: "turned",
                label: p("bits_turned", { all: count(FINGERPRINT_BITS) }),
                value: worth.bits_turned,
                digits: 0,
                unit: "bit",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
