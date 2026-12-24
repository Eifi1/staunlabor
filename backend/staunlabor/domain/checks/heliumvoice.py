"""The voice in helium, checked: sound in pure helium against ``√(γRT/M)`` with a
monatomic gas's 5/3; in pure sulphur hexafluoride against the 134 m/s an
encyclopaedia gives at room temperature, carried to 37 °C (derived); the
divers' 97.5 % helium against Duncan's 2.7 times air; half helium worked by
hand from the shares' means (derived); the lowest formant of Story's [i] with
walls that give against his own calculation, which has them (derived); and the
same formant in half helium against Fant and Lindqvist's formula as Duncan
prints it, fed with Story's 325 Hz (derived).

Fant and Lindqvist (1968) could not be fetched from their institute; their
formula is read in Duncan (1987), whose scan was read by eye (its text layer
has lost the equation). There is no time loop: the page draws the browser port
(``simulate/heliumvoice.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import voice_helium as engine

_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="c_ideal = √(γp/ρ) = √(γRT/M) … ≈ √(8.314γT/M) … At room temperature … the value is 7/5 = 1.400 for diatomic "
    "gases (such as oxygen and nitrogen), according to kinetic theory. … Gamma is exactly 5/3 = 1.667 for monatomic "
    "gases (such as argon)",
)
_HELIUM = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Helium”",
    url="https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440597&Units=SI&Mask=1",
    quote="Molecular weight: 4.002602",
)
_SF6 = Source(
    cite="Wikipedia, “Sulfur hexafluoride”, on the voice after inhaling it",
    url="https://en.wikipedia.org/wiki/Sulfur_hexafluoride",
    quote="SF6 has a molar mass of about 146 g/mol, and the speed of sound through the gas is about 134 m/s at room "
    "temperature, pitching the voice down.",
)
_DUNCAN = Source(
    cite="G. Duncan, “Helium speech unscrambling: a new perspective on factors affecting intelligibility”, European "
    "Conference on Speech Technology, Edinburgh (1987), p. 2203",
    url="https://doi.org/10.21437/ECST.1987-186",
    quote="Helium formant frequencies for F1 to F3 for all 10 vowels analysed at a depth of 400ft (P=12.96bar, "
    "97.5%He, 2.5%O2, ch/ca=2.7) are shown plotted against their formant frequency in air",
)
_WALLS = Source(
    cite="G. Duncan (1987), p. 2203, eq. (1), after G. Fant and J. Lindqvist, STL-QPSR 1 (1968)",
    url="https://doi.org/10.21437/ECST.1987-186",
    quote="fh = (ch/ca) √(fa² + (ca²γhPh/(ch²γaPa) − 1) fwa²) (1) where fwa is the closed vocal tract resonance "
    "frequency in air, and is ≈180Hz.",
)
_MASS = Source(
    cite="Wikipedia, “Molar mass”, §Average molar mass of mixtures",
    url="https://en.wikipedia.org/wiki/Molar_mass",
    quote="An average molar mass may be defined for mixtures of substances. … M = Σ xᵢ Mᵢ. … As an example, the average "
    "molar mass of dry air is 28.9647 g/mol.",
)
_GAMMA = Source(
    cite="Wikipedia, “Heat capacity ratio”, §Ideal-gas relations",
    url="https://en.wikipedia.org/wiki/Heat_capacity_ratio",
    quote="This relation may be used to show the heat capacities may be expressed in terms of the heat capacity ratio "
    "(γ) and the gas constant (R): … γ = C_P/(C_P − R)",
)
_STORY = Source(
    cite="B. H. Story, “Comparison of magnetic resonance imaging-based vocal tract area functions obtained from the same "
    "speaker in 1994 and 2002”, J. Acoust. Soc. Am. 123 (1), 327–335 (2008), author manuscript PMC2377017, §I.E and "
    "Table II",
    url="https://doi.org/10.1121/1.2805683",
    quote="This was performed with a frequency-domain technique … that included energy losses due to yielding walls, "
    "viscosity, heat conduction, and radiation. … The calculated formant values are denoted by “C.” … i ɪ e ε æ ʌ ɑ ɔ "
    "o ʊ u … F1C 325 413 484 565 810 593 694 557 499 477 314",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_R = 8.314
_BODY_K, _ROOM_K = 310.15, 293.15
_M_HELIUM, _M_AIR = 4.002602e-3, 28.9647e-3
_SF6_ROOM = 134.0
_DIVERS = 2.7
_STORY_I_F1 = 325.0
_WALL = 180.0


def _hand(heat_over_r: float, molar_kg: float) -> float:
    """``√(γRT/M)`` with ``γ = C_p/(C_p − R)``, ``C_p`` in units of ``R``."""
    return math.sqrt(heat_over_r / (heat_over_r - 1) * _R * _BODY_K / molar_kg)


def _half() -> float:
    """Half helium, half air: C_p = 3R, so γ = 3/2; M = 16.48 g/mol."""
    return _hand((2.5 + 3.5) / 2, (_M_HELIUM + _M_AIR) / 2)


def _half_with_walls() -> float:
    """The source's eq. (1) at one pressure, fed with Story's F1 in air."""
    by = _half() / _hand(3.5, _M_AIR)
    return by * math.sqrt(_STORY_I_F1**2 + (1.5 / 1.4 / by**2 - 1) * _WALL**2)


def _page(gas: str, share_pct: float, vowel: str) -> engine.VoiceFigures:
    return engine.figures(engine.Setup(gas, share_pct, vowel))


def _setting(gas: str, share_pct: float, vowel: str = "a") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the gas, its share and the vowel."""
    return {"gas": gas, "share_pct": share_pct, "vowel": vowel}


