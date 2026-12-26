"""The chimney with the spiral (the page ``chimneyspiral``): a steady breeze whose vortices beat as slowly as a steel chimney
sways, the lock-in of the two, and a spiral of sheet metal that takes most of the push away.

**The chimney** (:class:`Setup`). A round steel tube, clamped at its foot: 50 cm across, its wall 5 mm thick, 80 kg a metre
with its insulation (assumed). Its own beat is EN 1991-1-4's estimate (F.3), ``n = 1000·b/h²·√(W_s/W_t)`` with metres and
hertz; the bend follows ``Φ(z) = (z/h)²``, the shape its Table E.5 takes for a chimney.

**The vortices** leave by turns at ``f = St·U/b``, ``St = 0.2``. The wind at which that is the chimney's own beat is the
critical one, ``U_c = b·n/St``.

**The two together** (:func:`advance`) are the wake oscillator of M. L. Facchinetti, E. de Langre and F. Biolley (*Eur. J.
Mech. B/Fluids* 23, 2004, 199, there for a cable; here for one mode of the chimney), with ``y`` the top's sway in diameters
and ``q`` twice the side force over that on a chimney at rest::

    y'' + (2ζω + γω_f/µ)·y' + ω²y = ω_f²·M·α·q
    q'' + ε·ω_f·(q² − 1)·q' + ω_f²q = A·β·y''

with ``µ = m/(ρb²)``, ``M = 5/3·C_L0/(16π²St²µ)``, ``γ = C_D/(4πSt)``, ``C_L0 = 0.3``, ``C_D = 2``, ``A = 12``, ``ε = 0.3``.
The bend brings two weights that a rod on springs has not. The push on the one swing is ``∫Φ dz / ∫Φ² dz = 5/3`` of an even one.
And the wake, taken as one ``q`` over the whole part without a spiral and weighed there by ``Φ`` as its push is, feels
``β = ∫₀^{1−s} Φ² dz / ∫₀^{1−s} Φ dz = 3/5·(1 − s)²`` of the top's acceleration.

**The steady swing** (:func:`figures`). Both at one beat ``W = (ω'/ω_f)²``, only the main harmonic kept: with
``δ = ω/ω_f``, ``λ = 2ζδ + γ/µ`` and ``D = (δ² − W)² + λ²W`` the beat solves ``(1 − W)·D + A·β·M·α·W·(δ² − W) = 0``, one or
three roots, and ``q₀² = 4·(1 + A·β·M·α·λW/(εD))``, ``y₀ = M·α·q₀/√D``. Of three the page names the widest and the narrowest: which
of them comes depends on how the swing began. The time loop holds the wide swing to a wind some 0.05 m/s higher than this formula.

**The spiral** over the top share ``s`` lets no common beat arise where it stands. What is left pushes with
``α = ∫₀^{1−s} Φ dz / ∫₀¹ Φ dz = (1 − s)³``, which is EN 1993-3-2's factor (B.1) for three-start strakes.

**What it leaves out.** The wind's gusts and its growing with the height; that vortices keep step only over some diameters of
height (Eurocode's correlation length); the push the spiral leaves of its own; the chimney's higher swings and its ovalling;
the greater drag of a spiral; neighbouring chimneys. The oscillator was fitted for Reynolds numbers of 300 to 150,000, which
the page's winds keep to; it is no design rule.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: The tube: its diameter and wall, m, steel's density, kg/m³, and the whole mass of a metre with its insulation, kg.
DIAMETER_M = 0.5
WALL_M = 0.005
STEEL_KG_M3 = 7850.0
MASS_KG_M = 80.0
#: EN 1991-1-4: ε₁ of (F.3) for steel chimneys, and the air's density.
STEEL_BEAT = 1000.0
AIR_KG_M3 = 1.25
#: The wake oscillator's numbers (Facchinetti, de Langre and Biolley).
STROUHAL = 0.2
LIFT = 0.3
DRAG = 2.0
COUPLING = 12.0
GROWTH = 0.3
#: The bend's weights for the shape (z/h)²: of the push on the top, and of the top's motion where the vortices push.
BEND_PUSH = 5 / 3
BEND_PULL = 3 / 5
#: A vortex street behind a chimney at rest: ``q`` swings to 2.
CALM = (0.0, 0.0, 2.0, 0.0)
#: The longest step of the time loop, s, and the halvings of a root.
STEP_S = 0.005
HALVINGS = 60
#: A range narrower than this is none, m/s: behind enough spiral the vortices keep their own beat in every wind.
LEAST_BAND_M_S = 0.001
#: What the page's sliders span.
BOUNDS: dict[str, tuple[float, float]] = {
    "wind_m_s": (1.0, 4.5),
    "spiral_pct": (0.0, 50.0),
    "decrement": (0.012, 0.1),
    "height_m": (16.0, 25.0),
}

#: The top's sway in diameters and its speed, the wake's ``q`` and its speed, per second.
State = tuple[float, float, float, float]


@dataclass(frozen=True)
class Setup:
    """The page's setting; the damping is the logarithmic decrement EN 1991-1-4 gives an insulated steel stack."""

    wind_m_s: float = 3.4
    #: How much of the height, from the top, wears the spiral.
    spiral_pct: float = 0.0
    decrement: float = 0.02
    height_m: float = 18.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class ChimneyFigures:
    #: The chimney's own beat, the vortices' behind a chimney at rest, and the one both keep in the steady swing.
    own_hz: float
    vortex_hz: float
    beat_hz: float
    #: The wind whose vortices meet the chimney's own beat.
    critical_m_s: float
    #: The widest steady swing of the top to either side, and the narrowest where a second one is possible.
    sway_mm: float
    other_mm: float | None
    #: Whether the vortices beat nearer to the chimney's rhythm than to their own, and the winds between which they do.
    locked: bool
    lowest_m_s: float
    highest_m_s: float
    #: The share of the push the spiral leaves, and the Scruton number.
    push: float
    scruton: float


