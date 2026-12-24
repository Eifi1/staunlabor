"""What makes something tick by itself (the page ``ticking``): a store that fills slowly
and tips at a threshold, as in an indicator's flasher, and van der Pol's equation, which
goes from a round swing to a jerky one.

**The flasher** (:class:`Setup`). A capacitor ``C`` fills through a resistor ``R`` from a
battery ``V_s``. At the upper threshold ``V_hi`` a switch lights the lamp and lets the
capacitor run out through ``r``; at the lower one, ``V_lo``, the switch opens again. So the
voltage always heads for a goal, ``v(t) = g + (v₀ − g)·e^(−t/τ)``: in the dark for ``V_s``
with ``τ = RC``, with the lamp lit for ``V_s·r/(R + r)`` with ``τ = C·Rr/(R + r)``, as the
battery goes on filling. The dark time ``RC·ln((V_s − V_lo)/(V_s − V_hi))`` is English
Wikipedia's for the neon lamp's oscillator ("Pearson–Anson effect"); the lit time follows
the same way and is derived here. **It ticks only if neither state can last**: the dark
one's goal must lie above the upper threshold, the lit one's below the lower
(:func:`mode`); the source names both failures, a supply below the bulb's breakdown and a
resistor so small that the bulb never turns off.

**A pulse from outside** (:func:`advance`, :func:`paced`). A short push tips the switch at
once if the lamp is dark and the store above the lower threshold; otherwise it is lost. So
a quicker clock leads a slower one: the heart's sinus node sets off the cells below it
"before these other cells have had a chance to generate their own" impulse (English
Wikipedia, "Natural pacemaker"). Whether every pulse is answered is counted, not assumed:
very quick pulses find the store not yet refilled.

**Van der Pol's equation** (:func:`cycle`, :func:`swing`), ``x'' − μ(1 − x²)x' + x = 0``:
small swings are driven, large ones braked, so all of them end at the same one. Classical
Runge–Kutta, :data:`STEP` a step; the period between two rising zeros, each found by a
shortened last step. Held to J. A. Zonneveld's table (1966).

**The numbers.** 12 V, 75 kΩ, 10 µF, 25 kΩ, thresholds at 8 and 4 V: chosen so that it
flashes 73 times a minute, not taken from a car.

**What it leaves out.** The switch's own time and any delay; the lamp's glow and its own
circuit; the drift of parts. The heart's cells are no capacitor with a switch but a
membrane with several kinds of channels: only the slow rise, the threshold and the
beginning anew are the same. Van der Pol and van der Mark's heart of three coupled
oscillators (1928) is named, not modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds: the voltages, the least gap between the thresholds, the parts (kΩ, µF), the pulses a minute.
MOST_V = 24.0
LEAST_V = 0.5
LEAST_GAP_V = 0.5
LEAST_PART = 1.0
MOST_PART = 1000.0
MOST_PULSES = 200.0
#: How many pulses the count of answers lets go by first, and how many it counts.
WARM_PULSES = 60
COUNTED_PULSES = 240
#: What the law asks of an indicator and what a heart does at rest, a minute (English Wikipedia,
#: "Automotive lighting" and "Sinoatrial node").
INDICATOR_PER_MIN = (60.0, 120.0)
HEART_PER_MIN = (60.0, 100.0)

#: Van der Pol's equation: the step, the time a run shows, the time a cycle settles, the ends.
STEP = 0.005
SPAN = 60.0
SETTLE = 60.0
MOST_MU = 20.0
LEAST_START = 0.01
MOST_START = 5.0
#: The page's start: neither round nor jerky, and small.
EXHIBIT_MU = 1.0
EXHIBIT_START = 0.1
#: A run keeps every so many steps for the drawing; a last swing this near the cycle's has arrived.
KEEP = 4
ARRIVED = 0.02


@dataclass(frozen=True)
class Setup:
    #: V_s: the battery, V.
    supply_v: float = 12.0
    #: R: what the capacitor fills through, kΩ.
    fill_kohm: float = 75.0
    #: C, µF.
    store_uf: float = 10.0
    #: V_hi and V_lo: where the lamp goes on and off.
    upper_v: float = 8.0
    lower_v: float = 4.0
    #: r: what it runs out through while the lamp is lit, kΩ.
    drain_kohm: float = 25.0
    #: The pulses from outside, a minute; naught for none.
    pulses_per_min: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.supply_v) and 1 <= self.supply_v <= MOST_V):
            raise ValueError(f"the battery has 1 to {MOST_V:g} V")
        for part in (self.fill_kohm, self.store_uf, self.drain_kohm):
            if not (math.isfinite(part) and LEAST_PART <= part <= MOST_PART):
                raise ValueError(f"the parts are {LEAST_PART:g} to {MOST_PART:g} kΩ and µF")
        if not (math.isfinite(self.lower_v) and self.lower_v >= LEAST_V):
            raise ValueError(f"the lower threshold is at least {LEAST_V:g} V")
        if not (math.isfinite(self.upper_v) and self.lower_v + LEAST_GAP_V <= self.upper_v <= MOST_V):
            raise ValueError(f"the upper threshold is {LEAST_GAP_V:g} V above the lower one, to {MOST_V:g} V")
        if not (math.isfinite(self.pulses_per_min) and 0 <= self.pulses_per_min <= MOST_PULSES):
            raise ValueError(f"naught to {MOST_PULSES:g} pulses a minute")


@dataclass(frozen=True)
class State:
    #: The store's voltage, whether the lamp is lit, and how long until the next pulse, s (naught without any,
    #: so the first pulse comes as they are switched on).
    volts: float = 0.0
    lit: bool = False
    wait_s: float = 0.0


@dataclass(frozen=True)
class Later:
    """A state some time on, and what happened meanwhile: the lamp lit by itself, by a pulse, pulses lost."""

    state: State
    own: int
    answered: int
    lost: int


def goal_v(s: Setup, lit: bool) -> float:
    """What the voltage heads for: the battery's in the dark, the divider's ``V_s·r/(R + r)`` while lit."""
    return s.supply_v * s.drain_kohm / (s.fill_kohm + s.drain_kohm) if lit else s.supply_v


def tau_s(s: Setup, lit: bool) -> float:
    """``τ``: ``RC`` in the dark, ``C`` times both resistors side by side while lit (kΩ·µF are ms)."""
    ohms = s.fill_kohm * s.drain_kohm / (s.fill_kohm + s.drain_kohm) if lit else s.fill_kohm
    return ohms * s.store_uf / 1000


def until_s(s: Setup, volts: float, lit: bool) -> float:
    """How long the state lasts by itself: until the lower threshold while lit, the upper in the dark;
    infinite if the voltage's goal lies on this side of it."""
    goal, edge = goal_v(s, lit), s.lower_v if lit else s.upper_v
    if (volts <= edge) if lit else (volts >= edge):
        return 0.0
    if (goal >= edge) if lit else (goal <= edge):
        return math.inf
    return tau_s(s, lit) * math.log((goal - volts) / (goal - edge))


