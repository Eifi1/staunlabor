"""The egg that will not stay stopped, checked. Sourced from Bertho, Darbois Texier and Pauchard's paper on the
kitchen test: half the speed comes back after a hold of 160 ms (the page's viscosity is fitted to that paper's points,
so this case says how well the fit does, not that the model foresaw it), the braked layer's 19 % of the radius after
a tenth of a second, and the energy of the turning liquid. Derived: the momentum a second of turning gives and a second of
holding leaves, from the roots Wikipedia lists for the spherical Bessel function j₁, with the shell's share from Gautron and
others; and the time in which it fades. Read on 2026-12-25; the paper from arXiv (v1).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import egg_spin as engine

_URL = "https://arxiv.org/abs/2202.10243"
_CITE = "Y. Bertho, B. Darbois Texier, L. Pauchard, “Egg-speriments: Stretch, crack, and spin”, Phys. Fluids 34, 033101 (2022)"

_HALF = Source(
    cite=f"{_CITE}, §IV.B",
    url=_URL,
    quote="For a stopping time around 160 ms, the releasing speed of the egg is about half of the initial rotation speed.",
)
_LAYER = Source(
    cite=f"{_CITE}, §IV.C",
    url=_URL,
    quote="after a stopping time t∗, the no-slip condition has invaded a characteristic distance δ = √(νt∗), where "
    "ν = η/ρ is the kinematic viscosity reflecting the momentum diffusivity with ρ = 1037 kg m−3 for the egg white. … "
    "The best fit of our experiments is found for a dynamic viscosity η ≃ 0.23 Pa s … This estimate allows to evaluate "
    "that the thickness of the outer layer affected by the no-slip condition ranges from 19% to 42% of the average "
    "radius for stopping times between 0.1 and 0.5 s.",
)
_ENERGY = Source(
    cite=f"{_CITE}, §IV.C",
    url=_URL,
    quote="the egg can be modeled by a sphere of radius R filled with a homogeneous fluid of density ρ. At the start of "
    "the experiment, the egg is rotating at an angular velocity ωi, and the fluid inside is in solid rotation. Under "
    "these assumptions, the rotational kinetic energy of the fluid K = Iωi²/2, where I represents the body’s moment of "
    "inertia, is equal to 4πρR⁵ωi²/15.",
)
_SETUP = Source(
    cite=f"{_CITE}, §IV.A",
    url=_URL,
    quote="A hen egg as sketched in Fig. 11(b) (dimension 57 × 44 mm2 and mass 61 g) is stuck under the small sphere and "
    "can be rotated at an angular velocity of 8 rad s−1, thanks to the lower motorized platform.",
)
_ROOTS = Source(
    cite="Wikipedia, “Bessel function”, §Spherical Bessel functions: “Non-zero Roots of the Spherical Bessel Function "
    "(first kind)”",
    url="https://en.wikipedia.org/wiki/Bessel_function",
    quote="j1: 4.493409, 7.725252, 10.904122, 14.066194, 17.220755",
)
_SPHERES = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Hollow sphere of radius r and mass m. I = 2/3 m r² … Solid sphere (ball) of radius r and mass m. I = 2/5 m r²",
)
_SHELL = Source(
    cite="J. Gautron and others, “Avian eggshell biomineralization: an update on its structure, mineralogy and protein "
    "tool kit”, BMC Mol. Cell Biol. 22, 11 (2021)",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC7881572/",
    quote="In the large majority of bird species, the mass of eggshell is proportional to the egg mass and represents "
    "10–11% of egg weight.",
)

#: The sources' numbers, written out again by hand.
_X = (4.493409, 7.725252, 10.904122, 14.066194, 17.220755)
_RHO = 1037.0
_R = 0.025
#: The page's fitted viscosity.
_ETA = 0.032


def _sum(seconds: float) -> float:
    """``10·sum exp(-x²·nu·t/R²)/x²`` over the five listed roots."""
    return sum(10 / x**2 * math.exp(-(x**2) * _ETA / _RHO * seconds / _R**2) for x in _X)


def _whole() -> float:
    """The liquid's moment of inertia over the whole egg's: 2/5 of 89.5 % against 2/3 of 10.5 % as well."""
    return (2 / 5 * 0.895) / (2 / 5 * 0.895 + 2 / 3 * 0.105)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's egg and what the case changes."""
    return {"before_s": 3.0, "hold_s": 0.2, "viscosity_pa_s": _ETA, "radius_m": _R, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Egg(before_s=30.0, hold_s=0.16)).back,
        # "About half": the model gives 0.48, and its points lie 0.04 off the measured ones on average.
        tolerance=0.08,
        sources=(_HALF, _SETUP),
        setting=_setting(before_s=30.0, hold_s=0.16),
    ),
    Case(
        key="layer",
        unit="",
        expected=lambda: 0.19,
        measured=lambda: engine.figures(engine.Egg(hold_s=0.1, viscosity_pa_s=0.23)).layer,
        # √(0.23/1037 · 0.1)/0.025 = 0.188, which the paper rounds to 19 %.
        tolerance=0.02,
        sources=(_LAYER,),
        setting=_setting(hold_s=0.1, viscosity_pa_s=0.23),
    ),
    Case(
        key="energy",
        unit="J",
        # 4π·1037·0.025⁵·8²/15 = 5.43·10⁻⁴ J.
        expected=lambda: 4 * math.pi * _RHO * _R**5 * 8**2 / 15,
        measured=lambda: engine.figures(engine.Egg()).full_j,
        tolerance=1e-9,
        sources=(_ENERGY, _SETUP),
        setting=_setting(),
    ),
    Case(
        key="spun",
        unit="",
        # One second of turning: 0.808 of what a liquid turning along would have.
        expected=lambda: 1 - _sum(1.0),
        measured=lambda: engine.figures(engine.Egg(before_s=1.0)).spun,
        # The sixth root's term is below 1e-10; the listed roots carry six decimals.
        tolerance=1e-6,
        sources=(_ROOTS, _LAYER),
        derived=True,
        setting=_setting(before_s=1.0),
    ),
    Case(
        key="back",
        unit="rad/s",
        # What a one-second hold leaves of three seconds' turning, shared with the shell.
        expected=lambda: 8 * (_sum(1.0) - _sum(4.0)) * _whole(),
        measured=lambda: engine.figures(engine.Egg(hold_s=1.0)).end_rad_s,
        tolerance=1e-6,
        sources=(_ROOTS, _SPHERES, _SHELL),
        derived=True,
        setting=_setting(hold_s=1.0),
    ),
    Case(
        key="fade",
        unit="s",
        # 0.025²·1037/(4.493409²·0.032) = 1.003 s.
        expected=lambda: _R**2 * _RHO / (_X[0] ** 2 * _ETA),
        measured=lambda: engine.figures(engine.Egg()).fade_s,
        tolerance=1e-6,
        sources=(_ROOTS, _LAYER),
        derived=True,
        setting=_setting(),
    ),
)
