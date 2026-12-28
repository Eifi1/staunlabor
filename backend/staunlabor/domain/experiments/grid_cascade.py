"""One line drops out and the lights go out across a country (the page ``blackout``): how the power of a grid spreads over its lines,
what the others take over when one is gone, and which of them then switch off in their turn.

**The flow** is the linear one every planner starts with (Bernstein, Bienstock, Hay, Uzunoglu, Zussman, *Power Grid Vulnerability to
Geographically Correlated Failures*, arXiv:1206.1099, equations 1 and 2). Every place has a phase angle ``θ``; a line of length ``x``
from ``i`` to ``j`` carries ``f = (θᵢ − θⱼ)/x``, and what runs into a place and is fed in there runs out or is used there. The paper
takes a line's reactance as proportional to its length, and since only the ratios count, the length itself stands for it.

**The cascade** (:func:`run`) is the paper's "Cascading Failure Model" in its deterministic form without the moving average: a line
is gone; in every part of the grid that still hangs together supply and demand are brought to the smaller of the two; the flow is
worked out anew; every line above its limit switches off; and so on until none is. **The limits** (:func:`limits`) are the paper's
two kinds. ``even``: each line gets its own flow at full consumption times a factor of safety. ``rule``: each gets the largest flow it
has to take when any other single line is gone, times that factor (the N−1 rule).

**The country is invented**: three power stations in the north, six regions with their consumption, fourteen lines. The **ring** is the
paper's M-ring for M = 2, two stations and four towns, every line to a station double; its unit is 1000 MW here.

**Chosen here**: no line is built for less than 100 MW (the ring's two ties carry nothing until a line is gone); the control room, if
it acts, takes the same share off every consumer and station, just enough and before any line switches off. **Left out**: voltage and
reactive power, the frequency (the page ``mains`` has it), the minutes a hot line takes to sag, protection that errs, stations that
trip, and all that people do.
"""

from __future__ import annotations

from dataclasses import dataclass

#: The places: a name, where the drawing has it (km from the left and from the top), and the power fed in there at full
#: consumption, MW; negative where it is used.
NODES = {
    "country": (
        ("A", 80, 40, 1400.0),
        ("B", 200, 30, 1500.0),
        ("C", 330, 50, 2200.0),
        ("D", 40, 130, -1100.0),
        ("E", 150, 125, -400.0),
        ("F", 270, 130, -500.0),
        ("G", 85, 220, -1500.0),
        ("H", 205, 225, -1100.0),
        ("I", 330, 215, -500.0),
    ),
    "ring": (
        ("A", 185, 55, 2000.0),
        ("B", 185, 205, 2000.0),
        ("C", 50, 55, -1000.0),
        ("D", 320, 55, -1000.0),
        ("E", 320, 205, -1000.0),
        ("F", 50, 205, -1000.0),
    ),
}
#: The lines: from, to, length in km. Two in a row between the same places are twins.
LINES = {
    "country": (
        ("B", "C", 132),
        ("A", "D", 98),
        ("A", "E", 110),
        ("B", "E", 107),
        ("B", "F", 122),
        ("C", "F", 100),
        ("D", "E", 110),
        ("D", "G", 101),
        ("E", "G", 115),
        ("E", "H", 114),
        ("F", "H", 115),
        ("F", "I", 104),
        ("G", "H", 120),
        ("H", "I", 125),
    ),
    "ring": (
        ("A", "C", 100),
        ("A", "C", 100),
        ("A", "D", 100),
        ("A", "D", 100),
        ("D", "E", 100),
        ("B", "E", 100),
        ("B", "E", 100),
        ("B", "F", 100),
        ("B", "F", 100),
        ("F", "C", 100),
    ),
}
RULES = ("even", "rule")
#: The consumption, a share of the full one, and the reserve on every line, a share on top.
USE = (0.3, 1.0)
RESERVE = (0.0, 3.0)
#: No line is built for less, MW.
LEAST_MW = 100.0
#: A line switches off above its limit by more than this share: rounding alone never trips one.
SLACK = 1e-9


