"""Brownian motion: droplets of fat in diluted milk jitter and wander under a microscope, though nothing visible pushes them.

The exhibit is a microscope over a drop of diluted milk. The droplets of fat
in it tremble on the spot and, slowly, wander off, each its own way. Nothing
the eye can see pushes them. In warmer milk they tremble harder; small
droplets more than big ones.

**Why they jitter.** The water's molecules strike a droplet from every side,
billions of times a second, and at no instant equally hard from all sides.
What is left over is a push in a random direction, again and again: a random
walk. Einstein (1905) showed what it adds up to. Along any one direction, the
mean of the squared distance from the start grows in proportion to the time,
``⟨x²⟩ = 2·D·t``, so the distance itself grows only as ``√t``: four times as
long, twice as far. The diffusion coefficient of a sphere of radius ``r`` in a
liquid of viscosity ``η`` at the absolute temperature ``T`` is
``D = k_B·T/(6π·η·r)`` (Stokes, Einstein, Sutherland): the heat's push
``k_B·T`` over the drag the liquid puts on the sphere, ``6π·η·r`` (Stokes'
law). A smaller droplet is dragged less; warmer water pushes a little harder
and, above all, is thinner.

**How it is computed.** Water's viscosity by the Vogel–Fulcher–Tammann
formula ``η = A·e^(B/(T − C))`` with the constants Wikipedia's "Viscosity"
gives for water (Viswanath and Natarajan); between 10 and 90 °C, the page's
range, it stays within 0.6 % of the table of measured values printed beside
it. Each droplet takes a step every :data:`STEP_S`, along ``x`` and ``y``
each a normal displacement of variance ``2·D·Δt``, so its squared distance
grows by ``2·D·Δt`` per step on average, exactly ``2·D·t`` at every step's
time. The normals come in pairs from Marsaglia's polar method, fed by
Mulberry32, a 32-bit generator a browser computes with the same integer steps,
so a seed gives the same droplets in the engine, the tests and the page (the
polar method's logarithm may differ in its last bit between two libms, so the
port is held to the engine to a part in 10⁹, not bit for bit). The walk is
kept in units of one step's spread, standard normals summed; a droplet's
place is that sum times ``√(2·D·Δt)``, so a new radius or temperature stretches
the same draws. The run's measured ``⟨x²⟩`` is the mean of ``x²`` and ``y²``
over all its droplets, both directions counted, against ``2·D·t``: it
scatters about the line by ``2·D·t/√N`` for ``N`` droplets.

**What it leaves out.** The droplet's inertia: it forgets a push within its
momentum relaxation time ``m/(6π·η·r)``, under a microsecond for the largest
droplet in the coldest water even if it were as dense as water, against
:data:`STEP_S` between two of the page's pictures. The droplets' slow rise
(cream), which is towards the cover glass, across the picture; droplets that
touch each other or the glass; the milk's own thickening of the water (the
model takes pure water); the microscope's depth of focus, through which real
droplets drift in and out; the drag's change near a wall. The page's drawing
lets a droplet that leaves the field come back on the other side; the
measured ``⟨x²⟩`` counts every droplet's whole way.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The Boltzmann constant, J/K, exact since the 2019 revision of the SI.
BOLTZMANN_J_K = 1.380649e-23
#: 0 °C in kelvins.
CELSIUS_ZERO_K = 273.15

#: Water's viscosity by Vogel, Fulcher and Tammann, ``η = A·e^(B/(T − C))``:
#: the constants Wikipedia's "Viscosity" gives (Viswanath and Natarajan 1989).
WATER_A_MPA_S = 0.02939
WATER_B_K = 507.88
WATER_C_K = 149.3

#: The exhibit's droplet and its water.
EXHIBIT_RADIUS_UM = 0.5
EXHIBIT_CELSIUS = 20.0
#: The droplets and the water the page offers: radii from 0.2 to 2 µm, and the
#: range of the table of measured viscosities the formula is held to.
SMALLEST_UM = 0.2
LARGEST_UM = 2.0
COLDEST_C = 10.0
WARMEST_C = 90.0

#: The time between two of the page's pictures, and the pictures of a run: 20 s.
STEP_S = 0.05
STEPS = 400
#: The droplets a run follows, and how many of them the microscope's circle
#: shows; the field's width.
DROPLETS = 500
DRAWN = 40
FIELD_UM = 40.0
#: The page's first run: the year of Einstein's paper.
EXHIBIT_SEED = 1905
#: The most droplets and steps one walk takes.
MOST_DROPLETS = 2000
MOST_STEPS = 2000

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Figures:
    """What a droplet of one radius in water of one temperature does."""

    viscosity_mpa_s: float
    #: ``D = k_B·T/(6π·η·r)``.
    diffusion_um2_s: float
    #: One step's spread along one direction, ``√(2·D·Δt)``.
    step_um: float
    #: The spread along one direction after one second and after the run.
    second_um: float
    run_um: float


@dataclass(frozen=True)
class Walk:
    """A run's droplets: where each starts, as shares ``[0, 1)`` of the field's
    width and height, and its way from there in units of one step's spread,
    ``0`` at the start and one sum of standard normals per step after."""

    starts: tuple[tuple[float, float], ...]
    xs: tuple[tuple[float, ...], ...]
    ys: tuple[tuple[float, ...], ...]


def _radius(radius_um: float) -> None:
    if not SMALLEST_UM <= radius_um <= LARGEST_UM:
        raise ValueError(f"a droplet's radius lies between {SMALLEST_UM} and {LARGEST_UM} µm")


def _celsius(celsius: float) -> None:
    if not COLDEST_C <= celsius <= WARMEST_C:
        raise ValueError(f"the water lies between {COLDEST_C:g} and {WARMEST_C:g} °C")


def kelvin(celsius: float) -> float:
    return celsius + CELSIUS_ZERO_K


def viscosity_mpa_s(celsius: float) -> float:
    """Water's dynamic viscosity at ``celsius``, by Vogel, Fulcher and Tammann."""
    _celsius(celsius)
    return WATER_A_MPA_S * math.exp(WATER_B_K / (kelvin(celsius) - WATER_C_K))


