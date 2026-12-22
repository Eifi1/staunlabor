"""The lynx and the snowshoe hare: two numbers in a northern forest that rise
and fall in turn, the hunters' peak always some way behind the hunted's.

**The model** (:func:`rates`), Lotka's (*Elements of Physical Biology*, 1925)
and Volterra's (1926), as English Wikipedia writes it ("Lotka–Volterra
equations"): the hares ``x`` grow by ``α·x`` and are caught at ``β·x·y``, the
lynxes ``y`` grow by ``δ·x·y`` and die at ``γ·y``. The hares alone would grow
without end, the lynxes alone die out. Both numbers are in thousands, the time
in years.

**The balance** (:func:`balance`): ``x* = γ/δ``, ``y* = α/β``, where neither
changes. The lynxes' growth changes sign where the hares cross ``γ/δ``, the
hares' where the lynxes cross ``α/β``: the four quarters of the plane the two
lines cut, each with its own pair of signs, are passed in turn.

**What stays** (:func:`conserved`): ``V = δx − γ ln x + βy − α ln y`` is the
same all along a path (English Wikipedia), so every path is a closed curve round
the balance and the numbers repeat. **Near the balance** the linearisation's
eigenvalues are ``±i·√(αγ)``, the period ``T₀ = 2π/√(αγ)`` (Wikipedia; Lotka
1925, p. 90, eq. 36, who adds that it "holds only in the neighborhood" of the
balance) and the lynxes trail the hares "by 90° in the cycle" (Wikipedia): a
quarter period. Further out the path is lopsided and slower: the page's cycle
takes 10.30 years, not 9.27, and the lynxes peak 1.49 years after the hares,
a seventh of it. **The means over a cycle** are the balance, whatever the
start (Volterra's law of the conservation of the means, German Wikipedia,
"Lotka-Volterra-Gleichungen").

**The page's numbers** (:class:`Woods`): Howard's fit (*Modeling Basics*,
Texas A&M, 2009, §2.6.2, "a = .5486, b = .0283, c = .0264, and r = .8375") to
the Hudson's Bay Company's lynx and hare pelts of 1900–1920 in thousands, his
Table 2.6 (:data:`PELTS`), started from 1900's 30.0 thousand hares and 4.0
thousand lynxes; his error, the sum of the squared misses in the 21 years
(:func:`misfit`), is "744.7935" with MATLAB's ``ode45``; here 757.9. Carpenter's
Stan case study (2018) traces the table through Mahaffy's notes to Purves et
al.'s textbook, and notes that the pelts are "a noisy proxy for population
sizes": the page takes them as the numbers.

**Food for the hares** (``limited``): the hares' growth falls with their number,
``α·x·(1 − x/K)``, ``K`` the most the food would feed (German Wikipedia's
intraspecific term ``−α₁N₁²`` with ``α₁ = α/K``, none for the lynxes). The
balance moves to ``y* = (α/β)·(1 − γ/(δK))`` (its formula for ``N₂*``), is
"asymptotisch stabil" and the path spirals into it; with ``K ≤ γ/δ`` the hares
cannot feed the lynxes and they die out (:func:`settle`).

**How it is computed**: classical Runge–Kutta, :data:`STEPS_PER_YEAR` steps a
year, on ``x`` and ``y`` themselves; a peak or a low (a per-head growth
changing sign) is placed within its step by halving it; the means are summed by
the same steps. Only additions and multiplications in a step, so the browser's
port lands on the same bits.

**What it leaves out.** Every animal is a fraction of a number that changes
smoothly; chance, which could end a cycle's low (English Wikipedia's "atto-fox":
within the bounds a number can fall below 10⁻²⁴ of a thousand and rise again); the seasons, births in
spring; the lynx is one of many hunters (Krebs, Boonstra, Boutin and Sinclair,
*BioScience* 51, 25, 2001: lynx, coyotes, goshawks, great horned owls) and the
hares' food, both of which drive the real ten-year cycle; the hares' own cycle
without the lynxes; a lynx's appetite that does not grow without end; the
trappers, who catch more lynxes when they are hungry (Hewitt 1921, after
Carpenter); the lynx returns' 9.6 years on average (Elton and Nicholson 1942,
after Krebs et al.) against the page's 10.30.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Hudson's Bay Company's pelts, 1900–1920, in thousands: the year, the
#: hares, the lynxes (Howard 2009, Table 2.6).
PELTS: tuple[tuple[int, float, float], ...] = (
    (1900, 30.0, 4.0),
    (1901, 47.2, 6.1),
    (1902, 70.2, 9.8),
    (1903, 77.4, 35.2),
    (1904, 36.3, 59.4),
    (1905, 20.6, 41.7),
    (1906, 18.1, 19.0),
    (1907, 21.4, 13.0),
    (1908, 22.0, 8.3),
    (1909, 25.4, 9.1),
    (1910, 27.1, 7.4),
    (1911, 40.3, 8.0),
    (1912, 57.0, 12.3),
    (1913, 76.6, 19.5),
    (1914, 52.3, 45.7),
    (1915, 19.5, 51.1),
    (1916, 11.2, 29.7),
    (1917, 7.6, 15.8),
    (1918, 14.6, 9.7),
    (1919, 16.2, 10.1),
    (1920, 24.7, 8.6),
)
#: The page's clock starts in the first year of the pelts.
START_YEAR = 1900

#: The engine's bounds: α and γ, per year; β and δ, per thousand and year; the
#: start, thousands; the food's limit, thousands of hares.
GROWTH = (0.2, 1.5)
RATE = (0.01, 0.06)
START = (1.0, 100.0)
CAPACITY = (20.0, 500.0)

#: Runge–Kutta steps a year; halvings that place a peak within its step;
#: samples a year of the page's run.
STEPS_PER_YEAR = 200
HALVINGS = 40
SAMPLES_PER_YEAR = 20
#: The longest a cycle is sought, years: within the bounds the slowest takes
#: 307, its first hares' peak as long.
MOST_YEARS = 1000.0
#: The page's run: three cycles, in whole decades, within these years.
SPAN_YEARS = (30.0, 300.0)
#: A start this close to the balance, relatively, is taken as at rest on it.
STILL = 1e-9

#: The kinds of moment a step can pass: which per-head growth changes sign
#: (0 the hares', 1 the lynxes') and how (−1 from above naught, +1 from below).
KINDS: tuple[tuple[str, int, int], ...] = (
    ("hare_peak", 0, -1),
    ("hare_low", 0, 1),
    ("lynx_peak", 1, -1),
    ("lynx_low", 1, 1),
)
_ALL = tuple(kind for kind, _, _ in KINDS)


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Woods:
    """The forest as the page starts it: Howard's fit from 1900's pelts."""

    #: α: the hares' growth a year without lynxes.
    alpha: float = 0.5486
    #: β: the share of the hares a thousand lynxes catch a year.
    beta: float = 0.0283
    #: γ: the lynxes' deaths a year without hares.
    gamma: float = 0.8375
    #: δ: the lynxes' growth a year per thousand hares.
    delta: float = 0.0264
    #: x₀, y₀: the hares and the lynxes at the start, thousands.
    hares: float = 30.0
    lynxes: float = 4.0
    #: Whether food limits the hares, and K: the most it feeds, thousands.
    limited: bool = False
    capacity: float = 100.0

    def __post_init__(self) -> None:
        _within(self.alpha, GROWTH, "the hares grow by 0.2 to 1.5 a year")
        _within(self.beta, RATE, "the lynxes catch 0.01 to 0.06 of the hares a year per thousand")
        _within(self.gamma, GROWTH, "the lynxes die at 0.2 to 1.5 a year")
        _within(self.delta, RATE, "the lynxes grow by 0.01 to 0.06 a year per thousand hares")
        _within(self.hares, START, "the hares start at 1 to 100 thousand")
        _within(self.lynxes, START, "the lynxes start at 1 to 100 thousand")
        if not isinstance(self.limited, bool):
            raise ValueError("the food limits the hares or not")
        _within(self.capacity, CAPACITY, "the food feeds 20 to 500 thousand hares")


@dataclass(frozen=True)
class Event:
    """A peak or a low: which, when (years from the start), the numbers then."""

    kind: str
    t_yr: float
    hares: float
    lynxes: float


@dataclass(frozen=True)
class Cycle:
    """One turn round the balance, from a hares' peak to the next (without a
    limit to the food): its length, the lynxes' lag behind the hares, the
    means and the extremes."""

    period_yr: float
    lag_yr: float
    lag_share: float
    #: When the first hares' peak comes after the start.
    first_peak_yr: float
    hares_mean: float
    lynxes_mean: float
    hares_max: float
    hares_min: float
    lynxes_max: float
    lynxes_min: float


@dataclass(frozen=True)
class Settle:
    """Where a limit to the food leads: a spiral into the balance, a slide into
    it without a swing (``node``), or the lynxes dying out (``starve``); the
    time the distance from it halves, and a swing's length (naught without)."""

    kind: str
    halving_yr: float
    swing_yr: float


