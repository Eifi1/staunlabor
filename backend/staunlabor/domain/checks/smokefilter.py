"""The chimney that catches the smoke, checked: the EPA's example of the voltage at which sparks jump; the voltage at which the wire
begins to give off ions (derived); a grain's charge by a Californian report's equation, for a grain that conducts (derived); the share
that gets through, against the lane walked in small steps (derived); the size hardest to catch, against the EPA's; and a power
station's measured filter, against the page's lane of the same area.

``plant`` and ``hardest`` are the weak places and meant to show. The measured filter's voltage is not given, so the page's stands just
below the spark, where the EPA says such filters generally run; and the model has no smoke slipping past and none knocked loose again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electrostatic_precipitator as engine

_EPA_URL = "https://www.epa.gov/sites/default/files/2020-07/documents/cs6ch3.pdf"
_EPA = "J. H. Turner and others, EPA Air Pollution Control Cost Manual, 6th ed., section 6, chapter 3, “Electrostatic Precipitators” (2002)"
_ARB_URL = "https://ww2.arb.ca.gov/sites/default/files/classic/research/apr/past/a9-119-30b.pdf"
_ARB = (
    "R. G. Patterson and others, Controls for Fine Particle Emissions from Industrial Sources in California, "
    "California Air Resources Board (1982)"
)
_SPARK = Source(
    cite=f"{_EPA}, §3.1.4.1, equation 3.5",
    url=_EPA_URL,
    quote=(
        "This field would be reached at a voltage of, for example, 35,000 V for a plate-wire spacing of 11.4 cm (4.5 in.) at a "
        "temperature of 149°C (300°F). The ESP will generally operate near this voltage in the absence of back corona."
    ),
)
_ONSET = Source(
    cite=f"{_EPA}, §3.1.4.1, equations 3.1 and 3.2",
    url=_EPA_URL,
    quote=(
        "Ec = 3.126 × 10^6 dr [1 + 0.0301 (dr/rw)^0.5] … The field required to produce “tuft” corona, the form found in full-scale "
        "ESPs, is 0.6 times the value of Ec. … Vc = Ec rw ln(d/rw)"
    ),
)
_WIRE = Source(
    cite=f"{_ARB}, section 5, table 5.5.2-1",
    url=_ARB_URL,
    quote="Discharge electrode = 2.7 mm dia; conventional helical type",
)
_CHARGE = Source(
    cite=f"{_ARB}, section 5, equation 5.6.1-1",
    url=_ARB_URL,
    quote=(
        "Pontius et al. (1977) have shown that the following approximation for the charge on a particle agrees with experimental "
        "data and detailed theory fairly well."
    ),
)
_BOTH = Source(
    cite=f"{_EPA}, §3.1.4.2, equations 3.10 and 3.12",
    url=_EPA_URL,
    quote=(
        "qs = 12π ∈ r² E … It has been found empirically that a very good approximation to the measured charge is given by the sum "
        "of the charges predicted by Equations 3.7 and 3.9 independently of one another"
    ),
)
_DEUTSCH = Source(
    cite=f"{_ARB}, section 5, equation 5.6.2-1",
    url=_ARB_URL,
    quote=(
        "Particle collection in an ESP is given by the Deutsch-Andersen equation: Ptd = exp [-wpAc/QG] … For each time increment, the "
        "particle charge, particle migration velocity, and particle penetration through the increment are calculated"
    ),
)
_HARDEST = Source(
    cite=f"{_EPA}, §3.1.4.3",
    url=_EPA_URL,
    quote="For a given electric field, this velocity is usually at a minimum for particles of about 0.5 µm diameter.",
)
_RANGE = Source(
    cite=f"{_ARB}, section 5.1",
    url=_ARB_URL,
    quote=(
        "There is no theoretical limit to the particle size which can be collected, although the efficiency generally reaches a "
        "minimum between particle diameters of 0.1 to 1.0 µm."
    ),
)
_PLANT = Source(
    cite=f"{_ARB}, section 5, figure 5.1-1, read off the curve: about 91 % at 0.4 µm",
    url=_ARB_URL,
    quote=(
        "Fractional efficiencies for a cold-side electrostatic precipitator with the operating parameters as indicated, installed "
        "on a pulverized coal boiler. … TEMPERATURE - 160°C (320°F) SCA = 70 m²/(m³/s)"
    ),
)

#: The page's settings: what the sources give stands in each case.
_PAGE: dict[str, float | str] = {"power": "on", "kilovolts": 30.0, "grain_um": 3.0, "plates_m": 8.0, "speed_m_s": 1.0}
_EPS, _E, _K, _T, _GAP = 8.854e-12, 1.602176634e-19, 1.380649e-23, 422.0, 0.114


def _onset_kv() -> float:
    density, wire = 293.0 / _T, 0.0027 / 2
    field = 0.6 * 3.126e6 * density * (1 + 0.0301 * (density / wire) ** 0.5)
    return field * wire * math.log(4 / math.pi * _GAP / wire) / 1000


def _charges(d: float, t: float) -> float:
    """The report's equation as it stands there, its (K − 1)/(K + 2) being 1 for a grain that conducts."""
    field = 30e3 / _GAP
    mobility = 1.1e-6 * _T
    speed = 25.72 * _T**0.5
    nt = 4.12e-32 * field**5 / (_E * mobility * field) * t
    c1, c2 = 4 * _EPS / _E, _K / _E
    driven = mobility * d * field * nt / (2 * (mobility * nt + c1)) * 3
    strayed = c2 * _T * math.log(d * speed * nt / (2 * c1 * c2 * _T) + 1)
    return math.pi * d / 2 * c1 * (driven + strayed)


