"""Why a hurricane has an eye (the page ``hurricane``): one ring of air, at rest over
the turning earth 500 km out, drawn into a deep low until it can get no nearer.

The page's one idea is what the ring brings along. At rest it already turns about
the middle, with the earth; drawn in, it keeps its angular momentum and spins ever
faster, and near the middle more speed would be needed than the pressure can give.

**The ring** (:func:`way`), per kilogram of air, ``u`` outwards and ``v`` round:

* ``du/dt = v²/r + f·v − (1/ρ)·∂p/∂r − K·V·u``
* ``dv/dt = −u·v/r − f·u − K·V·v``, ``V = √(u² + v²)``, ``K = C_D/δ``.

These are the slab boundary layer of R. K. Smith and S. Vogl (*QJRMS* 134, 2008)
followed with one ring and without the air that comes in from above. ``C_D`` is
their 2.0·10⁻³ for winds over 20 m/s, ``δ`` the 550 m of their first calculation.
Without friction ``r·v + f·r²/2`` stays what it was (their §4; K. A. Emanuel, *Annu.
Rev. Fluid Mech.* 23, 1991, equation 12). Runge–Kutta, :data:`STEP_S` a step, until the
ring no longer comes in; there air has to go up. Nearer than :data:`MIDDLE_M` it
has reached the middle.

**The low** is ``p(r) = p₀ − Δp/(1 + r/a)`` with ``a`` = 100 km, the page's own choice:
it falls all the way in and has no eye in it, so an eye that comes out is the
turning's. Given and lasting: what keeps it so deep is not in the model.

**Without friction** (:func:`bare_km`) the nearest point needs no steps: there the
speed the angular momentum demands is the speed the pressure has given.

**What the sea can keep up** (:func:`bound_ms`): Emanuel's bound,
``v_p² = (C_k/C_D)·(T_s − T_o)/T_o·Δk`` (Bister and Emanuel 1998, as Wikipedia's
"Maximum potential intensity" writes it), with a ratio of 1 and 200 K up high, its
characteristic values, and air as warm as the sea at 75 % humidity (the humidity of
Emanuel's figure 2). It does not enter the ring's way; the page draws it beside it.

**Left out**: how an eye comes about in full, which is not settled (J. Vigh, 2006):
the air that sinks in it and warms, the clouds' heat, the ring's push on the pressure,
the air from above that brings new angular momentum, a storm that moves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.geostrophic_wind import coriolis
from staunlabor.domain.experiments.lapse_rate import KELVIN, L_V, mixing_ratio, saturation_pa

#: The page's start: 15° north, a middle 60 hPa lower (our choice), Smith and Vogl's
#: drag coefficient in thousandths, 500 km out, a sea of 28 °C.
LATITUDE_DEG = 15.0
LOW_HPA = 60.0
DRAG = 2.0
START_KM = 500.0
SEA_C = 28.0

#: The bounds: degrees, hPa, thousandths, km, °C.
LATITUDE_RANGE = (0.0, 30.0)
LOW_RANGE = (30.0, 120.0)
DRAG_RANGE = (0.0, 4.0)
START_RANGE = (300.0, 700.0)
SEA_RANGE = (20.0, 32.0)

#: The air's density (warm air at the sea, rounded), kg/m³; the low's width, m; the layer that rubs, m.
AIR_KG_M3 = 1.15
WIDTH_M = 100_000.0
LAYER_M = 550.0
#: Nearer than this the ring has reached the middle, m.
MIDDLE_M = 5000.0
STEP_S = 20.0
HALVINGS = 60

#: Emanuel's bound: the outflow, K; ``C_k/C_D``; the air's humidity; the pressure at the sea, Pa.
OUTFLOW_K = 200.0
EXCHANGE = 1.0
HUMIDITY = 0.75
SEA_PA = 101_500.0

#: Distance, m; speed outwards and round, m/s; the angle gone round, rad.
type State = tuple[float, float, float, float]


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (isinstance(value, (int, float)) and math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Storm:
    """Where on the earth, how deep the low, how rough the sea, how far out the ring starts, how warm the sea."""

    latitude_deg: float = LATITUDE_DEG
    #: How much lower the pressure is in the middle than far away, hPa.
    low_hpa: float = LOW_HPA
    #: The drag coefficient ``C_D``, thousandths.
    drag: float = DRAG
    start_km: float = START_KM
    sea_c: float = SEA_C

    def __post_init__(self) -> None:
        _within(self.latitude_deg, LATITUDE_RANGE, "the latitude is 0 to 30 degrees")
        _within(self.low_hpa, LOW_RANGE, "the low is 30 to 120 hPa deep")
        _within(self.drag, DRAG_RANGE, "the drag coefficient is 0 to 4 thousandths")
        _within(self.start_km, START_RANGE, "the ring starts 300 to 700 km out")
        _within(self.sea_c, SEA_RANGE, "the sea is 20 to 32 °C")


@dataclass(frozen=True)
class Way:
    """The ring's way in, a state every :data:`STEP_S` and one at the end, and whether it reached the middle."""

    times: tuple[float, ...]
    states: tuple[State, ...]
    middle: bool


