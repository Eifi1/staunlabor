import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StepForward } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PrimesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/primes";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { EuclidCard } from "./primes-list";
import { PrimesComputed, PrimesModel, PrimesTrick } from "./primes-sections";
import { TableView } from "./primes-views";
import {
  checkTable,
  LEAST_COLUMNS,
  LEAST_HIGHEST,
  logIntegral,
  MOST_COLUMNS,
  MOST_HIGHEST,
  sieve,
  type Sieve,
} from "./simulate/primes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the table, the numbers taken in their order and
 *  the one asked for last, the number the slider holds, and the list. */
interface Setup {
  highest: number;
  columns: number;
  taken: readonly number[];
  latest: number | null;
  pick: number;
  primes: readonly number[];
}

/** Running, a number is taken every so many seconds; the preview rests at the end for two of them. */
const BEAT_S = 1.2;
const PREVIEW_BEAT_S = 1.5;
const PREVIEW_HOLD = 2;

function startOf(start: PrimesRequest): Setup {
  checkTable(start);
  return { ...start, taken: [], latest: null, pick: 7 };
}

/** The setup with one more number taken; one taken before is only named again. */
const taking = (setup: Setup, k: number): Setup => ({
  ...setup,
  taken: setup.taken.includes(k) ? setup.taken : [...setup.taken, k],
  latest: k,
});

/** "2,3,5" as a check case writes its numbers. */
const listed = (text: unknown): number[] =>
  typeof text === "string" ? text.split(",").filter(Boolean).map(Number) : [];

/** The setup a check case asks for: its table and what has been taken, or its list. */
function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  if (setting.primes !== undefined) return { ...setup, primes: listed(setting.primes) };
  const taken = listed(setting.taken);
  return {
    ...setup,
    highest: settingNumber(setting, "highest", setup.highest),
    columns: settingNumber(setting, "columns", setup.columns),
    taken,
    latest: taken.at(-1) ?? null,
  };
}

/**
 * The sieve of primes (`experiments.primes`): a table whose numbers the reader
 * takes to strike out their multiples, in order or not, until only primes are
 * left; and a list of primes of which Euclid's product plus one shows what it
 * lacks, from the browser port (`simulate/primes.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PrimesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.primes as PrimesRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="primes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.primes.at.table")}</p>
          <p>{t("experiments.primes.at.left")}</p>
          <p>{t("experiments.primes.at.history")}</p>
        </>
      }
      whatHappens={<PrimesModel />}
      computed={<PrimesComputed />}
      sweetSpot={<PrimesTrick />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SievePlay setup={setup} onSetup={setSetup} />
          <EuclidCard
            primes={setup.primes}
            start={start.primes}
            onPrimes={(primes) => setSetup({ ...setup, primes })}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The table sieved in order, over and over, for the overview. */
export function PrimesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.primes as PrimesRequest | undefined;
  return start ? <PreviewSieve setup={startOf(start)} paused={paused} /> : <PreviewPending />;
}

