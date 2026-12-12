/**
 * The drawings of the contact exhibit's page: `TouchView`, `IceView`.
 *
 * Apart from `contact-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `contact-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ContactTableRequest } from "@/shared/types/experiments";
import { MATERIAL_NAMES, fingerC, type MaterialName } from "./simulate/contact";
import { VIEW_FRAME } from "./stage";

export type ContactTable = ContactTableRequest;

/** The blocks' colours, the same in light and dark: what each material looks like. */
const BLOCK_FILL: Record<MaterialName, string> = {
  aluminium: "#c3cad1",
  steel: "#7f8a95",
  glass: "#a9d8e4",
  plastic: "#ece6d2",
  wood: "#b4804c",
  foam: "#f6f3ea",
};
const SKIN_FILL = "#e8b796";
const SKIN_LINE = "#9c6a52";
const ICE_FILL = "#dff3fb";
const WATER_FILL = "#7fb8e0";
const MERCURY = "#d64541";

/** A temperature as a colour, blue at 10 °C to red at 40 °C: the fingertip as warm as it is. */
function warmth(c: number): string {
  const f = Math.min(1, Math.max(0, (c - 10) / 30));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * f);
  return `rgb(${mix(70, 220)}, ${mix(130, 90)}, ${mix(220, 60)})`;
}

/** The blocks in a row on the table, the finger on one of them, a thermometer at its tip. */
const TOUCH = {
  width: 400,
  height: 230,
  blockW: 56,
  gap: 8,
  left: 14,
  top: 160,
  bottom: 210,
  tubeTop: 20,
  tubeBottom: 140,
  /** The thermometer's scale, °C: the room's 5 °C to a hand's 42 °C fit in it. */
  scale: [0, 45] as const,
} as const;

function blockX(i: number) {
  return TOUCH.left + i * (TOUCH.blockW + TOUCH.gap);
}

