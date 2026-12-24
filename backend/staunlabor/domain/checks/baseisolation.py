"""The house on cushions, checked: the isolated house's own beat against Kelly's equation, its faster one against his
"50% to 100%", the ground's strength at its beat against the Kanai–Tajimi formula, the stiff house's lean in the page's
quake against Duhamel's integral, and the price in room against the push (derived).

The task's references were Wikipedia's "Seismic base isolation" and "Response spectrum"; neither gives a number to
check. J. M. Kelly's course notes, a review of ground spectra and Wikipedia's "Duhamel's integral" do. The quake is the
page's own: no source measured one, so what it does to the houses is checked by formulas, not by a record.

There is no route: the page asks the port (``simulate/baseisolation.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quake_isolation as engine

_KELLY = "J. M. Kelly, Short Course on Seismic Base Isolation, U.S. Department of Energy, August 1992"
_URL_KELLY = "https://www.osti.gov/servlets/purl/769476"

_ROOTS = Source(
    cite=f"{_KELLY}, Lecture 3, “Linear Theory of Base Isolation”, equation 3.10",
    url=_URL_KELLY,
    quote="The characteristic equation for ωn is (1 − γ)ωn⁴ − (ωs² + ωb²)ωn² + ωb²ωs² = 0. The lower of the two roots … "
    "represents the shifted isolation frequency, and the higher root … represents the structural frequency modified by "
    "the presence of the isolation system.",
)
_FASTER = Source(
    cite=f"{_KELLY}, on rubber bearings",
    url=_URL_KELLY,
    quote="If the fixed-base fundamental frequency of the building is much higher than that of the isolated system, say "
    "3 Hz as compared to 0.5 Hz for the isolated case, the first mode of the isolated building is mainly a rigid body "
    "mode with all deformation occurring in the rubber. The second mode has a frequency about 50% to 100% above the "
    "first fixed-base frequency.",
)
_SPECTRUM = Source(
    cite="B. Chen, G. Sun and H. Li, “Power spectral models of stationary earthquake-induced ground motion process "
    "considering site characteristics”, Emergency Management Science and Technology 2022, 2:11, equations 1 and 4",
    url="https://doi.org/10.48130/EMST-2022-0011",
    quote="S_K−T(ω) = (ωg⁴ + (2 × βg × ωg × ω)²) / ((ωg² − ω²)² + (2 × βg × ωg × ω)²) × S0 … Housner & Jennings "
    "suggested ωg = 15.6 rad/s and βg = 0.64 for hard site conditions. … S_C−P(ω) = S_K−T(ω) × "
    "ω⁴ / ((ωf² − ω²)² + (2 × βf × ωf × ω)²)",
)
_DUHAMEL = Source(
    cite="Wikipedia, “Duhamel's integral”, §Conclusion",
    url="https://en.wikipedia.org/wiki/Duhamel%27s_integral",
    quote="x(t) = 1/(mωd) ∫₀ᵗ p(τ) e^(−ςωn(t−τ)) sin[ωd(t − τ)] dτ",
)
_RIGID = Source(
    cite=f"{_KELLY}, Lecture 3",
    url=_URL_KELLY,
    quote="if the relative motion between the structure and the base, expressed by vs, is suppressed, the second equation "
    "becomes the single-degree-of-freedom equation … where M is the total weight of the building plus that of the slab.",
)

#: The page's quake and houses, written out again by hand.
_PAGE: dict[str, float | str] = {
    "seed": 8.0,
    "strength_g": 0.3,
    "ground_s": 0.4,
    "house_s": 0.5,
    "bearing_s": 2.5,
    "bearing_damping": 0.15,
}
_G = 9.80665


def _setting(**values: float) -> dict[str, float | str]:
    return {**_PAGE, **values}


@cache
def _page() -> tuple[engine.Course, engine.QuakeFigures]:
    """The page's quake, once for the three cases that read it."""
    setup = engine.Setup(8, 0.3, 0.4, 0.5, 2.5, 0.15)
    run = engine.course(setup)
    return run, engine.figures(setup, run)