def own_hz(setup: Setup) -> float:
    """``n = ε₁·b/h²·√(W_s/W_t)``."""
    steel = math.pi * DIAMETER_M * WALL_M * STEEL_KG_M3
    return STEEL_BEAT * DIAMETER_M / setup.height_m**2 * math.sqrt(steel / MASS_KG_M)


def _heaviness() -> float:
    """``µ``: a metre of chimney over a metre of air, a square one diameter wide."""
    return MASS_KG_M / (AIR_KG_M3 * DIAMETER_M**2)


def push_share(spiral_pct: float) -> float:
    """``α = (1 − s)³``: what the part without the spiral still pushes at the top."""
    return (1 - spiral_pct / 100) ** 3


def _mass_number(setup: Setup) -> float:
    """``M·α``."""
    return BEND_PUSH * LIFT / (16 * math.pi**2 * STROUHAL**2 * _heaviness()) * push_share(setup.spiral_pct)


def _coupling(setup: Setup) -> float:
    """``A·β``: how strongly the top's acceleration drags the wake along."""
    return COUPLING * BEND_PULL * (1 - setup.spiral_pct / 100) ** 2


def _drag(setup: Setup, delta: float) -> float:
    """``λ = 2ζδ + γ/µ``: the steel's damping and the air's."""
    return setup.decrement / math.pi * delta + DRAG / (4 * math.pi * STROUHAL) / _heaviness()


def _beats(setup: Setup, wind: float) -> list[float]:
    """The roots ``W`` of the beat's cubic in ascending order: halved between its turning points, so that the browser's port
    finds them to the bit."""
    stiff = (own_hz(setup) * DIAMETER_M / (STROUHAL * wind)) ** 2
    pull = _coupling(setup) * _mass_number(setup)
    side = _drag(setup, math.sqrt(stiff)) ** 2 - 2 * stiff
    a, b, c = side - 1 + pull, stiff * stiff - side - pull * stiff, -stiff * stiff

    def cubic(w: float) -> float:
        return ((w + a) * w + b) * w + c

    edges = [0.0, 1 + max(abs(a), abs(b), abs(c))]
    turn = a * a - 3 * b
    if turn > 0:
        turns = ((-a - math.sqrt(turn)) / 3, (-a + math.sqrt(turn)) / 3)
        edges[1:1] = [w for w in turns if 0 < w < edges[1]]
    found = []
    for start, end in itertools.pairwise(edges):
        low, high = start, end
        rising = cubic(high) > 0
        if (cubic(low) > 0) == rising:
            continue
        for _ in range(HALVINGS):
            middle = (low + high) / 2
            low, high = (low, middle) if (cubic(middle) > 0) == rising else (middle, high)
        found.append((low + high) / 2)
    return found


