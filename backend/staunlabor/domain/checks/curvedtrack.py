"""The track bends, checked: the bend of a positron of 63 MeV/c by the Particle Data Group's rule; a proton's reach in air and what
2 mm of lead take from one, by NIST's tables; a muon's least loss in lead; the reach of a proton bent as Anderson's
positron was; and an electron's loss in lead, integrated in small steps (derived).

NIST's tables were read from the database's answers of 2026-12-26. Its range is the "CSDA range": the length of the path, as here.
Anderson's paper of 1933 stands behind the publisher's bot check and was not read; his Nobel lecture has the same photograph.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import magnetic_track as engine

_PDG_PASSAGE = "https://pdg.lbl.gov/2024/reviews/rpp2024-rev-passage-particles-matter.pdf"
_PSTAR = "https://physics.nist.gov/PhysRefData/Star/Text/PSTAR.html"
_LECTURE = "https://www.nobelprize.org/uploads/2018/06/anderson-lecture.pdf"
_LECTURE_CITE = "C. D. Anderson, “The production and properties of positrons”, Nobel lecture, 12 December 1936"

_RULE = Source(
    cite="Particle Data Group, “Particle detectors at accelerators” (2024), §35.13, eq. 35.59",
    url="https://pdg.lbl.gov/2024/reviews/rpp2024-rev-particle-detectors-accel.pdf",
    quote="The trajectory of a particle with momentum p (in GeV/c) and charge ze in a constant magnetic field B is a helix, with radius of "
    "curvature R and pitch angle λ. The radius of curvature and momentum component perpendicular to B are related by "
    "p cos λ = 0.3 z B R, where B is in tesla and R is in meters.",
)
_PHOTO = Source(
    cite=f"{_LECTURE_CITE}, Fig. 1",
    url=_LECTURE,
    quote="A 63 million electron-volt positron passing through a 6 mm lead plate and emerging with an energy of 23 million "
    "electron-volts. The length of this latter path is at least ten times greater than the possible length of a proton track of this "
    "curvature. (Magnetic field 15,000 gauss.)",
)
_REACH = Source(
    cite=f"{_LECTURE_CITE}, p. 366",
    url=_LECTURE,
    quote="A proton of the curvature shown after it emerges from the plate would have an energy of 200,000 electron-volts, and according "
    "to previously well-established experimental data would have a range of only 5 mm whereas the observed range was greater than 50 mm.",
)
_NIST_AIR = Source(
    cite="NIST, PSTAR database, air (dry, near sea level): kinetic energy (MeV), CSDA range (g/cm²)",
    url=_PSTAR,
    quote="2.820E-01 … 4.870E-04; 2.100E+00 … 9.535E-03",
)
_NIST_LEAD = Source(
    cite="NIST, PSTAR database, lead: kinetic energy (MeV), CSDA range (g/cm²)",
    url=_PSTAR,
    quote="3.500E+01 … 2.763E+00; 5.000E+01 … 5.057E+00",
)
_AIR = Source(
    cite="Particle Data Group, “Atomic and nuclear properties of air (dry, 1 atm)” (2024)",
    url="https://pdg.lbl.gov/2024/AtomicNuclearProperties/HTML/air_dry_1_atm.html",
    quote="Density (20° C, 1 atm) 1.205E-03 g cm-3",
)
_LEAD = Source(
    cite="Particle Data Group, “Atomic and nuclear properties of lead (Pb)” (2024)",
    url="https://pdg.lbl.gov/2024/AtomicNuclearProperties/HTML/lead_Pb.html",
    quote="Density 11.35 g cm-3 … Minimum ionization 1.122 MeV g-1 cm2, 12.74 MeV cm-1 … Radiation length 6.37 g cm-2, 0.5612 cm … "
    "Critical energy 7.43 MeV (for e-), 7.16 MeV (for e+)",
)
_LEAST = Source(
    cite="Particle Data Group, “Passage of particles through matter” (2024), §34.2.3",
    url=_PDG_PASSAGE,
    quote="The stopping power functions are characterized by broad minima whose position drops from βγ = 3.5 to 3.0 as Z goes from 7 to 100.",
)
_ROSSI = Source(
    cite="Particle Data Group, “Passage of particles through matter” (2024), §34.4.4",
    url=_PDG_PASSAGE,
    quote="that of Rossi, who defines the critical energy as the energy at which the ionization loss per radiation length is equal to the "
    "electron energy. Equivalently, it is the same as the first definition with the approximation |dE/dx|brems ≈ E/X0.",
)

_PROTON = 938.272
_MUON = 105.658
_AIR_G_CM3 = 1.205e-3
_LEAD_G_CM3 = 11.35


def _momentum(mass: float, energy: float) -> float:
    """``pc`` for a kinetic energy, both in MeV: ``√((T + m)² − m²)``."""
    return math.sqrt((energy + mass) ** 2 - mass**2)


#: The lead that brings NIST's proton from 50 to 35 MeV: the difference of the two ranges, 2.02 mm.
_LEAD_MM = 10 * (5.057 - 2.763) / _LEAD_G_CM3
#: The lead that leaves this model's positron Anderson's 23 MeV/c: 4.74 mm.
_THINNER_MM = 4.738


def _setting(particle: str, momentum: float, plate: float) -> dict[str, float | str]:
    return {
        "particle": particle,
        "charge": 1.0,
        "way": "below",
        "momentum_mev": momentum,
        "field_t": 1.5,
        "plate_mm": plate,
    }


def _figures(particle: str, momentum: float, plate: float) -> engine.CurvedtrackFigures:
    return engine.figures(engine.Setup(particle=particle, momentum_mev=momentum, plate_mm=plate))


def _behind(particle: str, momentum: float, plate: float) -> engine.State:
    after = _figures(particle, momentum, plate).after
    if after is None:
        raise ValueError("the plate stops it")
    return after


def _positron_left() -> float:
    """``dE/dx = −(E + 7.16)/0.5612`` through 6 mm of lead in 100 000 middle steps, from 63 MeV/c; the kinetic energy left."""
    rest, critical, steps = 0.510999, 7.16, 100_000
    energy, step = math.hypot(63.0, rest), 0.6 / 100_000
    for _ in range(steps):
        middle = energy - (energy + critical) / 0.5612 * step / 2
        energy -= (middle + critical) / 0.5612 * step
    return energy - rest


CASES: tuple[Case, ...] = (
    Case(
        key="bend",
        unit="cm",
        # 0.063/(0.3 · 1.5) m = 14.0 cm.
        expected=lambda: 100 * 0.063 / (0.3 * 1.5),
        measured=lambda: _figures("electron", 63.0, 6.0).before.radius_cm,
        # The source's 0.3 is 0.29979 rounded.
        tolerance=0.001,
        sources=(_RULE, _PHOTO),
        setting=_setting("electron", 63.0, 6.0),
    ),
    Case(
        key="reach",
        unit="cm",
        # 9.535e-3/1.205e-3 = 7.91 cm; the page has 7.60.
        expected=lambda: 9.535e-3 / _AIR_G_CM3,
        measured=lambda: _figures("proton", _momentum(_PROTON, 2.1), 0.0).proton_range_cm,
        tolerance=0.05,
        sources=(_NIST_AIR, _AIR),
        setting=_setting("proton", _momentum(_PROTON, 2.1), 0.0),
    ),
    Case(
        key="same_bend",
        unit="cm",
        # 23 MeV/c is a proton of 0.282 MeV: 4.870e-4/1.205e-3 = 0.404 cm; the page has 0.378.
        expected=lambda: 4.870e-4 / _AIR_G_CM3,
        measured=lambda: _figures("electron", 63.0, _THINNER_MM).proton_range_cm,
        tolerance=0.07,
        sources=(_REACH, _NIST_AIR, _AIR),
        setting=_setting("electron", 63.0, _THINNER_MM),
    ),
    Case(
        key="lead",
        unit="MeV",
        # NIST's ranges at 50 and 35 MeV differ by 2.294 g/cm²; the page has 34.6 MeV behind so much lead.
        expected=lambda: 35.0,
        measured=lambda: _behind("proton", _momentum(_PROTON, 50.0), _LEAD_MM).kinetic_mev,
        tolerance=0.02,
        sources=(_NIST_LEAD, _LEAD),
        setting=_setting("proton", _momentum(_PROTON, 50.0), _LEAD_MM),
    ),
    Case(
        key="least",
        unit="MeV",
        # βγ = 3.1 is 327.5 MeV/c for a muon: 12.74 MeV/cm · 0.2 cm = 2.55 MeV.
        expected=lambda: 12.74 * 0.2,
        measured=lambda: _figures("muon", 3.1 * _MUON, 2.0).lost_mev,
        # The page leaves out the density term, so it is a hundredth high.
        tolerance=0.02,
        sources=(_LEAD, _LEAST),
        setting=_setting("muon", 3.1 * _MUON, 2.0),
    ),
    Case(
        key="radiated",
        unit="MeV",
        # (63.0 + 7.16)·e^(−0.6/0.5612) − 7.16 = 16.9 MeV in all, 16.4 without the rest energy.
        expected=_positron_left,
        measured=lambda: _behind("electron", 63.0, 6.0).kinetic_mev,
        tolerance=1e-6,
        sources=(_ROSSI, _LEAD),
        derived=True,
        setting=_setting("electron", 63.0, 6.0),
    ),
)
