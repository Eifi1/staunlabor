"""Chilli opens the heat sensor of the mouth, checked against Voets and others' paper (*Nature* 2004): the voltage at which half
of the channels stand open at 22 °C, capsaicin's shift at 100 nmol/L, how steeply warmth opens the gate; against Wikipedia's
threshold of 43 °C; and derived, the temperature 10 nmol/L stand for and how cool a mouth undoes them.

Read on 2026-12-25: the paper as the authors' university keeps it, whole, and its figures 3e and 6c read off a print of the
page (a point's height to about 2 mV).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chilli_heat as engine

_CITE = (
    "T. Voets, G. Droogmans, U. Wissenbach, A. Janssens, V. Flockerzi, B. Nilius, “The principle of temperature-dependent "
    "gating in cold- and heat-sensitive TRP channels”, Nature 430, 748–754 (2004)"
)
_URL = "https://doi.org/10.1038/nature02732"

_MIDDLES = Source(
    cite=f"{_CITE}, fig. 3e and its caption",
    url=_URL,
    quote="V1/2 as a function of temperature (n values between 4 and 9). Dashed line represents the change in V1/2 as "
    "predicted by the two-state model (see text).",
)
_SHIFTS = Source(
    cite=f"{_CITE}, fig. 6c and its caption",
    url=_URL,
    quote="ΔV1/2 as a function of capsaicin concentration at 24–26 °C (n = 4–10).",
)
_CAPSAICIN = Source(
    cite=f"{_CITE}, p. 754",
    url=_URL,
    quote="The effect of capsaicin on the TRPV1 activation curve was dose-dependent, with a half-maximal shift at 28.5 nM and a "
    "maximal change in V1/2 of ~200 mV",
)
_STEEP = Source(
    cite=f"{_CITE}, p. 751",
    url=_URL,
    quote="the opening rate α was steeply temperature-dependent (Ea,open = 208 kJ mol−1; Q10 = 14.8), whereas the closing rate "
    "β showed a shallow temperature dependence (Ea,close = 23.2 kJ mol−1; Q10 = 1.35).",
)
_FITTED = Source(
    cite=f"{_CITE}, fig. 4, caption",
    url=_URL,
    quote="We obtained the following parameters: A = 1.61 × 10^37 s−1, Ea,open = 208 kJ mol−1, B = 9.67 × 10^5 s−1, "
    "Ea,close = 23.2 kJ mol−1, δ = 0.5 and z = 0.71.",
)
_THRESHOLD = Source(
    cite="Wikipedia, “TRPV1”",
    url="https://en.wikipedia.org/wiki/TRPV1",
    quote="The best-known activators of TRPV1 are temperature greater than 43 °C (109 °F), acidic conditions, capsaicin (the "
    "irritating compound in hot chilis)",
)

#: Read off the figures, each with its error bar, mV.
_MIDDLE_22, _MIDDLE_ERROR = 118.0, 14.0
_SHIFT_100, _SHIFT_ERROR = 152.0, 19.0


def _open_to_closed(temperature_c: float, volt: float) -> float:
    """Opening rate over closing rate, each written out as the paper's equation (1)."""
    rt = 8.31 * (temperature_c + 273.15)
    push = 0.5 * 0.71 * 9.65e4 * volt / rt
    opening = 1.61e37 * math.exp(-208e3 / rt + push)
    closing = 9.67e5 * math.exp(-23.2e3 / rt - push)
    return opening / closing


def _as_warm(ratio: float, volt: float) -> float:
    """The temperature at which the gate stands so at this voltage, by halving between 0 and 100 °C."""
    low, high = 0.0, 100.0
    for _ in range(60):
        middle = (low + high) / 2
        if _open_to_closed(middle, volt) < ratio:
            low = middle
        else:
            high = middle
    return low


#: The shift 10 nmol/L bring, V: 200 mV · 10/38.5.
_TEN = 0.2 * 10 / 38.5


def _mouth(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    return {"temperature_c": 37.0, "capsaicin_nm": 10.0, "voltage_mv": -60.0, **values}


def _page(**values: float) -> engine.Figures:
    return engine.figures(engine.Mouth(**values))


def _odds(temperature_c: float) -> float:
    # At 0 mV: the paper's factors follow from its two energies alone, without the voltage's part.
    share = _page(temperature_c=temperature_c, capsaicin_nm=0.0, voltage_mv=0.0).open
    return share / (1 - share)


CASES: tuple[Case, ...] = (
    Case(
        key="middle",
        unit="mV",
        expected=lambda: _MIDDLE_22,
        measured=lambda: _page(temperature_c=22.0, capsaicin_nm=0.0).middle_mv,
        # The error bar of the point.
        tolerance=_MIDDLE_ERROR / _MIDDLE_22,
        sources=(_MIDDLES, _FITTED),
        setting=_mouth(temperature_c=22.0, capsaicin_nm=0.0),
    ),
    Case(
        key="shift",
        unit="mV",
        expected=lambda: _SHIFT_100,
        measured=lambda: _page(capsaicin_nm=100.0).shift_mv,
        # The error bar of the point.
        tolerance=_SHIFT_ERROR / _SHIFT_100,
        sources=(_SHIFTS, _CAPSAICIN),
        setting=_mouth(temperature_c=25.0, capsaicin_nm=100.0),
    ),
    Case(
        key="threshold",
        unit="°C",
        expected=lambda: 43.0,
        measured=lambda: _page(capsaicin_nm=0.0).half_c,
        # A degree: the model has no threshold, only a temperature at which half stand open, and that hangs on the voltage.
        tolerance=1 / 43,
        sources=(_THRESHOLD,),
        setting=_mouth(temperature_c=43.0, capsaicin_nm=0.0),
    ),
    Case(
        key="steep",
        unit="",
        expected=lambda: 14.8 / 1.35,
        measured=lambda: _odds(35.0) / _odds(25.0),
        # A factor for ten degrees depends a little on which ten; the paper does not name them.
        tolerance=0.05,
        sources=(_STEEP,),
        derived=True,
        setting=_mouth(temperature_c=35.0, capsaicin_nm=0.0, voltage_mv=0.0),
    ),
    Case(
        key="like",
        unit="°C",
        expected=lambda: _as_warm(_open_to_closed(37.0, -0.06 + _TEN), -0.06),
        measured=lambda: _page().like_c,
        tolerance=1e-9,
        sources=(_FITTED, _CAPSAICIN),
        derived=True,
        setting=_mouth(),
    ),
    Case(
        key="cool",
        unit="°C",
        expected=lambda: _as_warm(_open_to_closed(37.0, -0.06), -0.06 + _TEN),
        measured=lambda: _page().cool_c,
        tolerance=1e-9,
        sources=(_FITTED, _CAPSAICIN),
        derived=True,
        setting=_mouth(temperature_c=31.0),
    ),
)