export function TouchView({
  table,
  block,
  onBlock,
}: {
  table: ContactTable;
  block: MaterialName;
  onBlock?: (name: MaterialName) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = MATERIAL_NAMES.indexOf(block);
  const cx = blockX(at) + TOUCH.blockW / 2;
  const finger = fingerC(table.materials[block], table);
  // The thermometer beside the finger, on whichever side has room.
  const tube = at >= 4 ? cx - 30 : cx + 30;
  const [low, high] = TOUCH.scale;
  const level = (c: number) =>
    TOUCH.tubeBottom - ((Math.min(high, Math.max(low, c)) - low) / (high - low)) * (TOUCH.tubeBottom - TOUCH.tubeTop);
  const mark = (c: number, label: string, key: string) => (
    <g key={key}>
      <line x1={tube - 9} x2={tube + 9} y1={level(c)} y2={level(c)} stroke="currentColor" strokeDasharray="3 2" />
      <text
        x={at >= 4 ? tube - 12 : tube + 12}
        y={level(c) + 4}
        fontSize={13}
        fill="currentColor"
        textAnchor={at >= 4 ? "end" : "start"}
      >
        {label}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${TOUCH.width} ${TOUCH.height}`}
      role="img"
      aria-label={t("experiments.contact.touch.view", {
        block: t(`experiments.contact.in_text.${block}`),
        finger: formatNumber(finger, 1, locale),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <rect
        x={0}
        y={TOUCH.bottom}
        width={TOUCH.width}
        height={TOUCH.height - TOUCH.bottom}
        fill="currentColor"
        opacity={0.15}
      />
      {MATERIAL_NAMES.map((name, i) => (
        <rect
          key={name}
          x={blockX(i)}
          y={TOUCH.top}
          width={TOUCH.blockW}
          height={TOUCH.bottom - TOUCH.top}
          rx={3}
          fill={BLOCK_FILL[name]}
          fillOpacity={name === "glass" ? 0.75 : 1}
          stroke="currentColor"
          strokeWidth={name === block ? 2 : 1}
          className={onBlock ? "cursor-pointer" : undefined}
          onClick={onBlock ? () => onBlock(name) : undefined}
        />
      ))}
      {/* Wood's grain and foam's cells, so the two read as what they are. */}
      {[0, 1, 2].map((k) => (
        <line
          key={`grain-${k}`}
          x1={blockX(4) + 6}
          x2={blockX(4) + TOUCH.blockW - 6}
          y1={TOUCH.top + 12 + 13 * k}
          y2={TOUCH.top + 14 + 13 * k}
          stroke="#7a5230"
          strokeWidth={1}
          pointerEvents="none"
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle
          key={`cell-${k}`}
          cx={blockX(5) + 10 + (k % 3) * 18}
          cy={TOUCH.top + 15 + Math.floor(k / 3) * 20}
          r={4}
          fill="none"
          stroke="#c9c1a8"
          pointerEvents="none"
        />
      ))}
      {/* The finger, pressed on the block; its tip as warm as it is. */}
      <rect x={cx - 11} y={-12} width={22} height={TOUCH.top + 12} rx={11} fill={SKIN_FILL} stroke={SKIN_LINE} />
      <ellipse cx={cx} cy={TOUCH.top - 3} rx={10} ry={4} fill={warmth(finger)} />
      {/* The thermometer at the fingertip. */}
      <rect
        x={tube - 4}
        y={TOUCH.tubeTop}
        width={8}
        height={TOUCH.tubeBottom - TOUCH.tubeTop + 6}
        rx={4}
        fill="none"
        stroke="currentColor"
      />
      <rect x={tube - 2} y={level(finger)} width={4} height={TOUCH.tubeBottom + 4 - level(finger)} fill={MERCURY} />
      <circle cx={tube} cy={TOUCH.tubeBottom + 10} r={7} fill={MERCURY} stroke="currentColor" />
      <line x1={tube} x2={cx} y1={TOUCH.tubeBottom + 10} y2={TOUCH.top - 3} stroke="currentColor" strokeWidth={1} />
      {mark(table.hand_c, t("experiments.contact.touch.mark_hand"), "hand")}
      {mark(table.room_c, t("experiments.contact.touch.mark_room"), "room")}
      {/* The reading beside the bulb, on the side away from the finger. */}
      <text
        x={at >= 4 ? tube - 12 : tube + 12}
        y={TOUCH.tubeBottom + 15}
        fontSize={15}
        fontWeight={600}
        fill="currentColor"
        textAnchor={at >= 4 ? "end" : "start"}
      >
        {`${formatNumber(finger, 1, locale)} °C`}
      </text>
    </svg>
  );
}

/** Two plates side by side on the table, an ice cube on each, melted from below. */
const ICE = { width: 400, height: 200, plateTop: 150, plateBottom: 185, plateW: 170, scale: 2400 } as const;

export function IceView({
  table,
  plates,
  melted,
}: {
  table: ContactTable;
  plates: [MaterialName, MaterialName];
  /** The layer melted off each cube, m. */
  melted: [number, number];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const side = table.cube_m * ICE.scale;
  return (
    <svg
      viewBox={`0 0 ${ICE.width} ${ICE.height}`}
      role="img"
      aria-label={t("experiments.contact.ice.view", {
        left: t(`experiments.contact.in_text.${plates[0]}`),
        right: t(`experiments.contact.in_text.${plates[1]}`),
        leftShare: formatNumber((100 * melted[0]) / table.cube_m, 0, locale),
        rightShare: formatNumber((100 * melted[1]) / table.cube_m, 0, locale),
      })}
      className={VIEW_FRAME}
    >
      <rect
        x={0}
        y={ICE.plateBottom}
        width={ICE.width}
        height={ICE.height - ICE.plateBottom}
        fill="currentColor"
        opacity={0.15}
      />
      {plates.map((name, i) => {
        const x = 20 + i * (ICE.plateW + 20);
        const mid = x + ICE.plateW / 2;
        const left = side - melted[i] * ICE.scale;
        const puddle = side + (ICE.plateW - side - 10) * Math.min(1, melted[i] / table.cube_m);
        return (
          <g key={i}>
            <rect
              x={x}
              y={ICE.plateTop}
              width={ICE.plateW}
              height={ICE.plateBottom - ICE.plateTop}
              rx={3}
              fill={BLOCK_FILL[name]}
              fillOpacity={name === "glass" ? 0.75 : 1}
              stroke="currentColor"
            />
            {melted[i] > 0 && (
              <rect x={mid - puddle / 2} y={ICE.plateTop - 3} width={puddle} height={3} rx={1.5} fill={WATER_FILL} />
            )}
            {left > 0.2 && (
              <rect
                x={mid - side / 2}
                y={ICE.plateTop - 3 - left}
                width={side}
                height={left}
                rx={3}
                fill={ICE_FILL}
                stroke="#8fb8c9"
              />
            )}
            <text x={mid} y={ICE.plateBottom - 12} fontSize={12} fill="#3a3a3a" textAnchor="middle">
              {t(`experiments.contact.blocks.${name}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
