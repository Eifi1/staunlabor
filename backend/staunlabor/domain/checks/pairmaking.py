"""Matter out of light, checked: the wave of a photon that has just enough energy; the mean energy a particle gets; the bend of the positron in
Anderson's photograph; the pairs in a centimetre of lead by NIST's table, at an energy the page does not hold; the theory of the 1930s for aluminium;
and the push the nucleus has to take (derived).

J. H. Hubbell's history of pair production (2006) stands behind an access check at Zenodo and was not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pair_production as engine

_WIKI = "https://en.wikipedia.org/wiki/Pair_production"
_THRESHOLD = Source(
    cite="English Wikipedia, “Pair production”, section “Photon to electron and positron”",
    url=_WIKI,
    quote="The photon must have higher energy than the sum of the rest mass energies of an electron and positron (2 × 511 keV = 1.022 MeV, "
    "resulting in a photon wavelength of 1.2132 pm) for the production to occur.",
)
_MEAN = Source(
    cite="English Wikipedia, “Pair production”, section “Energy transfer”",
    url=_WIKI,
    quote="In general the electron and positron can be emitted with different kinetic energies, but the average transferred to each (ignoring "
    "the recoil of the nucleus) is ½(hν − 2mₑc²)",
)
_FREE = Source(
    cite="English Wikipedia, “Pair production”, section “Photon to electron and positron”",
    url=_WIKI,
    quote="The photon must be near a nucleus, or collide with another photon, in order to satisfy conservation of momentum, as an "
    "electron–positron pair produced in free space cannot satisfy conservation of both energy and momentum.",
)
_THALLIUM = Source(
    cite="A. L. Nichols, “²⁰⁸Tl – Comments on evaluation of decay data”, IAEA Nuclear Data Section",
    url="https://www-nds.iaea.org/act_ddl/data/Tl-208_com.pdf",
    quote="Both the 583.187 (2)- and 2614.511 (10)-keV gamma-ray energies were taken from 2000He14.",
)
_PHOTO = Source(
    cite="C. D. Anderson, “The production and properties of positrons”, Nobel lecture, 12 December 1936, Fig. 2",
    url="https://www.nobelprize.org/uploads/2018/06/anderson-lecture.pdf",
    quote="A positron of 0.82 million electron-volts ejected from a lead plate by gamma rays from ThC” passes through a 0.5 mm aluminium "
    "plate and emerges with an energy of 0.52 million electron-volts. (Magnetic field 430 gauss.)",
)
_RULE = Source(
    cite="Particle Data Group, “Particle detectors at accelerators” (2024), §35.13, eq. 35.59",
    url="https://pdg.lbl.gov/2024/reviews/rpp2024-rev-particle-detectors-accel.pdf",
    quote="The radius of curvature and momentum component perpendicular to B are related by p cos λ = 0.3 z B R, where B is in tesla and R is "
    "in meters.",
)
_XCOM = Source(
    cite="NIST, XCOM: Photon Cross Sections Database, lead: energy (MeV), pair production in nuclear and in electron field, total without "
    "coherent scattering (cm²/g)",
    url="https://physics.nist.gov/PhysRefData/Xcom/html/xcom1.html",
    quote="3.500E+00 … 1.465E-02 2.269E-05 … 4.168E-02",
)
_DENSITY = Source(
    cite="Particle Data Group, “Atomic and nuclear properties of lead (Pb)” (2024)",
    url="https://pdg.lbl.gov/2024/AtomicNuclearProperties/HTML/lead_Pb.html",
    quote="Density 11.35 g cm-3",
)
_BORN = Source(
    cite="English Wikipedia, “Gamma ray cross section”, section “Pair production (in nucleus field) cross section”, after L. C. Maximon, "
    "J. Res. Nat. Bur. Stand. 72B, 79 (1968)",
    url="https://en.wikipedia.org/wiki/Gamma_ray_cross_section",
    quote="The cross section for the pair production effect is usually described by the Maximon equation",
)

_LINE = 2.614
_REST = 0.510999
#: Anderson's positron as a share of what the line leaves for motion, %.
_ANDERSON_PCT = 100 * 0.82 / (_LINE - 2 * _REST)


def _setting(photon: float, share: float, field: float = 0.1, metal: str = "lead") -> dict[str, float | str]:
    return {"photon_mev": photon, "share_pct": share, "field_t": field, "metal": metal}


def _figures(photon: float, share: float, field: float = 0.1, metal: str = "lead") -> engine.PairFigures:
    return engine.figures(engine.Setup(photon, share, field, metal))


def _pair(photon: float, share: float, field: float = 0.1) -> engine.Pair:
    pair = _figures(photon, share, field).pair
    if pair is None:
        raise ValueError("no pair below 1.022 MeV")
    return pair


def _bent() -> float:
    """``r = p/(0.3·B)`` for 0.82 MeV at 0.043 T, cm."""
    return 100 * math.sqrt(0.82 * (0.82 + 2 * _REST)) / 1000 / (0.3 * 0.043)


def _maximon() -> float:
    """Maximon's series above ``k = 4`` for aluminium at the line, barn: ``Z²·α·r²`` = 169/137.036 · 0.0794079 b."""
    k = _LINE / _REST
    log, q = math.log(2 * k), 2 / k
    series = (
        28 / 9 * log
        - 218 / 27
        + q**2 * (6 * log - 7 / 2 + 2 / 3 * log**3 - log**2 - math.pi**2 / 3 * log + 2 * 1.2020569 + math.pi**2 / 6)
        - q**4 * (3 / 16 * log + 1 / 8)
        - q**6 * (29 / (9 * 256) * log - 77 / (27 * 512))
    )
    return 13**2 / 137.036 * 0.0794079 * series


