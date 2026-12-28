import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BoubakikiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoubakikiGame, BoubakikiRounds } from "./boubakiki-game";
import { BoubakikiComputed, BoubakikiModel, BoubakikiTrick } from "./boubakiki-sections";
import { GuessingChart, languageNames, LanguagesChart } from "./boubakiki-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/boubakiki";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CHANCES,
  figures,
  PEOPLE,
  survey,
  type Figures as Shown,
  type Language,
  type Setup,
} from "./simulate/boubakiki";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const OWN = "own";
/** Below this the share of guessed surveys is no longer written out, per cent. */
const LEAST_PCT = 0.01;

const within = (v: number, low: number, high: number) => Math.round(Math.min(high, Math.max(low, v)));

/** `setup` with another number of people: no more can match than were asked. */
const withPeople = (setup: Setup, value: number): Setup => {
  const people = within(value, PEOPLE[0], PEOPLE[1]);
  return { ...setup, people, matches: Math.min(setup.matches, people) };
};

/** The survey a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  const people = within(n("people"), PEOPLE[0], PEOPLE[1]);
  const chance = n("chance");
  return {
    people,
    matches: within(n("matches"), 0, people),
    chance: CHANCES.includes(chance) ? chance : current.chance,
  };
}

/** How the survey stands against guessing. */
function useSurveyLine(setup: Setup, shown: Shown): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.boubakiki.play.status.${key}`, values);
  const count = say("count", {
    matches: String(setup.matches),
    people: String(setup.people),
    share: n(shown.share_pct, 1),
  });
  if (shown.needed > setup.people) return `${count} ${say("too_few", {})}`;
  const beyond = setup.matches >= shown.needed;
  if (beyond && shown.guessing_pct < LEAST_PCT) return `${count} ${say("never", { guess: n(LEAST_PCT, 2) })}`;
  return `${count} ${say(beyond ? "beyond" : "chance", { guess: n(shown.guessing_pct, 2) })}`;
}

/**
 * Which one is Bouba? (`experiments.boubakiki`): a game of eight made-up words and two shapes each, and a survey in 25 languages held
 * against guessing, from the browser port (`simulate/boubakiki.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing the visitor chooses is stored or sent.
 */
export function BoubakikiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.boubakiki as BoubakikiRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="boubakiki"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.boubakiki.at.shapes")}</p>
          <p>{t("experiments.boubakiki.at.page")}</p>
        </>
      }
      whatHappens={<BoubakikiModel />}
      computed={<BoubakikiComputed />}
      sweetSpot={start ? <BoubakikiTrick seed={start.seed} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BoubakikiPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The game's words and shapes one after the other, for the overview. */
export function BoubakikiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boubakiki as BoubakikiRequest | undefined;
  return start ? <BoubakikiRounds seed={start.seed} paused={paused} /> : <PreviewPending />;
}

/** The game, and under it the survey, which takes over the game's result once it is played. */
function BoubakikiPlay({ start }: { start: BoubakikiRequest }) {
  const [setup, setSetup] = useState<Setup>({
    people: start.people,
    matches: start.matches,
    chance: start.chance,
  });

  // A check case's "Set it up": its survey.
  useCheckSetting("boubakiki", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <>
      <BoubakikiGame
        seed={start.seed}
        onOver={(matches, people) => setSetup({ people, matches, chance: CHANCES[0] })}
      />
      <SurveyCard setup={setup} onSetup={setSetup} />
    </>
  );
}

interface Controls {
  setup: Setup;
  shown: Shown;
  languages: readonly Language[];
  chosen: string | null;
  onSetup: (next: Setup) => void;
}

/** Whose survey it is, how many were asked and how many agreed, what counts as guessing, and what comes of it. */
function SurveyControls({ setup, shown, languages, chosen, onSetup }: Controls) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.boubakiki.play.${key}`);
  const line = useSurveyLine(setup, shown);
  const name = languageNames(locale);
  const choose = (code: string) => {
    const language = languages.find((one) => one.code === code);
    if (language) onSetup({ ...setup, people: language.people, matches: language.matches });
  };
  return (
    <>
      <Select label={p("language")} value={chosen ?? OWN} onChange={(e) => choose(e.target.value)}>
        <option value={OWN} disabled>
          {p("own")}
        </option>
        {languages.map(({ code }) => (
          <option key={code} value={code}>
            {name(code)}
          </option>
        ))}
      </Select>
      <SliderField
        label={p("people")}
        hint={p("people_hint")}
        unit=""
        value={setup.people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={1}
        digits={0}
        onChange={(v) => onSetup(withPeople(setup, v))}
      />
      <SliderField
        label={p("matches")}
        hint={p("matches_hint")}
        unit=""
        value={setup.matches}
        min={0}
        max={setup.people}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, matches: within(v, 0, setup.people) })}
      />
      <ToggleGroup
        label={p("chance")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.chance)}
        onChange={(v: string) => onSetup({ ...setup, chance: Number(v) })}
        options={CHANCES.map((chance) => ({
          value: String(chance),
          label: p(`chances.${chance === 0.5 ? "half" : "quarter"}`),
        }))}
      />
      <p className="text-caption text-muted">{p("chance_hint")}</p>
      <p role="status" className="text-sm font-medium text-primary">
        {line}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share"), value: shown.share_pct, digits: 1, unit: "%" },
          { key: "expected", label: p("expected"), value: shown.expected, digits: 1 },
          { key: "guessing", label: p("guessing"), value: shown.guessing_pct, digits: 2, unit: "%" },
          { key: "needed", label: p("needed"), value: shown.needed > setup.people ? null : shown.needed, digits: 0 },
        ]}
      />
    </>
  );
}

function SurveyCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(setup), [setup]);
  const { chance } = setup;
  const all = useMemo(() => survey(chance), [chance]);
  const { languages } = all;
  const chosen =
    languages.find(({ people, matches }) => people === setup.people && matches === setup.matches)?.code ?? null;
  return (
    <WidgetCard title={t("experiments.boubakiki.play.title")} hint={t("experiments.boubakiki.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <GuessingChart setup={setup} needed={shown.needed} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.boubakiki.chart.guessing")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LanguagesChart languages={languages} chosen={chosen} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.boubakiki.chart.languages", {
                beyond: String(all.beyond),
                all: String(languages.length),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SurveyControls setup={setup} shown={shown} languages={languages} chosen={chosen} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
