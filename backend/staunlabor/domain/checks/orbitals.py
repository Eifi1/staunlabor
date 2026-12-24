"""Where is the electron?, checked: the likeliest distance in hydrogen's lowest state against
NIST's Bohr radius; the mean distance of the page's ten thousand looks against one and a
half of it; how often the electron is nearer than Bohr's circle, by hand from the
integral; the empty shell of the state ``n = 2, l = 0`` where its written-out formula is
naught; the energy of the third step; and how many looks find the dumb-bell's electron
within 45° of its axis, by hand from ``cos²θ``.

The row was written from memory. Its numbers held (52.9 pm, 1.5 times that, 32.3 % and 2.66
radii). What did not: Wikipedia's "Hydrogen atom" says an electron in the 2s or 2p state is
"most likely to be found in the second Bohr orbit"; that holds for 2p (4 radii), while 2s has
its peak at 5.24. And Stodolna's pictures of 2013 are of highly excited atoms in an electric
field, whose electrons were freed first; they show the empty places, not a cloud as here.

The expected values are worked by hand from the sources' numbers, never by the engine; what
is measured is the engine's :func:`figures` and :func:`look`, which the page's port is
held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hydrogen_orbitals as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_NIST = Source(
    cite="NIST, CODATA recommended values 2022, “Bohr radius”",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?bohrrada0",
    quote="Bohr radius … Numerical value 5.291 772 105 44 x 10⁻¹¹ m",
)
_PEAK = Source(
    cite="Wikipedia, “Hydrogen atom”, §Schrödinger equation",
    url=f"{_WIKI}Hydrogen_atom",
    quote="P(r) dr = 4πr² |ψ₁ₛ(r)|² dr. It turns out that this is a maximum at r = a₀. That is, the Bohr picture of an "
    "electron orbiting the nucleus at radius a₀ corresponds to the most probable radius.",
)
_MEAN = Source(
    cite="R. Nave, HyperPhysics, “The Expectation Value for Radius, Hydrogen Ground State”",
    url="https://hyperphysics.gsu.edu/hbase/quantum/hydr.html",
    quote="It may seem a bit surprising that the average value of r is 1.5 x the first Bohr radius, which is the most "
    "probable value. The extended tail of the probability density accounts for the average being greater than the "
    "most probable value.",
)
_GROUND = Source(
    cite="Wikipedia, “Hydrogen atom”, §Schrödinger equation",
    url=f"{_WIKI}Hydrogen_atom",
    quote="|ψ₁ₛ(r)|² = 1/(π a₀³) · e^(−2r/a₀). The 1s wavefunction is spherically symmetric, and the surface area of a "
    "shell at distance r is 4πr²",
)
_SECOND = Source(
    cite="Wikipedia, “Hydrogen atom”, §Schrödinger equation",
    url=f"{_WIKI}Hydrogen_atom",
    quote="There is one 2s state: ψ₂,₀,₀ = 1/(4√(2π) a₀^(3/2)) · (2 − r/a₀) · e^(−r/2a₀)",
)
_DUMBBELL = Source(
    cite="Wikipedia, “Hydrogen atom”, §Schrödinger equation",
    url=f"{_WIKI}Hydrogen_atom",
    quote="and there are three 2p states: ψ₂,₁,₀ = 1/(4√(2π) a₀^(3/2)) · r/a₀ · e^(−r/2a₀) · cos θ",
)
_ENERGY = Source(
    cite="Wikipedia, “Hydrogen atom”, §Bohr–Sommerfeld model",
    url=f"{_WIKI}Hydrogen_atom",
    quote="Eₙ = −mₑe⁴/(2(4πε₀)²ħ²) · 1/n² … For n = 1, the value … = 1 Ry = 13.605 693 122 994(26) eV",
)

#: The looks the page shows once a case is set up.
_LOOKS = 10_000


def _setting(n: int, shape: int, m: int) -> dict[str, float | str]:
    return {"n": float(n), "l": float(shape), "m": float(m)}


def _found(state: engine.State) -> list[tuple[float, float, float]]:
    return engine.look(state, engine.EXHIBIT_SEED, 0, _LOOKS)


def _mean_found_pm() -> float:
    return sum(math.hypot(*place) for place in _found(engine.State())) / _LOOKS


def _near_axis() -> float:
    """The share of the looks at ``n = 2, l = 1, m = 0`` whose way from the nucleus is nearer to the axis than 45°."""
    return sum(abs(z) > math.hypot(x, y) for x, y, z in _found(engine.State(2, 1, 0))) / _LOOKS


CASES: tuple[Case, ...] = (
    Case(
        key="peak",
        unit="pm",
        expected=lambda: 52.9177210544,
        measured=lambda: engine.figures(engine.State()).likeliest_pm,
        # The peak is flat: thirds of a cell find it to a ten-millionth.
        tolerance=1e-6,
        sources=(_NIST, _PEAK),
        setting=_setting(1, 0, 0),
    ),
    Case(
        key="mean",
        unit="pm",
        expected=lambda: 1.5 * 52.9177210544,
        measured=_mean_found_pm,
        # One look strays by √3/2 of a radius, the mean of 10 000 by 0.58 %: three times that.
        tolerance=0.0173,
        sources=(_MEAN, _NIST),
        setting=_setting(1, 0, 0),
    ),
    Case(
        key="inside",
        unit="",
        # ∫ 4u² e^(−2u) du from 0 to 1 = 1 − e^(−2)(1 + 2 + 2).
        expected=lambda: 1 - 5 * math.exp(-2),
        measured=lambda: engine.figures(engine.State()).inside,
        tolerance=1e-9,
        sources=(_GROUND,),
        derived=True,
        setting=_setting(1, 0, 0),
    ),
    Case(
        key="shell",
        unit="pm",
        # 2 − r/a₀ is naught at r = 2a₀.
        expected=lambda: 2 * 52.9177210544,
        measured=lambda: engine.figures(engine.State(2, 0, 0)).empty_pm[0],
        tolerance=1e-9,
        sources=(_SECOND, _NIST),
        setting=_setting(2, 0, 0),
    ),
    Case(
        key="dumbbell",
        unit="",
        # The chance of cos θ = c is 3c²/2 from −1 to 1: beyond ±cos 45° lies 1 − cos³ 45°.
        expected=lambda: 1 - math.cos(math.pi / 4) ** 3,
        measured=_near_axis,
        # 10 000 looks stray by 0.48 points in 64.6, 0.74 %: three times that.
        tolerance=0.0222,
        sources=(_DUMBBELL,),
        derived=True,
        setting=_setting(2, 1, 0),
    ),
    Case(
        key="energy",
        unit="eV",
        expected=lambda: 13.605693122994 / 9,
        measured=lambda: -engine.figures(engine.State(3, 2, 0)).energy_ev,
        tolerance=1e-9,
        sources=(_ENERGY,),
        setting=_setting(3, 2, 0),
    ),
)