def _swings(setup: Setup, wind: float) -> list[tuple[float, float]]:
    """Every steady swing in this wind, the widest first: the top's sway in diameters and the beat's ``W``."""
    delta = own_hz(setup) * DIAMETER_M / (STROUHAL * wind)
    mass, drag = _mass_number(setup), _drag(setup, delta)
    swings = []
    for w in _beats(setup, wind):
        size = (delta * delta - w) ** 2 + drag * drag * w
        lift = 2 * math.sqrt(1 + _coupling(setup) * mass * drag * w / (GROWTH * size))
        swings.append((mass * lift / math.sqrt(size), w))
    return sorted(swings, reverse=True)


def _locked(setup: Setup, wind: float) -> bool:
    """Whether the widest swing's beat lies nearer to the chimney's own than to the vortices'."""
    stiff = (own_hz(setup) * DIAMETER_M / (STROUHAL * wind)) ** 2
    beat = _swings(setup, wind)[0][1]
    return abs(beat - stiff) <= abs(beat - 1) + 1e-9


def _edge(setup: Setup, inside: float, outside: float) -> float:
    """The wind at which the lock ends between one that has it and one that has not."""
    for _ in range(HALVINGS):
        middle = (inside + outside) / 2
        inside, outside = (middle, outside) if _locked(setup, middle) else (inside, middle)
    return (inside + outside) / 2


def sway_mm(setup: Setup) -> float:
    """The widest steady swing of the top to either side, mm."""
    return 1000 * DIAMETER_M * _swings(setup, setup.wind_m_s)[0][0]


def figures(setup: Setup) -> ChimneyFigures:
    """The page's numbers for ``setup``."""
    own = own_hz(setup)
    critical = DIAMETER_M * own / STROUHAL
    vortex = STROUHAL * setup.wind_m_s / DIAMETER_M
    swings = _swings(setup, setup.wind_m_s)
    lowest = _edge(setup, critical, critical / 2)
    highest = _edge(setup, critical, critical * 2)
    return ChimneyFigures(
        own_hz=own,
        vortex_hz=vortex,
        beat_hz=vortex * math.sqrt(swings[0][1]),
        critical_m_s=critical,
        sway_mm=sway_mm(setup),
        other_mm=1000 * DIAMETER_M * swings[-1][0] if len(swings) > 1 else None,
        locked=highest - lowest > LEAST_BAND_M_S and _locked(setup, setup.wind_m_s),
        lowest_m_s=lowest,
        highest_m_s=highest,
        push=push_share(setup.spiral_pct),
        scruton=2 * setup.decrement * _heaviness(),
    )


def advance(setup: Setup, state: State, seconds: float) -> State:
    """The chimney and its wake ``seconds`` later, stepped by Runge–Kutta."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("time only runs on")
    own = 2 * math.pi * own_hz(setup)
    wake = 2 * math.pi * STROUHAL * setup.wind_m_s / DIAMETER_M
    drag = _drag(setup, own / wake) * wake
    push = wake * wake * _mass_number(setup)
    coupling = _coupling(setup)

    def rhs(_t: float, now: tuple[float, ...]) -> tuple[float, ...]:
        y, v, q, r = now
        a = push * q - drag * v - own * own * y
        return (v, a, r, coupling * a - GROWTH * wake * (q * q - 1) * r - wake * wake * q)

    steps = math.ceil(seconds / STEP_S)
    for _ in range(steps):
        y, v, q, r = rk4(rhs, 0.0, state, seconds / steps)
        state = (y, v, q, r)
    return state


def reach_mm(setup: Setup, state: State) -> float:
    """How far the top swings out to either side just now, mm: ``√(y² + (y'/ω)²)``."""
    return 1000 * DIAMETER_M * math.hypot(state[0], state[1] / (2 * math.pi * own_hz(setup)))
