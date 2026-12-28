"""How a cloud charges itself, checked: how fast soft hail falls, how much charge its touches part in a minute, that nothing is parted at the
reversal temperature, when the first flash goes, and how much charge it takes beside a measured average bolt.

Read on 2026-12-28: Z. Shi and others 2016 and J. Nelson and M. Baker 2003 (the discussion paper), open; C. Saunders and others 2014 (a conference
paper), open; A. Chilingarian and others 2017, open; Wikipedia on lightning and on terminal velocity. B. J. Mason and N. J. Mason 2003 is behind a
paywall: only its abstract was read.

The laboratories do not agree on the temperature at which the sign changes; it depends on the cloud's water too. The page takes one of the values
in use. No source has this page's cloud, so its first flash and its rate are derived. The expected values are worked out here from the sources'
formulas, never by the engine's code; the page's numbers are written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thundercloud_charging as engine

_FALL = Source(
    cite="Wikipedia, “Terminal velocity”",
    url="https://en.wikipedia.org/wiki/Terminal_velocity",
    quote="V_t = \\sqrt\\frac{2mg}{\\rho A C_d}",
)
_TOUCH = Source(
    cite="J. Nelson and M. Baker, “Charging of ice-vapor interfaces”, Atmospheric Chemistry and Physics Discussions 3, 41 (2003), introduction",
    url="https://doi.org/10.5194/acpd-3-41-2003",
    quote="mm-sized ice particles formed from accreted supercooled drops, hereafter graupel, fall at speeds exceeding 5 m s−1 and strike small, "
    "uplifting ice crystals (Illingworth, 1985). About 20 fC per collision is transferred from one to the other",
)
_PARTED = Source(
    cite="C. Saunders, R. Mitzeva and B. Tsenova, “Further analysis of the effects of supersaturation on graupel charging”, XV International "
    "Conference on Atmospheric Electricity (2014)",
    url="https://www.nssl.noaa.gov/users/mansell/icae2014/preprints/Saunders_245.pdf",
    quote="the Event Probability, which is a measure of the ice crystal collision and separation probability (Keith and Saunders, 1989), with a "
    "typical value of order 0.1",
)
_REVERSAL = Source(
    cite="Z. Shi, H.-Q. Tang and Y.-B. Tan, “Effects of the Inductive Charging on the Electrification and Lightning Discharges in "
    "Thunderstorms”, Terrestrial, Atmospheric and Oceanic Sciences 27, 241 (2016), section 2",
    url="https://doi.org/10.3319/TAO.2015.12.10.01(A)",
    quote="Based on Mansell et al. (2005), the reversal temperature (Tr) is -15°C. At temperatures below Tr, graupel (ice) charges negatively "
    "(positively) and at higher temperatures the charging sign is reversed.",
)
_FIELD = Source(
    cite="A. Chilingarian et al., “On the initiation of lightning in thunderclouds”, Scientific Reports 7, 1371 (2017)",
    url="https://doi.org/10.1038/s41598-017-01288-0",
    quote="during balloon flights on 3 July 1999 measured the maximal field of 1.86 kV/cm (130% of the threshold for a runaway process) at "
    "5.77 km altitude just before nearby lightning flashes",
)
_TAKEN = Source(
    cite="J. Mason and N. Mason, “The physics of a thunderstorm”, European Journal of Physics 24, S99 (2003), abstract",
    url="https://doi.org/10.1088/0143-0807/24/5/305",
    quote="the separation of ∼50 C of charge, enough to initiate a lightning flash which, on average, neutralizes about 20 C",
)
_BOLT = Source(
    cite="Wikipedia, “Lightning”",
    url="https://en.wikipedia.org/wiki/Lightning",
    quote="An average bolt of negative lightning creates an electric current of 30,000 amperes (30 kA), transferring a total 15 C (coulombs) of "
    "electric charge",
)

#: 3 mm of soft hail, 400 kg/m³, in air of 0.66 kg/m³ with a drag coefficient of 0.6.
_SPEED = math.sqrt(4 * 9.81 * 400 * 0.003 / (3 * 0.6 * 0.66))
#: 500 of them in a cubic metre, 100 000 crystals, one in ten touching, 20 fC: C/m³ in a second.
_RATE = 0.1 * math.pi / 4 * 0.003**2 * _SPEED * 1e5 * 500 * 20e-15


def _field_v_m(t_s: float, slices: int = 4000) -> float:
    """The field at the layer's upper edge, disc by disc, from what each height has gathered: a crystal ``z`` above the edge left it
    ``z/v`` ago, one within the layer has been in it for ``z/v``."""

    def disc(charge: float, away: float) -> float:
        return charge / (2 * 8.8541878128e-12) * (1 - away / math.hypot(away, 1000))

    crossing = 1500 / _SPEED
    total = 0.0
    for i in range(slices):
        z = (i + 0.5) * 1500 / slices
        total += disc(_RATE * max(0.0, t_s - z / _SPEED) * 1500 / slices, 1500 - z)
    height = _SPEED * t_s
    for i in range(slices):
        z = (i + 0.5) * height / slices
        # What would be above the cloud's top, 3.5 km over the edge, stays there.
        total += disc(_RATE * min(crossing, t_s - z / _SPEED) * height / slices, min(z, 3500))
    return total


def _first_s() -> float:
    low, high = 0.0, 3600.0
    for _ in range(40):
        middle = (low + high) / 2
        low, high = (middle, high) if _field_v_m(middle) < 186_000 else (low, middle)
    return high


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "temp_c": s.temp_c,
        "charge_fc": s.charge_fc,
        "size_mm": s.size_mm,
        "graupel_m3": s.graupel_m3,
        "crystals_l": s.crystals_l,
    }


_PAGE = engine.Setup()
_REVERSED = engine.Setup(temp_c=-15.0)

CASES: tuple[Case, ...] = (
    Case(
        key="fall",
        unit="m/s",
        expected=lambda: _SPEED,
        measured=lambda: engine.figures(_PAGE).fall_m_s,
        tolerance=1e-6,
        sources=(_FALL, _TOUCH),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="rate",
        unit="C/(km³·min)",
        expected=lambda: _RATE * 1e9 * 60,
        measured=lambda: engine.figures(_PAGE).parted_c_km3_min,
        tolerance=1e-6,
        sources=(_TOUCH, _PARTED),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="neutral",
        unit="fC",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_REVERSED).graupel_fc,
        tolerance=1e-9,
        sources=(_REVERSAL,),
        setting=_setting(_REVERSED),
    ),
    Case(
        key="first",
        unit="min",
        expected=lambda: _first_s() / 60,
        measured=lambda: engine.figures(_PAGE).flashes[0].t_s / 60,
        # Here in slices of a metre or less, on the page in slices of 25 m.
        tolerance=1e-3,
        sources=(_FIELD, _TOUCH, _PARTED),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="bolt",
        unit="C",
        expected=lambda: 15.0,
        measured=lambda: engine.figures(_PAGE).flashes[0].charge_c,
        # The page's cloud is one of many and its size is the page's choice: the same order is all that can be asked.
        tolerance=0.6,
        sources=(_BOLT, _TAKEN),
        setting=_setting(_PAGE),
    ),
)