def diffusion_um2_s(radius_um: float, celsius: float) -> float:
    """``D = k_B·T/(6π·η·r)`` for a sphere of ``radius_um`` in water at
    ``celsius``, in µm²/s (m²/s are 10¹² µm²/s)."""
    _radius(radius_um)
    eta_pa_s = viscosity_mpa_s(celsius) * 1e-3
    return BOLTZMANN_J_K * kelvin(celsius) / (6 * math.pi * eta_pa_s * radius_um * 1e-6) * 1e12


def spread_um(radius_um: float, celsius: float, seconds: float) -> float:
    """The root of the mean squared distance along one direction after
    ``seconds``, ``√(2·D·t)``."""
    if seconds < 0:
        raise ValueError("a time is not negative")
    return math.sqrt(2 * diffusion_um2_s(radius_um, celsius) * seconds)


def relaxation_s(radius_um: float, celsius: float, density_kg_m3: float) -> float:
    """The time a sphere of ``density_kg_m3`` takes to forget its push, its
    momentum relaxation time ``m/(6π·η·r) = 2·ρ·r²/(9·η)``."""
    _radius(radius_um)
    if density_kg_m3 <= 0:
        raise ValueError("a density is positive")
    r_m = radius_um * 1e-6
    return 2 * density_kg_m3 * r_m**2 / (9 * viscosity_mpa_s(celsius) * 1e-3)


def figures(radius_um: float, celsius: float) -> Figures:
    d = diffusion_um2_s(radius_um, celsius)
    return Figures(
        viscosity_mpa_s=viscosity_mpa_s(celsius),
        diffusion_um2_s=d,
        step_um=math.sqrt(2 * d * STEP_S),
        second_um=math.sqrt(2 * d * 1.0),
        run_um=math.sqrt(2 * d * STEPS * STEP_S),
    )


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, 32-bit integer steps that
    a browser's ``Math.imul`` and ``>>>`` repeat bit for bit."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def _pair(draws: Iterator[float]) -> tuple[float, float]:
    """Two independent standard normals by Marsaglia's polar method: a point
    drawn in the square from −1 to 1 until it lies inside the circle of radius
    one (and not at its centre), then stretched by ``√(−2·ln s/s)``."""
    while True:
        u = 2 * next(draws) - 1
        v = 2 * next(draws) - 1
        s = u * u + v * v
        if 0 < s < 1:
            f = math.sqrt(-2 * math.log(s) / s)
            return u * f, v * f


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """The first ``count`` draws of Mulberry32 from ``seed``."""
    _seeded(seed)
    if not 0 <= count <= 4 * MOST_DROPLETS * MOST_STEPS:
        raise ValueError("too many draws for one walk")
    draws = _draws(seed)
    return tuple(next(draws) for _ in range(count))


def normals(seed: int, pairs: int) -> tuple[tuple[float, float], ...]:
    """The first ``pairs`` pairs of standard normals from ``seed``."""
    _seeded(seed)
    if not 0 <= pairs <= MOST_DROPLETS * MOST_STEPS:
        raise ValueError("too many normals for one walk")
    draws = _draws(seed)
    return tuple(_pair(draws) for _ in range(pairs))


def walk(droplets: int, steps: int, seed: int) -> Walk:
    """A run of ``droplets`` droplets over ``steps`` steps from ``seed``: first
    every start (two draws each), then the droplets one after the other, each
    step a pair of normals, ``x`` and ``y``."""
    if not 1 <= droplets <= MOST_DROPLETS:
        raise ValueError(f"a walk has 1 to {MOST_DROPLETS} droplets")
    if not 1 <= steps <= MOST_STEPS:
        raise ValueError(f"a walk has 1 to {MOST_STEPS} steps")
    _seeded(seed)
    draws = _draws(seed)
    starts = tuple((next(draws), next(draws)) for _ in range(droplets))
    xs, ys = [], []
    for _ in range(droplets):
        x, y = 0.0, 0.0
        path_x, path_y = [x], [y]
        for _ in range(steps):
            dx, dy = _pair(draws)
            x += dx
            y += dy
            path_x.append(x)
            path_y.append(y)
        xs.append(tuple(path_x))
        ys.append(tuple(path_y))
    return Walk(starts=starts, xs=tuple(xs), ys=tuple(ys))


def squares(w: Walk) -> tuple[float, ...]:
    """The run's mean squared distance along one direction at every step, in
    units of one step's variance: the mean of ``x²`` and ``y²`` over the
    droplets. Its expected value at step ``j`` is ``j``."""
    count = len(w.xs)
    steps = len(w.xs[0])
    out = []
    for j in range(steps):
        total = 0.0
        for i in range(count):
            total += w.xs[i][j] ** 2 + w.ys[i][j] ** 2
        out.append(total / (2 * count))
    return tuple(out)


def measured_um2(radius_um: float, celsius: float, w: Walk) -> tuple[float, ...]:
    """The run's ``⟨x²⟩`` at every step, in µm²: :func:`squares` times one
    step's variance ``2·D·Δt``."""
    variance = 2 * diffusion_um2_s(radius_um, celsius) * STEP_S
    return tuple(m * variance for m in squares(w))
