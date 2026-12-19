"""The jumping water arcs, checked: the page's jet lands twice its head away,
against the range of a throw and Torricelli's speed; the jet at the top of its
arc 1.19 times as thick as at the nozzle, against Bush's flux and Bernoulli
balance (derived: he writes it for a jet falling straight down); a piece's
centre of mass under the jet's arc, against the mean of its parcels' heights
summed by hand (derived); Rayleigh's fastest ripple, against the maximum of
the growth rate Wikipedia states, found by hand; the jet's breakup length,
against Kooij, Jordan, van Rijn, Ribe and Bonn's scaling law with their
thermal ripple; and the time in which a ripple grows, against Bush's
``2.91·√(ρR₀³/σ)`` and his "about 1/8 s" for a 1 cm jet.

The task's references were written from memory. Wikipedia's "Projectile
motion" and "Plateau–Rayleigh instability" hold (the instability's analysis is
Rayleigh's of 1878/79). Grant and Middleman's breakup correlation (AIChE J.,
1966) was not read: the paper is not open, and a 2025 study replaced it, Kooij
et al.'s, which measured laminar jets from 4 µm to 4 mm and found their length
set by the surface's thermal ripple, whatever the nozzle. The "laminar limit
Re ≈ 2000" holds for flow in a long pipe (Fuller's patent; Wikipedia gives 2300
to 2900), not for the jet: a fountain's jet runs at some 35,000 and stays
smooth because the water is calmed before a thin nozzle; that is a figure on
the page, not a case here.

There is no time loop: the page draws the browser port (``simulate/arcs.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import water_arcs as engine

_URL_PROJ = "https://en.wikipedia.org/wiki/Projectile_motion"
_URL_BUSH = "https://web.mit.edu/1.63/www/Lec-notes/Surfacetension/Lecture5.pdf"
_CITE_BUSH = "J. W. M. Bush, MIT lecture notes on surface tension (2004), lecture 5, “Fluid jets”"
_URL_KOOIJ = "https://doi.org/10.1103/jf6w-l5sy"
_CITE_KOOIJ = (
    "S. Kooij, D. T. A. Jordan, C. J. M. van Rijn, N. Ribe, D. Bonn, “What Determines the Breakup Length of a "
    "Jet?”, Phys. Rev. Lett. 135, 214001 (2025), open access"
)

_RANGE = Source(
    cite="Wikipedia, “Projectile motion”, §Maximum distance of projectile",
    url=_URL_PROJ,
    quote="When the surface is flat (initial height of the object is zero), the distance traveled: d = v² sin(2θ)/|g| "
    "Thus the maximum distance is obtained if θ is 45 degrees.",
)
_TORRICELLI = Source(
    cite="Wikipedia, “Torricelli's law”",
    url="https://en.wikipedia.org/wiki/Torricelli%27s_law",
    quote="The law states that the speed v of efflux of a fluid through a sharp-edged hole in the wall of the tank "
    "filled to a height h above the hole is the same as the speed that a body would acquire in falling freely from "
    "a height h, v = √(2gh) … Every jet (even if not leaving horizontally) takes a parabolic path whose directrix is "
    "the surface of the water.",
)
_HEIGHT = Source(
    cite="Wikipedia, “Projectile motion”, §Relation between horizontal range and maximum height",
    url=_URL_PROJ,
    quote="h = v0² sin²θ/(2|g|)",
)
_FLUX = Source(
    cite=f"{_CITE_BUSH}, §5.1, eqs. (1), (7) and (8)",
    url=_URL_BUSH,
    quote="Applying Bernoulli's Theorem at points A and B: ½ρU0² + ρgz + PA = ½ρU²(z) + PB … Now flux conservation "
    "requires that Q = 2π∫U(z)r(z)dr = πa²U0 = πr²U(z) … In the limit of We → ∞, one obtains r/a = "
    "(1 + 2gz/U0²)^(−1/4), U(z)/U0 = (1 + 2gz/U0²)^(1/2)",
)
_PATH = Source(
    cite="Wikipedia, “Projectile motion”, §Displacement",
    url=_URL_PROJ,
    quote="At any time t, the projectile's horizontal and vertical displacement are: x(t) = v0 t cos(θ), "
    "y(t) = v0 t sin(θ) − ½gt². … y = tan(θ)·x − g/(2v0² cos²θ)·x²",
)
_CENTRE = Source(
    cite="Wikipedia, “Center of mass”, §Center of gravity",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="Choose a reference point R in the volume and compute the resultant force and torque at this point, "
    "F = ∭ f(r) dV = ∭ ρ(r) dV (−g k̂) = −Mg k̂ … Because the resultant torque is zero the body will move as though "
    "it is a particle with its mass concentrated at the center of mass.",
)
_RAYLEIGH = Source(
    cite="Wikipedia, “Plateau–Rayleigh instability”, §Linear stability analysis",
    url="https://en.wikipedia.org/wiki/Plateau%E2%80%93Rayleigh_instability",
    quote="ω² = σk/(ρa²) · I1(ka)/I0(ka) · (1 − k²a²), where ω is the growth rate of the perturbation, σ is the "
    "surface tension of the fluids, k is the wavenumber of perturbation, ρ is the fluid density, a is the initial "
    "radius of the unperturbed fluid, and In is the n-th modified Bessel function of the first kind. By computing "
    "the growth rate as a function of wavenumber, one can determine that the fastest growing disturbance wavelength "
    "occurs at: λmax ≈ 9.02a.",
)
_BUSH_MAX = Source(
    cite=f"{_CITE_BUSH}, §5.2, eqs. (30) and (31)",
    url=_URL_BUSH,
    quote="The fastest growing mode occurs for kR0 = 0.697, i.e. when the wavelength of the disturbance is "
    "λmax ≃ 9.02R0. By inverting the maximum growth rate ωmax one may estimate the characteristic break up time: "
    "tbreakup ≃ 2.91 √(ρR0³/σ). A water jet of diameter 1cm has a characteristic break-up time of about 1/8 s, which "
    "is consistent with casual observation of jet break-up in a kitchen sink.",
)
_KOOIJ_LAW = Source(
    cite=f"{_CITE_KOOIJ}, eqs. (2) and (4)",
    url=_URL_KOOIJ,
    quote="Z = μ/√(2ρRγ) is the Ohnesorge number. … The natural breakup length L thus corresponds to Eq. (3) "
    "calculated at the Rayleigh wavelength and with δk = δ0. This yields the familiar scaling relation for the "
    "breakup length of an unperturbed jet [8,9], which we write in terms of the diameter D = 2R, "
    "L/D = ln(D/(2δ0)) We^1/2 (1 + 3Z), where We = ρDV²/γ is the Weber number.",
)
_KOOIJ_RIPPLE = Source(
    cite=f"{_CITE_KOOIJ}, eq. (6)",
    url=_URL_KOOIJ,
    quote="δ0 = √(kB T/(√8 π² γ)). For water (γ = 73 mN m−1) at T ∼ 300 K, we find δ0 = 0.5 Å, which is consistent "
    "with our earlier observations.",
)
_WATER = Source(
    cite="Wikipedia, “Surface tension”; “Viscosity”, §Other common substances; “Water (data page)”",
    url="https://en.wikipedia.org/wiki/Surface_tension",
    quote="water has a higher surface tension (72.8 millinewtons (mN) per meter at 20 °C) than most other liquids. "
    "… [Viscosity:] Water | 1.0016 | 20 … [Water (data page):] 0.9982071 g/cm³ at 20 °C",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.80665
_RHO = 998.2
_MU = 1.0016e-3
_SIGMA = 0.0728
_KB = 1.380649e-23
_ROOM = 293.15
#: The page's jet: a head of 1 m, 45°, an 8 mm nozzle, the valve open 0.1 s a piece.
_HEAD = 1.0
_ANGLE = 45.0
_NOZZLE = 0.008
_OPEN = 0.1
_PAGE = engine.Jet()


def _speed(head_m: float) -> float:
    """Torricelli's ``v = √(2gh)``."""
    return math.sqrt(2 * _G * head_m)