def _steps() -> float:
    """3 µm smoke, 8 s between the plates at 30 kV, walked in 20,000 steps, each at the drift of its middle, in per cent."""
    d, steps = 3e-6, 20_000
    dt, left = 8.0 / steps, 1.0
    viscosity = 1.72e-5 * (_T / 273) ** 0.71
    free = viscosity / 101_325 * (math.pi * 287.05 * _T / 2) ** 0.5
    slip = 1 + 2 * (1.26 + 0.40 * math.exp(-1.10 * d / (2 * free))) * free / d
    for k in range(steps):
        pull = _charges(d, (k + 0.5) * dt) * _E * (30e3 / _GAP / 1.75)
        left *= math.exp(-pull * slip / (3 * math.pi * viscosity * d) * dt / _GAP)
    return 100 * left


CASES: tuple[Case, ...] = (
    Case(
        key="spark",
        unit="kV",
        expected=lambda: 35.0,
        measured=lambda: engine.figures(engine.Setup(on=True)).spark_kv,
        # The source gives its example in whole kilovolts and its temperature as 149 °C or 300 °F.
        tolerance=0.001,
        sources=(_SPARK,),
        setting=_PAGE | {"kilovolts": 35.0},
    ),
    Case(
        key="onset",
        unit="kV",
        # A wire of 2.7 mm, 11.4 cm from the plate, at 422 K: 13.8 kV.
        expected=_onset_kv,
        measured=lambda: engine.figures(engine.Setup(on=True)).onset_kv,
        tolerance=1e-9,
        sources=(_ONSET, _WIRE),
        derived=True,
        setting=_PAGE | {"kilovolts": 14.0},
    ),
    Case(
        key="charge",
        unit="",
        # 0.3 µm, 8 s at 30 kV: 32.3 elementary charges.
        expected=lambda: _charges(0.3e-6, 8.0),
        measured=lambda: engine.figures(engine.Setup(on=True, grain_um=0.3)).charges,
        tolerance=1e-9,
        sources=(_CHARGE, _BOTH),
        derived=True,
        setting=_PAGE | {"grain_um": 0.3},
    ),
    Case(
        key="steps",
        unit="%",
        expected=_steps,
        measured=lambda: 100 * engine.figures(engine.Setup(on=True)).escaped,
        tolerance=1e-6,
        sources=(_DEUTSCH,),
        derived=True,
        setting=_PAGE,
    ),
    Case(
        key="hardest",
        unit="µm",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Setup(on=True)).worst_um or 0.0,
        # The source's "usually … about"; the other one has the size anywhere from 0.1 to 1 µm.
        tolerance=0.45,
        sources=(_HARDEST, _RANGE),
        setting=_PAGE | {"grain_um": 0.29},
    ),
    Case(
        key="plant",
        unit="%",
        expected=lambda: 91.0,
        measured=lambda: 100 - 100 * engine.figures(engine.Setup(on=True, kilovolts=35.0, grain_um=0.4)).escaped,
        # A curve read off a figure, at a voltage that is not given; the page's plates have the filter's area, 70 s/m.
        tolerance=0.1,
        sources=(_PLANT, _SPARK),
        setting=_PAGE | {"kilovolts": 35.0, "grain_um": 0.4},
    ),
)