def mode(s: Setup) -> str:
    """``ticks``; ``dark`` or ``lit`` if that state can last; ``both`` if each can, once in it."""
    dark = goal_v(s, False) <= s.upper_v
    lit = goal_v(s, True) >= s.lower_v
    if dark:
        return "both" if lit else "dark"
    return "lit" if lit else "ticks"


def pulse_s(s: Setup) -> float:
    """The time between two pulses; infinite without any."""
    return 60 / s.pulses_per_min if s.pulses_per_min > 0 else math.inf


def advance(s: Setup, state: State, seconds: float) -> Later:
    """``seconds`` on, exactly: from one event (a threshold, a pulse) to the next by the exponential."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("time goes on by naught or more")
    gap = pulse_s(s)
    volts, lit, wait = state.volts, state.lit, min(state.wait_s, gap) if math.isfinite(gap) else gap
    own = answered = lost = 0
    left = seconds
    while True:
        tips = until_s(s, volts, lit)
        step = min(tips, wait, left)
        if step > 0:
            goal = goal_v(s, lit)
            volts = goal + (volts - goal) * math.exp(-step / tau_s(s, lit))
            wait, left = wait - step, left - step
        if step == tips:
            # Set to the threshold itself, unless a slider had moved it past the voltage already.
            volts = (min(volts, s.lower_v) if lit else max(volts, s.upper_v)) if tips > 0 else volts
            own += not lit
            lit = not lit
        elif wait <= 0:
            wait = gap
            if not lit and volts > s.lower_v:
                lit, answered = True, answered + 1
            else:
                lost += 1
        else:
            return Later(State(volts, lit, wait if math.isfinite(gap) else 0.0), own, answered, lost)


@dataclass(frozen=True)
class Figures:
    mode: str
    #: The dark and the lit time, s, and the two together; None where that state never ends.
    dark_s: float | None
    lit_s: float | None
    period_s: float | None
    per_min: float | None
    #: The lit time's share of the period.
    lit_share: float | None
    #: Where the voltage heads while lit, and the resistor below which the lamp stays lit.
    lit_goal_v: float
    least_kohm: float


def figures(s: Setup) -> Figures:
    """The flasher's own times, without pulses."""
    dark, lit = until_s(s, s.lower_v, False), until_s(s, s.upper_v, True)
    ticks = mode(s) == "ticks"
    period = dark + lit
    return Figures(
        mode=mode(s),
        dark_s=dark if math.isfinite(dark) else None,
        lit_s=lit if math.isfinite(lit) else None,
        period_s=period if ticks else None,
        per_min=60 / period if ticks else None,
        lit_share=lit / period if ticks else None,
        lit_goal_v=goal_v(s, True),
        # V_s·r/(R + r) = V_lo; naught if even a wire would not hold the lamp lit.
        least_kohm=max(0.0, s.drain_kohm * (s.supply_v / s.lower_v - 1)),
    )