CASES: tuple[Case, ...] = (
    Case(
        key="wave",
        unit="pm",
        expected=lambda: 1.2132,
        measured=lambda: _figures(1.022, 50.0).wavelength_pm,
        # The source rounds to four decimals.
        tolerance=1e-4,
        sources=(_THRESHOLD,),
        setting=_setting(1.022, 50.0),
    ),
    Case(
        key="mean",
        unit="MeV",
        # (2.614 − 1.022)/2 = 0.796 MeV.
        expected=lambda: (_LINE - 2 * 0.511) / 2,
        measured=lambda: _pair(_LINE, 50.0).positron.kinetic_mev,
        # 511 keV is rounded.
        tolerance=1e-4,
        sources=(_MEAN, _THALLIUM),
        setting=_setting(_LINE, 50.0),
    ),
    Case(
        key="photo",
        unit="cm",
        # 1.229 MeV/c: 0.001229/(0.3 · 0.043) m = 9.53 cm.
        expected=_bent,
        measured=lambda: _pair(_LINE, _ANDERSON_PCT, 0.043).positron.radius_cm,
        # The source's 0.3 is 0.29979 rounded.
        tolerance=0.001,
        sources=(_PHOTO, _RULE),
        setting=_setting(_LINE, _ANDERSON_PCT, 0.043),
    ),
    Case(
        key="table",
        unit="",
        # 1000·(1 − e^(−0.04168 · 11.35)) · 0.014673/0.04168 = 132.7; the page, between 3 and 4 MeV, 133.4.
        expected=lambda: 1000 * -math.expm1(-0.04168 * 11.35) * (1.465e-2 + 2.269e-5) / 0.04168,
        measured=lambda: _figures(3.5, 50.0).pairs_in_1000,
        tolerance=0.01,
        sources=(_XCOM, _DENSITY),
        setting=_setting(3.5, 50.0),
    ),
    Case(
        key="theory",
        unit="barn",
        expected=_maximon,
        measured=lambda: _figures(_LINE, 50.0, 0.1, "aluminium").barn,
        # The formula is an approximation for light atoms, without the pairs beside electrons.
        tolerance=0.02,
        sources=(_BORN, _THALLIUM),
        setting=_setting(_LINE, 50.0, 0.1, "aluminium"),
    ),
    Case(
        key="push",
        unit="MeV/c",
        # Each has 1.307 MeV in all: 2.614 − √(2.614² − 1.022²) = 0.208.
        expected=lambda: _LINE - math.sqrt(_LINE**2 - (2 * engine.REST_MEV) ** 2),
        measured=lambda: _pair(_LINE, 50.0).nucleus_momentum,
        tolerance=1e-6,
        sources=(_FREE, _THALLIUM),
        derived=True,
        setting=_setting(_LINE, 50.0),
    ),
)