CASES: tuple[Case, ...] = (
    Case(
        key="helium",
        unit="m/s",
        # √(5/3 · 8.314 · 310.15 / 0.004002602) = 1036.2 m/s.
        expected=lambda: math.sqrt(5 / 3 * _R * _BODY_K / _M_HELIUM),
        measured=lambda: _page("helium", 100.0, "a").speed_m_s,
        # The source's 8.314 against the engine's 8.31446: 3·10⁻⁵.
        tolerance=1e-4,
        sources=(_SPEED, _HELIUM),
        setting=_setting("helium", 100.0),
    ),
    Case(
        key="sf6",
        unit="m/s",
        # 134 · √(310.15/293.15) = 137.8 m/s.
        expected=lambda: _SF6_ROOM * math.sqrt(_BODY_K / _ROOM_K),
        measured=lambda: _page("sf6", 100.0, "a").speed_m_s,
        # "About 134": 0.4 %; "room temperature" taken as 20 °C, 5 K off is 0.9 %.
        tolerance=0.015,
        sources=(_SF6, _SPEED),
        derived=True,
        setting=_setting("sf6", 100.0),
    ),
    Case(
        key="diver",
        unit="",
        expected=lambda: _DIVERS,
        measured=lambda: _page("helium", 97.5, "a").ratio,
        # 2.7 has two digits: 1.9 %. The rest is oxygen there, air here.
        tolerance=0.02,
        sources=(_DUNCAN,),
        setting=_setting("helium", 97.5),
    ),
    Case(
        key="half",
        unit="m/s",
        # √(1.5 · 8.314 · 310.15 / 0.01648365) = 484.4 m/s.
        expected=_half,
        measured=lambda: _page("helium", 50.0, "a").speed_m_s,
        # The source's round 8.314 and 28.9647 against 8.31446 and 28.9652: 2·10⁻⁵.
        tolerance=1e-4,
        sources=(_SPEED, _MASS, _GAMMA),
        derived=True,
        setting=_setting("helium", 50.0),
    ),
    Case(
        key="walls",
        unit="Hz",
        expected=lambda: _STORY_I_F1,
        measured=lambda: _page("helium", 0.0, "i").air_walls_hz,
        # Another man's 180 Hz and Story's further losses: 5 %, as the talking tubes allow for his formants.
        tolerance=0.05,
        sources=(_STORY, _WALLS),
        derived=True,
        setting=_setting("helium", 0.0, "i"),
    ),
    Case(
        key="shift",
        unit="Hz",
        # 1.3721 · √(325² + (1.5/(1.4 · 1.3721²) − 1) · 180²) = 415 Hz.
        expected=_half_with_walls,
        measured=lambda: _page("helium", 50.0, "i").breath_walls_hz,
        tolerance=0.05,
        sources=(_WALLS, _STORY, _SPEED),
        derived=True,
        setting=_setting("helium", 50.0, "i"),
    ),
)