@dataclass(frozen=True)
class Run:
    """The page's run: the numbers :data:`SAMPLES_PER_YEAR` times a year, and
    every hares' and lynxes' peak passed."""

    t_yr: list[float]
    hares: list[float]
    lynxes: list[float]
    events: list[Event]


@dataclass(frozen=True)
class Moment:
    hares: float
    lynxes: float


def growth(w: Woods, x: float, y: float) -> tuple[float, float]:
    """Each kind's growth a year per head: the hares' ``α − βy`` (``α·(1 −
    x/K) − βy`` with food limited), the lynxes' ``δx − γ``."""
    hare = w.alpha * (1 - x / w.capacity) if w.limited else w.alpha
    return hare - w.beta * y, w.delta * x - w.gamma


def rates(w: Woods, x: float, y: float) -> tuple[float, float]:
    """``dx/dt = x·(α − βy)``, ``dy/dt = y·(δx − γ)``: thousands a year."""
    gx, gy = growth(w, x, y)
    return x * gx, y * gy


def balance(w: Woods) -> tuple[float, float]:
    """``(γ/δ, α/β)``, or with food limited ``(γ/δ, (α/β)·(1 − γ/(δK)))``; where
    the food cannot feed the lynxes (``K ≤ γ/δ``) the hares alone at ``K``."""
    x_eq = w.gamma / w.delta
    if not w.limited:
        return x_eq, w.alpha / w.beta
    y_eq = w.alpha / w.beta * (1 - w.gamma / (w.delta * w.capacity))
    return (x_eq, y_eq) if y_eq > 0 else (w.capacity, 0.0)


