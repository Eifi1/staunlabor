"""Two liquids boiled apart, checked: the vapour over a liquid of 10 per cent of
alcohol and the liquid boiled three times, against Cornell and Montonna's measured
pairs; the liquid that boiling no longer changes, its share and its boiling point,
against Wikipedia's azeotrope; the other side of it, where the vapour is the weaker
(measured); and benzene and toluene boiled six times, against Fenske's equation
(derived).

The task's references were written from memory. Its 78.2 °C and 95.6 per cent by
weight hold (English Wikipedia, "Azeotrope": 95.63 per cent); the Dortmund Data
Bank's free page for ethanol and water is gone (404), and the table on Wikipedia's
"Ethanol (data page)", in whole per cent, has up to 8 points more in the vapour than
Cornell and Montonna, who are taken instead.

The page draws the browser port (``simulate/still.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, and Fenske's
equation worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import distillation as engine

_URL_AZ = "https://en.wikipedia.org/wiki/Azeotrope"

_TABLE = Source(
    cite="L. W. Cornell, R. E. Montonna, Ind. Eng. Chem. 25, 1331 (1933), as printed by scipython.com",
    url="https://scipython.com/chem/documents/5/ethanol-water-vle-mass.txt",
    quote="Experimental liquid-vapour equilibrium data for ethanol-water … Columns of mass percentage, x (ethanol in "
    "liquid) and y (ethanol in vapour). … 10.08 53.10 … 52.86 77.64 / 56.94 78.62 … 74.77 83.90 / 77.99 85.05 … "
    "95.50 95.50 / 96.27 96.14 / 98.07 97.90",
)
_LAAR = Source(
    cite="Wikipedia, “Van Laar equation”, §Recommended values, after Perry's Chemical Engineers' Handbook",
    url="https://en.wikipedia.org/wiki/Van_Laar_equation",
    quote="Selected values are provided in the table below. System A12 A21 … Ethanol(1)-Water(2) 1.6798 0.9227",
)
_RAOULT = Source(
    cite="Wikipedia, “Raoult's law”, §Non-ideal mixing",
    url="https://en.wikipedia.org/wiki/Raoult%27s_law",
    quote="Raoult's law may be adapted to non-ideal solutions by incorporating two factors that account for the "
    "interactions between molecules of different substances.",
)
_STAIRS = Source(
    cite="Wikipedia, “McCabe–Thiele method”",
    url="https://en.wikipedia.org/wiki/McCabe%E2%80%93Thiele_method",
    quote="The number of steps between the operating lines and the equilibrium line represents the number of theoretical "
    "plates (or equilibrium stages) required for the distillation.",
)
_AZEOTROPE = Source(
    cite="Wikipedia, “Azeotrope”, after NIST, Standard Reference Material 1828",
    url=_URL_AZ,
    quote="A well-known example of a positive azeotrope is an ethanol–water mixture (obtained by fermentation of sugars) "
    "consisting of 95.63% ethanol and 4.37% water (by mass), which boils at 78.2 °C. … Once this composition has been "
    "achieved, the liquid and vapour have the same composition, and no further separation occurs.",
)
_FENSKE = Source(
    cite="Wikipedia, “Fenske equation”",
    url="https://en.wikipedia.org/wiki/Fenske_equation",
    quote="N = log[(Xd/(1 − Xd))((1 − Xb)/Xb)]/log α_avg … N is the minimum number of theoretical plates required at "
    "total reflux (of which the reboiler is one) … If the relative volatility is not constant from top to bottom of the "
    "column, then the following approximation may be used: α_avg = √(α_t α_b)",
)
_ALIKE = Source(
    cite="Wikipedia, “Distillation”, §Idealized model",
    url="https://en.wikipedia.org/wiki/Distillation",
    quote="The idealized model is accurate in the case of chemically similar liquids, such as benzene and toluene.",
)
_NIST = Source(
    cite="NIST Chemistry WebBook, benzene and toluene, Antoine equation parameters after Willingham, Taylor et al. 1945",
    url="https://webbook.nist.gov/cgi/cbook.cgi?ID=C71432&Mask=4&Type=ANTOINE&Plot=on",
    quote="log10(P) = A − (B / (T + C)); P = vapor pressure (bar), T = temperature (K) … 287.70 to 354.07 4.01814 "
    "1203.835 -53.226 Williamham, Taylor, et al., 1945 (toluene, ID=C108883: 308.52 to 384.66 4.07827 1343.943 -53.773)",
)


def _between(low: tuple[float, float], high: tuple[float, float], at: float) -> float:
    """Read between two rows of the table."""
    return low[1] + (at - low[0]) / (high[0] - low[0]) * (high[1] - low[1])


def _thrice() -> float:
    """10.08 gives 53.10; between the table's next rows that gives 77.70, and that 84.95."""
    twice = _between((52.86, 77.64), (56.94, 78.62), 53.10)
    return _between((74.77, 83.90), (77.99, 85.05), twice)


