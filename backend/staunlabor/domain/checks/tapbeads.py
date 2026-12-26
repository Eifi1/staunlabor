"""The jet breaks into drops, checked: the fastest ripple against Wikipedia's 9.02 radii; the shortest one that grows against what
Plateau found with water; the time a ripple takes to grow ``e``-fold against Bush's lecture; how long a thin, fast stream stays whole
against the law Kooij and others fitted to 158 experiments; the drops against the rule of the ink-jet printers; and, derived, the
falling stream's break against the equation with the ripple's own inertia, solved by hand here.

Eggers and Villermaux print that equation (their eqs. 102 and 103) for a steady stretch, for the ripple's height, with a damping of ``2σ`` and a term ``¾σ²``. Their eqs. 100 and 101, with the wave number falling as the wave is stretched, give ``3σ`` and
``5/4·σ²`` instead, which is ``α″ + 2σα′ = ω²α`` for the ripple's share of the radius. That form is used here; the page's sum leaves the
ripple's inertia out, which is why it comes six to nine per cent short.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import plateau_rayleigh as engine

_WIKI = "https://en.wikipedia.org/wiki/Plateau%E2%80%93Rayleigh_instability"
_BRISTOL = "https://people.maths.bris.ac.uk/~majge/rpp8_3_036601.pdf"
_CITE_JETS = "J. Eggers, E. Villermaux, “Physics of liquid jets”, Rep. Prog. Phys. 71, 036601 (2008)"
_KOOIJ = (
    "S. Kooij, D. T. A. Jordan, C. J. M. van Rijn, N. Ribe, D. Bonn, “What determines the breakup length of a jet?”"
)

_FASTEST = Source(
    cite="Wikipedia, “Plateau–Rayleigh instability”, §Linear stability analysis",
    url=_WIKI,
    quote="By computing the growth rate as a function of wavenumber, one can determine that the fastest growing disturbance "
    "wavelength occurs at: λmax ≈ 9.02a.",
)
_SAVART = Source(
    cite=f"{_CITE_JETS}, §1.2",
    url=_BRISTOL,
    quote="among all unstable wavelengths λ > λcr, the one with the fastest growth rate is selected. For inviscid jet dynamics, this "
    "gives λopt = 9.01h0, in good agreement with Savart’s data, taken some 50 years earlier!",
)
_PLATEAU = Source(
    cite="Wikipedia, “Plateau–Rayleigh instability”, §History",
    url=_WIKI,
    quote="In 1873, Plateau found experimentally that a vertically falling stream of water will break up into drops if its length is "
    "greater than about 3.13 to 3.18 times its diameter, which he noted is close to π.",
)
_BUSH = Source(
    cite="J. W. M. Bush, MIT Lecture Notes on Surface Tension (2004), lecture 5, §5.2",
    url="https://web.mit.edu/1.63/www/Lec-notes/Surfacetension/Lecture5.pdf",
    quote="By inverting the maximum growth rate ωmax one may estimate the characteristic break up time: tbreakup ≃ 2.91 √(ρR0³/σ)",
)
_LENGTH = Source(
    cite=f"{_KOOIJ}, arXiv:2412.15974 (2024), eq. (4)",
    url="https://arxiv.org/abs/2412.15974",
    quote="This yields the familiar scaling relation for the breakup length of an unperturbed jet [8, 9], which we write in terms of "
    "the diameter D = 2R, L/D = ln(D/2δ0) We^1/2 (1 + 3Z), where We = ρDV²/γ is the Weber number",
)
_HEAT = Source(
    cite=f"{_KOOIJ}, arXiv:2412.15974 (2024), eq. (6)",
    url="https://arxiv.org/abs/2412.15974",
    quote="For water around room temperature (γ = 73 mN m−1, T ∼ 300 K) δ0 = 5 · 10−11 m",
)
_INKJET = Source(
    cite="G. D. Martin, S. D. Hoath, I. M. Hutchings, “Inkjet printing – the physics of manipulating liquid jets and drops”, "
    "J. Phys.: Conf. Ser. 105, 012001 (2008), §5",
    url="https://doi.org/10.1088/1742-6596/105/1/012001",
    quote="The frequency of this disturbance is therefore λv where v is the jet velocity and λ ≈ 9r. Geometry dictates that the radius "
    "of the resulting drops is approximately 2r.",
)
_STRETCH = Source(
    cite=f"{_CITE_JETS}, §3.7.1",
    url=_BRISTOL,
    quote="if fluid elements are stretched by the base flow, so are the radius modulations. Equation (103) incorporates this effect "
    "through the stretching of the wavenumbers",
)

#: The sources' numbers, written out again by hand.
_RHO, _SIGMA, _G = 998.2, 0.0728, 9.80665
_PAGE = engine.Stream()
_THIN = engine.Stream(diameter_m=0.001, speed_m_s=2.0)
_NINE = engine.Stream(mode="push", wave_radii=9.0)


def _push(x: float) -> float:
    """``x·I₁(x)/I₀(x)·(1 − x²)``, the two functions as means over the circle: below naught for a ripple too short to grow."""
    turns = [math.pi * (k + 0.5) / 24 for k in range(24)]
    i0 = sum(math.exp(x * math.cos(t)) for t in turns)
    i1 = sum(math.exp(x * math.cos(t)) * math.cos(t) for t in turns)
    return x * i1 / i0 * (1 - x * x)


def _with_inertia_m(a: float, v: float, wave: float, start: float) -> float:
    """How far water falls until ``α″ + 2(g/v)·α′ = ω²·α`` has brought ``α`` from ``start`` to 1, in Heun's steps."""
    pace = math.sqrt(_RHO * a**3 / _SIGMA)
    step = pace / 20

    def change(t: float, share: float, rate: float) -> tuple[float, float]:
        q = 1 + _G * t / v
        return rate, q**1.5 * _push(2 * math.pi / wave * q**-1.5) * share / pace**2 - 2 * _G / (v * q) * rate

    t, share, rate = 0.0, start, 0.0
    # Swinging before it grows, the ripple may end with belly and neck exchanged.
    while abs(share) < 1:
        d1, r1 = change(t, share, rate)
        d2, r2 = change(t + step, share + step * d1, rate + step * r1)
        t, share, rate = t + step, share + step * (d1 + d2) / 2, rate + step * (r1 + r2) / 2
    return v * t + _G * t * t / 2