@dataclass(frozen=True)
class Setup:
    """The page's settings: the grid, how its limits are set, the consumption, the reserve, the line that drops out (counted from 1;
    0 for none) and whether the control room cuts consumption in time."""

    grid: str = "country"
    rule: str = "even"
    use: float = 1.0
    reserve: float = 0.2
    cut: int = 0
    acts: bool = False

    def __post_init__(self) -> None:
        if self.grid not in NODES:
            raise ValueError(f"no such grid: {self.grid!r}")
        if self.rule not in RULES:
            raise ValueError(f"no such rule: {self.rule!r}")
        if not USE[0] <= self.use <= USE[1]:
            raise ValueError("the consumption is 30 to 100 percent of the full one")
        if not RESERVE[0] <= self.reserve <= RESERVE[1]:
            raise ValueError("the reserve is naught to 300 percent")
        if self.cut not in range(len(LINES[self.grid]) + 1):
            raise ValueError("the line that drops out is one of the grid's, or none")


@dataclass(frozen=True)
class Step:
    """The grid between two rounds of switching off: which lines are in, what each carries, what each place feeds in or uses, MW, and
    the lines above their limit, which go next."""

    up: tuple[bool, ...]
    flows: tuple[float, ...]
    power: tuple[float, ...]
    over: tuple[int, ...]


@dataclass(frozen=True)
class Figures:
    """What the page says: the share of the consumption still supplied, the lines gone after the first and the rounds they went in,
    the fullest line's load before anything happened, what the control room has to cut (a share), the reserve built in on average,
    and how many of the lines, each cut alone, pull others along."""

    supplied: float
    more: int
    rounds: int
    fullest: float
    shed: float
    built: float
    pulling: int


def _ends(grid: str) -> list[tuple[int, int, int]]:
    place = {node[0]: i for i, node in enumerate(NODES[grid])}
    return [(place[a], place[b], km) for a, b, km in LINES[grid]]


def _parts(grid: str, up: list[bool]) -> list[int]:
    """For each place the first place of the part of the grid it hangs in."""
    first = list(range(len(NODES[grid])))
    for _ in first:
        for on, (a, b, _km) in zip(up, _ends(grid), strict=True):
            if on:
                first[a] = first[b] = min(first[a], first[b])
    return first


def _balanced(power: list[float], part: list[int]) -> list[float]:
    """Supply and demand in each part brought to the smaller of the two, by the same factor at all its stations or all its regions."""
    fed = [0.0] * len(power)
    used = [0.0] * len(power)
    for p, k in zip(power, part, strict=True):
        if p > 0:
            fed[k] += p
        else:
            used[k] -= p
    out = []
    for p, k in zip(power, part, strict=True):
        least = min(fed[k], used[k])
        out.append(0.0 if least <= 0 else p * least / (fed[k] if p > 0 else used[k]))
    return out


def _flows(grid: str, power: list[float], up: list[bool], part: list[int]) -> list[float]:
    """The flow on every line, MW, from its first place to its second: the angles by elimination, one place of each part at naught."""
    n = len(power)
    rows = [[0.0] * (n + 1) for _ in range(n)]
    for on, (a, b, km) in zip(up, _ends(grid), strict=True):
        if on:
            rows[a][a] += 1 / km
            rows[b][b] += 1 / km
            rows[a][b] -= 1 / km
            rows[b][a] -= 1 / km
    for i in range(n):
        rows[i][n] = power[i]
        if part[i] == i:
            rows[i] = [0.0] * (n + 1)
            rows[i][i] = 1.0
    # A place's own sum is never less than what its neighbours take of it, so no rows have to be swapped.
    for c in range(n):
        for r in range(c + 1, n):
            share = rows[r][c] / rows[c][c]
            if share != 0:
                for k in range(c, n + 1):
                    rows[r][k] -= share * rows[c][k]
    angle = [0.0] * n
    for i in range(n - 1, -1, -1):
        rest = rows[i][n]
        for k in range(i + 1, n):
            rest -= rows[i][k] * angle[k]
        angle[i] = rest / rows[i][i]
    return [(angle[a] - angle[b]) / km if on else 0.0 for on, (a, b, km) in zip(up, _ends(grid), strict=True)]


def _without(grid: str, cut: int) -> list[float]:
    """The flows at full consumption with one line gone (counted from 1), or none (0). No single line cuts either grid in two."""
    up = [k + 1 != cut for k in range(len(LINES[grid]))]
    return _flows(grid, [node[3] for node in NODES[grid]], up, _parts(grid, up))


