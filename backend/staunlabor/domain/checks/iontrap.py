"""The ion trap, checked: the voltage past which a calcium ion is lost at Innsbruck's 23.5 MHz,
against the edge of Mathieu's equation in the Digital Library of Mathematical Functions
(derived, with the trap's ``q``); the slow swing at the page's start, against the library's
continued fraction; a barium ion's swing at a small ``q``, against the bowl's simple formula in
Wineland and others 1998; the depth of that bowl (derived from the same); the spacing of two
calcium ions, against the "∼ 5 µm" of the Innsbruck group; and the time a still field takes to
lose the ion (derived from the trap's potential).

The expected values are worked here from the sources' formulas, with the constants written out
again; what is measured is the engine: one flip of the field stepped by Runge-Kutta, the path
it draws, and the figures the page shows. Paul's own lecture reads the edge off its figure as
0.92; the library's series has 0.908, and so has the engine. Leibfried and others, Rev. Mod.
Phys. 75, 281 (2003), was not reached in a readable copy.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import paul_trap as engine

_URL_NIST = "https://arxiv.org/abs/quant-ph/9710025"
_CITE_NIST = (
    "D. J. Wineland and others, “Experimental issues in coherent quantum-state manipulation of trapped atomic ions”, "
    "J. Res. Natl. Inst. Stand. Technol. 103, 259 (1998)"
)

_FIELD = Source(
    cite=f"{_CITE_NIST}, eq. (1) and (3)",
    url=_URL_NIST,
    quote="Near the axis of the trap this creates a potential of the form Φ ≈ (V₀ cos Ω_T t + U_r)/2 · "
    "(1 + (x² − y²)/R²), (1) where R is equal to the distance from the axis to the surface of the electrode. … "
    "the (classical) equations of motion described by the Mathieu equation … q_x = −q_y = 2qV₀/(Ω_T² m R²).",
)
_BOWL = Source(
    cite=f"{_CITE_NIST}, eq. (6)",
    url=_URL_NIST,
    quote="if we neglect the micromotion (the terms which oscillate at Ω_T and 2Ω_T), the ion behaves as if it were "
    "confined in a harmonic pseudopotential Φ_p in the radial direction given by qΦ_p = ½ m ω_r² (x² + y²), (6) where "
    "ω_r ≈ qV₀/(2^½ Ω_T m R²) = q_x Ω_T/(2√2) is the radial secular frequency ω_r.",
)
_SPACING = Source(
    cite=f"{_CITE_NIST}, §2.1",
    url=_URL_NIST,
    quote="The separation of two ions is s₂ = 2^(1/3) s, where s = (q²/4πε₀mω_z²)^(1/3) is a length scale of ion-ion "
    "spacings",
)
_EDGE = Source(
    cite="NIST Digital Library of Mathematical Functions, §28.6(i), eq. 28.6.3",
    url="https://dlmf.nist.gov/28.6",
    quote="b₁(q) = 1 − q − (1/8)q² + (1/64)q³ − (1/1536)q⁴ − (11/36864)q⁵ + (49/589824)q⁶ − (55/9437184)q⁷ − "
    "(83/35389440)q⁸ + ⋯",
)
_STABLE = Source(
    cite="NIST Digital Library of Mathematical Functions, §28.17",
    url="https://dlmf.nist.gov/28.17",
    quote="If all solutions of (28.2.1) are bounded when x → ±∞ along the real axis, then the corresponding pair of "
    "parameters (a,q) is called stable. All other pairs are unstable.",
)
_FRACTION = Source(
    cite="NIST Digital Library of Mathematical Functions, §28.15(i), eq. 28.15.2",
    url="https://dlmf.nist.gov/28.15",
    quote="a − ν² − q²/(a − (ν+2)² − q²/(a − (ν+4)² − ⋯)) = q²/(a − (ν−2)² − q²/(a − (ν−4)² − ⋯))",
)
_PAUL = Source(
    cite="W. Paul, “Electromagnetic Traps for Charged and Neutral Particles”, Nobel Lecture, 8 December 1989, p. 609–611",
    url="https://www.nobelprize.org/uploads/2018/06/paul-lecture.pdf",
    quote="the motion of the ions can be described as a slow (secular) oscillation … modulated with a micromotion, a "
    "much faster oscillation of the driving frequency ω … Without any d.c. voltage the depth is given by "
    "D_z = (q/8) V, in the r-direction it is half of this.",
)
_TRAP = Source(
    cite="F. Schmidt-Kaler and others, “How to realize a universal quantum gate with trapped ions”, "
    "Appl. Phys. B 77, 789 (2003), §2.2",
    url="https://arxiv.org/abs/quant-ph/0312162",
    quote="Under typical operating conditions we observe axial and radial motional frequencies (ω_ax, ω_rad)/2π = "
    "(1.2, 5.0) MHz, respectively. … a large distance between ions and trap electrodes (r₀ ≈ 0.8 mm) … The radio "
    "frequency (RF) Ω/(2π) ≃ 23.5 MHz is applied … to enhance the drive voltage to a few kVpp. We typically operate "
    "the trap close to the stability parameter q≤0.6",
)
_STRING = Source(
    cite="H. Häffner, C. F. Roos, R. Blatt, “Quantum computing with trapped ions”, Phys. Rep. 469, 155 (2008), "
    "§2.7.2, the Innsbruck setup",
    url="https://arxiv.org/abs/0809.4368",
    quote="Normally, only the center-of-mass mode (ω_CM ≈ 1.2 MHz) is cooled to the ground state. … The laser driving "
    "these transition is tightly focused onto individual ions in the string with a waist size of 2 µm (inter-ion "
    "distance ∼ 5 µm).",
)
_CALCIUM = Source(
    cite="Wikipedia, “Isotopes of calcium”, §List of isotopes",
    url="https://en.wikipedia.org/wiki/Isotopes_of_calcium",
    quote="40Ca … 39.962590850(22)",
)
_BARIUM = Source(
    cite="Wikipedia, “Isotopes of barium”, §List of isotopes",
    url="https://en.wikipedia.org/wiki/Isotopes_of_barium",
    quote="138Ba … 137.90524706(27)",
)

#: The sources' numbers and the constants, written out again by hand.
_E = 1.602176634e-19
_U = 1.66053907e-27
_CA = 39.96259 * _U
_BA = 137.905247 * _U
_R = 0.8e-3
_OMEGA = 2 * math.pi * 23.5e6
_VOLTS = 1600.0


def _q(mass: float, volts: float) -> float:
    """The source's ``q_x = 2qV₀/(Ω_T²·m·R²)``."""
    return 2 * _E * volts / (_OMEGA**2 * mass * _R**2)