def _alone_bar(a: float, b: float, c: float, kelvin: float) -> float:
    return float(10 ** (a - b / (kelvin + c)))


def _fenske() -> float:
    """Six boilings of 10 per cent of benzene. At the bottom it boils at 105.47 °C, where benzene's vapour pressure
    is 2.385 times toluene's; at the top at 80.73 °C, 2.594 times: ``w/(1 − w) = (2.385·2.594)³/9``."""
    ratios = [
        _alone_bar(4.01814, 1203.835, -53.226, t + 273.15) / _alone_bar(4.07827, 1343.943, -53.773, t + 273.15)
        for t in (105.47, 80.73)
    ]
    odds = math.prod(ratios) ** 3 * 10 / 90
    return 100 * odds / (1 + odds)


def _setting(start_pct: float, times: int = 0, pair: str = "spirit") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pair, the liquid in the pot, and how often it is boiled."""
    return {"pair": pair, "start_pct": start_pct, "times": float(times)}


def _boiled(start_pct: float, times: int = 0, pair: str = "spirit") -> engine.StillFigures:
    return engine.figures(engine.Still(pair, start_pct, times))


CASES: tuple[Case, ...] = (
    Case(
        key="vapour",
        unit="%",
        expected=lambda: 53.10,
        measured=lambda: _boiled(10.08).vapour_pct,
        # The engine's largest distance from the table's 46 rows, 2.13 points, of 53.10.
        tolerance=0.041,
        sources=(_TABLE, _LAAR, _RAOULT),
        setting=_setting(10.08),
    ),
    Case(
        key="thrice",
        unit="%",
        expected=_thrice,
        measured=lambda: _boiled(10.08, 3).liquid_pct,
        # Above 20 per cent of alcohol the engine is within 0.6 points of every row.
        tolerance=0.007,
        sources=(_TABLE, _STAIRS),
        derived=True,
        setting=_setting(10.08, 3),
    ),
    Case(
        key="stop",
        unit="%",
        expected=lambda: 95.63,
        measured=lambda: _boiled(95.63).stop_pct or 0.0,
        # So near the diagonal does the curve run there that 0.1 points in the vapour move the crossing by one.
        tolerance=0.01,
        sources=(_AZEOTROPE, _TABLE),
        setting=_setting(95.63),
    ),
    Case(
        key="coldest",
        unit="°C",
        expected=lambda: 78.2,
        measured=lambda: _boiled(95.63).boils_c,
        # Half of the source's last digit, 0.05 °C.
        tolerance=6.4e-4,
        sources=(_AZEOTROPE, _LAAR),
        setting=_setting(95.63),
    ),
    Case(
        key="above",
        unit="%",
        expected=lambda: 97.90,
        measured=lambda: _boiled(98.07).vapour_pct,
        # 0.15 points: less than the 0.17 by which the vapour is the weaker.
        tolerance=0.0015,
        sources=(_TABLE, _AZEOTROPE),
        setting=_setting(98.07),
    ),
    Case(
        key="alike",
        unit="%",
        expected=_fenske,
        measured=lambda: _boiled(10.0, 6, "alike").liquid_pct,
        # Fenske's one average for a ratio that changes on the way.
        tolerance=0.001,
        sources=(_FENSKE, _ALIKE, _NIST),
        derived=True,
        setting=_setting(10.0, 6, "alike"),
    ),
)
