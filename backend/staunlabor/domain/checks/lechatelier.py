"""The reaction that runs back, checked: the equilibrium constant at 25 and at 77 °C against
NIST's JANAF tables, and at 25 °C against a textbook's; how much denser the brown gas is once it has
settled at half its volume; how much green light comes through the tube; and how soon the
reaction catches up.

The task named Wikipedia's articles and NIST's WebBook, and they hold. Two sources do not agree with
the rest: the Royal Society of Chemistry's sheet for the demonstration gives a constant of 215 L/mol at
25 °C for the joining of two NO₂, where NIST's numbers give 167; and it, like another set of lecture
notes, has the paling wait "for the chemistry to catch up", which the measured rates rule out.
Neither is used in a case. Of Borrell, Cobos and Luther's paper the abstract was read, not the text.

There is no route: what is measured is the engine's :func:`figures`, which the
browser port (``simulate/lechatelier.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import equilibrium_shift as engine

_MASS_ACTION = Source(
    cite="Wikipedia, “Chemical equilibrium”, §Historical introduction",
    url="https://en.wikipedia.org/wiki/Chemical_equilibrium",
    quote="Since at equilibrium forward and backward rates are equal … and the ratio of the rate constants is also a "
    "constant, now known as an equilibrium constant. … By convention, the products form the numerator.",
)
_VAN_T_HOFF = Source(
    cite="Wikipedia, “Van ’t Hoff equation”, §Development from thermodynamics",
    url="https://en.wikipedia.org/wiki/Van_%27t_Hoff_equation",
    quote="we obtain ln Keq = −ΔrH⊖/RT + ΔrS⊖/R. … Provided that ΔrH⊖ and ΔrS⊖ are constant, the preceding equation "
    "gives ln K as a linear function of 1/T",
)
_SINGLE = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Nitrogen dioxide”, gas phase thermochemistry data (Chase, 1998)",
    url="https://webbook.nist.gov/cgi/cbook.cgi?ID=C10102440&Units=SI&Mask=1",
    quote="ΔfH°gas 33.10 kJ/mol … S°gas,1 bar 240.04 J/mol*K",
)
_PAIR = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Dinitrogen tetroxide”, gas phase thermochemistry data (Chase, 1998)",
    url="https://webbook.nist.gov/cgi/cbook.cgi?ID=C10544726&Units=SI&Mask=1",
    quote="ΔfH°gas 9.08 kJ/mol … S°gas,1 bar 304.38 J/mol*K",
)
_JANAF_SINGLE = Source(
    cite="NIST-JANAF Thermochemical Tables, Nitrogen Oxide (NO2), N1O2(g), table N-007",
    url="https://janaf.nist.gov/tables/N-007.html",
    quote="T(K) … log Kf: 298.15 … -8.980; 350 … -8.125",
)
_JANAF_PAIR = Source(
    cite="NIST-JANAF Thermochemical Tables, Nitrogen Oxide (N2O4), N2O4(g), table N-032",
    url="https://janaf.nist.gov/tables/N-032.html",
    quote="T(K) … log Kf: 298.15 … -17.132; 350 … -16.902",
)
_TEXTBOOK = Source(
    cite="ChemPRIME (Moore et al.), LibreTexts, 16.15 “Equilibrium Constants Revisited”, example 1",
    url="https://chem.libretexts.org/Textbook_Maps/General_Chemistry_Textbook_Maps/Map%3A_ChemPRIME_(Moore_et_al.)/"
    "16%3A_Entropy_and_Spontaneous_Reactions/16.15%3A_Equilibrium_Constants_Revisited",
    quote="The equilibrium constant Kp for the reaction 2NO2 <=> N2O4 is 0.0694 kPa–1 at 298 K.",
)
_BEER = Source(
    cite="Wikipedia, “Beer–Lambert law”",
    url="https://en.wikipedia.org/wiki/Beer%E2%80%93Lambert_law",
    quote="The Naperian absorbance τ is then given by τ = ln(10)A and satisfies ln(I0/I) = τ = σℓn.",
)
_DIXON = Source(
    cite="J. K. Dixon, “The absorption coefficient of nitrogen dioxide in the visible spectrum”, J. Chem. Phys. 8, "
    "157–160 (1940), as digitised in the MPI-Mainz UV/VIS Spectral Atlas (295 K; nm, cm²)",
    url="https://www.uv-vis-spectral-atlas-mainz.org/uvvis/cross_sections/Nitrogen%20oxides/"
    "NO2_Dixon(1940)_295K_400-700nm.txt",
    quote="548.49 1.40e-19 … 550.27 1.30e-19",
)
_JOINING = Source(
    cite="P. Borrell, C. J. Cobos, K. Luther, “Falloff curve and specific rate constants for the reaction NO2 + NO2 ⇌ "
    "N2O4”, J. Phys. Chem. 92 (1988), abstract",
    url="https://www.osti.gov/biblio/6254718",
    quote="the falloff curve was constructed, which gives the high- and low-pressure rate constants at 298 K (in cm3 "
    "molecule-1 s-1): kass∞ = (8.3 ± 1.0) × 10−13 and kass0 = (1.4 ± 0.2) × 10−33 (N2).",
)

#: The sources' numbers, written out again, not taken from the engine.
_R = 8.314462618
_NA = 6.02214076e23
_T = 298.15
_K = math.exp(-(2 * 33_100.0 - 9_080.0) / (_R * _T) + (2 * 240.04 - 304.38) / _R)
#: The tube as filled, bar: NO₂ and N₂O₄ together 0.2, so p² = K·(0.2 − p).
_P = (math.sqrt(_K**2 + 4 * _K * 0.2) - _K) / 2
#: All the NO₂ there is, single or paired, as a pressure; at half the volume twice that.
_ALL = _P + 2 * (0.2 - _P)
_N = _P * 1e5 / (_R * _T) * _NA * 1e-6


def _settled() -> float:
    """The root of ``p + 2·p²/K = 2·all`` over the pressure before."""
    return (math.sqrt(1 + 8 * 2 * _ALL / _K) - 1) * _K / 4 / _P


def _green() -> float:
    """Straight between the atlas's two points about 550 nm, through 3 cm."""
    sigma = 1.40e-19 + (1.30e-19 - 1.40e-19) * (550 - 548.49) / (550.27 - 548.49)
    return math.exp(-sigma * _N * 3)