def limits(grid: str, rule: str, reserve: float) -> list[float]:
    """What each line may carry, MW: its own flow at full consumption, or the most any one other's loss leaves it, and the reserve."""
    whole = [abs(f) for f in _without(grid, 0)]
    if rule == "rule":
        for cut in range(1, len(whole) + 1):
            whole = [max(w, abs(f)) for w, f in zip(whole, _without(grid, cut), strict=True)]
    return [max(LEAST_MW, w) * (1 + reserve) for w in whole]


def _step(grid: str, power: list[float], up: list[bool], limit: list[float]) -> Step:
    part = _parts(grid, up)
    now = _balanced(power, part)
    flows = _flows(grid, now, up, part)
    over = tuple(k for k, f in enumerate(flows) if abs(f) > limit[k] * (1 + SLACK))
    return Step(tuple(up), tuple(flows), tuple(now), over)


def run(s: Setup) -> list[Step]:
    """The grid whole, then with the line gone, then after every round of switching off, until no line is above its limit. If the
    control room acts, it has cut the consumption by the time the second step stands."""
    limit = limits(s.grid, s.rule, s.reserve)
    power = [node[3] * s.use for node in NODES[s.grid]]
    up = [True] * len(limit)
    steps = [_step(s.grid, power, up, limit)]
    if s.cut == 0:
        return steps
    up[s.cut - 1] = False
    step = _step(s.grid, power, up, limit)
    if s.acts and step.over:
        keep = 1 - _shed(step.flows, limit)
        step = _step(s.grid, [p * keep for p in power], up, limit)
    steps.append(step)
    while step.over:
        up = [on and k not in step.over for k, on in enumerate(up)]
        step = _step(s.grid, list(step.power), up, limit)
        steps.append(step)
    return steps


def _shed(flows: tuple[float, ...] | list[float], limit: list[float]) -> float:
    """The share of the consumption that has to go at once so that no line is above its limit: all flows shrink with it."""
    return max(0.0, 1 - 1 / max(1.0, *(abs(f) / most for f, most in zip(flows, limit, strict=True))))


def _used(step: Step) -> float:
    total = 0.0
    for p in step.power:
        total += max(0.0, -p)
    return total


def _built(grid: str, limit: list[float]) -> float:
    """The reserve of the whole grid: line limits times lengths, against the same with the flows at full consumption."""
    have = need = 0.0
    for most, flow, line in zip(limit, _without(grid, 0), LINES[grid], strict=True):
        have += most * line[2]
        need += abs(flow) * line[2]
    return have / need - 1


def _pulling(s: Setup, limit: list[float]) -> int:
    """How many lines, each cut alone, leave another above its limit."""
    return sum(
        any(abs(f) * s.use > most * (1 + SLACK) for f, most in zip(_without(s.grid, cut), limit, strict=True))
        for cut in range(1, len(limit) + 1)
    )


def figures(s: Setup) -> Figures:
    limit = limits(s.grid, s.rule, s.reserve)
    steps = run(s)
    first, last = steps[0], steps[-1]
    # What the control room has to cut is worked out from the flows before it does.
    after = [f * s.use for f in _without(s.grid, s.cut)]
    return Figures(
        supplied=_used(last) / _used(first),
        more=sum(1 for on in last.up if not on) - (1 if s.cut else 0),
        rounds=max(0, len(steps) - 2),
        fullest=max(abs(f) / most for f, most in zip(first.flows, limit, strict=True)),
        shed=_shed(after, limit),
        built=_built(s.grid, limit),
        pulling=_pulling(s, limit),
    )


def by_chance(grid: str, rule: str, reserve: float) -> tuple[float, float]:
    """The reserve built in on average, and the share of the full consumption still supplied after one line has dropped out, on
    average over the lines, each as likely as the next."""
    count = len(LINES[grid])
    total = 0.0
    for cut in range(1, count + 1):
        steps = run(Setup(grid=grid, rule=rule, reserve=reserve, cut=cut))
        total += _used(steps[-1]) / _used(steps[0])
    return _built(grid, limits(grid, rule, reserve)), total / count
