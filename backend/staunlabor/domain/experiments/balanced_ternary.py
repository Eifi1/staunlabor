"""Four weights for forty loads (the page ``fourweights``): a balance with two pans, a load of whole kilograms on the left one, and four
weights that may stand on the right pan, on the left one beside the load, or aside.

**What is weighed** is a difference: the pans are level if the load equals the weights on the right less those beside it,
``L = d₁w₁ + … + d₄w₄`` with every ``d`` one of 1 (right), −1 (beside the load) and 0 (aside). :func:`solve` finds the places for a load by
trying them all, 3⁴ = 81 for four weights, and :func:`reach` every load that has any. With weights on the right pan alone a weight is there
or not, and four of them give at most 2⁴ − 1 = 15 loads.

**Which weights.** Weights that weigh every load up to ``R`` still weigh everything from ``w − R`` to ``w + R`` around a new weight ``w``;
that joins the old loads without a gap if ``w`` is at most ``2R + 1`` (:func:`ladder`). From nothing that makes 1, 3, 9, 27 and the reach 1,
4, 13, 40, that is ``(3ⁿ − 1)/2``. The places are then the load's digits in the balanced ternary system. "Bachet's problem needs no more than
four weights and these (unique) pound weights are 1,3,9 and 27" (E. O'Shea, "Bachet's problem: as few weights to weigh them all", arXiv
1010.5486, who has the proof that there is no other set of four after Hardy and Wright). For the right pan alone he has 15 = 1 + 2 + 4 + 8.

**Ours**: the third set, 1, 2, 5 and 10, for a comparison, and which of several ways :func:`solve` takes: as few weights beside the load as
possible, then as few weights as possible.

Left out: the errors of a real balance and of real weights, arms of unequal length, and loads between the whole kilograms."""

from __future__ import annotations

from dataclasses import dataclass
from functools import cache
from itertools import pairwise, product

#: The heaviest load of the page, kg, and the most weights a set may have.
MOST_KG = 40
MOST_WEIGHTS = 6
#: The page's sets of weights, kg: powers of three, powers of two, and steps as many coins have them.
SETS: dict[str, tuple[int, ...]] = {"threes": (1, 3, 9, 27), "twos": (1, 2, 4, 8), "coins": (1, 2, 5, 10)}

#: Where each weight stands: 1 on the right pan, −1 beside the load, 0 aside.
Places = tuple[int, ...]


@dataclass(frozen=True)
class Weighing:
    """The load on the left pan, kg; the weights, kg, the lightest first; and where each of them stands."""

    load_kg: int = 5
    weights: tuple[int, ...] = SETS["threes"]
    places: Places = (0, 0, 0, 0)


@dataclass(frozen=True)
class WeighingFigures:
    """The page's numbers for a :class:`Weighing`."""

    #: What the pans carry: the load and the weights beside it, and the weights on the right.
    left_kg: int
    right_kg: int
    #: The left less the right: naught if the pans are level.
    over_kg: int


@dataclass(frozen=True)
class Reach:
    """What a set of weights can weigh, in whole kilograms."""

    #: Every load that the right pan alone can match, and every load that both pans together can.
    right_only: tuple[int, ...]
    both: tuple[int, ...]
    #: Every load from 1 up to this one can be weighed, without a gap: with the right pan alone, and with both.
    right_only_to_kg: int
    both_to_kg: int


@dataclass(frozen=True)
class Step:
    """A new weight, kg, and the loads it adds: from the weight less all that was within reach to the weight with it."""

    weight_kg: int
    least_kg: int
    most_kg: int


def _check_weights(weights: tuple[int, ...]) -> None:
    if not 1 <= len(weights) <= MOST_WEIGHTS:
        raise ValueError(f"there must be 1 to {MOST_WEIGHTS} weights")
    if any(w != int(w) or w < 1 for w in weights) or any(a >= b for a, b in pairwise(weights)):
        raise ValueError("the weights must be whole kilograms, the lightest first")


def figures(weighing: Weighing) -> WeighingFigures:
    """What the two pans carry."""
    _check_weights(weighing.weights)
    load = weighing.load_kg
    if load != int(load) or load < 1:
        raise ValueError("load_kg must be whole and at least 1")
    if len(weighing.places) != len(weighing.weights) or any(place not in (-1, 0, 1) for place in weighing.places):
        raise ValueError("every weight needs a place: -1, 0 or 1")
    pairs = tuple(zip(weighing.weights, weighing.places, strict=True))
    left = load + sum(w for w, place in pairs if place == -1)
    right = sum(w for w, place in pairs if place == 1)
    return WeighingFigures(left_kg=left, right_kg=right, over_kg=left - right)


@cache
def _ways(weights: tuple[int, ...]) -> dict[int, Places]:
    """For every load that can be weighed the places taken: fewest weights beside the load, then fewest weights, then the first found."""
    found: dict[int, tuple[tuple[int, int], Places]] = {}
    for places in product((-1, 0, 1), repeat=len(weights)):
        load = sum(w * place for w, place in zip(weights, places, strict=True))
        cost = (places.count(-1), len(places) - places.count(0))
        if load > 0 and (load not in found or cost < found[load][0]):
            found[load] = (cost, places)
    return {load: places for load, (_, places) in sorted(found.items())}


def solve(load_kg: int, weights: tuple[int, ...]) -> Places | None:
    """Where the weights stand for a level balance; ``None`` if these weights cannot weigh the load."""
    _check_weights(weights)
    return _ways(weights).get(load_kg)


def _without_gap(loads: tuple[int, ...]) -> int:
    """The end of the run 1, 2, 3 … in ``loads``."""
    return next((k for k, load in enumerate(loads) if load != k + 1), len(loads))


def reach(weights: tuple[int, ...]) -> Reach:
    """Every load that ``weights`` can weigh, with the right pan alone and with both."""
    _check_weights(weights)
    ways = _ways(weights)
    both = tuple(ways)
    right_only = tuple(load for load, places in ways.items() if -1 not in places)
    return Reach(right_only, both, _without_gap(right_only), _without_gap(both))


def ladder(count: int) -> tuple[Step, ...]:
    """The heaviest next weight that leaves no gap, ``count`` times over, beginning with nothing: 1, 3, 9, 27 …"""
    if not 1 <= count <= MOST_WEIGHTS:
        raise ValueError(f"count must be 1 to {MOST_WEIGHTS}")
    steps: list[Step] = []
    within = 0
    for _ in range(count):
        weight = 2 * within + 1
        steps.append(Step(weight, weight - within, weight + within))
        within += weight
    return tuple(steps)
