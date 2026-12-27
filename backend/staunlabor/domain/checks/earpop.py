"""The pop in the ear, checked: the air at the top of the climb against the barometric formula, and how often the tube opens in a
pressure chamber against what was measured there; and by hand (derived) how far up the first pop comes, the push on the eardrum as the
tube opens, what the ear lacks back in the valley without a swallow, and the most it lacks with one every minute.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eardrum_pressure as engine

_BARO = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url="https://en.wikipedia.org/wiki/Barometric_formula",
    quote="The first equation is applicable to the atmospheric layers in which the temperature is assumed to vary with altitude at "
    "a non-zero temperature gradient of LM,b: r = g0′M0/(R∗LM,b), P = Pb (TM,b/(TM,b + LM,b (H − Hb)))^r … LM,b = temperature "
    "gradient (K/m), e.g. -6.5 K/km at sea level … R∗ = universal gas constant, taken to be 8.31432×10³ J/(kmol·K) … M0 = mean "
    "molar mass of air at sea level = 28.9644 kg/kmol … g0′ = the gravitational acceleration in units of geopotential height = "
    "9.80665 m/s2 … P0 = 101325 Pa",
)
_PETERS_TABLE = Source(
    cite="N. Peters et al., “Intraindividual variability of the Eustachian tube function: a longitudinal study in a pressure "
    "chamber”, Diving and Hyperbaric Medicine 53 (2023) 24–30, Table 1, both sides, measurement I",
    url="https://doi.org/10.28920/dhm53.1.24-30",
    quote="Pressure decrease (passive pressure equalisation) … ETOP (kPa) … 2.6 (0.95) … ETOF (min-1) … 7.9 (4.7)",
)
_PETERS_PROFILE = Source(
    cite="N. Peters et al., Diving and Hyperbaric Medicine 53 (2023) 24–30, Abstract",
    url="https://doi.org/10.28920/dhm53.1.24-30",
    quote="Using a monoplace hyperbaric chamber, individual subjects were exposed to a standardised pressure profile consisting of "
    "a 20 kPa decompression over 1 min, a 40 kPa compression over 2 min, and a 20 kPa decompression over 1 min.",
)
_MEYER = Source(
    cite="M. F. Meyer et al., “Characterizing the passive opening of the eustachian tube in a hypo-/hyperbaric pressure chamber”, "
    "Laryngo-Rhino-Otologie 92 (2013) 600–606, abstract on PubMed",
    url="https://pubmed.ncbi.nlm.nih.gov/23824504/",
    quote="the measurement of the arithmetic average of the ETOP (30.2 ± 15.1 mbar), ETCP (9.1 ± 7.7 mbar) and ETOD (0.65 ± 0.38 s)",
)
_BEGER = Source(
    cite="O. Beger et al., “Comparison of fetal and adult tympanic membrane sizes: a cadaveric study”, Surgical and Radiologic "
    "Anatomy 43 (2021) 161–167, abstract on PubMed",
    url="https://pubmed.ncbi.nlm.nih.gov/33048245/",
    quote="The mean area, height and width of the TM in adults were found as 58.84 ± 22.01 mm2, 9.06 ± 1.33 mm, and 8.10 ± 1.43 mm, "
    "respectively.",
)
_PRESSURE = Source(
    cite="Wikipedia, “Pressure”, §Formula",
    url="https://en.wikipedia.org/wiki/Pressure",
    quote="p = F/A, where: p is the pressure, F is the magnitude of the normal force, A is the area of the surface on contact.",
)
_FAA = Source(
    cite="Federal Aviation Administration, Aeronautical Information Manual, 8-1-2, Ear Block",
    url="https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap8_section_1.html",
    quote="As the aircraft cabin pressure decreases during ascent, the expanding air in the middle ear pushes the eustachian tube "
    "open, and by escaping down it to the nasal passages, equalizes in pressure with the cabin pressure. But during descent, the "
    "pilot must periodically open the eustachian tube to equalize pressure. This can be accomplished by swallowing, yawning",
)

#: The source's formula, written out again by hand: P₀, T₀, the lapse rate and the power.
_P0, _T0, _LAPSE = 1013.25, 288.15, 6.5e-3
_POWER = 9.80665 * 28.9644 / (8.31432e3 * _LAPSE)
#: The chamber: 20 kPa in a minute, 7.9 openings with a deviation of 4.7.
_CHAMBER_HPA, _OPENINGS, _SPREAD = 200.0, 7.9, 4.7


def _air(height_m: float) -> float:
    return _P0 * (_T0 / (_T0 - _LAPSE * height_m)) ** -_POWER


def _height(hpa: float) -> float:
    return _T0 / _LAPSE * (1 - (hpa / _P0) ** (1 / _POWER))


_PAGE = engine.Ride()
#: From the sea to where the air is 200 hPa thinner, in a minute: 1816.3 m.
_CHAMBER = engine.Ride(valley_m=0.0, rise_m=_height(_P0 - _CHAMBER_HPA), minutes=1.0)
_EVERY_MINUTE = engine.Ride(swallow="minute")


def _setting(ride: engine.Ride, clock_min: float) -> dict[str, float | str]:
    """What "Set it up" sets: the ride and the moment, the reader's own swallows forgotten."""
    return {
        "valley_m": ride.valley_m,
        "rise_m": ride.rise_m,
        "minutes": ride.minutes,
        "opening_hpa": ride.opening_hpa,
        "swallow": ride.swallow,
        "clock_min": clock_min,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="top",
        unit="hPa",
        # 1013.25 · (288.15/(288.15 − 0.0065 · 2470))^−5.25588 = 749.64 hPa.
        expected=lambda: _air(2470.0),
        measured=lambda: engine.figures(_PAGE).top_hpa,
        tolerance=1e-9,
        sources=(_BARO,),
        setting=_setting(_PAGE, 10.0),
    ),
    Case(
        key="chamber",
        unit="",
        expected=lambda: _OPENINGS,
        measured=lambda: float(engine.figures(_CHAMBER).pops),
        # One standard deviation of the measurement, 4.7 of 7.9.
        tolerance=_SPREAD / _OPENINGS,
        sources=(_PETERS_TABLE, _PETERS_PROFILE, _MEYER),
        setting=_setting(_CHAMBER, 1.0),
    ),
    Case(
        key="first",
        unit="m",
        # Where the air is 26 hPa thinner than at 1350 m: 249.95 m higher.
        expected=lambda: _height(_air(1350.0) - 26.0) - 1350.0,
        measured=lambda: engine.figures(_PAGE).first_m or 0.0,
        tolerance=1e-9,
        sources=(_BARO, _PETERS_TABLE),
        derived=True,
        setting=_setting(_PAGE, 2.24),
    ),
    Case(
        key="push",
        unit="N",
        # 2600 Pa · 58.84 mm² = 0.153 N.
        expected=lambda: 2600.0 * 58.84e-6,
        measured=lambda: engine.figures(_PAGE).push_n,
        tolerance=1e-9,
        sources=(_BEGER, _PETERS_TABLE, _PRESSURE),
        derived=True,
        setting=_setting(_PAGE, 2.23),
    ),
    Case(
        key="descent",
        unit="hPa",
        # Six pops let out 26 − 9.1 hPa each: 101.4 hPa are missing in the valley.
        expected=lambda: 6 * (26.0 - 9.1),
        measured=lambda: -engine.moment(_PAGE, 20.0).difference_hpa,
        tolerance=1e-9,
        sources=(_FAA, _PETERS_TABLE, _MEYER),
        derived=True,
        setting=_setting(_PAGE, 20.0),
    ),
    Case(
        key="minute",
        unit="hPa",
        # The last minute, 1462 to 1350 m, through the densest air: 11.73 hPa.
        expected=lambda: _air(1350.0) - _air(1462.0),
        measured=lambda: engine.figures(_EVERY_MINUTE).short_hpa,
        tolerance=1e-9,
        sources=(_BARO, _FAA),
        derived=True,
        setting=_setting(_EVERY_MINUTE, 19.99),
    ),
)
