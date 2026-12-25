"""The magnet that turns, checked: the speed one reversal gives, against the example of Einstein and de Haas's paper of
1915; the same with the electron's measured gyromagnetic ratio (derived); the share of spin in iron's magnetism, against
Wikipedia's 96 %; the band their second apparatus should have shown with orbits alone, by their equation 16 and their own
readings (derived); the width of the resonance they measured; and ten reversals in time as a sum of ten kicks (derived).

The paper was read from the academy's scan, its numbers from the page images (the text layer garbles them). Of the first
apparatus no case is made: with the damping printed for it, 0.533, equation 16 gives 0.0040, not the printed 0.0036.
Scott's review (Rev. Mod. Phys. 34, 102) lies behind a paywall; his values are quoted from his talk of 1961.

The runs are the engine's own; the browser port (``simulate/einsteindehaas.ts``) is held to it by ``simulate/cases``. The
expected values are worked by hand from the sources' formulas, never the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import einstein_de_haas as engine

_PAPER = (
    "A. Einstein, W. J. de Haas, “Experimental proof of the existence of Ampère's molecular currents”, KNAW Proceedings "
    "18 I (1915), "
)
_PAPER_URL = "https://dwc.knaw.nl/DL/publications/PU00012546.pdf"
_WIKI = "https://en.wikipedia.org/wiki/Einstein%E2%80%93de_Haas_effect"

_EXAMPLE = Source(
    cite=_PAPER + "§ 2, p. 698",
    url=_PAPER_URL,
    quote="Denoting by Q the moment of inertia of the cylinder, and writing λ for the above coefficient 1,13 . 10⁻⁷, we "
    "find Qω = ∫θdt = 2λIₛ. Now, if the saturation value of the magnetisation per cm³ is 1000, which is not a high "
    "estimate, we have Iₛ = M/7,8 . 1000. The moment of inertia is Q = ½ MR², and we find for R = 0,1 cm "
    "ω = 0,6 . 10⁻², an angular velocity that can easily be observed.",
)
_GAMMA = Source(
    cite="Wikipedia, “Gyromagnetic ratio”, §For an isolated electron",
    url="https://en.wikipedia.org/wiki/Gyromagnetic_ratio",
    quote="γe− = −1.76085962784(55)×10¹¹ s⁻¹⋅T⁻¹",
)
_DENSITY = Source(
    cite="D. C. Jones et al., “Accurate Determination of the Electron Spin Polarization In Magnetized Iron and Nickel "
    "Foils for Møller Polarimetry” (2022), table 1",
    url="https://arxiv.org/abs/2203.11238",
    quote="Density near r.t. (g/cm3) 7.874 8.900 8.902",
)
_SHARE = Source(
    cite="Wikipedia, “Einstein–de Haas effect”, §Later measurements and applications",
    url=_WIKI,
    quote="one can derive the relative spin contribution to magnetization as: Ms/M = (g′−1)g/((g−1)g′). For pure iron the "
    "measured value is g′ = 1.919 ± 0.002, and Ms/M ≈ 0.96.",
)
_SCOTT = Source(
    cite="G. G. Scott, “Magnetomechanical Determination of Gyromagnetic Ratios”, J. Phys. Soc. Japan 17, Suppl. B-I "
    "(1962), p. 372",
    url="https://www.jps.or.jp/books/jpsjs/17BI/jpsj.17sbI.372.pdf",
    quote="SUMMARY OF g' VALUES Obtained by G. G. Scott Using Einstein-de Haas Effect … Fe 1959 1.919 ± .002",
)
_PEAK = Source(
    cite=_PAPER + "§ 3, equation (16), p. 701",
    url=_PAPER_URL,
    quote="For ω = ω₀ it becomes a maximum |α|ₘ, viz. |α|ₘ = 2λIₛ/(πQκ)",
)
_READINGS = Source(
    cite=_PAPER + "§ 7, p. 710",
    url=_PAPER_URL,
    quote="The mean of the numbers deduced from them is ν√(b²/(1−b²)) = 0,124. Further it follows from the curve that "
    "|α|ₘ = 1,85/145,4 = 0,320 . 10⁻². … We found for it Q = 0,0126 If now we take 1300 for the magnetization … we find "
    "for the magnetic moment of the cylinder Iₛ = 470.",
)
_TABLE = Source(
    cite=_PAPER + "§ 7, the table on p. 710",
    url=_PAPER_URL,
    quote="Ordinates 9 · ν 0,221 · b 0,488 · √(b²/(1−b²)) 0,560 · ν√(b²/(1−b²)) 0,124",
)
_WIDTH = Source(
    cite=_PAPER + "§ 7, p. 709",
    url=_PAPER_URL,
    quote="Let ν be the difference in frequency of the two chosen points, so that ω₁ − ω₂ = 4πν and let us put "
    "|α|/|α|ₘ = b.",
)
_FREE = Source(
    cite=_PAPER + "§ 3, p. 699",
    url=_PAPER_URL,
    quote="the free oscillations (the equation for which is deduced from (6) by putting θ = 0) are given by "
    "α = Ce^(−κt) cos(√(ω₀² − κ²) t + p).",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_GAMMA_E = 1.76085962784e11
_IRON = 7874.0
_G_IRON, _G_SPIN = 1.919, 2.002
_LAMBDA_1915 = 1.13e-7
_KAPPA_1915 = 2 * math.pi * 0.124

_PAGE = engine.Rod()
_BARE = engine.Rod(magnet_ka_m=1000.0, extra_pct=0.0, bearer="orbit")
_FULL = engine.Rod(extra_pct=0.0, bearer="spin")
_BERLIN = replace(engine.BERLIN, bearer="orbit")
#: The point 0.221 a second beside the peak, as a share of the 49.6 a second.
_ASIDE = 1 + 0.221 / 49.6


def _ten_kicks_cm() -> float:
    """Ten kicks, each half a swing after the last, in which what is there shrinks by ``e^(−κT/2)`` and turns round, as
    the kick does: ``v = k·(1 + q + … + q⁹)``. From the middle the rod then turns until ``tan ωt = ω/κ``, as far as
    ``v·e^(−κt)·sin(ωt)/ω``; the band is four times that times ``D``. ``T`` = 4 s, ``κ`` = 0.1 a second."""
    kick = 4 * 2 * 9.1093837139e-31 / (1.602176634e-19 * _G_IRON) * 1.7e6 / (_IRON * 0.001**2 * 1.2)
    speed = sum(kick * math.exp(-0.1 * 2.0) ** n for n in range(10))
    omega = 2 * math.pi / 4.0
    turn = math.atan(omega / 0.1) / omega
    return 100 * 4 * 2.0 * speed * math.exp(-0.1 * turn) * math.sin(omega * turn) / omega


def _ten_run_cm() -> float:
    """The band just after the tenth reversal: the first comes at once, nine half swings follow."""
    swing = engine.advance(_PAGE, engine.Swing(), 9 * _PAGE.swing_s / 2, True)
    return 100 * 4 * engine.reach_rad(_PAGE, swing) * _PAGE.scale_m


def _setting(rod: engine.Rod, reversals: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the rod, and that many reversals in time already done."""
    return {
        "diameter_mm": rod.diameter_mm,
        "magnet_ka_m": rod.magnet_ka_m,
        "bearer": rod.bearer,
        "extra_pct": rod.extra_pct,
        "swing_s": rod.swing_s,
        "fade_s": rod.fade_s,
        "scale_m": rod.scale_m,
        "beat": rod.beat,
        "reversals": float(reversals),
    }