def _slope(s: Storm, state: State) -> State:
    r, u, v, _ = state
    f = coriolis(s.latitude_deg)
    push = s.low_hpa * 100 * WIDTH_M / (AIR_KG_M3 * (WIDTH_M + r) ** 2)
    rub = s.drag / 1000 / LAYER_M * math.hypot(u, v)
    return u, v * v / r + f * v - push - rub * u, -u * v / r - f * u - rub * v, v / r


def _along(state: State, slope: State, h: float) -> State:
    return (state[0] + h * slope[0], state[1] + h * slope[1], state[2] + h * slope[2], state[3] + h * slope[3])


def _step(s: Storm, state: State, h: float) -> State:
    k1 = _slope(s, state)
    k2 = _slope(s, _along(state, k1, h / 2))
    k3 = _slope(s, _along(state, k2, h / 2))
    k4 = _slope(s, _along(state, k3, h))
    mean = [(a + 2 * b + 2 * c + d) / 6 for a, b, c, d in zip(k1, k2, k3, k4, strict=True)]
    return _along(state, (mean[0], mean[1], mean[2], mean[3]), h)


def _ended(state: State) -> bool:
    """In the middle, or coming no nearer."""
    return state[0] <= MIDDLE_M or state[1] >= 0


def way(s: Storm) -> Way:
    """The ring from rest until it comes no nearer or has reached the middle; the last step is as long as
    it takes, found by halving."""
    times, states = [0.0], [(s.start_km * 1000, 0.0, 0.0, 0.0)]
    while True:
        new = _step(s, states[-1], STEP_S)
        if _ended(new):
            break
        times.append(times[-1] + STEP_S)
        states.append(new)
    low, high = 0.0, STEP_S
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _ended(_step(s, states[-1], mid)):
            high = mid
        else:
            low = mid
    end = _step(s, states[-1], high)
    times.append(times[-1] + high)
    states.append(end)
    return Way(tuple(times), tuple(states), end[0] <= MIDDLE_M)


def spun_ms(s: Storm, r: float) -> float:
    """``v = (f/2)·(R²/r − r)``: how fast a ring that lost nothing goes round at ``r`` m."""
    return coriolis(s.latitude_deg) / 2 * ((s.start_km * 1000) ** 2 / r - r)


def given_ms(s: Storm, r: float) -> float:
    """``√(2·(p(R) − p(r))/ρ)``: the speed the pressure has given a ring from rest by ``r`` m, without friction."""
    start = s.start_km * 1000
    fall = s.low_hpa * 100 * (1 / (1 + r / WIDTH_M) - 1 / (1 + start / WIDTH_M))
    return math.sqrt(max(0.0, 2 * fall / AIR_KG_M3))


def bare_km(s: Storm) -> float | None:
    """How near the ring gets without friction, km, by halving; None if as far as the middle. There is one
    such point: in ``(f²/4)(R + r)²(a + r)/r² · (R − r)`` everything falls as ``r`` grows."""
    low, high = MIDDLE_M, s.start_km * 1000
    if spun_ms(s, low) <= given_ms(s, low):
        return None
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if spun_ms(s, mid) > given_ms(s, mid):
            low = mid
        else:
            high = mid
    return high / 1000


def bound_ms(sea_c: float) -> float:
    """Emanuel's bound on the wind a sea this warm can keep up, m/s."""
    sea_k = sea_c + KELVIN
    full = mixing_ratio(saturation_pa(sea_c), SEA_PA)
    held = mixing_ratio(HUMIDITY * saturation_pa(sea_c), SEA_PA)
    return math.sqrt(EXCHANGE * (sea_k - OUTFLOW_K) / OUTFLOW_K * L_V * (full - held))


@dataclass(frozen=True)
class HurricaneFigures:
    #: How fast the ring at rest already goes round the middle with the earth, m/s.
    earth_ms: float
    #: The nearest it comes, km, and twice that, the free middle's width; None if it reaches the middle.
    closest_km: float | None
    eye_km: float | None
    #: How long it takes, hours.
    hours: float
    #: Its speed round the middle at the end, and its highest speed on the way, m/s.
    round_ms: float
    top_ms: float
    #: What is left of its angular momentum at the end, %; None on the equator, where it had none.
    kept_pct: float | None
    #: The nearest without friction, km, and its speed there, m/s; None if it would reach the middle.
    bare_km: float | None
    bare_ms: float | None
    #: Emanuel's bound over this sea, m/s.
    bound_ms: float


def figures(s: Storm, w: Way) -> HurricaneFigures:
    """The page's numbers for ``s`` and its :func:`way`."""
    f = coriolis(s.latitude_deg)
    start = s.start_km * 1000
    r, _, v, _ = w.states[-1]
    bare = bare_km(s)
    return HurricaneFigures(
        earth_ms=f * start / 2,
        closest_km=None if w.middle else r / 1000,
        eye_km=None if w.middle else 2 * r / 1000,
        hours=w.times[-1] / 3600,
        round_ms=v,
        top_ms=max(math.hypot(state[1], state[2]) for state in w.states),
        kept_pct=None if f == 0 else 100 * (r * v + f * r * r / 2) / (f * start * start / 2),
        bare_km=bare,
        bare_ms=None if bare is None else spun_ms(s, bare * 1000),
        bound_ms=bound_ms(s.sea_c),
    )
