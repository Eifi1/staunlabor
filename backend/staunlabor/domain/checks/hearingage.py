"""The tone only the young hear, checked: what 14 000 Hz takes at 40, by the young ear's threshold and Jilek, Šuta and Syka's
fit; what 8000 Hz takes at 40, by ISO 7029's formula; the formula turned round for the last age that hears
16 000 Hz, the same for women at 8000 Hz, the upper end of hearing at 40, and the age at which 14 000 Hz go, against the men of
40 to 49 Kurakata and others measured in Japan, other people than those of the fit. All six are derived: no source adds the young ear's threshold to the loss, that is the page's own step.

Read on 2026-12-25. Of Jilek, Šuta and Syka's paper only the abstract was open to us, which has the fit whole; ISO 7029 was read
in the publisher's open sample, which has formula 1 and table 1; ISO 389-7 is sold, its values are taken from Kurakata, Mizunami
and Matsushita's table. The one case against measured people agrees better than others would: in Jinan another group found medians
tens of decibels away, and the page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hearing_range as engine

_YOUNG_CITE = (
    "K. Kurakata, T. Mizunami, K. Matsushita, “Percentiles of normal hearing-threshold distribution under free-field listening "
    "conditions in numerical form”, Acoust. Sci. & Tech. 26, 447 (2005)"
)
_YOUNG = Source(
    cite=f"{_YOUNG_CITE}, §2.2 and table 2, column P50",
    url="https://doi.org/10.1250/ast.26.447",
    quote="ISO standard values [2] were adopted as mean thresholds at frequencies of 31.5 Hz to 16 kHz. … Frequency (Hz) … P50 "
    "(ISO threshold) … 8k 12.6 … 14 k 18.4 … 16 k 40.2",
)
_JILEK = Source(
    cite="M. Jilek, D. Šuta, J. Syka, “Reference hearing thresholds in an extended frequency range as a function of age”, "
    "J. Acoust. Soc. Am. 136, 1821 (2014), abstract",
    url="https://doi.org/10.1121/1.4894719",
    quote="The approximation combining the square function H = α(Y - 18)(2) with a power-law function H = β(Y - 18)(1.5), both "
    "gender-independent, was found to be the most appropriate. Coefficient α was determined at frequencies of 9 kHz (α = 0.021), "
    "10 kHz (α = 0.024), 11.2 kHz (α = 0.029), and coefficient β at frequencies of 12.5 kHz (β = 0.24), 14 kHz (β = 0.32), "
    "16 kHz (β = 0.36).",
)
_ISO_7029 = Source(
    cite="ISO 7029:2017, Acoustics — Statistical distribution of hearing thresholds related to age and gender, §4.2, formula (1) "
    "and table 1 (the open sample)",
    url="https://cdn.standards.iteh.ai/samples/42916/a2207a1a6c474475a6db216c9a44983c/ISO-7029-2017.pdf",
    quote="The median value ΔHmd,Y, in decibels, at audiometric frequencies from 125 Hz to 8 000 Hz is given by Formula (1): "
    "ΔHmd,Y = αmd (Y − 18)^βmd … 8 000 [Hz: αmd, males] 5,06 × 10–3 [females] 2,53 × 10–3 [βmd, males] 2,328 [females] 2,439",
)
_JAPAN = Source(
    cite="K. Kurakata, T. Mizunami, K. Matsushita, K. Shiraishi, “Air conduction hearing thresholds of young and older Japanese "
    "adults for pure tones from 125 Hz to 16 kHz”, Acoust. Sci. & Tech. 32, 16 (2011), table 2 (a), males",
    url="https://doi.org/10.1250/ast.32.16",
    quote="Data of hearing threshold level distribution of both-ear averages for (a) male and (b) female subjects. … "
    "[14,000 Hz, median] 18–19 −1.4 … 40–49 41.9",
)

#: The sources' numbers, written out again by hand: the young ear at 8, 14 and 16 kHz, dB.
_QUIET_8K, _QUIET_14K, _QUIET_16K = 12.6, 18.4, 40.2
#: Forty years are 22 since the fits' beginning; the page's tone is 60 dB strong.
_SINCE_18 = 22.0
_LEVEL = 60.0
#: The Japanese men's medians at 14 kHz, 18 to 19 and 40 to 49 years, and the band's middle.
_TEENS_DB, _FORTIES_DB, _FORTIES = -1.4, 41.9, 45.0


def _at_40(quiet: float, beta: float) -> float:
    """The young ear's threshold and Jilek's loss over 22 years."""
    return quiet + beta * _SINCE_18**1.5


def _setting(hz: float, level_db: float = _LEVEL, ears: str = "men") -> dict[str, float | str]:
    return {"hz": hz, "level_db": level_db, "ears": ears}


def _page(hz: float, level_db: float = _LEVEL, ears: engine.Ears = "men") -> engine.HearingFigures:
    return engine.figures(engine.Tone(hz, level_db, ears))


def _edge_at_40() -> float:
    """Where the straight line between 14 and 16 kHz, drawn over the pitch's logarithm, reaches the page's 60 dB."""
    low, high = _at_40(_QUIET_14K, 0.32), _at_40(_QUIET_16K, 0.36)
    return 14_000 * (16 / 14) ** ((_LEVEL - low) / (high - low))


CASES: tuple[Case, ...] = (
    Case(
        key="fourteen",
        unit="dB",
        # 18.4 + 0.32·22^1.5 = 18.4 + 33.02 = 51.4.
        expected=lambda: _at_40(_QUIET_14K, 0.32),
        measured=lambda: _page(14_000.0).middle_db,
        tolerance=1e-9,
        sources=(_JILEK, _YOUNG),
        derived=True,
        setting=_setting(14_000.0),
    ),
    Case(
        key="eight",
        unit="dB",
        # 12.6 + 0.00506·22^2.328 = 12.6 + 6.75 = 19.4.
        expected=lambda: _QUIET_8K + 5.06e-3 * _SINCE_18**2.328,
        measured=lambda: _page(8000.0).middle_db,
        tolerance=1e-9,
        sources=(_ISO_7029, _YOUNG),
        derived=True,
        setting=_setting(8000.0),
    ),
    Case(
        key="sixteen",
        unit="a",
        # 18 + (19.8/0.36)^(2/3) = 18 + 14.46 = 32.5.
        expected=lambda: 18 + ((_LEVEL - _QUIET_16K) / 0.36) ** (2 / 3),
        measured=lambda: _page(16_000.0).last_age or math.nan,
        tolerance=1e-9,
        sources=(_JILEK, _YOUNG),
        derived=True,
        setting=_setting(16_000.0),
    ),
    Case(
        key="women",
        unit="a",
        # 18 + (27.4/0.00253)^(1/2.439) = 18 + 45.1 = 63.1.
        expected=lambda: 18 + ((40 - _QUIET_8K) / 2.53e-3) ** (1 / 2.439),
        measured=lambda: _page(8000.0, 40.0, "women").last_age or math.nan,
        tolerance=1e-9,
        sources=(_ISO_7029, _YOUNG),
        derived=True,
        setting=_setting(8000.0, 40.0, "women"),
    ),
    Case(
        key="edge",
        unit="Hz",
        # From 51.42 dB at 14 kHz to 77.35 dB at 16 kHz: 60 dB a third of the way, at 14 632 Hz.
        expected=_edge_at_40,
        measured=lambda: _page(14_000.0).edges_hz[2],
        tolerance=1e-9,
        sources=(_JILEK, _YOUNG),
        derived=True,
        setting=_setting(14_000.0),
    ),
    Case(
        key="japan",
        unit="a",
        # A loss of 41.9 + 1.4 = 43.3 dB is the fit's at 44.4 years; the band's middle is 45.
        expected=lambda: _FORTIES,
        measured=lambda: _page(14_000.0, round(_QUIET_14K + _FORTIES_DB - _TEENS_DB, 1)).last_age or math.nan,
        # People measured against a fit to other people: 1.4 % here, and much more elsewhere.
        tolerance=0.02,
        sources=(_JAPAN, _JILEK, _YOUNG),
        derived=True,
        setting=_setting(14_000.0, 61.7),
    ),
)