@dataclass(frozen=True)
class Paced:
    #: How often the lamp goes on a minute, and how many of those by itself; the pulses that found no answer, a minute.
    per_min: float
    own_per_min: float
    lost_per_min: float
    #: Every pulse lights the lamp and nothing else does.
    led: bool


def paced(s: Setup) -> Paced:
    """The flasher under its pulses, counted over :data:`COUNTED_PULSES` of them once it has settled."""
    if s.pulses_per_min <= 0:
        raise ValueError("there are no pulses to count")
    gap = pulse_s(s)
    # From half a gap after a pulse to half a gap after another, so that no pulse falls on an end.
    warm = advance(s, State(s.lower_v, False, gap / 2), WARM_PULSES * gap)
    run = advance(s, warm.state, COUNTED_PULSES * gap)
    share = s.pulses_per_min / COUNTED_PULSES
    return Paced(
        per_min=(run.own + run.answered) * share,
        own_per_min=run.own * share,
        lost_per_min=run.lost * share,
        led=run.own == 0 and run.lost == 0,
    )


def _step(mu: float, x: float, y: float, h: float) -> tuple[float, float]:
    """One classical Runge–Kutta step of ``x' = y``, ``y' = μ(1 − x²)y − x``."""
    ax, ay = y, mu * (1 - x * x) * y - x
    px, py = x + h / 2 * ax, y + h / 2 * ay
    bx, by = py, mu * (1 - px * px) * py - px
    px, py = x + h / 2 * bx, y + h / 2 * by
    cx, cy = py, mu * (1 - px * px) * py - px
    px, py = x + h * cx, y + h * cy
    dx, dy = py, mu * (1 - px * px) * py - px
    return x + h / 6 * (ax + 2 * bx + 2 * cx + dx), y + h / 6 * (ay + 2 * by + 2 * cy + dy)


def _mu(mu: float) -> None:
    if not (math.isfinite(mu) and 0 <= mu <= MOST_MU):
        raise ValueError(f"mu is naught to {MOST_MU:g}")


@dataclass(frozen=True)
class Cycle:
    #: The period in the equation's own time, how far it swings, how fast at most.
    period: float
    amplitude: float
    fastest: float
    #: The share of the period between −1 and 1, where the swing is driven: a third of a round one.
    between: float
    #: One round, (x, x'), every :data:`KEEP` steps.
    points: list[tuple[float, float]]


def cycle(mu: float) -> Cycle:
    """The swing every other one ends at, for ``mu`` above naught."""
    _mu(mu)
    if mu <= 0:
        raise ValueError("without mu no swing is any other's goal")
    x, y, t = 2.0, 0.0, 0.0
    start = None
    amplitude = fastest = between = 0.0
    points: list[tuple[float, float]] = []
    k = 0
    while True:
        nx, ny = _step(mu, x, y, STEP)
        if t >= SETTLE and x < 0 <= nx:
            # The last bit up to naught, by Newton on the length of the step.
            part = -x / y
            for _ in range(6):
                ex, ey = _step(mu, x, y, part)
                part -= ex / ey
            if start is not None:
                return Cycle(t + part - start, amplitude, fastest, between / (t + part - start), points)
            start = t + part
        if start is not None:
            amplitude, fastest = max(amplitude, abs(nx)), max(fastest, abs(ny))
            between += STEP * (abs(nx) < 1)
            if k % KEEP == 0:
                points.append((nx, ny))
            k += 1
        x, y, t = nx, ny, t + STEP


@dataclass(frozen=True)
class Swing:
    #: The run's (t, x, x'), every :data:`KEEP` steps.
    points: list[tuple[float, float, float]]
    #: How far the last swing went, and whether that is the cycle's; None for μ = 0, which has none.
    last: float
    arrived: bool | None


def swing(mu: float, start_x: float) -> Swing:
    """A run of :data:`SPAN` from ``x = start_x``, let go at rest."""
    _mu(mu)
    if not (math.isfinite(start_x) and LEAST_START <= start_x <= MOST_START):
        raise ValueError(f"a swing starts from {LEAST_START:g} to {MOST_START:g}")
    goal = cycle(mu) if mu > 0 else None
    tail = SPAN - (goal.period if goal else 2 * math.pi)
    x, y = start_x, 0.0
    last = 0.0
    points = [(0.0, x, y)]
    for k in range(1, round(SPAN / STEP) + 1):
        x, y = _step(mu, x, y, STEP)
        if k * STEP >= tail:
            last = max(last, abs(x))
        if k % KEEP == 0:
            points.append((k * STEP, x, y))
    arrived = abs(last - goal.amplitude) <= ARRIVED * goal.amplitude if goal else None
    return Swing(points, last, arrived)
