import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BenfordRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BenfordComputed, BenfordModel, BenfordTrick } from "./benford-sections";
import { DigitsView } from "./benford-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/benford";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DATA,
  GROUPS,
  LEVEL,
  significand,
  tally as count,
  values as numbersOf,
  type BenfordData,
  type Setup,
  type Tally,
} from "./simulate/benford";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's ranges: the powers of two, the street's houses, the stick's breaks, a change of unit. */
const POWERS: readonly [number, number] = [1, 1000];
const HOUSES: readonly [number, number] = [1, 2000];
const BREAKS: readonly [number, number] = [1, 10];
const FACTOR: readonly [number, number] = [1, 10];
/** The preview counts the powers of two up to this many, this many a second, then holds. */
const PREVIEW_POWERS = 96;
const PREVIEW_RATE = 16;
const PREVIEW_HOLD_S = 2;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const isData = (v: unknown): v is BenfordData => typeof v === "string" && (DATA as readonly string[]).includes(v);

/** A case's "Set it up": its list and what it sets, the rest kept. */
function setupFrom(current: Setup, asked: CheckSetting): Setup {
  return {
    data: isData(asked.data) ? asked.data : current.data,
    position: settingNumber(asked, "position", current.position) === 2 ? 2 : 1,
    factor: clamp(settingNumber(asked, "factor", current.factor), FACTOR),
    group: typeof asked.group === "string" && GROUPS.includes(asked.group) ? asked.group : current.group,
    powers: Math.round(clamp(settingNumber(asked, "powers", current.powers), POWERS)),
    houses: Math.round(clamp(settingNumber(asked, "houses", current.houses), HOUSES)),
    breaks: Math.round(clamp(settingNumber(asked, "breaks", current.breaks), BREAKS)),
    seed: settingNumber(asked, "seed", current.seed) >>> 0,
  };
}

/** What the page counts: Benford's tables have no second digit and no unit. */
function counted(setup: Setup): Setup {
  return setup.data === "benford" ? { ...setup, position: 1, factor: 1 } : setup;
}

/** Each number's place on the ruler: its significand's logarithm, after the change of unit. */
function placesOf(setup: Setup): number[] {
  if (setup.data === "benford") return [];
  return numbersOf(setup)
    .filter((v) => v !== 0)
    .map((v) => Math.log10(significand(v * setup.factor)));
}

/**
 * The one comes first most often (`experiments.benford`): a list of numbers
 * from the world or made by a rule, its first or second digits counted against
 * Benford's law, in any unit, and Pearson's χ² test. Every count is the port's
 * (`simulate/benford.ts`, held to the engine by `simulate.test.ts`). No route.
 * Nothing is held: the readouts give the question's answer away no more than
 * the law drawn beside them, which the page's own text states at once.
 */
export function BenfordPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.benford;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { ...start } : null);
  useCheckSetting("benford", (asked: CheckSetting) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, asked));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="benford"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.benford.at.table")}</p>
          <p>{t("experiments.benford.at.count")}</p>
          <p>{t("experiments.benford.at.history")}</p>
        </>
      }
      whatHappens={<BenfordModel />}
      computed={<BenfordComputed />}
      sweetSpot={<BenfordTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CountCard setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The list, the place, and what the list is made of. */
function ListChoice({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.benford.play.${key}`);
  return (
    <div className="space-y-3">
      <Select
        label={p("list")}
        value={setup.data}
        onChange={(e) => isData(e.target.value) && onSetup({ ...setup, data: e.target.value })}
      >
        {DATA.map((name) => (
          <option key={name} value={name}>
            {p(`lists.${name}`)}
          </option>
        ))}
      </Select>
      {setup.data === "benford" ? (
        <Select label={p("group")} value={setup.group} onChange={(e) => onSetup({ ...setup, group: e.target.value })}>
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {t(`experiments.benford.groups.${g}`)}
            </option>
          ))}
        </Select>
      ) : (
        <ToggleGroup
          label={p("place")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={String(setup.position)}
          onChange={(v: string) => onSetup({ ...setup, position: v === "2" ? 2 : 1 })}
          options={[
            { value: "1", label: p("first") },
            { value: "2", label: p("second") },
          ]}
        />
      )}
    </div>
  );
}

/** The slider of the made lists, and the change of unit for every list of numbers. */
function ListSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.benford.play.${key}`);
  const whole = (key: "powers" | "houses" | "breaks", range: readonly [number, number]) => (
    <SliderField
      label={p(key)}
      unit=""
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={1}
      digits={0}
      hint={p(`${key}_hint`)}
      onChange={(v) => onSetup({ ...setup, [key]: Math.round(clamp(v, range)) })}
    />
  );
  if (setup.data === "benford") return null;
  return (
    <>
      {setup.data === "powers" && whole("powers", POWERS)}
      {setup.data === "houses" && whole("houses", HOUSES)}
      {setup.data === "stick" && whole("breaks", BREAKS)}
      <SliderField
        label={p("factor")}
        unit=""
        value={setup.factor}
        min={FACTOR[0]}
        max={FACTOR[1]}
        step={0.01}
        digits={3}
        log
        hint={p("factor_hint")}
        onChange={(v) => onSetup({ ...setup, factor: clamp(v, FACTOR) })}
      />
    </>
  );
}

/** What the test says, in a sentence. */
function Verdict({ shown }: { shown: Tally }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, values?: Record<string, unknown>) => t(`experiments.benford.play.verdict.${key}`, values);
  if (shown.chi2 === null || shown.p === null) return <>{v("mean")}</>;
  const values = {
    numbers: formatNumber(shown.numbers, 0, locale),
    chi2: formatNumber(shown.chi2, 2, locale),
    limit: formatNumber(shown.limit, 2, locale),
    chance: formatNumber(100 * shown.p, shown.p >= 0.1 ? 0 : 1, locale),
  };
  const fits = shown.p >= LEVEL;
  return <>{v(fits ? "fits" : shown.p < 0.001 ? "far" : "strays", values)}</>;
}

