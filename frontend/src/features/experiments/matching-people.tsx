/**
 * The drawings beside each other in the play of who goes with whom:
 * `PeopleView` (the apprentices above, the firms below, everybody's list, the
 * places as lines, the questions of a round, and who would rather have each
 * other) and `PlacingsView` (every way to place them, by how well either side
 * comes off).
 *
 * Apart from `matching-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `matching-views.tsx` the
 * trick's drawing. Who has whom and who would rather are the port's
 * (`simulate/matching.ts`).
 */

import { useMemo, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { isDone, placingNow, questions, sizeOf, type Setup } from "./matching-state";
import { asks, otherSide, places, placings, rather, type Placing, type Side, type Wishes } from "./simulate/matching";
import { STAGE, VIEW_FRAME } from "./stage";

const HUES: Record<Side, number> = { apprentices: 0, firms: 1 };
/** The names on the page: letters for the apprentices, numbers for the firms. */
export const nameOf = (side: Side, who: number): string =>
  side === "apprentices" ? String.fromCharCode(65 + who) : String(who + 1);

const PEOPLE = { width: 480, edge: 8, row: 17, head: 17, gap: 104 } as const;

type Mark = "partner" | "refused" | "rather" | null;

function List({
  x,
  y,
  width,
  side,
  list,
  markOf,
}: {
  x: number;
  y: number;
  width: number;
  side: Side;
  list: readonly number[];
  markOf: (other: number) => Mark;
}) {
  const hue = useChartHue();
  return (
    <g pointerEvents="none">
      {list.map((other, k) => {
        const mark = markOf(other);
        const middle = y + (k + 0.5) * PEOPLE.row;
        return (
          <g key={other}>
            {mark === "partner" && (
              <rect
                x={x - width / 2}
                y={middle - 8}
                width={width}
                height={16}
                rx={4}
                fill="none"
                stroke={hue(HUES[otherSide(side)])}
                strokeWidth={2.2}
              />
            )}
            <text
              x={x}
              y={middle + 4.6}
              fontSize={13.5}
              textAnchor="middle"
              fontWeight={mark === "partner" || mark === "rather" ? 700 : 500}
              className={mark === "rather" ? "fill-current text-danger" : undefined}
              fill={mark === "refused" ? "currentColor" : "var(--text-primary)"}
              opacity={mark === "refused" ? 0.65 : 1}
            >
              {nameOf(otherSide(side), other)}
            </text>
            {mark === "refused" && <path d={`M${x - 9} ${middle}H${x + 9}`} stroke="currentColor" strokeWidth={1.6} />}
          </g>
        );
      })}
    </g>
  );
}

function Head({
  side,
  who,
  x,
  y,
  chosen,
  label,
  onTap,
}: {
  side: Side;
  who: number;
  x: number;
  y: number;
  chosen: boolean;
  label: string;
  onTap?: () => void;
}) {
  const hue = useChartHue();
  const press = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onTap?.();
  };
  const r = PEOPLE.head;
  const shape = {
    fill: "var(--bg-surface)",
    stroke: chosen ? "var(--text-primary)" : hue(HUES[side]),
    strokeWidth: chosen ? 5 : 2.6,
  };
  return (
    <g
      {...(onTap && {
        role: "button",
        tabIndex: 0,
        "aria-label": label,
        "aria-pressed": chosen,
        className: "group cursor-pointer outline-none",
        onClick: onTap,
        onKeyDown: press,
      })}
    >
      {/* The finger's room: the circle alone is some 24 px wide on a phone. */}
      {onTap && (
        <circle
          cx={x}
          cy={y}
          r={r + 9}
          fill="transparent"
          className="group-focus-visible:stroke-primary"
          strokeWidth={3}
        />
      )}
      {side === "apprentices" ? (
        <circle cx={x} cy={y} r={r} {...shape} />
      ) : (
        <path d={`M${x - r} ${y + r}V${y - 7}L${x} ${y - r - 3}L${x + r} ${y - 7}V${y + r}Z`} {...shape} />
      )}
      <text
        x={x}
        y={y + 6}
        fontSize={17}
        fontWeight={700}
        textAnchor="middle"
        fill="var(--text-primary)"
        pointerEvents="none"
      >
        {nameOf(side, who)}
      </text>
    </g>
  );
}

/** Who refused whom so far: an asker's list is crossed out from the top. */
function useMarks(setup: Setup, placing: Placing, wouldRather: readonly (readonly [number, number])[]) {
  const { wishes, ask, asking } = setup;
  return (side: Side, who: number, other: number): Mark => {
    const [apprentice, firm] = side === "apprentices" ? [who, other] : [other, who];
    if (placing[apprentice] === firm) return "partner";
    if (wouldRather.some(([a, f]) => a === apprentice && f === firm)) return "rather";
    if (!asking) return null;
    const [asker, asked] = side === ask ? [who, other] : [other, who];
    return wishes[ask][asker].indexOf(asked) < asking.refused[asker] ? "refused" : null;
  };
}

