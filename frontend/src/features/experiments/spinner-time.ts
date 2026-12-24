/**
 * A time on the spinner's page in the unit it reads best in: seconds, minutes, hours. Its own file, because
 * the play, the drawings and the status line all say one.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";

/** From here on minutes, and from here on hours, s: three minutes still read better as 182 s beside 99 s. */
const MINUTES_FROM = 300;
const HOURS_FROM = 7200;

export function useSpinTime(): (seconds: number) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (value: number, digits: number, unit: string) =>
    `${formatNumber(value, digits, locale)} ${t(`experiments.spinner.units.${unit}`)}`;
  return (seconds) => {
    if (seconds < MINUTES_FROM) return say(seconds, 0, "seconds");
    if (seconds < HOURS_FROM) return say(seconds / 60, 1, "minutes");
    return say(seconds / 3600, 1, "hours");
  };
}