function PreviewSieve({ setup, paused }: { setup: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  // Every state on the way, from nothing taken to only primes left.
  const stages = [setup];
  while (!sieve(setup.highest, stages[stages.length - 1].taken).done) {
    const last = stages[stages.length - 1];
    stages.push(taking(last, sieve(last.highest, last.taken).next));
  }
  const beat = Math.floor(clock / PREVIEW_BEAT_S) % (stages.length + PREVIEW_HOLD);
  const now = stages[Math.min(beat, stages.length - 1)];
  return <TableView shown={sieve(now.highest, now.taken)} columns={now.columns} latest={now.latest} />;
}

/** What the last number taken did, and what comes next. */
function useStatus(setup: Setup, shown: Sieve): string {
  const { t } = useTranslation();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.primes.play.status.${key}`, values);
  const { highest, latest: k, taken } = setup;
  const count = k === null ? 0 : shown.fresh[taken.indexOf(k)];
  const kind = k === null ? "start" : 2 * k > highest ? "beyond" : count === 0 ? "none" : "struck";
  // Where the latest number no longer stands on a shorter table, only what comes next is said.
  const did = k === null && taken.length > 0 ? "" : s(kind, { k: String(k), count: String(count) });
  const then = shown.done
    ? s("done", { highest: String(highest), count: String(shown.left) })
    : s("next", { next: String(shown.next) });
  return `${did} ${then}`.trim();
}

function SievePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.primes.play.${key}`);
  const { highest, columns, taken, latest } = setup;
  const shown = sieve(highest, taken);
  const { running, setRunning } = useRunning({ initially: false });
  const [waited, setWaited] = useState(0);
  const active = running && !shown.done;
  const next = () => onSetup(taking(setup, shown.next));
  useFrameLoop(active, (dt) => {
    if (waited + dt < BEAT_S) return setWaited(waited + dt);
    setWaited(0);
    next();
    // At the end it stops for good, or a longer table would set it off again by itself.
    if (sieve(highest, [...taken, shown.next]).done) setRunning(false);
  });
  useCheckSetting("primes", (setting) => {
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });
  /** Start with a number at once, from the beginning if all is done. */
  const run = (on: boolean) => {
    setWaited(0);
    setRunning(on);
    if (on) onSetup(shown.done ? taking({ ...setup, taken: [] }, 2) : taking(setup, shown.next));
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={active} onRunningChange={run} started={taken.length > 0 && !shown.done} />
          <RestartButton
            disabled={taken.length === 0}
            onClick={() => {
              setRunning(false);
              onSetup({ ...setup, taken: [], latest: null });
            }}
          />
          <IconAction icon={StepForward} variant="secondary" label={p("next")} disabled={shown.done} onClick={next} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TableView
              shown={shown}
              columns={columns}
              latest={latest}
              onTake={(k) => onSetup({ ...taking(setup, k), pick: Math.min(k, Math.floor(highest / 2)) })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SieveControls setup={setup} shown={shown} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What has been done, the table's two sizes, a number to take and the figures. */
function SieveControls({ setup, shown, onSetup }: { setup: Setup; shown: Sieve; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.primes.play.${key}`, values);
  const { highest, columns, pick } = setup;
  const resize = (value: number) => {
    const end = whole(value, LEAST_HIGHEST, MOST_HIGHEST);
    const taken = setup.taken.filter((k) => k <= end);
    const latest = setup.latest !== null && setup.latest <= end ? setup.latest : null;
    onSetup({ ...setup, highest: end, taken, latest, pick: Math.min(pick, Math.floor(end / 2)) });
  };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useStatus(setup, shown)}
      </p>
      <SliderField
        label={p("highest")}
        unit=""
        value={highest}
        min={LEAST_HIGHEST}
        max={MOST_HIGHEST}
        step={10}
        digits={0}
        marks={[100]}
        onChange={resize}
      />
      <SliderField
        label={p("columns")}
        unit=""
        value={columns}
        min={LEAST_COLUMNS}
        max={MOST_COLUMNS}
        step={1}
        digits={0}
        marks={[6, 10]}
        hint={p("columns_hint")}
        onChange={(value) => onSetup({ ...setup, columns: whole(value, LEAST_COLUMNS, MOST_COLUMNS) })}
      />
      <SliderField
        label={p("pick")}
        unit=""
        value={pick}
        min={2}
        max={Math.floor(highest / 2)}
        step={1}
        digits={0}
        onChange={(value) => onSetup({ ...setup, pick: whole(value, 2, Math.floor(highest / 2)) })}
      />
      <Button variant="secondary" size="sm" onClick={() => onSetup(taking(setup, pick))}>
        {p("strike")}
      </Button>
      <SieveFigures highest={highest} shown={shown} />
    </>
  );
}

/** A typed number brought onto the slider's range. */
const whole = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));

/** How many are left, how many of them are certain, the twins, and the estimate. */
function SieveFigures({ highest, shown }: { highest: number; shown: Sieve }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.primes.play.${key}`, values);
  const below = formatNumber(shown.next ** 2, 0, locale);
  return (
    <Figures
      tiles={[
        { key: "left", label: p("left"), value: shown.left, digits: 0, note: p("left_note") },
        {
          key: "sure",
          label: p("sure"),
          value: shown.sure,
          digits: 0,
          note: shown.done ? p("sure_all") : p("sure_note", { below }),
        },
        { key: "twins", label: p("twins"), value: shown.twins, digits: 0, note: p("twins_note") },
        {
          key: "guess",
          label: p("guess"),
          value: logIntegral(highest),
          digits: 0,
          note: p("guess_note", { highest: String(highest) }),
        },
      ]}
    />
  );
}
