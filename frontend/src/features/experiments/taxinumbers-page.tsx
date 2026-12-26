import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Shuffle } from "lucide-react";
import { Button, Input, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TaxinumbersRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/taxinumbers";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  FLEET_HIGH,
  FLEET_LOW,
  MOST_NUMBER,
  MOST_SEEN,
  TOWNS,
  TRIAL_HIGH,
  TRIAL_LOW,
  exact,
  fleet,
  reading,
  sightings,
  trial,
  type Reading,
} from "./simulate/taxinumbers";
import { SIDE } from "./stage";
import { TaxinumbersComputed, TaxinumbersModel, TaxinumbersTrick } from "./taxinumbers-sections";
import { FleetView, TownsView } from "./taxinumbers-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: a taxi every so often, then the answer, held until the next town; it opens on the answer. */
const PREVIEW = { every_s: 0.8, seen: 5, cycle_s: 9, start_s: 4.8 } as const;

const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));

/** The numbers in a typed text, each once: null for an empty one, "wrong" for one the rule cannot read. */
function typed(text: string): number[] | "wrong" | null {
  const words = text.split(/[\s,;，、；]+/).filter((word) => word !== "");
  if (words.length === 0) return null;
  const numbers = [...new Set(words.map((word) => (/^\d+$/.test(word) ? Number(word) : 0)))];
  const fine = numbers.length <= MOST_SEEN && numbers.every((number) => number >= 1 && number <= MOST_NUMBER);
  return fine ? numbers : "wrong";
}

/** The taxis seen: in the hidden town, or typed by the reader, whose town nobody knows. */
interface Seen {
  numbers: number[];
  read: Reading;
  fleet: number | null;
}

/**
 * How many are there, if one saw five? (`experiments.taxinumbers`): a town with an unknown number of taxis, numbered from 1;
 * the reader meets a few, guesses, and asks for the answer; or types numbers of their own. Then four rules side by side in a
 * thousand towns whose size is known. Everything from the browser port (`simulate/taxinumbers.ts`, held to the engine by
 * `simulate.test.ts`). No route.
 */
