"""When a gas will light, checked: the exact mixture of methane against the Bureau of Mines' table and that of hydrogen against
another handbook's air to fuel; the bulletin's rule against its own measured limits, propane's lower and methane's upper; and two
figures worked by another road, the gas in a room that has to be smelled and the fresh air from the upper limit to the lower
(derived).

Read: Zabetakis, Bulletin 627 (the text on limits, table 2, table A-1, equations 21 to 23, 39 and 40), 49 CFR 192.625, and
Wikipedia's "Flammability limit", "Stoichiometry" and "Dilution (equation)". The expected values are the sources' numbers worked
by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flammability_limits as engine

_ZABETAKIS = "M. G. Zabetakis, “Flammability Characteristics of Combustible Gases and Vapors”, Bureau of Mines Bulletin 627 (1965), "
_ZABETAKIS_URL = "https://www.osti.gov/servlets/purl/7328370"

_METHANE = Source(
    cite=_ZABETAKIS + "table 2", url=_ZABETAKIS_URL, quote="Methane … CH4 … 16.04 … 0.55 … 9.48 … 191.8 … 5.0 … 0.53"
)
_PROPANE = Source(
    cite=_ZABETAKIS + "table 2", url=_ZABETAKIS_URL, quote="Propane … C3H8 … 44.09 … 1.52 … 4.02 … 488.5 … 2.1 … 0.52"
)
_LOWER = Source(
    cite=_ZABETAKIS + "equation 21",
    url=_ZABETAKIS_URL,
    quote="found that for paraffin hydrocarbons at about 25° C, L25° ≈ 0.55 Cst.",
)
_UPPER = Source(cite=_ZABETAKIS + "equation 40", url=_ZABETAKIS_URL, quote="U25° = 4.8 √Cst.")
_LIMITS = Source(
    cite=_ZABETAKIS + "table A-1",
    url=_ZABETAKIS_URL,
    quote="Limits of flammability (volume-percent) … Methane … 5.0 … 15.0",
)
_HYDROGEN = Source(
    cite="Wikipedia, “Stoichiometry”, §Stoichiometric air-to-fuel ratios of common fuels (after the North American Combustion Handbook)",
    url="https://en.wikipedia.org/wiki/Stoichiometry",
    quote="Hydrogen … 34.3 : 1 … 2.39 : 1 … 2.9%",
)
_SMELL = Source(
    cite="United States, Code of Federal Regulations, 49 CFR 192.625(a)",
    url="https://www.law.cornell.edu/cfr/text/49/192.625",
    quote="A combustible gas in a distribution line must contain a natural odorant or be odorized so that at a concentration in air "
    "of one-fifth of the lower explosive limit, the gas is readily detectable by a person with a normal sense of smell.",
)
_PURGE = Source(
    cite="Wikipedia, “Dilution (equation)”, §Basic room purge equation",
    url="https://en.wikipedia.org/wiki/Dilution_(equation)",
    quote="It determines the time required to reduce a known vapor concentration existing in a closed space to a lower vapor concentration.",
)


def _setting(gas: str, share_pct: float, room_m3: float = 40.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"gas": gas, "share_pct": share_pct, "room_m3": room_m3}


def _shown(gas: str, share_pct: float) -> engine.LimitFigures:
    return engine.figures(engine.Setup(gas, share_pct, 40.0))


CASES: tuple[Case, ...] = (
    Case(
        key="exact",
        unit="%",
        expected=lambda: 9.48,
        measured=lambda: _shown("methane", 9.5).exact_pct,
        # Printed to the hundredth.
        tolerance=0.005 / 9.48,
        sources=(_METHANE,),
        setting=_setting("methane", 9.5),
    ),
    Case(
        key="hydrogen",
        unit="%",
        # One litre of hydrogen to 2.39 of air.
        expected=lambda: 100 / (1 + 2.39),
        measured=lambda: _shown("hydrogen", 29.5).exact_pct,
        # 2.39 is printed to the hundredth.
        tolerance=0.005 / 3.39,
        sources=(_HYDROGEN,),
        setting=_setting("hydrogen", 29.5),
    ),
    Case(
        key="lower",
        unit="%",
        expected=lambda: 2.1,
        measured=lambda: _shown("propane", 2.1).rule_lower_pct,
        # The rule is an average: over the paraffins measured, the limit is 0.51 to 0.58 of the exact share.
        tolerance=0.06,
        sources=(_LOWER, _PROPANE),
        setting=_setting("propane", 2.1),
    ),
    Case(
        key="upper",
        unit="%",
        expected=lambda: 15.0,
        measured=lambda: _shown("methane", 15.0).rule_upper_pct,
        # The rule again, not a law.
        tolerance=0.02,
        sources=(_UPPER, _LIMITS),
        setting=_setting("methane", 15.0),
    ),
    Case(
        key="smell",
        unit="L",
        # A fifth of 5 percent of 40 000 litres.
        expected=lambda: 40_000 * 0.05 / 5,
        measured=lambda: _shown("methane", 1.0).smell_l,
        tolerance=1e-9,
        sources=(_SMELL, _LIMITS),
        derived=True,
        setting=_setting("methane", 1.0),
    ),
    Case(
        key="crossing",
        unit="",
        # ln 3 by the series 2·(1/2 + (1/2)³/3 + …), which is 2·artanh((3 − 1)/(3 + 1)).
        expected=lambda: 2 * math.atanh((15 - 5) / (15 + 5)),
        measured=lambda: _shown("methane", 15.0).airing,
        # Two roads to one number: rounding only.
        tolerance=1e-9,
        sources=(_PURGE, _LIMITS),
        derived=True,
        setting=_setting("methane", 15.0),
    ),
)
