"""The numbers of the elements, checked: iron's number as its line gives it, 24.99 and one; cobalt before nickel, a step apart;
copper's wave from the law with today's constants; the two steps from neodymium to samarium; and the waves of promethium and
hafnium, read off Moseley's lines of 1914, against what was measured once they had been found.

The expected values are the sources' printed ones, never the engine's; copper's is derived, worked out from Moseley's printed law
with the Rydberg number of CODATA. Technetium is no case: NIST's value there is itself
interpolated from the neighbours, and to compare one interpolation with another would test nothing.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moseley_law as engine

_SCAN = "https://archive.org/details/londonedinburg6271914lond/page/708/mode/2up"
_NIST = "https://physics.nist.gov/cgi-bin/XrayTrans/search.pl?element=All&trans=L3M5&lower=&upper=&units=A"

_IRON = Source(
    cite="H. G. J. Moseley, “The High-Frequency Spectra of the Elements. Part II”, Phil. Mag. 27 (1914), p. 708, table I",
    url=_SCAN,
    quote="Iron … 1·946 | 24·99 | 26",
)
_COBALT = Source(
    cite="H. G. J. Moseley, “The High-Frequency Spectra of the Elements. Part II”, Phil. Mag. 27 (1914), p. 708, table I",
    url=_SCAN,
    quote="Cobalt … 1·798 | 26·00 | 27 … Nickel … 1·662 | 27·04 | 28",
)
_LAW = Source(
    cite="H. G. J. Moseley, “The High-Frequency Spectra of the Elements. Part II”, Phil. Mag. 27 (1914), p. 712",
    url=_SCAN,
    quote="we obtain the general equation ν = A (N − b)², where A and b are constants characteristic of each line. For the "
    "K α line A = (1/1² − 1/2²) ν₀ and b = 1.",
)
_RYDBERG = Source(
    cite="NIST, CODATA 2022 recommended values, “Rydberg constant”, numerical value, 1/m",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?ryd",
    quote="10 973 731.568 157",
)
_RARE = Source(
    cite="H. G. J. Moseley, “The High-Frequency Spectra of the Elements. Part II”, Phil. Mag. 27 (1914), p. 710, table II",
    url=_SCAN,
    quote="Neodymium … 2·382 | 52·5 | 60 … Samarium … 2·208 | 54·5 | 62",
)
_PROMETHIUM = Source(
    cite="NIST, X-ray Transition Energies Database, L3–M5, direct experimental wavelength",
    url=_NIST,
    quote="Pm … 2.282 23(44)",
)
_HAFNIUM = Source(
    cite="NIST, X-ray Transition Energies Database, L3–M5, direct experimental wavelength",
    url=_NIST,
    quote="Hf … 1.569 604(74)",
)


def _setting(spot: str, empty: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the spot, cobalt before nickel, and as many empty places at each of the four."""
    return {"spot": spot, "order": "xray"} | {f"empty_{gap}": empty for gap in (43, 61, 72, 75)}


def _ladder(spot: str, empty: int) -> engine.Ladder:
    return engine.Ladder(spot, "xray", empty, empty, empty, empty)


def _rung(number: int) -> engine.Rung:
    """An element's rung at the page's first spot."""
    return next(r for r in engine.figures(_ladder("cobalt", 0)).rungs if r.number == number)


CASES: tuple[Case, ...] = (
    Case(
        key="iron",
        unit="",
        expected=lambda: 24.99,
        measured=lambda: _rung(26).steps or 0.0,
        # The print has two decimals; Moseley's Rydberg number, 109 720 a centimetre, is 0.01 % below today's.
        tolerance=0.0005,
        sources=(_IRON,),
        setting=_setting("cobalt", 0),
    ),
    Case(
        key="cobalt",
        unit="",
        expected=lambda: 27.04 - 26.00,
        measured=lambda: engine.figures(_ladder("cobalt", 0)).jump,
        # Two readings of two decimals each: 0.01 in 1.04.
        tolerance=0.01,
        sources=(_COBALT,),
        setting=_setting("cobalt", 0),
    ),
    Case(
        key="copper",
        unit="pm",
        expected=lambda: 1e12 / (0.75 * 10_973_731.568 * (29 - 1) ** 2),
        measured=lambda: _rung(29).wave_pm or 0.0,
        # Held against his measured wave, so not to 1e-6: the law is "approximately" so; for copper it holds to 0.05 %.
        tolerance=0.001,
        sources=(_LAW, _RYDBERG),
        derived=True,
        setting=_setting("cobalt", 0),
    ),
    Case(
        key="samarium",
        unit="",
        expected=lambda: 54.5 - 52.5,
        measured=lambda: engine.figures(_ladder("61", 0)).jump,
        # Two readings of one decimal each: 0.1 in 2.0.
        tolerance=0.05,
        sources=(_RARE,),
        setting=_setting("61", 0),
    ),
    Case(
        key="promethium",
        unit="pm",
        expected=lambda: 228.223,
        measured=lambda: engine.figures(_ladder("61", 1)).expected_pm or 0.0,
        # Moseley's own waves lie up to 0.5 % above today's there (neodymium, samarium).
        tolerance=0.006,
        sources=(_PROMETHIUM,),
        setting=_setting("61", 1),
    ),
    Case(
        key="hafnium",
        unit="pm",
        expected=lambda: 156.9604,
        measured=lambda: engine.figures(_ladder("72", 1)).expected_pm or 0.0,
        # As for promethium; read across five steps, from erbium to tantalum.
        tolerance=0.006,
        sources=(_HAFNIUM,),
        setting=_setting("72", 1),
    ),
)
