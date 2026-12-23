/**
 * Beside the map of the four colours: the brushes, the status, how the page
 * paints, the pot and the figures.
 *
 * Apart from `fourcolours-page.tsx`, which holds the state and the play, for
 * the size limits (Marcel, 2026-12-11).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatPowerOfTen, Select, Switch } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { usePot, type Names } from "./fourcolours-map";
import { atEnd, mapped, potted, WAYS, type Setup, type Way } from "./fourcolours-state";
import {
  borders,
  clashes,
  LEAST_COLOURS,
  LEAST_COUNTRIES,
  MOST_COLOURS,
  MOST_COUNTRIES,
  ways,
  type Atlas,
} from "./simulate/fourcolours";

const useSay = () => {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.fourcolours.play.${key}`, o);
};

/** The pot's colours to choose from, each with its number. */
export function Brushes({ setup, onBrush }: { setup: Setup; onBrush: (colour: number) => void }) {
  const say = useSay();
  const pot = usePot();
  return (
    <div role="group" aria-label={say("brushes")} className="flex flex-wrap justify-center gap-2">
      {Array.from({ length: setup.colours }, (_, i) => i + 1).map((colour) => (
        <button
          key={colour}
          type="button"
          aria-pressed={setup.brush === colour}
          aria-label={say("brush", { k: String(colour) })}
          onClick={() => onBrush(colour)}
          className={`size-9 rounded-full border-2 text-sm font-semibold ${
            setup.brush === colour ? "border-current ring-2 ring-current ring-offset-2" : "border-subtle"
          } ring-offset-surface`}
          style={{ background: pot(colour) }}
        >
          <span className="rounded-full bg-surface px-1.5 text-primary">{colour}</span>
        </button>
      ))}
    </div>
  );
}

/** What the map shows now: a clash first, then how the page's own painting goes, then how far one is. */
function useStatus(setup: Setup, sheet: Atlas, names: Names): string {
  const say = useSay();
  const { painted, colours, run } = setup;
  const all = String(painted.length);
  const n = String(painted.filter((c) => c > 0).length);
  const used = new Set(painted.filter((c) => c > 0)).size;
  const k = String(used);
  const alike = clashes(sheet.net, painted);
  if (alike.length) {
    const [a, b] = alike[0].map((country) => names(country).name);
    return say(alike.length === 1 ? "status.clash" : "status.clashes", { a, b, n: String(alike.length) });
  }
  if (run && !atEnd(setup)) {
    const back = run.attempt.steps.slice(0, run.at).filter(([, colour]) => colour === 0).length;
    return say(back ? "status.back" : "status.going", { n, all, k, back: String(back) });
  }
  if (run && run.attempt.stuck >= 0)
    return say("status.stuck", { a: names(run.attempt.stuck).name, n, colours: String(colours) });
  if (run && !run.attempt.done) return say("status.failed", { colours: String(colours) });
  if (n === "0") return say("status.start");
  if (n !== all) return say("status.going", { n, all, k });
  return `${say("status.done", { all, k })} ${say(ways(sheet, used - 1) ? "status.fewer" : "status.fewest")}`;
}

/** A count in full up to a thousand million, then as a power of ten. */
const big = (value: number, locale: string) =>
  value < 1e10 ? formatNumber(value, 0, locale) : formatPowerOfTen(value, { locale });

export function FourColoursColumn({
  setup,
  sheet,
  names,
  net,
  onNet,
  onSetup,
}: {
  setup: Setup;
  sheet: Atlas;
  names: Names;
  /** Whether the net lies over the map. */
  net: boolean;
  onNet: (on: boolean) => void;
  onSetup: (next: Setup) => void;
}) {
  const say = useSay();
  const status = useStatus(setup, sheet, names);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Select
        label={say("way")}
        value={setup.way}
        onChange={(e) => onSetup({ ...setup, way: e.target.value as Way, run: null })}
      >
        {WAYS.map((way) => (
          <option key={way} value={way}>
            {say(`ways.${way}`)}
          </option>
        ))}
      </Select>
      <p className="text-caption text-muted">{say(`way_hints.${setup.way}`)}</p>
      <SliderField
        label={say("colours")}
        unit=""
        value={setup.colours}
        min={LEAST_COLOURS}
        max={MOST_COLOURS}
        step={1}
        digits={0}
        marks={[4]}
        onChange={(v) => onSetup(potted(setup, whole(v, LEAST_COLOURS, MOST_COLOURS)))}
      />
      {setup.name === "drawn" && (
        <SliderField
          label={say("countries")}
          unit=""
          value={setup.countries}
          min={LEAST_COUNTRIES}
          max={MOST_COUNTRIES}
          step={1}
          digits={0}
          onChange={(v) => onSetup(mapped(setup, { countries: whole(v, LEAST_COUNTRIES, MOST_COUNTRIES) }))}
        />
      )}
      <Switch label={say("net")} description={say("net_hint")} checked={net} onCheckedChange={onNet} />
      <MapFigures setup={setup} sheet={sheet} names={names} />
    </>
  );
}

/** A typed number brought onto the slider's range. */
const whole = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));

/** The borders, the country with the most neighbours, the colours used, and how many ways there are. */
function MapFigures({ setup, sheet, names }: { setup: Setup; sheet: Atlas; names: Names }) {
  const say = useSay();
  const locale = useLocale();
  const { painted, colours } = setup;
  const { net } = sheet;
  const possible = useMemo(() => ways(sheet, colours), [sheet, colours]);
  const near = net.map((n) => n.length);
  const most = Math.max(...near);
  const first = names(near.indexOf(most)).name;
  const others = near.filter((n) => n === most).length - 1;
  return (
    <>
      <Figures
        tiles={[
          {
            key: "borders",
            label: say("borders"),
            value: borders(net),
            digits: 0,
            note: say("borders_note", { n: String(net.length) }),
          },
          {
            key: "most",
            label: say("most"),
            value: most,
            digits: 0,
            note: others ? say("most_others", { a: first, n: String(others) }) : first,
          },
          {
            key: "used",
            label: say("used"),
            value: new Set(painted.filter((c) => c > 0)).size,
            digits: 0,
            note: say("used_note"),
          },
        ]}
      />
      <p className="text-sm">{say("possible", { colours: String(colours), ways: big(possible, locale) })}</p>
    </>
  );
}
