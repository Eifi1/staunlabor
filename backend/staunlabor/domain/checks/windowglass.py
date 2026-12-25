"""Does old window glass flow, checked: the melt's viscosity at 700 and 600 °C against the federal institute's
measurements of the German Glass Society's Standard Glass 1; the viscosity at that glass's transformation temperature
against the usual definition, 10¹² Pa·s; and, derived from Trouton's ratio, what 800 years in a room do to the foot, how
long a pane at 600 °C takes, and at what temperature 800 years would show.

The viscosity in a room is the medieval glass's own figure put in, so no case here tests it.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glass_transition as engine

_DGG_CITE = "Deutsche Glastechnische Gesellschaft, “Standard Glass 1 of the DGG. Soda-Lime-Silica Glass”"
_DGG_URL = "https://hvg-dgg.de/fileadmin/Standard_Glass_1_DGG.pdf"
_STUDY_CITE = "O. Gulbiten, J. C. Mauro, X. Guo, O. N. Boratav, “Viscous flow of medieval cathedral glass”, J. Am. Ceram. Soc. 101 (2018) 5–11, abstract"

_MEASURED = Source(
    cite=f"{_DGG_CITE}, section 2: 500, 600, 700, 800 and 900 °C",
    url=_DGG_URL,
    quote="Viscosity in d Pa s 1.02 ·10¹⁵ 5.66 ·10¹⁰ 9.88 ·10⁷ 1.76 ·10⁶ 1.12 ·10⁵",
)
_EQUATION = Source(
    cite=f"{_DGG_CITE}, section 2, equation (1), x = −1.5835 + 4331.63/(ϑ − 247.639)",
    url=_DGG_URL,
    quote=(
        "The V-T behaviour of Standard Glass 1 can be expressed with the Vogel-Fulcher-Tammann (VFT) equation with the "
        "following factors, with an average standard deviation of 0.96 K to IPTS-68"
    ),
)
_SETTLED = Source(
    cite=f"{_DGG_CITE}, section 3",
    url=_DGG_URL,
    quote="tg within the 95% confidence interval: 537.5 ± 1.5 °C",
)
_DEFINITION = Source(
    cite="Wikipedia, “Glass transition”, “Transition temperature”",
    url="https://en.wikipedia.org/wiki/Glass_transition",
    quote="One definition refers to the viscosity, fixing Tg at a value of 10¹³ poise (or 10¹² Pa·s).",
)
_ROOM = Source(
    cite=_STUDY_CITE,
    url="https://doi.org/10.1111/jace.15092",
    quote=(
        "Depending on the thermal history of the glass, the room temperature viscosity is on the order of 10²⁴ to 10²⁵ "
        "Pa·s, about 16 orders of magnitude lower than found in a previous study of soda lime silicate glass."
    ),
)
_TROUTON = Source(
    cite="Wikipedia, “Viscosity”",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote=(
        "Trouton's ratio is the ratio of extensional viscosity to shear viscosity. For a Newtonian fluid, the Trouton "
        "ratio is 3."
    ),
)

#: What a pane one metre tall presses on its foot with, Pa; 800 years, s.
_PRESSURE = 2485 * 9.81 * 1.0
_CATHEDRAL_S = 800 * 365.25 * 86400


def _figures(temperature: float, span: str) -> engine.PaneFigures:
    return engine.figures(engine.Pane(temperature_c=temperature, span=span))


def _setting(temperature: float, span: str) -> dict[str, float | str]:
    return dict(asdict(engine.Pane(temperature_c=temperature, span=span)))


def _seen_by_hand() -> float:
    """The straight line over 1/T between 537.5 °C and 20 °C, asked for the viscosity 800 years need."""
    settled = -2.5835 + 4331.63 / (537.5 - 247.639)
    needed = math.log10(_PRESSURE * _CATHEDRAL_S / 0.63)
    share = (needed - settled) / (24 - settled)
    return 1 / (1 / 810.65 + share * (1 / 293.15 - 1 / 810.65)) - 273.15


CASES: tuple[Case, ...] = (
    Case(
        key="liquid_700",
        unit="10⁶ Pa·s",
        expected=lambda: 9.88,
        measured=lambda: 10 ** (_figures(700.0, "hour").log_viscosity - 6),
        # The equation's average 0.96 K, at 0.0212 powers of ten a degree: 4.8 %.
        tolerance=0.048,
        sources=(_MEASURED, _EQUATION),
        setting=_setting(700.0, "hour"),
    ),
    Case(
        key="liquid_600",
        unit="10⁹ Pa·s",
        expected=lambda: 5.66,
        measured=lambda: 10 ** (_figures(600.0, "hour").log_viscosity - 9),
        # Twice the average 0.96 K, at 0.0349 powers of ten a degree: 17 %.
        tolerance=0.17,
        sources=(_MEASURED, _EQUATION),
        setting=_setting(600.0, "hour"),
    ),
    Case(
        key="transition",
        unit="",
        expected=lambda: 12.0,
        measured=lambda: _figures(537.5, "hour").log_viscosity,
        # The definitions differ by some degrees: 8 of them, at 0.0516 powers of ten each.
        tolerance=0.035,
        sources=(_DEFINITION, _SETTLED),
        setting=_setting(537.5, "hour"),
    ),
    Case(
        key="foot_800",
        unit="pm",
        expected=lambda: 1e12 * 0.004 * _PRESSURE * _CATHEDRAL_S / (6 * 1e24),
        measured=lambda: 1e12 * (_figures(20.0, "cathedral").gain_m or 0.0),
        tolerance=1e-6,
        sources=(_TROUTON, _ROOM),
        setting=_setting(20.0, "cathedral"),
        derived=True,
    ),
    Case(
        key="hot_600",
        unit="h",
        expected=lambda: 0.63 * 10 ** (-2.5835 + 4331.63 / (600 - 247.639)) / _PRESSURE / 3600,
        measured=lambda: _figures(600.0, "hour").noticed_s / 3600,
        tolerance=1e-6,
        sources=(_TROUTON, _EQUATION),
        setting=_setting(600.0, "hour"),
        derived=True,
    ),
    Case(
        key="seen_800",
        unit="°C",
        expected=_seen_by_hand,
        measured=lambda: _figures(20.0, "cathedral").noticed_c,
        tolerance=1e-6,
        sources=(_TROUTON, _EQUATION, _ROOM),
        setting=_setting(20.0, "cathedral"),
        derived=True,
    ),
)
