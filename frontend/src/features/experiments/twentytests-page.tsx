import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TwentytestsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twentytests";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEVELS,
  LOT,
  lot,
  MOST_SEED,
  study,
  TESTS,
  type RiskFigures,
  type Setup,
  type Study,
} from "./simulate/twentytests";
import { SIDE } from "./stage";
import { TwentytestsComputed, TwentytestsModel, TwentytestsTrick } from "./twentytests-sections";
import { LotView, StudyView, useColourName } from "./twentytests-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: colours a second, seconds with the hits alone, and with their second test. */
const PACE = { colours: 8, hits: 2, again: 2.5 } as const;

/** The study after this one, the first again after the last. */
const nextSeed = (seed: number, step = 1) => (seed + step) % (MOST_SEED + 1);

/**
 * Twenty tests, one hit (`experiments.twentytests`): sweets of many colours tested for an effect none of them has, from the
 * browser port (`simulate/twentytests.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TwentytestsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twentytests as TwentytestsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="twentytests"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twentytests.at.sweets")}</p>
          <p>{t("experiments.twentytests.at.try")}</p>
        </>
      }
      whatHappens={<TwentytestsModel />}
      computed={<TwentytestsComputed />}
      sweetSpot={<TwentytestsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TwentytestsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One study after another, colour by colour, then its hits tested again, for the overview. */
export function TwentytestsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twentytests as TwentytestsRequest | undefined;
  return start ? <TwentytestsLoop start={start} paused={paused} /> : <PreviewPending />;
}

function TwentytestsLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const testing = start.tests / PACE.colours;
  // It begins with every colour tested, so that the still shows the study whole.
  const [clock, setClock] = useState<number>(testing);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const round = testing + PACE.hits + PACE.again;
  const seed = nextSeed(start.seed, Math.floor(clock / round));
  const setup = useMemo(() => ({ ...start, seed }), [start, seed]);
  const found = useMemo(() => study(setup), [setup]);
  const { line_ms } = useMemo(() => figures(setup), [setup]);
  const into = clock % round;
  const tested = Math.min(start.tests, Math.floor(into * PACE.colours + 1e-9));
  return <StudyView found={found} line_ms={line_ms} tested={tested} again={into >= testing + PACE.hits} />;
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.twentytests.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    /** The names one after another. */
    list: (names: string[]) => names.join(locale.startsWith("zh") ? "、" : ", "),
  };
}

/** What the study found, in a sentence, and after a second test what is left of it. */
function useStatus(found: Study, again: boolean): string {
  const { p, n } = useWords();
  const name = useColourName();
  const { hits, held } = found;
  if (hits.length === 0) return p("status.none");
  if (again) {
    if (held.length === 0) return p("status.again_none");
    return p("status.again_held", { held: n(held.length, 0), hits: n(hits.length, 0) });
  }
  if (hits.length > 1) return p("status.several", { hits: n(hits.length, 0) });
  const difference = found.first_ms[hits[0]];
  return p(difference > 0 ? "status.faster" : "status.slower", {
    name: name(hits[0]),
    ms: n(Math.abs(difference), 1),
    chance: n(found.chance_pct[0], 2),
  });
}

/** The colours beyond the line, by name; and those a second test has confirmed. */
function HitNames({ found, again }: { found: Study; again: boolean }) {
  const { p, list } = useWords();
  const name = useColourName();
  // One hit alone is named in the sentence above.
  if (found.hits.length === 0 || (found.hits.length === 1 && !again)) return null;
  return (
    <p className="text-sm text-muted">
      {p("hits", { names: list(found.hits.map(name)) })}
      {again && found.held.length > 0 && ` ${p("held", { names: list(found.held.map(name)) })}`}
    </p>
  );
}

/** How many colours, how often chance may pass the line, and whose line it is. */
function StudyChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { p, n } = useWords();
  return (
    <>
      <SliderField
        label={p("tests")}
        unit=""
        value={setup.tests}
        min={TESTS[0]}
        max={TESTS[1]}
        step={1}
        digits={0}
        onChange={(tests) => onChange({ tests: Math.min(TESTS[1], Math.max(TESTS[0], Math.round(tests))) })}
      />
      <ToggleGroup
        label={p("level")}
        labelPlacement="above"
        size="sm"
        value={String(setup.level_pct)}
        onChange={(level: string) => onChange({ level_pct: Number(level) })}
        options={LEVELS.map((level) => ({ value: String(level), label: `${n(level, 0)}\u00a0%` }))}
      />
      <ToggleGroup
        label={p("line")}
        labelPlacement="above"
        size="sm"
        value={setup.corrected ? "strict" : "plain"}
        onChange={(line: "plain" | "strict") => onChange({ corrected: line === "strict" })}
        options={[
          { value: "plain", label: p("line_plain") },
          { value: "strict", label: p("line_strict") },
        ]}
      />
    </>
  );
}

function RiskTiles({ risk }: { risk: RiskFigures }) {
  const { p } = useWords();
  return (
    <div className="space-y-2">
      <Figures
        tiles={[
          { key: "single", label: p("single_tile"), value: risk.single_pct, digits: 2, unit: "%" },
          { key: "any", label: p("any_tile"), value: risk.any_pct, digits: 1, unit: "%" },
          { key: "average", label: p("average_tile"), value: risk.average, digits: 2, unit: "" },
          { key: "found", label: p("found_tile"), value: risk.found_pct, digits: 0, unit: "%" },
        ]}
      />
      <p className="text-caption text-muted">{p("found_note")}</p>
    </div>
  );
}

function TwentytestsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const [again, setAgain] = useState(false);
  const found = useMemo(() => study(setup), [setup]);
  const all = useMemo(() => lot(setup), [setup]);
  const risk = useMemo(() => figures(setup), [setup]);
  const says = useStatus(found, again);
  // Another study, or other lines: what was tested again belongs to the one before.
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setAgain(false);
  };

  // A check case's "Set it up": its colours, level, line and draw.
  useCheckSetting("twentytests", (setting) => {
    change({
      tests: settingNumber(setting, "tests", setup.tests),
      level_pct: settingNumber(setting, "level_pct", setup.level_pct),
      corrected: setting.line === "strict",
      seed: settingNumber(setting, "seed", setup.seed),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction icon={Dices} label={p("next")} onClick={() => change({ seed: nextSeed(setup.seed) })} />
          <Button
            variant="secondary"
            size="sm"
            disabled={again || found.hits.length === 0}
            onClick={() => setAgain(true)}
          >
            {p("again")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <StudyView found={found} line_ms={risk.line_ms} tested={setup.tests} again={again} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twentytests.view.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <LotView all={all} current={setup.seed % LOT} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twentytests.lot.caption", {
                alarmed: n(all.alarmed.filter(Boolean).length, 0),
                hits: n(all.hits, 0),
                held: n(all.held, 0),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <HitNames found={found} again={again} />
          <StudyChoices setup={setup} onChange={change} />
          <RiskTiles risk={risk} />
        </div>
      </div>
    </WidgetCard>
  );
}
