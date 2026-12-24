import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Check, ChevronDown, ClipboardCheck, SlidersHorizontal } from "lucide-react";
import { Button, Card, CardHeader, CardTitle, Chip, Collapse, TextLink } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { formatSig } from "@/shared/lib/format";
import { askCheckSetting } from "./check-setting";
import type { CheckCase, CheckFormula, ExhibitChecks } from "./check-types";
import type { Exhibit } from "./exhibits";
import { Equation } from "@eifi1/ui-kit/math";
import { PART_TARGET } from "./exhibit-bar";

/** The section's anchor, which the check status under the title links to. */
export const CHECKS_ANCHOR = "check-it";

/** `6.2 · 10⁻¹⁷`: for the tiny numbers a check compares, where fixed decimals
 *  would print a row of zeros. The checks' own look, spaced and with two
 *  significant digits, where the readouts' `formatPowerOfTen` writes `6.2·10⁻¹⁷`.
 *  The kit's split (0.68.1) carries a rounded-up mantissa into the exponent:
 *  9.96·10⁻¹⁷ is `1 · 10⁻¹⁶`, not `10 · 10⁻¹⁷`. */
function scientific(value: number, locale: string): string {
  const { mantissa, exponent } = splitPowerOfTen(value, { significant: 2 });
  return `${formatSig(mantissa, locale, 2)} · 10${superscriptNumber(exponent)}`;
}

/** Seven significant digits: enough to see where the two values part. The
 *  site's minus (`formatSig`), since an expected or measured value can be
 *  negative. */
function checkValue(value: number, locale: string, digits = 7): string {
  if (value === 0) return "0";
  if (Math.abs(value) < 1e-4) return scientific(value, locale);
  return formatSig(value, locale, digits);
}

/** A relative deviation as a percentage, or in powers of ten once it is
 *  below a hundredth of a per cent. */
function checkShare(share: number, locale: string): string {
  if (share === 0) return "0";
  if (share < 1e-4) return scientific(share, locale);
  return `${formatSig(share * 100, locale, 2)} %`;
}

/** A value with its unit, joined by a narrow no-break space so the unit never
 *  wraps onto a line of its own (the kit's `unit` rule, which wants a number
 *  where this has the text `checkValue` made). */
function withUnit(text: string, unit: string): string {
  return unit ? `${text}\u202f${unit}` : text;
}

/** What a case checks, in one line: the first sentence of its "why" (they
 *  open "Checks that …", "Prüft, …"), without the colon that leads on. A full stop
 *  ends it only before a space: 3.83 was cut to "3." until 2026-12-24. */
function oneLine(why: string): string {
  const first = why.split(/(?<=[.!?:])\s+|(?<=[。！？：])\s*/)[0] ?? why;
  return first.replace(/[:：]$/, "");
}

/** How close the page came, in words, and whether that is agreement: exact
 *  (an absolute deviation under a hundredth of its tolerance counts, it is
 *  rounding), or alike to two digits and more. A case held to a measurement or a
 *  random run with a wide tolerance says by how much it is off and what is
 *  allowed, without the tick (Marcel, 2026-12-14: a green tick beside 27 % read
 *  as praising itself). */
function agreement(
  item: CheckCase,
  t: (key: string, values?: Record<string, unknown>) => string,
  locale: string,
): { words: string; alike: boolean } {
  const absolute = item.expected === 0;
  if (item.deviation <= 1e-12 || (absolute && item.deviation <= item.tolerance / 100)) {
    return { words: t("experiments.checks.exact"), alike: true };
  }
  if (!absolute && item.deviation < 0.01) {
    return { words: t("experiments.checks.digits", { count: Math.floor(-Math.log10(item.deviation)) }), alike: true };
  }
  // Two digits of a deviation say enough: seven made the badge wider than a phone.
  const [value, allowed] = absolute
    ? [
        withUnit(checkValue(item.deviation, locale, 2), item.unit),
        withUnit(checkValue(item.tolerance, locale), item.unit),
      ]
    : [checkShare(item.deviation, locale), checkShare(item.tolerance, locale)];
  return { words: t("experiments.checks.off", { value, allowed }), alike: false };
}

/** The tile's head, all that shows folded: its name with the button that sets
 *  the exhibit to it, always on the name's line at the right; under the name
 *  what it checks in one line, and at the right how close the page came and
 *  whether the formula is derived, as chips (Marcel, 2026-12-14: a single
 *  number says nothing; the long numbers only when opened). */