CASES: tuple[Case, ...] = (
    Case(
        key="example",
        unit="rad/s",
        expected=lambda: 0.6e-2,
        measured=lambda: engine.figures(_BARE).kick_rad_s,
        # The source gives one digit; its own numbers (7.8 for iron, 1.13) make 0.00579, ours 0.00578.
        tolerance=0.05,
        sources=(_EXAMPLE,),
        setting=_setting(_BARE, 1),
    ),
    Case(
        key="all_spin",
        unit="rad/s",
        # 4 · 1.7e6 / (1.76085962784e11 · 7874 · (0.001 m)²) = 0.0049044
        expected=lambda: 4 * 1.7e6 / (_GAMMA_E * _IRON * 0.001**2),
        measured=lambda: engine.figures(_FULL).kick_rad_s,
        # The engine makes the ratio from the electron's charge, mass and g-factor: the same to nine digits.
        tolerance=1e-8,
        sources=(_GAMMA, _EXAMPLE, _DENSITY),
        derived=True,
        setting=_setting(_FULL, 1),
    ),
    Case(
        key="iron_spin",
        unit="",
        # 0.919 · 2.002 / (1.002 · 1.919) = 0.9568: the source's 0.96.
        expected=lambda: (_G_IRON - 1) * _G_SPIN / ((_G_SPIN - 1) * _G_IRON),
        measured=lambda: engine.figures(_PAGE).spin_share,
        # The source writes 2.002 for the electron's 2.00232.
        tolerance=5e-4,
        sources=(_SHARE, _SCOTT),
        setting=_setting(_PAGE, 1),
    ),
    Case(
        key="berlin",
        unit="cm",
        # 4 · 145 cm · 2 · 1.13e-7 · 470 / (π · 0.0126 · 2π · 0.124) = 1.998 cm; they read 1.85.
        expected=lambda: 4 * 145 * 2 * _LAMBDA_1915 * 470 / (math.pi * 0.0126 * _KAPPA_1915),
        measured=lambda: 100 * engine.figures(_BERLIN).settled_m,
        # The source's numbers are rounded to two or three digits (its magnetic moment and inertia among them).
        tolerance=0.01,
        sources=(_PEAK, _READINGS),
        derived=True,
        setting=_setting(_BERLIN, 2000),
    ),
    Case(
        key="beside",
        unit="",
        expected=lambda: 0.488,
        measured=lambda: engine.figures(replace(_BERLIN, beat=_ASIDE)).settled_m / engine.figures(_BERLIN).settled_m,
        # Read off a drawn curve; its neighbours in the table scatter by a few per cent.
        tolerance=0.01,
        sources=(_TABLE, _WIDTH),
        setting=_setting(replace(_BERLIN, beat=_ASIDE), 2000),
    ),
    Case(
        key="ten",
        unit="cm",
        # k = 0.0042645, v = k · (1 − e^(−2))/(1 − e^(−0.2)) = 0.020342, the turn after 0.960 s: 9.39 cm
        expected=_ten_kicks_cm,
        measured=_ten_run_cm,
        # A sum of ten terms against a run: rounding only.
        tolerance=1e-9,
        sources=(_FREE, _EXAMPLE, _SCOTT),
        derived=True,
        setting=_setting(_PAGE, 10),
    ),
)