def _thicker_by_hand(head_m: float, angle_deg: float) -> float:
    """Bush's ``r/a = (1 + 2gz/U0²)^(−1/4)`` at the top of the arc, where the
    water is the source's ``h = v0² sin²θ/(2g)`` above the nozzle: ``z = −h``."""
    v = _speed(head_m)
    top = (v * math.sin(math.radians(angle_deg))) ** 2 / (2 * _G)
    return (1 + 2 * _G * -top / v**2) ** (-1 / 4)


def _bessel_i(n: int, x: float) -> float:
    """``Iₙ(x) = Σ (x/2)^(2k+n)/(k!·(k+n)!)``, summed until the terms vanish."""
    term = (x / 2) ** n / math.factorial(n)
    total, k = 0.0, 0
    while term > 1e-18 * max(total, 1e-300):
        total += term
        k += 1
        term *= (x / 2) ** 2 / (k * (k + n))
    return total


def _growth_squared(x: float) -> float:
    """The source's ``ω²`` over ``σ/(ρa³)``, with ``x = ka``: ``x·I₁(x)/I₀(x)·(1 − x²)``."""
    return x * _bessel_i(1, x) / _bessel_i(0, x) * (1 - x * x)


def _fastest_ka() -> float:
    """Where ``ω²`` is largest on ``0 < ka < 1``: a golden-section search."""
    low, high = 0.3, 0.99
    golden = (math.sqrt(5) - 1) / 2
    for _ in range(200):
        a, b = high - golden * (high - low), low + golden * (high - low)
        if _growth_squared(a) > _growth_squared(b):
            high = b
        else:
            low = a
    return (low + high) / 2


