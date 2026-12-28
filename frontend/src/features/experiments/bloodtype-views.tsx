/**
 * The drawings of the page about blood groups: `FamilyView`, `GivingView`, `PeopleView`.
 *
 * Apart from `bloodtype-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bloodtype-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bloodtype.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COUNTED_PCT,
  GROUPS,
  suits,
  type BloodtypeFigures,
  type Genotype,
  type Group,
  type Product,
} from "./simulate/bloodtype";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the two marks, the same in every drawing; O has none. */
const HUES = { A: 0, B: 2, suits: 3 } as const;
type Mark = "A" | "B";
const marksOf = (group: Group): Mark[] => (["A", "B"] as const).filter((mark) => group.includes(mark));

/** The page's word for a group or a form of the gene: the letters, and O as the language writes it. */
function useNames() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bloodtype.names.${key}`);
}

const FAMILY = { width: 340, height: 252, left: 100, top: 78, cell: 114, row: 82, chip: 14 } as const;

/** One form of the gene: filled for A and B, dashed and empty for O, which gives nothing that shows. */
function Chip({ x, y, form }: { x: number; y: number; form: string }) {
  const hue = useChartHue();
  const names = useNames();
  const colour = form === "A" || form === "B" ? hue(HUES[form]) : "currentColor";
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={FAMILY.chip}
        fill={form === "O" ? "none" : colour}
        fillOpacity={0.25}
        stroke={colour}
        strokeWidth={2}
        strokeDasharray={form === "O" ? "3 3" : undefined}
      />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={600} className="fill-current">
        {names(form)}
      </text>
    </g>
  );
}

/** What the parents carry, at the edge, and their four equally likely children in the square between. */
export function FamilyView({ mother, father, shown }: { mother: Genotype; father: Genotype; shown: BloodtypeFigures }) {
  const { t } = useTranslation();
  const names = useNames();
  const f = (key: string) => t(`experiments.bloodtype.family.${key}`);
  const { left, top, cell, row } = FAMILY;
  const group = (of: Group) => t("experiments.bloodtype.family.group", { group: names(of) });
  const middle = (k: number) => left + cell * (k + 0.5);
  return (
    <svg
      viewBox={`0 0 ${FAMILY.width} ${FAMILY.height}`}
      role="img"
      aria-label={t("experiments.bloodtype.view_family")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current" textAnchor="middle">
        <text x={left / 2} y={32}>
          {f("mother")}
        </text>
        <text x={left / 2} y={50} fontWeight={600}>
          {group(shown.mother_group)}
        </text>
        <text x={left + cell} y={22}>
          {f("father")}
          {NBSP}
          <tspan fontWeight={600}>{group(shown.father_group)}</tspan>
        </text>
      </g>
      {[...father].map((form, k) => (
        <Chip key={k} x={middle(k)} y={50} form={form} />
      ))}
      {[...mother].map((form, k) => (
        <Chip key={k} x={left / 2} y={top + row * (k + 0.5)} form={form} />
      ))}
      {shown.children.map((child, k) => {
        const x = middle(k % 2);
        const y = top + row * Math.floor(k / 2);
        return (
          <g key={k}>
            <rect
              x={x - cell / 2}
              y={y}
              width={cell}
              height={row}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.5}
            />
            <Chip x={x - 18} y={y + 28} form={child[0]} />
            <Chip x={x + 18} y={y + 28} form={child[1]} />
            <text x={x} y={y + 66} textAnchor="middle" fontSize={13} fontWeight={600} className="fill-current">
              {group(shown.child_groups[k])}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const GIVING = { width: 340, height: 312, left: 112, top: 104, column: 56, row: 50 } as const;

/** A red cell with its marks: triangles for A, squares for B, none for O. */
function RedCell({ x, y, marks }: { x: number; y: number; marks: Mark[] }) {
  const hue = useChartHue();
  const spots = marks.length ? [0, 1, 2, 3].map((k) => ({ k, mark: marks[k % marks.length] })) : [];
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={9} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {spots.map(({ k, mark }) => (
        <path
          key={k}
          d={mark === "A" ? "M-4,-9 L4,-9 L0,-16 Z" : "M-3.5,-9 h7 v-7 h-7 Z"}
          transform={`rotate(${90 * k})`}
          fill={hue(HUES[mark])}
        />
      ))}
    </g>
  );
}

/** Antibodies: a Y for each mark they are against. */
function Antibodies({ x, y, against }: { x: number; y: number; against: Mark[] }) {
  const hue = useChartHue();
  return (
    <g fill="none" strokeWidth={3} strokeLinecap="round">
      {against.map((mark, k) => (
        <path
          key={mark}
          d={`M${x + 18 * (k - (against.length - 1) / 2)},${y + 9} v-9 l-6,-8 m6,8 l6,-8`}
          stroke={hue(HUES[mark])}
        />
      ))}
    </g>
  );
}

/** What the donor brings or the receiver has, drawn, and its name beside or under it. */
function Party({ x, y, group, side, product }: { x: number; y: number; group: Group } & PartyRole) {
  const { t } = useTranslation();
  const names = useNames();
  const own = marksOf(group);
  const against = marksOf("AB").filter((mark) => !own.includes(mark));
  const cells = (side === "donor") === (product === "cells");
  const antibodies = against.map((mark) => t("experiments.bloodtype.giving.against", { mark }));
  const lines = cells ? [] : antibodies.length ? antibodies : [t("experiments.bloodtype.giving.none")];
  const donor = side === "donor";
  // Beside its picture, a donor's words are centred on it, however many lines they have.
  const first = donor ? y + 5 - 7 * lines.length : y + 31;
  return (
    <g>
      {cells ? <RedCell x={x} y={y} marks={own} /> : <Antibodies x={x} y={y} against={against} />}
      <g className="fill-current" textAnchor={donor ? "start" : "middle"}>
        <text x={donor ? x + 28 : x} y={first} fontSize={14} fontWeight={600}>
          {names(group)}
        </text>
        {lines.map((line, k) => (
          <text key={line} x={donor ? x + 28 : x} y={first + 14 * (k + 1)} fontSize={12}>
            {line}
          </text>
        ))}
      </g>
    </g>
  );
}

interface PartyRole {
  side: "donor" | "receiver";
  product: Product;
}

/** Who may give to whom, sixteen pairs: a tick where nothing clashes, a cross where an antibody meets its mark; the chosen receiver framed. */
export function GivingView({ receiver, product }: { receiver: Group; product: Product }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, top, column, row } = GIVING;
  const middle = (k: number) => left + column * (k + 0.5);
  return (
    <svg
      viewBox={`0 0 ${GIVING.width} ${GIVING.height}`}
      role="img"
      aria-label={t(`experiments.bloodtype.view_giving_${product}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={8} y={94}>
          {t("experiments.bloodtype.giving.donor")}
        </text>
        <text x={left + 2 * column} y={17} textAnchor="middle">
          {t("experiments.bloodtype.giving.receiver")}
        </text>
      </g>
      {GROUPS.map((group, k) => (
        <g key={group}>
          <Party x={middle(k)} y={41} group={group} side="receiver" product={product} />
          <Party x={24} y={top + row * (k + 0.5)} group={group} side="donor" product={product} />
          <path d={`M8,${top + row * k} H${left + 4 * column}`} stroke="currentColor" strokeOpacity={0.3} />
        </g>
      ))}
      {GROUPS.flatMap((donor, i) =>
        GROUPS.map((to, k) => {
          const at = `translate(${middle(k)} ${top + row * (i + 0.5)})`;
          return suits(donor, to, product) ? (
            <g key={`${donor}${to}`} transform={at} data-pair="suits">
              <circle r={15} fill={hue(HUES.suits)} fillOpacity={0.25} stroke={hue(HUES.suits)} strokeWidth={2} />
              <path d="M-7,0 l5,6 l9,-11" fill="none" stroke="currentColor" strokeWidth={2.5} />
            </g>
          ) : (
            <path
              key={`${donor}${to}`}
              transform={at}
              d="M-5,-5 L5,5 M5,-5 L-5,5"
              stroke="currentColor"
              strokeOpacity={0.6}
              strokeWidth={2}
            />
          );
        }),
      )}
      <rect
        x={left + column * GROUPS.indexOf(receiver) + 1}
        y={22}
        width={column - 2}
        height={GIVING.height - 26}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}