def conserved(w: Woods, x: float, y: float) -> float:
    """``V = δx − γ ln x + βy − α ln y``: the same all along a path without a
    limit to the food."""
    if not (math.isfinite(x) and math.isfinite(y) and x > 0 and y > 0):
        raise ValueError("both numbers are more than naught")
    return w.delta * x - w.gamma * math.log(x) + w.beta * y - w.alpha * math.log(y)


def small_period_yr(w: Woods) -> float:
    """``T₀ = 2π/√(αγ)``: a cycle's length near the balance."""
    return 2 * math.pi / math.sqrt(w.alpha * w.gamma)


def _rk4(w: Woods, x: float, y: float, h: float) -> tuple[float, float, float, float]:
    """One classical Runge–Kutta step: the numbers after ``h`` years, and
    ``∫x dt`` and ``∫y dt`` over it by the same stages."""
    k1x, k1y = rates(w, x, y)
    x2, y2 = x + h / 2 * k1x, y + h / 2 * k1y
    k2x, k2y = rates(w, x2, y2)
    x3, y3 = x + h / 2 * k2x, y + h / 2 * k2y
    k3x, k3y = rates(w, x3, y3)
    x4, y4 = x + h * k3x, y + h * k3y
    k4x, k4y = rates(w, x4, y4)
    return (
        x + h / 6 * (k1x + 2 * k2x + 2 * k3x + k4x),
        y + h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y),
        h / 6 * (x + 2 * x2 + 2 * x3 + x4),
        h / 6 * (y + 2 * y2 + 2 * y3 + y4),
    )


def step(w: Woods, x: float, y: float, h: float) -> tuple[float, float]:
    """The numbers ``h`` years on, by one step of at most a step's length."""
    if not (math.isfinite(h) and 0 < h <= 1 / STEPS_PER_YEAR):
        raise ValueError("a step lasts more than nothing and at most a 200th of a year")
    if not (math.isfinite(x) and math.isfinite(y) and x > 0 and y > 0):
        raise ValueError("both numbers are more than naught")
    nx, ny, _, _ = _rk4(w, x, y, h)
    return nx, ny


def _crossed(before: float, after: float, direction: int) -> bool:
    return before > 0 >= after if direction < 0 else before < 0 <= after