def _sag_by_parcels(parcels: int) -> float:
    """How far a piece's centre lies under the jet's arc, by hand: the piece
    centred on the top of the arc, ``parcels`` equal parcels launched evenly
    through the valve's 0.1 s, each where the source's displacement puts it;
    their mean height under the source's arc at their mean distance."""
    v, theta = _speed(_HEAD), math.radians(_ANGLE)
    middle = v * math.sin(theta) / _G
    ages = [middle - _OPEN / 2 + _OPEN * (k + 0.5) / parcels for k in range(parcels)]
    xs = [v * t * math.cos(theta) for t in ages]
    ys = [v * t * math.sin(theta) - _G * t * t / 2 for t in ages]
    x, y = sum(xs) / parcels, sum(ys) / parcels
    arc = math.tan(theta) * x - _G / (2 * v * v * math.cos(theta) ** 2) * x * x
    return arc - y


def _breakup_length(nozzle_m: float, head_m: float) -> float:
    """The source's ``L = D·ln(D/(2δ₀))·We^(1/2)·(1 + 3Z)``, with its δ₀ at the
    room's 20 °C and water's numbers."""
    ripple = math.sqrt(_KB * _ROOM / (math.sqrt(8) * math.pi**2 * _SIGMA))
    weber = _RHO * nozzle_m * _speed(head_m) ** 2 / _SIGMA
    ohnesorge = _MU / math.sqrt(2 * _RHO * (nozzle_m / 2) * _SIGMA)
    return nozzle_m * math.log(nozzle_m / (2 * ripple)) * math.sqrt(weber) * (1 + 3 * ohnesorge)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's jet cut into pieces, and
    what the case changes."""
    out: dict[str, float | str] = {
        "head_m": _HEAD,
        "angle_deg": _ANGLE,
        "nozzle_m": _NOZZLE,
        "open_s": _OPEN,
        "valve": "pieces",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="range",
        unit="m",
        # v = √(2 · 9.80665 · 1) = 4.4287 m/s; d = v² · sin 90° / g = 2.000 m: twice the head.
        expected=lambda: _speed(_HEAD) ** 2 * math.sin(2 * math.radians(_ANGLE)) / _G,
        measured=lambda: engine.figures(_PAGE).range_m,
        # The same formulas by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_RANGE, _TORRICELLI),
        setting=_setting(),
    ),
    Case(
        key="thicker",
        unit="",
        # At the top z = −H = −v² sin²45°/(2g): r/a = (1 − sin²45°)^(−1/4) = 2^(1/4) = 1.1892.
        expected=lambda: _thicker_by_hand(_HEAD, _ANGLE),
        measured=lambda: engine.figures(_PAGE).thicker,
        # The speed at the top from the path's parts against Bernoulli's: rounding only.
        tolerance=1e-12,
        sources=(_FLUX, _HEIGHT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="sag",
        unit="m",
        # 10,000 parcels through 0.1 s, centred on the top: their centre 4.086 mm under the arc.
        expected=lambda: _sag_by_parcels(10_000),
        measured=lambda: engine.figures(_PAGE).sag_m,
        # A mean over 10,000 midpoints misses the integral's by 1/10,000² of the sag.
        tolerance=1e-6,
        sources=(_CENTRE, _PATH),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="wavelength",
        unit="m",
        # ka = 0.69702 maximises ω²: λ = 2π · 4 mm / 0.69702 = 36.058 mm; the page's 9.02 · 4 mm = 36.08 mm.
        expected=lambda: 2 * math.pi * (_NOZZLE / 2) / _fastest_ka(),
        measured=lambda: engine.figures(_PAGE).wavelength_m,
        # The sources' 9.02 and 0.697 have three digits: 9.02 against 2π/0.69702 = 9.0144 is 0.06 %.
        tolerance=1e-3,
        sources=(_RAYLEIGH, _BUSH_MAX),
        setting=_setting(),
    ),
    Case(
        key="breakup",
        unit="m",
        # δ₀ = 0.446 Å, We = 2151, Z = 0.0013: L = 0.008 m · 18.31 · 46.38 · 1.0039 = 6.82 m.
        expected=lambda: _breakup_length(_NOZZLE, _HEAD),
        measured=lambda: engine.figures(_PAGE).breakup_m,
        # The same law by another hand.
        tolerance=1e-12,
        sources=(_KOOIJ_LAW, _KOOIJ_RIPPLE, _WATER),
        setting=_setting(),
    ),
    Case(
        key="growth",
        unit="s",
        # Bush: 2.91 · √(998.2 · 0.005³/0.0728) = 0.1205 s for a 1 cm jet; the page's √(ρD³/σ)·(1 + 3Z) = 0.1175 s.
        expected=lambda: 2.91 * math.sqrt(_RHO * 0.005**3 / _SIGMA),
        measured=lambda: engine.figures(engine.Jet(nozzle_m=0.01)).growth_s,
        # The scaling law's √8 = 2.83 in place of the maximum's 2.91 is 2.8 % less, its viscosity 0.4 % more.
        tolerance=0.03,
        sources=(_BUSH_MAX, _KOOIJ_LAW, _WATER),
        setting=_setting(nozzle_m=0.01),
    ),
)