def _b1(q: float) -> float:
    """The library's ``b₁(q)``, term by term."""
    return (
        1
        - q
        - q**2 / 8
        + q**3 / 64
        - q**4 / 1536
        - 11 * q**5 / 36864
        + 49 * q**6 / 589824
        - 55 * q**7 / 9437184
        - 83 * q**8 / 35389440
    )


def _halved(f: object, low: float, high: float) -> float:
    """The root of a falling ``f`` between ``low`` and ``high``."""
    assert callable(f)
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if f(middle) > 0 else (low, middle)
    return low


def _exponent(q: float) -> float:
    """``ν`` between 0 and 1 from the library's continued fraction at ``a = 0``, six terms each way."""

    def rest(nu: float, sign: int) -> float:
        tail = 0.0
        for k in range(6, 0, -1):
            tail = q * q / (-((nu + sign * 2 * k) ** 2) - tail)
        return tail

    # Left minus right: positive at 0, negative just under 1.
    return _halved(lambda nu: -(nu**2) - rest(nu, 1) - rest(nu, -1), 1e-6, 0.999)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's trap, and what the case changes."""
    return {"ion": "calcium", "volts": _VOLTS, "mhz": 23.5, "field": "flip", **values}


CASES: tuple[Case, ...] = (
    Case(
        key="edge",
        unit="V",
        # b₁(q) = 0 at q = 0.90805; V₀ = q·m·R²·Ω²/(2e) = 2623.9 V.
        expected=lambda: _halved(_b1, 0.5, 1.0) / _q(_CA, 1.0),
        measured=lambda: engine.figures(engine.Trap()).edge_volts,
        # The series is cut at q⁸: its next term is some 10⁻⁷.
        tolerance=1e-5,
        sources=(_EDGE, _STABLE, _FIELD, _CALCIUM),
        setting=_setting(volts=2500.0),
        derived=True,
    ),
    Case(
        key="swing",
        unit="MHz",
        # q = 0.55371 gives ν = 0.42013 and ν·23.5/2 = 4.9366 MHz.
        expected=lambda: _exponent(_q(_CA, _VOLTS)) * 23.5 / 2,
        measured=lambda: engine.figures(engine.Trap()).swing_mhz or 0.0,
        # Stepped through one flip against a continued fraction: the constants' last digits.
        tolerance=1e-6,
        sources=(_FRACTION, _FIELD, _TRAP),
        setting=_setting(),
    ),
    Case(
        key="simple",
        unit="MHz",
        # e·1600/(√2·Ω·m·R²)/2π = 1.3331 MHz for barium, q = 0.16.
        expected=lambda: _E * _VOLTS / (math.sqrt(2) * _OMEGA * _BA * _R**2) / (2 * math.pi) / 1e6,
        measured=lambda: engine.figures(engine.Trap(ion="barium")).swing_mhz or 0.0,
        # The formula is the first term; the next, 3q²/16, is 0.5 %.
        tolerance=0.01,
        sources=(_BOWL, _BARIUM),
        setting=_setting(ion="barium"),
    ),
    Case(
        key="depth",
        unit="eV",
        # ½·m·ω_r²·R²/e with ω_r as above: e·V₀²/(4·m·Ω²·R²) = 110.74 eV, that is q·V₀/8.
        expected=lambda: 0.5 * _CA * (_E * _VOLTS / (math.sqrt(2) * _OMEGA * _CA * _R**2)) ** 2 * _R**2 / _E,
        measured=lambda: engine.figures(engine.Trap()).depth_ev or 0.0,
        # The same product by another hand.
        tolerance=1e-6,
        sources=(_BOWL, _PAUL),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="pair",
        unit="µm",
        # (2·e²/(4πε₀·m·ω²))^(1/3) = 4.96 µm at 1.2 MHz: the source's "∼ 5 µm".
        expected=lambda: 5.0,
        measured=lambda: engine.figures(engine.Trap()).pair_um,
        # One digit in the source.
        tolerance=0.1,
        sources=(_STRING, _SPACING),
        setting=_setting(),
    ),
    Case(
        key="still",
        unit="ns",
        # y = 0.12·cosh(κt) with κ = √(e·V₀/(m·R²)) meets the rod at arcosh(1/0.12)/κ = 36.17 ns.
        expected=lambda: math.acosh(1 / 0.12) / math.sqrt(_E * _VOLTS / (_CA * _R**2)) * 1e9,
        measured=lambda: engine.figures(engine.Trap(field="still")).hit_ns or 0.0,
        # The moment lies between two steps of the path, taken as a straight line there.
        tolerance=1e-4,
        sources=(_FIELD,),
        setting=_setting(field="still"),
        derived=True,
    ),
)
