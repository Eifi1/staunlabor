/**
 * Beside the net of bridges: the status, what a tap does, the town as a net,
 * the figures and what the rule says of this net.
 *
 * Apart from `bridges-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup } from "@eifi1/ui-kit";
import { Figures, type Tile } from "@/shared/ui/widget";
import { useBridgeNames } from "./bridges-map";
import { here, isDone, isTown, left, onward, repeated, type Setup, type Tap } from "./bridges-state";
import { MOST_BRIDGES, netOf, odd, pieces, twice, ways } from "./simulate/bridges";

const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

type Say = (key: string, values?: Record<string, string | number>) => string;
const useSay = (): Say => {
  const { t } = useTranslation();
  return (key, values = {}) =>
    t(
      `experiments.bridges.play.${key}`,
      Object.fromEntries(Object.entries(values).map(([name, value]) => [name, String(value)])),
    );
};

/** While one builds: what the last tap came to, or what to tap. */
function buildStatus(say: Say, setup: Setup, placeOf: (place: number) => string): string {
  if (setup.note === "full") return say("status.full", { n: MOST_BRIDGES });
  if (setup.note === "taken") return say("status.taken");
  if (setup.from !== null) return say("status.from", { place: placeOf(setup.from) });
  return say(isTown(setup.net) ? "status.build_town" : "status.build_net", { n: setup.built.length });
}

/** Where the walk stands, or how it ended. */
function walkStatus(say: Say, setup: Setup, placeOf: (place: number) => string): string {
  const place = here(setup);
  if (!setup.built.length) return say("status.empty");
  if (place === null) return say("status.start");
  if (isDone(setup)) {
    const again = repeated(setup);
    if (again) return say("status.twice", { n: again });
    return say(place === setup.start ? "status.closed" : "status.done");
  }
  const crossed = { n: setup.built.length - left(setup).length, all: setup.built.length };
  if (!setup.plan.length && !onward(setup).length) return say("status.stuck", crossed);
  return say(setup.note === "blocked" ? "status.blocked" : "status.here", { place: placeOf(place), ...crossed });
}

/** What the numbers of bridges say of the whole net. */
function useRule(setup: Setup) {
  const { net, built: sites } = setup;
  return useMemo(() => {
    const whole = netOf(net, sites);
    const parts = pieces(whole);
    return {
      ends: odd(whole),
      parts,
      walks: sum(sites.length ? ways(whole) : [0]),
      again: parts === 1 ? [twice(whole).length, twice(whole, true).length] : null,
    };
  }, [net, sites]);
}

function verdict(say: Say, { ends, parts }: ReturnType<typeof useRule>, placeOf: (place: number) => string): string {
  if (!parts) return "";
  if (parts > 1) return say("rule.apart");
  if (ends.length > 2) return say("rule.none", { n: ends.length });
  return ends.length ? say("rule.walk", { a: placeOf(ends[0]), b: placeOf(ends[1]) }) : say("rule.round");
}

export function BridgesColumn({
  setup,
  asNet,
  onAsNet,
  onTap,
}: {
  setup: Setup;
  asNet: boolean;
  onAsNet: (on: boolean) => void;
  onTap: (tap: Tap) => void;
}) {
  const say = useSay();
  const { placeOf } = useBridgeNames(setup.net);
  const rule = useRule(setup);
  const place = here(setup);
  const rest = left(setup);
  const on = useMemo(() => {
    const open = left(setup);
    return place === null || !open.length ? 0 : ways(netOf(setup.net, open))[place];
  }, [setup, place]);
  const tile = (key: string, value: number | null, note: string): Tile => ({
    key,
    label: say(key),
    value,
    digits: 0,
    note,
  });
  const walking = setup.tap === "walk" && setup.crossed.length > 0 && rest.length > 0;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {setup.tap === "build" ? buildStatus(say, setup, placeOf) : walkStatus(say, setup, placeOf)}
      </p>
      <ToggleGroup
        label={say("tap")}
        labelPlacement="above"
        size="sm"
        value={setup.tap}
        onChange={onTap}
        options={(["walk", "build"] as const).map((tap) => ({ value: tap, label: say(`taps.${tap}`) }))}
      />
      {isTown(setup.net) && (
        <Switch label={say("as_net")} description={say("as_net_note")} checked={asNet} onCheckedChange={onAsNet} />
      )}
      <Figures
        tiles={
          walking
            ? [tile("left", rest.length, say("left_note")), tile("on", on, say("on_note"))]
            : [
                tile("odd", rule.ends.length, say("odd_note")),
                tile("ways", rule.walks, say("ways_note")),
                tile(
                  "twice",
                  rule.again && rule.again[0],
                  rule.again || !setup.built.length
                    ? say("twice_note", { n: rule.again ? rule.again[1] : 0 })
                    : say("twice_apart"),
                ),
              ]
        }
      />
      <p className="text-sm">{verdict(say, rule, placeOf)}</p>
    </>
  );
}