/** The figures: how many, the first and the last digit against the law, the stick's own law, the test. */
function CountFigures({ setup, shown }: { setup: Setup; shown: Tally }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = (key: string, values?: Record<string, unknown>) => t(`experiments.benford.play.figures.${key}`, values);
  const last = shown.digits.length - 1;
  const at = (d: number) => ({ digit: d, law: formatNumber(100 * shown.law[shown.digits.indexOf(d)], 1, locale) });
  return (
    <Figures
      tiles={[
        { key: "numbers", label: f("numbers"), value: shown.numbers, digits: 0 },
        { key: "first", label: f("share", at(shown.digits[0])), value: 100 * shown.shares[0], digits: 1, unit: "%" },
        {
          key: "last",
          label: f("share", at(shown.digits[last])),
          value: 100 * shown.shares[last],
          digits: 1,
          unit: "%",
        },
        ...(shown.exact
          ? [
              {
                key: "exact",
                label: f("exact", { breaks: setup.breaks, digit: shown.digits[0] }),
                value: 100 * shown.exact[0],
                digits: 1,
                unit: "%",
              },
            ]
          : []),
        { key: "chi2", label: f("chi2"), value: shown.chi2, digits: 2 },
        { key: "limit", label: f("limit"), value: shown.limit, digits: 2 },
        { key: "p", label: f("p"), value: shown.p === null ? null : 100 * shown.p, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** The list on the ruler and its digits against the law, with every control beside them. */
function CountCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.benford.play.${key}`);
  const shown = useMemo(() => count(counted(setup)), [setup]);
  const places = useMemo(() => placesOf(counted(setup)), [setup]);
  const position = counted(setup).position;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        setup.data === "stick" ? (
          <IconAction
            icon={Shuffle}
            label={p("new_sticks")}
            variant="secondary"
            onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) >>> 0 })}
          />
        ) : undefined
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ListChoice setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <DigitsView tally={shown} places={places} position={position} />
            <figcaption className="text-center text-caption text-muted">
              {p(position === 1 ? "caption" : "caption_second")}
              {shown.exact && ` ${p("caption_exact")}`}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            <Verdict shown={shown} />
          </p>
        </div>
        <div className={SIDE.column}>
          <ListSliders setup={setup} onSetup={onSetup} />
          <CountFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The powers of two counted one by one up to 96, the bars growing towards the law, held, and again. */
export function BenfordPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.benford;
  return start ? <BenfordPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function BenfordPreviewPlay({ start, paused }: { start: BenfordRequest; paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const span = PREVIEW_POWERS / PREVIEW_RATE + PREVIEW_HOLD_S;
  const into = time - Math.floor(time / span) * span;
  const powers = Math.max(1, Math.min(PREVIEW_POWERS, Math.floor(into * PREVIEW_RATE)));
  const setup: Setup = { ...start, data: "powers", position: 1, factor: 1, powers };
  return <DigitsView tally={count(setup)} places={placesOf(setup)} position={1} />;
}