const PEOPLE = { width: 340, height: 196, left: 10, right: 330, first: 18, row: 45, bar: 14 } as const;

/** The groups' shares by the rule, as bars, and the counted ones of the Swiss recruits, as diamonds; filled where the blood suits the receiver. */
export function PeopleView({ shown }: { shown: BloodtypeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const names = useNames();
  const hue = useChartHue();
  const long = (pct: number) => ((PEOPLE.right - PEOPLE.left) * pct) / 100;
  const pct = (value: number) => `${formatNumber(value, 1, locale)}${NBSP}%`;
  return (
    <svg
      viewBox={`0 0 ${PEOPLE.width} ${PEOPLE.height}`}
      role="img"
      aria-label={t("experiments.bloodtype.view_people")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {GROUPS.map((group, k) => {
        const y = PEOPLE.first + PEOPLE.row * k;
        const middle = y + 7 + PEOPLE.bar / 2;
        const x = PEOPLE.left + long(COUNTED_PCT[group]);
        return (
          <g key={group}>
            <g fontSize={13} className="fill-current">
              <text x={PEOPLE.left} y={y} fontWeight={600}>
                {names(group)}
                {NBSP}
                {NBSP}
                {pct(shown.shares_pct[group])}
              </text>
              <text x={PEOPLE.right} y={y} textAnchor="end">
                {t("experiments.bloodtype.people.counted", { share: pct(COUNTED_PCT[group]) })}
              </text>
            </g>
            <rect
              x={PEOPLE.left}
              y={y + 7}
              width={PEOPLE.right - PEOPLE.left}
              height={PEOPLE.bar}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <rect
              x={PEOPLE.left}
              y={y + 7}
              width={long(shown.shares_pct[group])}
              height={PEOPLE.bar}
              fill={shown.donors.includes(group) ? hue(HUES.suits) : "currentColor"}
              fillOpacity={shown.donors.includes(group) ? 0.8 : 0.25}
            />
            <path
              d={`M${x.toFixed(1)},${middle - 9} l6,9 l-6,9 l-6,-9 Z`}
              fill="var(--bg-surface-2)"
              stroke="currentColor"
              strokeWidth={2}
            />
          </g>
        );
      })}
    </svg>
  );
}
