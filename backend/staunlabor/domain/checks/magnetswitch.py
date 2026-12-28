"""Switching a permanent magnet off, checked: what a tesla costs across a millimetre, the pull of a field at 1.6 T, nothing left at
off, a quarter of the pull half way (derived), where the turning is hardest (derived), and the work on the plate, in the air and
of tearing the plate off (derived).

What is measured is the engine's :func:`switchable_magnet.figures`, which the browser port (``simulate/magnetswitch.ts``) is held to.
No case holds the pull itself to a measured device: the makers and the papers do not give all measures of one.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import switchable_magnet as engine

_ELECTROMAGNET = "https://en.wikipedia.org/wiki/Electromagnet"
_CIRCUIT = "https://en.wikipedia.org/wiki/Magnetic_circuit"
_GAP = Source(
    cite="Wikipedia, “Electromagnet”, Magnetic circuit",
    url=_ELECTROMAGNET,
    quote="Given an air gap of 1mm, a magnetomotive force of about 796 ampere-turns is required to produce a magnetic field of 1 T.",
)
_PRESSURE = Source(
    cite="Wikipedia, “Electromagnet”, Force exerted by magnetic field",
    url=_ELECTROMAGNET,
    quote="The 1.6 T limit on the field previously mentioned sets a limit on the maximum force per unit core area, or magnetic "
    "pressure, an iron-core electromagnet can exert; roughly: F/A = (B_sat)²/(2μ₀) ≈ 1000 kPa",
)
_SHUNT = Source(
    cite="F. Kocijan and P. J. Underwood, European patent EP 1 243 006 B1, “Switchable permanent magnetic device”",
    url="https://patents.google.com/patent/EP1243006B1/en",
    quote="the first and second magnets act as an internal active magnetic shunt and as a result the external magnetic field strength "
    "from the device is quite low.",
)
_ROCHAT = Source(
    cite="F. Rochat and others, “Design of Magnetic Switchable Device (MSD) and applications in climbing robot”, CLAWAR 2010, § 1.1, on "
    "a device with one magnet",
    url="https://infoscience.epfl.ch/record/151772",
    quote="It is the highest if you activate the system in the air, and the lowest if you have a ferromagnetic plate in direct contact.",
)
_SUM = Source(
    cite="Wikipedia, “Magnetic circuit”, Circuit laws",
    url=_CIRCUIT,
    quote="the sum of magnetic fluxes Φ1, Φ2, ... into any node is always zero",
)
_RELUCTANCE = Source(
    cite="Wikipedia, “Magnetic circuit”, Reluctance (ℛ = l/(μ·A))",
    url=_CIRCUIT,
    quote="The reluctance of a magnetically uniform magnetic circuit element can be calculated as",
)
_FORCE = Source(cite="Wikipedia, “Electromagnet”, eq. 2", url=_ELECTROMAGNET, quote="F = B²A/(2μ₀)")

_ON = engine.Setup()
_HALF = replace(_ON, angle_deg=90.0)
_OFF = replace(_ON, angle_deg=180.0)
_HARDEST = replace(_ON, angle_deg=60.0)
_MILLIMETRE = replace(_ON, gap_mm=0.5)
_FAR = replace(_ON, gap_mm=3.0)
#: Steps of the sum that tears the plate off.
_STEPS = 2000


def _pressure_kpa() -> float:
    """The pull on a square metre of pole at 1.6 T, from the page's pull and field."""
    f = engine.figures(_ON)
    return f.pull_n / (2 * f.face_m2) * (1.6 / f.gap_t) ** 2 / 1000


def _hardest_mnm() -> float:
    """Φ²/P · sin 60° · (1 + cos 60°) from the page's stated measures: 1.2 T, magnets of 20 x 10 mm, a block of 36 mm, slits of 4 mm, gaps of 0.2 mm."""
    flux = 1.2 * 0.020 * 0.010
    mu0 = 4e-7 * math.pi
    # Two magnets, a round disc as long as on average; two slits, 10 mm high and 16 mm wide; two gaps in a row before half a pole face.
    magnets = 2 * 1.05 * mu0 * 0.020 * 0.010 / (math.pi / 4 * 0.020)
    slits = 2 * mu0 * 0.010 * 0.016 / 0.004
    face = (0.036**2 - math.pi * 0.010**2 - 0.016 * 0.004) / 2
    gaps = mu0 * face / (2 * 0.0002)
    return 1000 * flux**2 / (magnets + slits + gaps) * 3 * math.sqrt(3) / 4


def _torn_j() -> float:
    """The work of pulling the plate from 0.2 to 3 mm, added up from the pull (Simpson)."""
    step = (_FAR.gap_mm - _ON.gap_mm) / _STEPS
    pulls = [engine.figures(replace(_ON, gap_mm=min(3.0, _ON.gap_mm + k * step))).pull_n for k in range(_STEPS + 1)]
    return (pulls[0] + pulls[-1] + 4 * sum(pulls[1:-1:2]) + 2 * sum(pulls[2:-1:2])) * step / 3 / 1000


CASES: tuple[Case, ...] = (
    Case(
        key="gap",
        unit="A",
        expected=lambda: 796.0,
        measured=lambda: engine.figures(_MILLIMETRE).drop_a / engine.figures(_MILLIMETRE).gap_t,
        # The source rounds: 795.8.
        tolerance=0.001,
        sources=(_GAP,),
        setting=asdict(_MILLIMETRE),
    ),
    Case(
        key="pressure",
        unit="kPa",
        expected=lambda: 1000.0,
        measured=_pressure_kpa,
        # "Roughly": 1018.6.
        tolerance=0.02,
        sources=(_PRESSURE,),
        setting=asdict(_ON),
    ),
    Case(
        key="off",
        unit="N",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_OFF).pull_n,
        # The source says "quite low"; two equal magnets leave nothing.
        tolerance=1e-9,
        sources=(_SHUNT, _SUM),
        derived=True,
        setting=asdict(_OFF),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 25.0,
        measured=lambda: 100 * engine.figures(_HALF).pull_n / engine.figures(_HALF).most_pull_n,
        tolerance=1e-6,
        sources=(_SUM, _FORCE),
        derived=True,
        setting=asdict(_HALF),
    ),
    Case(
        key="hardest",
        unit="mN·m",
        expected=_hardest_mnm,
        measured=lambda: 1000 * engine.figures(_HARDEST).moment_nm,
        tolerance=1e-6,
        sources=(_RELUCTANCE, _ROCHAT),
        derived=True,
        setting=asdict(_HARDEST),
    ),
    Case(
        key="balance",
        unit="mJ",
        expected=lambda: 1000 * _torn_j(),
        measured=lambda: 1000 * (engine.figures(_FAR).work_j - engine.figures(_ON).work_j),
        tolerance=1e-6,
        sources=(_FORCE,),
        derived=True,
        setting=asdict(_ON),
    ),
)