def _law_s(d: float, v: float) -> float:
    """Kooij's eq. (4) over the speed, with his 0.5 Å."""
    z = 1.0016e-3 / math.sqrt(_RHO * d * _SIGMA)
    return d / v * math.log(d / (2 * 5e-11)) * math.sqrt(_RHO * d * v * v / _SIGMA) * (1 + 3 * z)


CASES: tuple[Case, ...] = (
    Case(
        key="fastest",
        unit="",
        expected=lambda: 9.02,
        measured=lambda: engine.figures(_NINE).fastest,
        # 9.014 radii: the sources round to 9.01 and 9.02.
        tolerance=1e-3,
        sources=(_FASTEST, _SAVART),
        setting={"mode": "push", "wave_radii": 9.0},
    ),
    Case(
        key="shortest",
        unit="",
        # The middle of Plateau's 3.13 and 3.18 diameters, in radii.
        expected=lambda: 3.13 + 3.18,
        measured=lambda: engine.figures(_NINE).threshold,
        # His two bounds lie 0.8 % to either side; 2π is 0.4 % from the middle.
        tolerance=0.008,
        sources=(_PLATEAU,),
        setting={"mode": "push", "wave_radii": 6.3},
    ),
    Case(
        key="efold",
        unit="s",
        # 2.91·√(998.2·0.001³/0.0728) = 0.01078 s for a stream 2 mm thick.
        expected=lambda: 2.91 * math.sqrt(_RHO * 0.001**3 / _SIGMA),
        measured=lambda: engine.figures(_PAGE).efold_s,
        # Three figures of 2.91.
        tolerance=2e-3,
        sources=(_BUSH,),
        setting={"mode": "still", "diameter_m": 0.002, "speed_m_s": 0.5},
    ),
    Case(
        key="whole",
        unit="s",
        # ln(0.001/(2·0.5 Å))·√(ρD³/σ)·(1 + 3Z) = 0.0605 s for 1 mm of water.
        expected=lambda: _law_s(0.001, 2.0),
        measured=lambda: engine.figures(_THIN).break_s,
        # The law's e-fold is 3 % shorter than Rayleigh's; the page's stream falls and gets thinner, which hurries it by some 9 %.
        tolerance=0.08,
        sources=(_LENGTH, _HEAT),
        setting={"mode": "still", "diameter_m": 0.001, "speed_m_s": 2.0},
    ),
    Case(
        key="drop",
        unit="m",
        # Twice the stream's radius of 1 mm, as a diameter: 4 mm.
        expected=lambda: 2 * 2 * 0.001,
        measured=lambda: engine.figures(_NINE).drop_m,
        # The volume gives 1.89 radii where the source says "approximately 2r".
        tolerance=0.06,
        sources=(_INKJET,),
        setting={"mode": "push", "diameter_m": 0.002, "wave_radii": 9.0},
    ),
    Case(
        key="stretched",
        unit="m",
        expected=lambda: min(_with_inertia_m(0.001, 0.5, w, 4.4627e-8) for w in (2.0, 2.4, 2.7, 3.0)),
        measured=lambda: engine.figures(_PAGE).break_m,
        # The page's sum leaves the ripple's own inertia out: at the page's start it comes 7.5 % short.
        tolerance=0.1,
        sources=(_STRETCH, _FASTEST),
        derived=True,
        setting={"mode": "still", "diameter_m": 0.002, "speed_m_s": 0.5},
    ),
)