def _soon() -> float:
    """``1/(4·k·n + k·Kn)``, with k by Lindemann's formula in all the molecules there are."""
    everything = 1e5 / (_R * _T) * _NA * 1e-6
    low = 1.4e-33 * everything
    joining = low / (1 + low / 8.3e-13)
    return 1 / (joining * (4 * _N + _K * 1e5 / (_R * _T) * _NA * 1e-6))


def _figures(wall_c: float = 25.0, volume: float = 0.5, seconds: float = 0.0) -> engine.ShiftFigures:
    setup = engine.Setup(volume=volume, wall_c=wall_c, seconds=seconds)
    return engine.figures(setup, engine.course(setup))


def _setting(wall_c: float = 25.0, volume: float = 0.5, seconds: float = 0.0) -> dict[str, float | str]:
    """What "Set it up" sets: the glass, the volume pressed to in 0.2 s, the moment."""
    return {"wall_c": wall_c, "volume": volume, "press_s": 0.2, "seconds": seconds}


CASES: tuple[Case, ...] = (
    Case(
        key="nist",
        unit="bar",
        expected=lambda: 10 ** (2 * -8.980 + 17.132),
        measured=lambda: _figures().constant_bar,
        # The tables' logarithms have three places: 0.0015 in the logarithm, a third of a per cent.
        tolerance=0.005,
        sources=(_JANAF_SINGLE, _JANAF_PAIR, _VAN_T_HOFF, _SINGLE, _PAIR),
        setting=_setting(),
    ),
    Case(
        key="hot",
        unit="bar",
        expected=lambda: 10 ** (2 * -8.125 + 16.902),
        measured=lambda: _figures(76.85).constant_bar,
        # The page keeps ΔH and ΔS constant, the tables do not.
        tolerance=0.01,
        sources=(_JANAF_SINGLE, _JANAF_PAIR, _VAN_T_HOFF, _SINGLE, _PAIR),
        setting=_setting(76.85),
    ),
    Case(
        key="textbook",
        unit="bar",
        # One over 0.0694 kPa⁻¹, and 100 kPa are a bar.
        expected=lambda: 1 / 0.0694 / 100,
        measured=lambda: _figures(24.85).constant_bar,
        # Textbooks' tables differ in the second place.
        tolerance=0.02,
        sources=(_TEXTBOOK, _VAN_T_HOFF),
        setting=_setting(24.85),
    ),
    Case(
        key="settled",
        unit="",
        expected=_settled,
        measured=lambda: _figures(seconds=10.2).settled,
        tolerance=1e-9,
        sources=(_MASS_ACTION, _VAN_T_HOFF, _SINGLE, _PAIR),
        setting=_setting(seconds=10.2),
        derived=True,
    ),
    Case(
        key="green",
        unit="",
        expected=_green,
        measured=lambda: _figures().green,
        # The page's table keeps five digits of the cross-section.
        tolerance=1e-4,
        sources=(_BEER, _DIXON),
        setting=_setting(),
    ),
    Case(
        key="soon",
        unit="s",
        expected=_soon,
        measured=lambda: _figures().catching_up_s,
        tolerance=1e-9,
        sources=(_JOINING, _MASS_ACTION),
        setting=_setting(),
        derived=True,
    ),
)