export function TaxinumbersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.taxinumbers;
  const [here, setHere] = useState<TaxinumbersRequest | null>(null);
  const [text, setText] = useState("");
  // Held anew in every town, unlike other pages' answers: each town is a question of its own.
  const [shown, setShown] = useState(false);
  const setup = here ?? data ?? null;
  const own = useMemo(() => typed(text), [text]);
  const seed = setup?.seed;
  const count = setup?.seen;
  const seen = useMemo<Seen | null>(() => {
    if (own !== null && own !== "wrong") return { numbers: own, read: reading(own), fleet: null };
    if (seed === undefined || count === undefined) return null;
    const numbers = sightings(seed, count);
    return { numbers, read: reading(numbers), fleet: fleet(seed) };
  }, [own, seed, count]);
  // A case's "Set it up": numbers typed, or the thousand towns.
  useCheckSetting("taxinumbers", (asked) => {
    if (!setup) return false;
    if (typeof asked.numbers === "string") setText(asked.numbers);
    setHere({
      ...setup,
      taxis: settingNumber(asked, "taxis", setup.taxis),
      met: settingNumber(asked, "met", setup.met),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="taxinumbers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.taxinumbers.at.town")}</p>
          <p>{t("experiments.taxinumbers.at.question")}</p>
        </>
      }
      whatHappens={<TaxinumbersModel />}
      computed={<TaxinumbersComputed />}
      sweetSpot={
        seen && setup ? <TaxinumbersTrick numbers={seen.numbers} read={seen.read} taxis={setup.taxis} /> : null
      }
    >
      {!setup || !seen ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <TownCard
            setup={setup}
            seen={seen}
            text={text}
            wrong={own === "wrong"}
            held={{ shown: shown || seen.fleet === null, show: () => setShown(true) }}
            onSetup={setHere}
            onText={setText}
            onTown={() => {
              setHere({ ...setup, seed: (setup.seed + 1) >>> 0 });
              setText("");
              setShown(false);
            }}
          />
          <TownsCard setup={setup} onSetup={setHere} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The hidden town: the taxis met, the reader's guess, the answer once asked for. */
function TownCard({
  setup,
  seen,
  text,
  wrong,
  held,
  onSetup,
  onText,
  onTown,
}: {
  setup: TaxinumbersRequest;
  seen: Seen;
  text: string;
  wrong: boolean;
  held: Held;
  onSetup: (next: TaxinumbersRequest) => void;
  onText: (next: string) => void;
  onTown: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.taxinumbers.play.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  const own = seen.fleet === null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={own || setup.seen >= MOST_SEEN}
            onClick={() => onSetup({ ...setup, seen: Math.min(MOST_SEEN, setup.seen + 1) })}
          >
            <Plus className="size-4" aria-hidden />
            {p("more")}
          </Button>
          <IconAction icon={Shuffle} label={p("town")} variant="secondary" onClick={onTown} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <FleetView
              numbers={seen.numbers}
              read={seen.read}
              guess={own ? null : setup.guess}
              shown={held.shown}
              fleet={seen.fleet}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, n, seen, setup.guess, held.shown)}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("guess")}
            unit=""
            value={setup.guess}
            min={FLEET_LOW}
            max={FLEET_HIGH}
            step={1}
            digits={0}
            disabled={own}
            onChange={(v) => onSetup({ ...setup, guess: whole(v, FLEET_LOW, FLEET_HIGH) })}
          />
          <SliderField
            label={p("seen")}
            unit=""
            value={setup.seen}
            min={1}
            max={MOST_SEEN}
            step={1}
            digits={0}
            disabled={own}
            onChange={(v) => onSetup({ ...setup, seen: whole(v, 1, MOST_SEEN) })}
          />
          <Input
            label={p("own")}
            value={text}
            hint={p("own_hint")}
            error={wrong ? p("own_wrong", { most: n(MOST_SEEN), highest: String(MOST_NUMBER) }) : undefined}
            onChange={(e) => onText(e.target.value)}
          />
          <TownFigures seen={seen} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the line under the drawing says. */
function statusOf(
  p: (key: string, values?: Record<string, string>) => string,
  n: (value: number) => string,
  { numbers, read, fleet: taxis }: Seen,
  guess: number,
  shown: boolean,
): string {
  const estimate = Math.round(read.estimate);
  const met = { seen: n(numbers.length), largest: n(read.largest) };
  if (taxis === null) return p("status.own", { ...met, estimate: n(estimate) });
  if (shown) {
    const off = { yours: n(Math.abs(guess - taxis)), rule: n(Math.abs(estimate - taxis)) };
    return p("status.shown", { fleet: n(taxis), ...off });
  }
  return p(guess < read.largest ? "status.low" : "status.start", met);
}

/** The town's figures; what the rule says and the town's own number held back until asked for. */
function TownFigures({ seen, held }: { seen: Seen; held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = (key: string) => t(`experiments.taxinumbers.figures.${key}`);
  const { read } = seen;
  const out = !held.shown;
  return (
    <>
      <Figures
        tiles={[
          { key: "largest", label: f("largest"), value: read.largest, digits: 0 },
          { key: "gap", label: f("gap"), value: read.gap, digits: 0, held: out },
          { key: "estimate", label: f("estimate"), value: read.estimate, digits: 0, held: out },
          ...(seen.fleet === null
            ? []
            : [{ key: "fleet", label: f("fleet"), value: seen.fleet, digits: 0, held: out }]),
          { key: "limit", label: f("limit"), value: read.limit, digits: 0, held: out },
        ]}
      />
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">
          {t("experiments.taxinumbers.play.limit", { limit: formatNumber(read.limit, 0, locale) })}
        </p>
      </HeldAnswer>
    </>
  );
}

/** A thousand towns whose size is known, and what four rules guess in each. */
function TownsCard({ setup, onSetup }: { setup: TaxinumbersRequest; onSetup: (next: TaxinumbersRequest) => void }) {
  const { t } = useTranslation();
  const { taxis, met, seed } = setup;
  const q = (key: string) => t(`experiments.taxinumbers.towns.${key}`);
  const towns = useMemo(() => trial(taxis, met, seed), [taxis, met, seed]);
  return (
    <WidgetCard title={q("title")} hint={q("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <TownsView taxis={taxis} towns={towns} />
            <figcaption className="text-center text-caption text-muted">{q("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={q("taxis")}
            unit=""
            value={taxis}
            min={TRIAL_LOW}
            max={TRIAL_HIGH}
            step={10}
            digits={0}
            onChange={(v) => onSetup({ ...setup, taxis: whole(v, TRIAL_LOW, TRIAL_HIGH) })}
          />
          <SliderField
            label={q("met")}
            unit=""
            value={met}
            min={1}
            max={MOST_SEEN}
            step={1}
            digits={0}
            onChange={(v) => onSetup({ ...setup, met: whole(v, 1, MOST_SEEN) })}
          />
          <Figures
            tiles={[
              { key: "miss", label: q("miss"), value: exact(taxis, met)[3].miss, digits: 0 },
              {
                key: "impossible",
                label: q("impossible"),
                value: (100 * towns.impossible) / TOWNS,
                digits: 1,
                unit: "%",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** A town's taxis coming by one after the other, then the rule and the town's own number, then the next town. */
export function TaxinumbersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const seed = defaults.data?.taxinumbers.seed;
  const clock = useRef<number>(PREVIEW.start_s);
  const [time, setTime] = useState<number>(PREVIEW.start_s);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  if (seed === undefined) return <PreviewPending />;
  const town = Math.floor(time / PREVIEW.cycle_s);
  const into = time - town * PREVIEW.cycle_s;
  const at = (seed + town) >>> 0;
  const numbers = sightings(at, Math.min(PREVIEW.seen, 1 + Math.floor(into / PREVIEW.every_s)));
  return (
    <FleetView
      numbers={numbers}
      read={reading(numbers)}
      guess={null}
      shown={into >= PREVIEW.every_s * PREVIEW.seen}
      fleet={fleet(at)}
    />
  );
}