def _located(w: Woods, x: float, y: float, h: float, index: int, direction: int) -> float:
    """The least part of the step ``h`` from ``(x, y)``, found by halving, after
    which the growth ``index`` has changed sign the way ``direction`` says."""
    before = growth(w, x, y)[index]
    lo, hi = 0.0, h
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        nx, ny, _, _ = _rk4(w, x, y, mid)
        if _crossed(before, growth(w, nx, ny)[index], direction):
            hi = mid
        else:
            lo = mid
    return hi


def _passed(w: Woods, x: float, y: float, h: float, kinds: tuple[str, ...]) -> list[tuple[str, float]]:
    """The moments of ``kinds`` a step of ``h`` from ``(x, y)`` passes, each with
    the part of the step it comes after."""
    before = growth(w, x, y)
    nx, ny, _, _ = _rk4(w, x, y, h)
    after = growth(w, nx, ny)
    return [
        (kind, _located(w, x, y, h, index, direction))
        for kind, index, direction in KINDS
        if kind in kinds and _crossed(before[index], after[index], direction)
    ]


def still(w: Woods) -> bool:
    """Whether the start is on the balance, so nothing moves."""
    if w.limited:
        return False
    x_eq, y_eq = balance(w)
    return abs(w.hares / x_eq - 1) < STILL and abs(w.lynxes / y_eq - 1) < STILL


def _first_peak(w: Woods) -> Event:
    """The first hares' peak after the start."""
    h = 1 / STEPS_PER_YEAR
    x, y = w.hares, w.lynxes
    for i in range(round(MOST_YEARS * STEPS_PER_YEAR)):
        for _, part in _passed(w, x, y, h, ("hare_peak",)):
            px, py, _, _ = _rk4(w, x, y, part)
            return Event("hare_peak", i / STEPS_PER_YEAR + part, px, py)
        x, y, _, _ = _rk4(w, x, y, h)
    raise ValueError("no hares' peak within 1000 years")


def cycle(w: Woods) -> Cycle | None:
    """One turn from the first hares' peak to the next, the step's grid started
    anew at it; none with food limited, where no turn closes. On the balance
    itself the linearisation's: ``T₀``, a quarter, the balance."""
    if w.limited:
        return None
    x_eq, y_eq = balance(w)
    if still(w):
        t0 = small_period_yr(w)
        return Cycle(t0, t0 / 4, 0.25, 0.0, x_eq, y_eq, x_eq, x_eq, y_eq, y_eq)
    start = _first_peak(w)
    h = 1 / STEPS_PER_YEAR
    x, y = start.hares, start.lynxes
    sum_x = sum_y = 0.0
    found: dict[str, tuple[float, float, float]] = {}
    for j in range(round(MOST_YEARS * STEPS_PER_YEAR)):
        # The turn's end last, so a moment in the same step is counted before it.
        for kind, part in sorted(_passed(w, x, y, h, _ALL), key=lambda e: e[0] == "hare_peak"):
            px, py, ix, iy = _rk4(w, x, y, part)
            if kind != "hare_peak":
                found.setdefault(kind, (j / STEPS_PER_YEAR + part, px, py))
                continue
            period = j / STEPS_PER_YEAR + part
            lag = found["lynx_peak"][0]
            return Cycle(
                period_yr=period,
                lag_yr=lag,
                lag_share=lag / period,
                first_peak_yr=start.t_yr,
                hares_mean=(sum_x + ix) / period,
                lynxes_mean=(sum_y + iy) / period,
                hares_max=start.hares,
                hares_min=found["hare_low"][1],
                lynxes_max=found["lynx_peak"][2],
                lynxes_min=found["lynx_low"][2],
            )
        x, y, ix, iy = _rk4(w, x, y, h)
        sum_x += ix
        sum_y += iy
    raise ValueError("no full cycle within 1000 years")


def settle(w: Woods) -> Settle | None:
    """With food limited, the linearisation at the balance it leads to: its
    trace ``−αx*/K`` and determinant ``βδx*y*`` give a spiral (complex
    eigenvalues), the distance halving in ``ln 2/(−trace/2)``, a swing taking
    ``2π/Im λ``; or a slide (real ones, the slower setting the halving); none
    without a limit. Where the lynxes die out, no halving or swing is stated."""
    if not w.limited:
        return None
    x_eq, y_eq = balance(w)
    if y_eq <= 0:
        return Settle("starve", 0.0, 0.0)
    trace = -w.alpha * x_eq / w.capacity
    det = w.beta * w.delta * x_eq * y_eq
    disc = trace * trace / 4 - det
    if disc < 0:
        return Settle("spiral", math.log(2) / (-trace / 2), 2 * math.pi / math.sqrt(-disc))
    return Settle("node", math.log(2) / -(trace / 2 + math.sqrt(disc)), 0.0)


