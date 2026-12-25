import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Autocomplete, Card, CardContent, CardDescription, CardHeader, CardTitle, QueryState } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { EXHIBITS, type Exhibit } from "@/features/experiments/exhibits";
import { useDailyChoice, useDailyPlan, type PlannedDay } from "@/features/experiments/use-daily";

/**
 * The experiment of the day for an admin (Marcel, 2026-12-25): today and the two
 * weeks the server has decided, each day to come a field to choose another
 * exhibit in, for a post about it, say. The server swaps two planned days,
 * refuses today and what is not shipped by the day (`daily_exhibit.py`); this
 * only asks. Taking a suggestion saves at once; what is typed and not taken does
 * nothing.
 */
export function DailySection() {
  const { t } = useTranslation();
  const plan = useDailyPlan();
  const choice = useDailyChoice();
  return (
    <section id="daily" aria-labelledby="daily-title">
      <Card>
        <CardHeader>
          <CardTitle id="daily-title">{t("account.daily.title")}</CardTitle>
          <CardDescription>{t("account.daily.lead")}</CardDescription>
        </CardHeader>
        <CardContent>
          {choice.isError && (
            <p role="alert" className="text-sm text-danger">
              {t("account.daily.failed")}
            </p>
          )}
          {plan.data ? (
            <ul className="divide-y divide-subtle">
              {plan.data.days.map((entry, index) => (
                // Keyed by the exhibit too: a saved choice starts the field anew with its name.
                <DayRow
                  key={`${entry.day}:${entry.exhibit}`}
                  entry={entry}
                  today={index === 0}
                  onChoose={(exhibit) => choice.mutate({ day: entry.day, exhibit })}
                />
              ))}
            </ul>
          ) : (
            <QueryState query={plan} />
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function DayRow({
  entry,
  today,
  onChoose,
}: {
  entry: PlannedDay;
  today: boolean;
  onChoose: (exhibit: Exhibit) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const title = t(`experiments.exhibits.${entry.exhibit}.title`);
  const [text, setText] = useState(title);
  const options = useMemo(
    // Found by the short name too: "Regenbogen" is not in the rainbow's title.
    () =>
      EXHIBITS.map(({ exhibit }) => ({
        value: exhibit,
        label: t(`experiments.exhibits.${exhibit}.title`),
        sublabel: t(`experiments.exhibits.${exhibit}.short`),
      })),
    [t],
  );
  // A calendar day, not an instant: written in UTC, or it could be the day before.
  const day = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${entry.day}T00:00:00Z`));
  return (
    <li className="grid grid-cols-1 items-center gap-1 py-2 sm:grid-cols-[9rem_1fr_6rem] sm:gap-4">
      <span className="text-sm text-secondary">{day}</span>
      {today ? (
        <span className="text-sm">{title}</span>
      ) : (
        <Autocomplete
          aria-label={t("account.daily.field", { day })}
          value={text}
          onChange={setText}
          options={options}
          onSelect={(option) => option.value !== entry.exhibit && onChoose(option.value)}
          onBlur={() => setText(title)}
        />
      )}
      <span className="text-caption text-muted">
        {(today || entry.chosen) && t(today ? "account.daily.today" : "account.daily.chosen")}
      </span>
    </li>
  );
}
