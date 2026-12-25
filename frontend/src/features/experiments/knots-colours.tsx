/**
 * The knots' second card: a closed rope in three pieces that the reader colours, a trefoil or, with one crossing turned
 * over, a plain ring.
 *
 * Apart from `knots-page.tsx` from the first line (the size limits). The rule and the count are the port's
 * (`simulate/knots.ts`).
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ClosedView } from "./knots-views";
import { colourings, COLOURS, kept, type Diagram } from "./simulate/knots";
import { SIDE } from "./stage";

const COLOUR_NAMES = ["blue", "orange", "green"] as const;

/** Which line the reader is told about his colours. */
function verdict(diagram: Diagram, colours: readonly number[]): string {
  if (!kept(diagram, colours).every(Boolean)) return "broken";
  return colours.every((colour) => colour === colours[0]) ? "one" : "proven";
}

export function ColoursCard({ diagram, onDiagram }: { diagram: Diagram; onDiagram: (next: Diagram) => void }) {
  const { t } = useTranslation();
  const [colours, setColours] = useState([0, 0, 0]);
  const c = (key: string, values?: Record<string, string>) => t(`experiments.knots.colours.${key}`, values);
  const paint = (piece: number) => setColours(colours.map((was, k) => (k === piece ? (was + 1) % COLOURS : was)));
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={c("rope")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={diagram}
            onChange={(next: Diagram) => onDiagram(next)}
            options={(["trefoil", "ring"] as const).map((value) => ({ value, label: c(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            <ClosedView diagram={diagram} colours={colours} />
            <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <div className="flex flex-wrap gap-2">
            {colours.map((colour, piece) => (
              <Button key={piece} variant="secondary" size="sm" onClick={() => paint(piece)}>
                {c("piece", { n: String(piece + 1), colour: c(`names.${COLOUR_NAMES[colour]}`) })}
              </Button>
            ))}
          </div>
          <p className="text-sm font-medium text-primary" aria-live="polite">
            {c(`status.${verdict(diagram, colours)}`)}
          </p>
          <Figures
            tiles={[
              { key: "allowed", label: c("allowed"), value: colourings(diagram), digits: 0 },
              { key: "plain", label: c("plain"), value: COLOURS, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