export function PeopleView({ setup, onTap }: { setup: Setup; onTap?: (side: Side, who: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { wishes, ask, chosen } = setup;
  const n = sizeOf(setup);
  const placing = placingNow(setup);
  // In the middle of a round the places are not final, so nobody is told yet of someone better.
  const wouldRather = setup.asking && !isDone(setup) ? [] : rather(wishes, placing);
  const markOf = useMarks(setup, placing, wouldRather);
  const slot = (PEOPLE.width - 2 * PEOPLE.edge) / n;
  const xOf = (who: number) => PEOPLE.edge + (who + 0.5) * slot;
  const listed = n * PEOPLE.row;
  const above = PEOPLE.edge + listed + 8 + PEOPLE.head;
  const below = above + 2 * PEOPLE.head + PEOPLE.gap;
  const foot = below + PEOPLE.head + 8;
  const line = (apprentice: number, firm: number) =>
    `M${xOf(apprentice)} ${above + PEOPLE.head}L${xOf(firm)} ${below - PEOPLE.head - 3}`;
  const label = (side: Side, who: number) => {
    const other = side === "apprentices" ? placing[who] : placing.indexOf(who);
    const has = other >= 0 ? "placed" : "free";
    return t(`experiments.matching.person.${side}_${has}`, {
      name: nameOf(side, who),
      other: other >= 0 ? nameOf(otherSide(side), other) : "",
      list: wishes[side][who].map((k) => nameOf(otherSide(side), k)).join(", "),
    });
  };
  const everyone = (side: Side, y: number, lists: number) =>
    wishes[side].map((list, who) => (
      <g key={who}>
        <List
          x={xOf(who)}
          y={lists}
          width={Math.min(slot - 12, 44)}
          side={side}
          list={list}
          markOf={(other) => markOf(side, who, other)}
        />
        <Head
          side={side}
          who={who}
          x={xOf(who)}
          y={y}
          chosen={chosen?.side === side && chosen.who === who}
          label={label(side, who)}
          onTap={onTap && (() => onTap(side, who))}
        />
      </g>
    ));
  return (
    <svg
      viewBox={`0 0 ${PEOPLE.width} ${foot + listed + PEOPLE.edge}`}
      role={onTap ? "group" : "img"}
      aria-label={t("experiments.matching.view_people")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <g fill="none" strokeLinecap="round" pointerEvents="none">
        {placing.map(
          (firm, apprentice) =>
            firm >= 0 && (
              <path key={apprentice} d={line(apprentice, firm)} stroke="var(--text-primary)" strokeWidth={4.5} />
            ),
        )}
        {wouldRather.map(([apprentice, firm]) => (
          <path
            key={`${apprentice} ${firm}`}
            d={line(apprentice, firm)}
            stroke="currentColor"
            className="text-danger"
            strokeWidth={3}
            strokeDasharray="2 7"
          />
        ))}
        {questions(setup).map(([asker, asked]) => (
          <path
            key={asker}
            d={ask === "apprentices" ? line(asker, asked) : line(asked, asker)}
            stroke={hue(HUES[ask])}
            strokeWidth={3}
            strokeDasharray="10 7"
          />
        ))}
      </g>
      {everyone("apprentices", above, PEOPLE.edge)}
      {everyone("firms", below, foot)}
    </svg>
  );
}

const PLOT = { width: 480, height: 268, left: 52, right: 462, top: 16, foot: 222 } as const;
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Every way to place everybody, by the mean place of the partner on the lists of either side. */
function useAll(wishes: Wishes) {
  return useMemo(() => {
    const spots = new Map<string, { x: number; y: number; stable: boolean }>();
    for (const placing of placings(wishes.firms.length)) {
      const { apprentices, firms } = places(wishes, placing);
      const [x, y] = [mean(apprentices), mean(firms)];
      const stable = rather(wishes, placing).length === 0;
      const key = `${x} ${y}`;
      spots.set(key, { x, y, stable: stable || (spots.get(key)?.stable ?? false) });
    }
    return [...spots.values()].sort((a, b) => Number(a.stable) - Number(b.stable));
  }, [wishes]);
}

export function PlacingsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { wishes, asking, ask } = setup;
  const n = sizeOf(setup);
  const all = useAll(wishes);
  const placing = placingNow(setup);
  const full = !placing.includes(-1) && !(asking && asks(wishes, ask, asking).length);
  const now = full ? places(wishes, placing) : null;
  const xOf = (place: number) => PLOT.left + ((place - 0.8) / (n - 0.6)) * (PLOT.right - PLOT.left);
  const yOf = (place: number) => PLOT.foot - ((place - 0.8) / (n - 0.6)) * (PLOT.foot - PLOT.top);
  const ticks = Array.from({ length: n }, (_, k) => k + 1);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.matching.view_placings")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.foot}H${PLOT.right}`} fill="none" stroke="currentColor" />
      {ticks.map((k) => (
        <g key={k} fontSize={12.5} className="fill-current">
          <text x={xOf(k)} y={PLOT.foot + 17} textAnchor="middle">
            {formatNumber(k, 0, locale)}
          </text>
          <text x={PLOT.left - 8} y={yOf(k) + 4.4} textAnchor="end">
            {formatNumber(k, 0, locale)}
          </text>
        </g>
      ))}
      <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.height - 9} fontSize={13} textAnchor="middle" fill={hue(0)}>
        {t("experiments.matching.axis_apprentices")}
      </text>
      <text
        transform={`translate(17 ${(PLOT.top + PLOT.foot) / 2}) rotate(-90)`}
        fontSize={13}
        textAnchor="middle"
        fill={hue(1)}
      >
        {t("experiments.matching.axis_firms")}
      </text>
      {all.map(({ x, y, stable }) => (
        <circle
          key={`${x} ${y}`}
          cx={xOf(x)}
          cy={yOf(y)}
          r={stable ? 7 : 3.2}
          fill={stable ? "var(--text-primary)" : "currentColor"}
          opacity={stable ? 1 : 0.55}
        />
      ))}
      {now && (
        <circle
          cx={xOf(mean(now.apprentices))}
          cy={yOf(mean(now.firms))}
          r={12}
          fill="none"
          // A spot can be shared by a stable placing and one that is not.
          className={rather(wishes, placing).length ? "text-danger" : "text-primary"}
          stroke="currentColor"
          strokeWidth={2.5}
        />
      )}
    </svg>
  );
}