def _slow_by_hand() -> float:
    """The slower root of the quoted equation for 0.5 s on 2.5 s with the slab three tenths of the mass, as a beat."""
    house, bearing = (2 * math.pi / 0.5) ** 2, (2 * math.pi / 2.5) ** 2
    low, high = 0.0, bearing
    # Bisection on the equation itself, so that no root formula of the engine's is used twice.
    for _ in range(200):
        middle = (low + high) / 2
        above = 0.3 * middle**2 - (house + bearing) * middle + bearing * house > 0
        low, high = (middle, high) if above else (low, middle)
    return 2 * math.pi / math.sqrt(low)


def _faster() -> float:
    """By how much faster the second beat is than the house's own, %, at the source's 3 Hz on 0.5 Hz."""
    setup = engine.Setup(8, 0.3, 0.4, 1 / 3, 2.0, 0.15)
    return 100 * (1 / 3 / engine.figures(setup, _page()[0]).fast_s - 1)


def _duhamel_cm() -> float:
    """The stiff house's lean at its greatest by the integral, ten slices to a sample, the ground a line between two."""
    run, _ = _page()
    end = max(range(len(run.fixed_cm)), key=lambda i: abs(run.fixed_cm[i]))
    omega, damping, slices = 2 * math.pi / 0.5, 0.05, 10
    fast, h = omega * math.sqrt(1 - damping**2), 0.01 / slices
    total = 0.0
    for i in range(end):
        a, b = run.ground_g[i], run.ground_g[i + 1]
        for k in range(slices + 1):
            back = (end - i) * 0.01 - k * h
            part = 0.5 if k in (0, slices) else 1.0
            push = -_G * (a + (b - a) * k / slices)
            total += part * h * push * math.exp(-damping * omega * back) * math.sin(fast * back)
    return abs(100 * total / fast)


def _push_at_the_furthest() -> float:
    """What the bearings push each kilogram with as the slab is furthest out, in g: the two masses' accelerations."""
    run, _ = _page()
    way = run.slab_cm
    end = max(range(len(way)), key=lambda i: abs(way[i]))
    # The slab's own acceleration: the ground's and the second difference of its way over the ground.
    slab = run.ground_g[end] + (way[end + 1] - 2 * way[end] + way[end - 1]) / 100 / 0.01**2 / _G
    return abs(0.7 * run.isolated_g[end] + 0.3 * slab)


CASES: tuple[Case, ...] = (
    Case(
        key="slow",
        unit="s",
        expected=_slow_by_hand,
        measured=lambda: _page()[1].slow_s,
        tolerance=1e-9,
        sources=(_ROOTS,),
        setting=_setting(),
    ),
    Case(
        key="fast",
        unit="%",
        # The middle of the source's 50 to 100 %, and as far as its ends.
        expected=lambda: 75.0,
        measured=_faster,
        tolerance=1 / 3,
        sources=(_FASTER,),
        setting=_setting(house_s=1 / 3, bearing_s=2.0),
    ),
    Case(
        key="hard",
        unit="S/S₀",
        # At the ground's own beat the first factor is 1 + 1/(2β)², the cut's 1/((0.1² − 1)² + (2 · 0.64 · 0.1)²).
        expected=lambda: (1 + 1 / 1.28**2) / (0.99**2 + 0.128**2),
        measured=lambda: engine.density(15.6, 2 * math.pi / 15.6),
        tolerance=1e-9,
        sources=(_SPECTRUM,),
        setting=_setting(),
    ),
    Case(
        key="lean",
        unit="cm",
        expected=_duhamel_cm,
        measured=lambda: _page()[1].fixed_cm,
        # The integral by a thousandth of a second: slices, not the exact answer.
        tolerance=1e-4,
        sources=(_DUHAMEL,),
        setting=_setting(),
    ),
    Case(
        key="price",
        unit="g",
        # (2π/2.5 s)² times the room: at the furthest the slab stands still over the ground and only the spring holds.
        expected=lambda: (2 * math.pi / 2.5) ** 2 * _page()[1].room_cm / 100 / _G,
        measured=_push_at_the_furthest,
        # The furthest sample is up to 5 ms from the turning point, where the damping still pushes a little.
        tolerance=0.01,
        sources=(_RIGID,),
        derived=True,
        setting=_setting(),
    ),
)
