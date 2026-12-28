import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckboxGroup, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpamfilterRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spamfilter";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, has, LIMITS, WORDS, type FilterFigures, type Setup, type Word } from "./simulate/spamfilter";
import { SpamfilterComputed, SpamfilterModel, SpamfilterTrick } from "./spamfilter-sections";
import { AllMailView, BalanceView, chanceText } from "./spamfilter-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's mails, four words each: the page's first, one of all friendly words, one of none. */
const MAILS = [92, 960, 15] as const;
/** Seconds between two words, for a whole mail to rest, and the words of each. */
const PACE = { word: 0.9, rest: 2.6, words: 4 } as const;

/** The mail's first `many` words, as the bits they are. */
const firstWords = (mail: number, many: number) =>
  WORDS.map((_, i) => i)
    .filter((i) => has(mail, i))
    .slice(0, many)
    .reduce((bits, i) => bits + 2 ** i, 0);

/**
 * Spam or not (`experiments.spamfilter`): a mail's words on a balance, each with the weight the filter has learnt for it, from
 * the browser port (`simulate/spamfilter.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SpamfilterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spamfilter as SpamfilterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spamfilter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spamfilter.at.balance")}</p>
          <p>{t("experiments.spamfilter.at.try")}</p>
        </>
      }
      whatHappens={<SpamfilterModel />}
      computed={<SpamfilterComputed />}
      sweetSpot={<SpamfilterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpamfilterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One mail after another laid on the balance word by word, for the overview. */
export function SpamfilterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spamfilter as SpamfilterRequest | undefined;
  return start ? <SpamfilterLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SpamfilterLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  // It begins with the first mail whole, so that the still shows one.
  const [clock, setClock] = useState<number>(PACE.word * PACE.words);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const round = PACE.word * PACE.words + PACE.rest;
  const mail = MAILS[Math.floor(clock / round) % MAILS.length];
  const bits = firstWords(mail, Math.floor((clock % round) / PACE.word + 1e-9));
  const setup = useMemo(() => ({ ...start, mail: bits }), [start, bits]);
  const shown = useMemo(() => figures(setup), [setup]);
  return <BalanceView setup={setup} shown={shown} />;
}

/** What the filter makes of the mail, in one line. */
function useStatus(setup: Setup, shown: FilterFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const known = setup.mail === 0 ? "nothing" : shown.spam ? "spam" : "good";
  const values: Record<string, string> = {
    chance: chanceText(shown, setup.limit_pct, locale),
    limit: formatNumber(setup.limit_pct, 0, locale),
  };
  return t(`experiments.spamfilter.play.status.${known}`, values);
}

/** Whose mailbox, what the filter has read, and where the limit lies. */
function SpamfilterChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spamfilter.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("mailbox")}
        labelPlacement="above"
        size="sm"
        value={setup.mailbox}
        onChange={(mailbox: Setup["mailbox"]) => onChange({ mailbox })}
        options={[
          { value: "private", label: p("mailbox_private") },
          { value: "bank", label: p("mailbox_bank") },
        ]}
      />
      <ToggleGroup
        label={p("learned")}
        labelPlacement="above"
        size="sm"
        value={setup.learned}
        onChange={(learned: Setup["learned"]) => onChange({ learned })}
        options={[
          { value: "own", label: p("learned_own") },
          { value: "other", label: p("learned_other") },
        ]}
      />
      <ToggleGroup
        label={p("limit")}
        labelPlacement="above"
        size="sm"
        value={String(setup.limit_pct)}
        onChange={(limit: string) => onChange({ limit_pct: Number(limit) })}
        options={LIMITS.map((limit) => ({
          value: String(limit),
          label: `${formatNumber(limit, 0, locale)}\u00a0%`,
        }))}
      />
    </>
  );
}

function SpamfilterPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spamfilter.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const says = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its mail, mailbox, teacher and limit.
  useCheckSetting("spamfilter", (setting) => {
    change({
      mail: settingNumber(setting, "mail", setup.mail),
      mailbox: setting.mailbox === "bank" ? "bank" : "private",
      learned: setting.learned === "other" ? "other" : "own",
      limit_pct: settingNumber(setting, "limit_pct", setup.limit_pct),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <CheckboxGroup
            legend={p("words")}
            layout="horizontal"
            value={WORDS.filter((_, i) => has(setup.mail, i))}
            onChange={(next: Word[]) =>
              change({ mail: WORDS.reduce((bits, word, i) => (next.includes(word) ? bits + 2 ** i : bits), 0) })
            }
            options={WORDS.map((word) => ({ value: word, label: t(`experiments.spamfilter.words.${word}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <BalanceView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spamfilter.view.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <AllMailView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spamfilter.all.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <SpamfilterChoices setup={setup} onChange={change} />
          <Figures
            tiles={[
              { key: "lost", label: p("lost_tile"), value: 100 * shown.false_alarms, digits: 2, unit: "%" },
              { key: "missed", label: p("missed_tile"), value: 100 * shown.missed, digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
