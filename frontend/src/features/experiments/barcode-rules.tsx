/**
 * The second card of the bar code's page: five rules side by side, which pairs of
 * neighbours each lets through when they change places, and how many of all slips
 * it notices.
 *
 * Apart from `barcode-page.tsx` for the size limits (Marcel, 2026-12-11). Every
 * slip is gone through by the port (`simulate/barcode.ts`).
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup } from "@eifi1/ui-kit";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { useCheckSetting } from "./check-setting";
import { EXAMPLES, ibanRemainder, RULES, shares, swapPasses, weighed, type RuleName } from "./simulate/barcode";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";

const NAMES = Object.keys(RULES) as RuleName[];
const GRID = { width: 400, height: 366, left: 58, top: 46, pitch: 32 } as const;
const TEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Every pair of digits, the left one by row and the right one by column: framed where the rule does not
 *  notice that they changed places; pairs of equal digits, which cannot, faint. */
function PairsGrid({ rule }: { rule: RuleName }) {
  const { t } = useTranslation();
  const { left, top, pitch } = GRID;
  const across = left + 5 * pitch;
  const down = top + 5 * pitch;
  return (
    <svg
      viewBox={`0 0 ${GRID.width} ${GRID.height}`}
      role="img"
      aria-label={t("experiments.barcode.view_pairs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={across} y={16} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.barcode.rules.right")}
      </text>
      <text
        x={20}
        y={down}
        fontSize={13}
        textAnchor="middle"
        transform={`rotate(-90 20 ${down})`}
        className="fill-current"
      >
        {t("experiments.barcode.rules.left")}
      </text>
      {TEN.map((digit) => (
        <g key={digit} fontSize={14} fontWeight={600} className="fill-current">
          <text x={left + (digit + 0.5) * pitch} y={top - 8} textAnchor="middle">
            {digit}
          </text>
          <text x={left - 10} y={top + (digit + 0.5) * pitch + 5} textAnchor="end">
            {digit}
          </text>
        </g>
      ))}
      {TEN.flatMap((a) =>
        TEN.map((b) => {
          const missed = swapPasses(rule, a, b);
          return (
            <g key={`${a}${b}`} className={missed ? "text-danger" : undefined} opacity={a === b ? 0.35 : undefined}>
              <rect
                x={left + b * pitch + 1.5}
                y={top + a * pitch + 1.5}
                width={pitch - 3}
                height={pitch - 3}
                rx={4}
                fill="currentColor"
                fillOpacity={missed ? 0.22 : 0.05}
                stroke={missed ? "currentColor" : "none"}
                strokeWidth={2}
              />
              <text
                x={left + (b + 0.5) * pitch}
                y={top + (a + 0.5) * pitch + 4.5}
                fontSize={13}
                fontWeight={missed ? 700 : 400}
                textAnchor="middle"
                fill={missed ? "var(--text-primary)" : "currentColor"}
              >
                {`${a}${b}`}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}

/** A published number and what the rule makes of it; the plain sum is nobody's rule and has none. */
const exampleOf = (rule: RuleName): Record<string, string> => {
  if (rule === "plain") return {};
  if (rule === "iban") return { rest: String(ibanRemainder(EXAMPLES.iban)) };
  const total = weighed(rule, EXAMPLES[rule]);
  return { sum: String(total), times: String(total / RULES[rule].modulus) };
};

export function BarcodeRules() {
  const { t } = useTranslation();
  const r = (key: string, values?: Record<string, string>) => t(`experiments.barcode.rules.${key}`, values);
  const [rule, setRule] = useState<RuleName>("ean");
  useCheckSetting("barcode", (setting) => {
    if (!("rule" in setting)) return false;
    setRule(setting.rule as RuleName);
    return true;
  });
  const noticed = useMemo(() => shares(rule), [rule]);
  const tile = (key: "digit" | "swap" | "two" | "random") => ({
    key,
    label: r(`${key}_tile`),
    value: 100 * noticed[key],
    digits: noticed[key] === 1 || noticed[key] === 0 ? 0 : 1,
    unit: "%",
    note: r(`${key}_note`),
  });
  return (
    <WidgetCard title={r("title")} hint={r("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={r("rule")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={rule}
            onChange={setRule}
            options={NAMES.map((name) => ({ value: name, label: r(`names.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PairsGrid rule={rule} />
            <figcaption className="text-center text-caption text-muted">{r("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm">{r(`text.${rule}`, exampleOf(rule))}</p>
          <Figures tiles={[tile("digit"), tile("swap"), tile("two"), tile("random")]} />
        </div>
      </div>
    </WidgetCard>
  );
}
