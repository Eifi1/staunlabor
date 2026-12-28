"""Head-on counts for more (the page ``collider``): what a collision of two protons leaves for making new particles, when one of them rests
and when both come head-on.

**The account** (:func:`figures`). In every collision energy and momentum are both kept. Where one proton rests, the other brings momentum,
and whatever comes out has to carry it on: that motion is lost for new particles. Seen from where the two have no momentum together, the
total energy is ``E_cm = √(m₁² + m₂² + 2E₁m₂)`` for a target at rest (Particle Data Group 2024, "Kinematics", eq. 49.3) and ``2E`` for two
equal beams head-on ("Accelerator Physics of Colliders", 31.1). As the two protons, or two particles as heavy, are still there afterwards,
what is free is ``E_cm − 2mc²``: ``√(2T·mc² + 4(mc²)²) − 2mc²`` for the one at rest, ``T`` being the kinetic energy (Wikipedia,
"Oh-My-God particle", has it so), and ``2T`` head-on. Turned round (:func:`beam_for`): ``T = W²/(2mc²) + 2W`` and ``T = W/2``.

**The picture** (:func:`tracks`). Twelve fragments as fast as light leave evenly in all directions of the drawing's plane, as seen from
where the two protons have no momentum together. In the laboratory that place moves with ``β = √(T/(T + 2mc²))`` if one proton rested,
and the directions close up: ``tan θ = sin θ'/(γ(cos θ' + β))``. Half of them lie within ``tan θ = 1/(γβ)`` of the beam.

**How rarely they meet** (:func:`lhc_meetings`). ``R = L·σ`` ("Accelerator Physics of Colliders", eq. 31.2, per second), with the LHC's
luminosity and bunches in its third run and the cross-section ATLAS measured at 13 TeV.

**Left out:** that a proton is made of quarks and gluons, of which one from each side brings only a part of the energy; how likely a
particle is made once there is energy enough; that real fragments mostly keep close to the two beams; the crossing angle.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A proton's rest energy, GeV: CODATA 2022 (NIST).
REST_GEV = 0.93827208943
#: What two protons can make besides themselves, by its rest energy, GeV, the lightest first (Particle Data Group 2024): a neutral pion, a
#: proton with its antiproton, a J/psi, a Z, a Higgs boson.
MADE_GEV: dict[str, float] = {
    "pion": 0.1349768,
    "antiproton": 2 * REST_GEV,
    "jpsi": 3.0969,
    "z": 91.188,
    "higgs": 125.2,
}
WAYS = ("resting", "headon")
#: The page's ends: the kinetic energy of each proton that moves, GeV.
BEAM_GEV = (0.1, 10_000.0)
#: The fragments the picture draws.
TRACKS = 12
#: The LHC's third run: luminosity, cm⁻²s⁻¹, the bunches of one beam that meet others, and rounds a second.
LUMINOSITY = 2e34
BUNCHES = 2452
ROUNDS_S = 11_245
#: Protons' inelastic cross-section at 13 TeV, cm²: 78.1 mb (ATLAS 2016).
CROSS_CM2 = 78.1e-27


def _way(way: str) -> None:
    if way not in WAYS:
        raise ValueError("the other proton rests or comes head-on")


@dataclass(frozen=True)
class Setup:
    """One collision: whether the other proton rests or comes head-on, and the kinetic energy, GeV, of each that moves."""

    way: str = "resting"
    beam_gev: float = 6800.0

    def __post_init__(self) -> None:
        _way(self.way)
        if not (math.isfinite(self.beam_gev) and BEAM_GEV[0] <= self.beam_gev <= BEAM_GEV[1]):
            raise ValueError(f"beam_gev must be {BEAM_GEV[0]:g} to {BEAM_GEV[1]:g}")


@dataclass(frozen=True)
class CollisionFigures:
    #: The energy given to the protons, what of it is free for new particles, and what flies on as motion of the whole, GeV.
    given_gev: float
    free_gev: float
    onward_gev: float
    #: The free part, %.
    share_pct: float
    #: What is free at the same energy per proton if the other one rests, and head-on, GeV.
    resting_gev: float
    headon_gev: float
    #: The kinetic energy per moving proton that would leave as much free the other way, GeV.
    rival_gev: float
    #: Half of the drawn fragments lie within this angle of the beam, degrees.
    half_deg: float
    #: How many of ``MADE_GEV``, from the lightest, there is energy for.
    made: int


def free_gev(way: str, beam_gev: float) -> float:
    """The energy free for new particles, GeV."""
    _way(way)
    if way == "headon":
        return 2 * beam_gev
    # √(2Tm + 4m²) − 2m, written so that a small T loses no digits.
    twice = 2 * beam_gev * REST_GEV
    return twice / (math.sqrt(twice + 4 * REST_GEV**2) + 2 * REST_GEV)


def beam_for(way: str, wanted_gev: float) -> float:
    """The kinetic energy, GeV, each moving proton needs so that ``wanted_gev`` is free."""
    _way(way)
    if not (math.isfinite(wanted_gev) and wanted_gev > 0):
        raise ValueError("the energy wanted must be above naught")
    if way == "headon":
        return wanted_gev / 2
    return wanted_gev**2 / (2 * REST_GEV) + 2 * wanted_gev


def _motion(setup: Setup) -> tuple[float, float]:
    """The common motion's ``β`` and ``γ``."""
    if setup.way == "headon":
        return 0.0, 1.0
    with_rest = setup.beam_gev + 2 * REST_GEV
    return math.sqrt(setup.beam_gev / with_rest), math.sqrt(with_rest / (2 * REST_GEV))


def tracks(setup: Setup) -> list[float]:
    """The directions of the drawn fragments in the laboratory, degrees from the beam, −180 to 180."""
    beta, gamma = _motion(setup)
    angles = [2 * math.pi * (i + 0.5) / TRACKS for i in range(TRACKS)]
    return [math.degrees(math.atan2(math.sin(a), gamma * (math.cos(a) + beta))) for a in angles]


def figures(setup: Setup) -> CollisionFigures:
    """Everything the page says of one collision."""
    headon = setup.way == "headon"
    given = 2 * setup.beam_gev if headon else setup.beam_gev
    free = free_gev(setup.way, setup.beam_gev)
    beta, gamma = _motion(setup)
    return CollisionFigures(
        given_gev=given,
        free_gev=free,
        onward_gev=given - free,
        share_pct=100 * free / given,
        resting_gev=free_gev("resting", setup.beam_gev),
        headon_gev=free_gev("headon", setup.beam_gev),
        rival_gev=beam_for("resting" if headon else "headon", free),
        half_deg=math.degrees(math.atan2(1, gamma * beta)),
        made=sum(rest <= free for rest in MADE_GEV.values()),
    )


def lhc_meetings() -> tuple[float, float]:
    """The LHC's collisions in one of its two large detectors: per second, and each time two bunches cross."""
    per_s = LUMINOSITY * CROSS_CM2
    return per_s, per_s / (BUNCHES * ROUNDS_S)