function CaseHead({
  exhibit,
  item,
  index,
  open,
  body,
  onToggle,
}: {
  exhibit: Exhibit;
  item: CheckCase;
  index: number;
  open: boolean;
  body: string;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const close = agreement(item, t, locale);
  return (
    <>
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 text-base font-semibold text-primary">
          <button
            type="button"
            className="flex w-full items-start gap-1.5 text-left"
            aria-expanded={open}
            aria-controls={body}
            onClick={onToggle}
          >
            <ChevronDown
              className={`mt-1 size-4 shrink-0 text-brand transition-transform ${open ? "" : "-rotate-90"}`}
              aria-hidden
            />
            <span>
              {index + 1}. {t(`experiments.checks.cases.${exhibit}.${item.key}.title`)}
            </span>
          </button>
        </h3>
        {/* Tried, not only read: the twin above set to the case. A case the
            page cannot show (a rod's length it has no input for, a box of
            states, an answer the trick holds back) has no setting, and no
            button that would do nothing. Its word only from `sm` up: on a
            phone the picture stands right above, and shows what it does. */}
        {Object.keys(item.setting).length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0"
            title={t("experiments.checks.set_up_hint")}
            onClick={() => askCheckSetting(exhibit, item.setting)}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            <span className="max-sm:sr-only">{t("experiments.checks.set_up")}</span>
          </Button>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-6">
        <p className="min-w-0 flex-1 basis-60 truncate text-sm text-secondary">
          {oneLine(t(`experiments.checks.cases.${exhibit}.${item.key}.why`))}
        </p>
        <div className="ml-auto flex shrink-0 flex-wrap justify-end gap-1.5">
          <Chip size="xs" tone={close.alike ? "success" : "neutral"} icon={close.alike ? Check : undefined}>
            {close.words}
          </Chip>
          {item.derived && (
            <Chip size="xs" tone="neutral">
              {t("experiments.checks.derived")}
            </Chip>
          )}
        </div>
      </div>
    </>
  );
}

function CaseCard({
  exhibit,
  item,
  formula,
  index,
}: {
  exhibit: Exhibit;
  item: CheckCase;
  formula: CheckFormula | undefined;
  index: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const words = `experiments.checks.cases.${exhibit}.${item.key}`;
  // Where the expected value is zero the deviation is absolute, in the unit.
  const absolute = item.expected === 0;
  const off = absolute ? withUnit(checkValue(item.deviation, locale), item.unit) : checkShare(item.deviation, locale);
  const allowed = absolute
    ? withUnit(checkValue(item.tolerance, locale), item.unit)
    : checkShare(item.tolerance, locale);
  // Folded: a wall of formulas after the play put readers off (Marcel,
  // 2026-12-14). The kit's fold, mounted while shut so the browser's find
  // still finds a source's words; its gap is the inner box's, so a shut tile
  // keeps none.
  const [open, setOpen] = useState(false);
  const body = useId();
  return (
    <li className={`rounded-lg border border-subtle p-3 ${open ? "md:col-span-2" : ""}`}>
      <CaseHead exhibit={exhibit} item={item} index={index} open={open} body={body} onToggle={() => setOpen(!open)} />
      <Collapse id={body} open={open} keepMounted>
        <div className="space-y-3 pt-3">
          <p className="text-sm text-secondary">
            <span className="font-medium text-primary">{t("experiments.checks.setting")}: </span>
            {t(`${words}.setting`)}
          </p>
          {formula && (
            <Equation
              tex={formula.tex}
              reads={t(`${words}.reads`)}
              symbols={formula.symbols.map((symbol) => ({
                tex: symbol.tex,
                meaning: t(`experiments.checks.symbols.${symbol.key}`),
                unit: symbol.unit,
              }))}
            />
          )}
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
            <dt className="text-secondary">{t("experiments.checks.by_hand")}</dt>
            <dd className="font-medium text-primary tabular-nums">
              {withUnit(checkValue(item.expected, locale), item.unit)}
            </dd>
            <dt className="text-secondary">{t("experiments.checks.page")}</dt>
            <dd className="font-medium text-primary tabular-nums">
              {withUnit(checkValue(item.measured, locale), item.unit)}
            </dd>
          </dl>
          <p className="text-sm text-secondary">{t("experiments.checks.deviation", { value: off, allowed })}</p>
          <p className="text-sm text-secondary">
            <span className="font-medium text-primary">{t("experiments.checks.why")}: </span>
            {t(`${words}.why`)}
          </p>
          {item.derived && (
            <p className="text-sm text-secondary">
              <span className="font-medium text-primary">{t("experiments.checks.step")}: </span>
              {t(`${words}.step`)}
            </p>
          )}
          <CaseSources item={item} />
        </div>
      </Collapse>
    </li>
  );
}

/** The sources, each with its words quoted as the source has them. */
function CaseSources({ item }: { item: CheckCase }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
        <BookOpen className="size-4 text-brand" aria-hidden />
        {t("experiments.checks.sources")}
      </p>
      <ul className="space-y-2">
        {/* Keyed by the quote too: a case may quote one section twice (the
            chladni's Q, from both of its definitions), and url + cite alone
            then gave React two children with one key. */}
        {item.sources.map((source) => (
          <li key={`${source.url} ${source.cite} ${source.quote}`} className="space-y-1 text-sm">
            <TextLink href={source.url} target="_blank" rel="noopener">
              {source.cite}
            </TextLink>
            {/* Untranslated, as the source has it: a reader checks the words. */}
            <blockquote
              lang="en"
              className="border-l-2 border-subtle pl-3 text-secondary italic"
              title={t("experiments.checks.original")}
            >
              {source.quote}
            </blockquote>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "Check it yourself": the exhibit's limiting cases, each with its formula,
 * its source quoted, the value by hand and the page's (Marcel, 2026-11-19:
 * the checking should also teach, so others can follow it). Only for the
 * exhibits that have cases.
 */
export function CheckSection({ exhibit, checks }: { exhibit: Exhibit; checks: ExhibitChecks }) {
  const { t } = useTranslation();
  const { cases, formulas } = checks;
  if (cases.length === 0) return null;
  return (
    // Inside the play on a phone: none of its drawings docks beside the stuck view.
    <Card padding="md" density="compact" className="space-y-4" data-no-dock="">
      <CardHeader>
        <div className="flex items-center gap-2">
          <ClipboardCheck className="size-5 shrink-0 text-brand" aria-hidden />
          <CardTitle as="h2" id={CHECKS_ANCHOR} className={PART_TARGET}>
            {t("experiments.checks.title")}
          </CardTitle>
        </div>
      </CardHeader>
      <p className="max-w-[75ch] text-sm text-secondary">{t("experiments.checks.intro")}</p>
      <ol className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
        {cases.map((item, index) => (
          <CaseCard key={item.key} exhibit={exhibit} item={item} formula={formulas[item.key]} index={index} />
        ))}
      </ol>
    </Card>
  );
}