def _span(w: Woods, c: Cycle | None, s: Settle | None) -> float:
    """Three cycles (or three small cycles and five halvings), in whole decades."""
    halvings = 5 * s.halving_yr if s else 0.0
    need = 3 * c.period_yr if c is not None else max(3 * small_period_yr(w), halvings)
    return min(SPAN_YEARS[1], max(SPAN_YEARS[0], 10.0 * math.ceil(need / 10)))


def span_yr(w: Woods) -> float:
    """How many years the page's run lasts."""
    return _span(w, cycle(w), settle(w))


def run(w: Woods, years: float | None = None) -> Run:
    """The numbers over ``years`` (the page's span if none), sampled, with
    every hares' and lynxes' peak passed placed within its step."""
    span = span_yr(w) if years is None else years
    if not (math.isfinite(span) and 0 < span <= SPAN_YEARS[1]):
        raise ValueError("a run lasts more than nothing and at most 300 years")
    h = 1 / STEPS_PER_YEAR
    every = STEPS_PER_YEAR // SAMPLES_PER_YEAR
    x, y = w.hares, w.lynxes
    t_yr, hares, lynxes, events = [0.0], [x], [y], []
    for i in range(round(span * STEPS_PER_YEAR)):
        for kind, part in _passed(w, x, y, h, ("hare_peak", "lynx_peak")):
            px, py, _, _ = _rk4(w, x, y, part)
            events.append(Event(kind, i / STEPS_PER_YEAR + part, px, py))
        x, y, _, _ = _rk4(w, x, y, h)
        if (i + 1) % every == 0:
            t_yr.append((i + 1) / STEPS_PER_YEAR)
            hares.append(x)
            lynxes.append(y)
    return Run(t_yr, hares, lynxes, events)


def moment(r: Run, t_yr: float) -> Moment:
    """The numbers ``t_yr`` years in, between the run's samples on a straight
    line; past its end its last."""
    if not (math.isfinite(t_yr) and t_yr >= 0):
        raise ValueError("a moment is naught or more years in")
    at = t_yr * SAMPLES_PER_YEAR
    i = math.floor(at)
    if i >= len(r.t_yr) - 1:
        return Moment(r.hares[-1], r.lynxes[-1])
    f = at - i
    return Moment(r.hares[i] + (r.hares[i + 1] - r.hares[i]) * f, r.lynxes[i] + (r.lynxes[i + 1] - r.lynxes[i]) * f)


def misfit(w: Woods) -> float:
    """``E = Σ (x(t_j) − H_j)² + (y(t_j) − L_j)²``: how far the numbers from the
    start lie from the pelts in the 21 years, thousands squared (Howard's error)."""
    h = 1 / STEPS_PER_YEAR
    x, y = w.hares, w.lynxes
    total = 0.0
    for j, (_, hares, lynxes) in enumerate(PELTS):
        if j:
            for _ in range(STEPS_PER_YEAR):
                x, y = step(w, x, y, h)
        total += (x - hares) * (x - hares) + (y - lynxes) * (y - lynxes)
    return total


@dataclass(frozen=True)
class PredatorFigures:
    #: The balance, thousands; T₀, years.
    hares_eq: float
    lynxes_eq: float
    small_period_yr: float
    #: V at the start.
    conserved: float
    #: Howard's error against the pelts, thousands squared.
    misfit: float
    #: The page's run, years.
    span_yr: float
    cycle: Cycle | None
    settle: Settle | None


def figures(w: Woods) -> PredatorFigures:
    """The page's numbers for ``w``."""
    x_eq, y_eq = balance(w)
    c, s = cycle(w), settle(w)
    return PredatorFigures(
        hares_eq=x_eq,
        lynxes_eq=y_eq,
        small_period_yr=small_period_yr(w),
        conserved=conserved(w, w.hares, w.lynxes),
        misfit=misfit(w),
        span_yr=_span(w, c, s),
        cycle=c,
        settle=s,
    )
