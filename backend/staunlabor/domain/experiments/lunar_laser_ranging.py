"""A mirror on the Moon: a laser pulse there and back, how many of its photons are left, and how well they tell the distance.

A telescope on Earth sends short green pulses at an array of corner prisms on the Moon, which send light back to where it came
from. The time of the round trip gives the distance. After APOLLO, the station at Apache Point, as T. W. Murphy describes it:
"Lunar laser ranging: the millimeter challenge", Rep. Prog. Phys. 76, 076901 (2013), arXiv:1309.6294 (below: M13), and Murphy
et al., "The Apache Point Observatory Lunar Laser-ranging Operation: Instrument Description and First Detections", PASP 120,
20 (2008), arXiv:0710.0890 (M08).

**The time** is ``t = 2d/c``. ``d`` stands for the way from the telescope to the mirror; its range is that of the distance
between the centres (M13 §1.2), from which the two radii, up to 8100 km together, are not taken off.

**The way there.** The air spreads the beam to an angle ``θ`` of about an arcsecond, so on the Moon it lights a spot ``θd``
wide. The mirrors are discs of the diameter ``D``, ``n`` of them, and catch ``n·(D/θd)²`` of the photons: 4·10⁻⁸ for the 100
prisms of Apollo 11 (M13 §1.3).

**The way back.** Diffraction at each prism spreads the light again. In its middle the irradiance is 0.15 times that of an
even spot of the angle ``λ/D`` (M13 §1.3), so a telescope of the diameter ``a`` catches ``0.15·(aD/λd)²`` of what the mirrors
send back: 5·10⁻⁹ for one metre. The spot on Earth is given by M13's effective 7.5 arcseconds.

**What is counted.** Mirrors, air, filters and detector let ``PASSED`` = 0.5 % through: M13 §1.3 has 2·10⁻¹⁶ for the
geometry and "in the range of 10⁻¹⁸" for all of it. Old mirrors send back a tenth of what they should, most likely for dust
(M13 §1.3, §4.2). Both are orders of magnitude, and so is every number of counted photons.

**Without a mirror** the ground scatters the whole spot's light. By the definition of the geometric albedo ``p`` a telescope in
the light's direction gets ``p·a²/(4d²)`` of it, whatever the spot's size (derived).

**The error.** One photon tells the distance to ``σ₁ = √(σ_station² + σ_array²)``, 14 mm for the station (M13, table 1) and for
the array, which the Moon's rocking tilts, so that some prisms are nearer than others: 30 mm for Apollo 15 (M13 §1.3, "a typical
case"), 17 mm for Apollo 11 (one night's 265 ps full width in M08 §8). ``N`` photons give ``σ₁/√N``.

**What it leaves out.** That the return misses the telescope by some 2 km, as the Earth moves on during the trip (a factor of
0.6 to 0.8); stray light; that bad air also spreads the light in the telescope; that the mirrors return ten times less again at
full moon; the photons' chance: every number is an average. The error is the random one alone: the air's delay, the Earth's
tides and the Moon's own motion are other work.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Target = Literal["apollo15", "apollo11", "ground"]
Prisms = Literal["dusty", "clean"]

#: The speed of light, m/s, and Planck's constant, J·s; both exact.
LIGHT_M_S = 299_792_458.0
PLANCK_J_S = 6.62607015e-34
#: The station: a pulse's energy, J, its colour, m, and the pulses a second (M08 §3.1).
PULSE_J = 0.115
WAVE_M = 532e-9
PULSES_PER_S = 20
#: The arrays: a prism's diameter, m, and how many there are (M13 §1.3).
PRISM_M = 0.038
PRISMS: dict[str, int] = {"apollo15": 300, "apollo11": 100}
#: The middle of a prism's returned beam against an even spot of the angle λ/D, and its effective width, arcseconds (M13 §1.3).
CENTRAL = 0.15
RETURN_ARCSEC = 7.5
#: What old mirrors still send back, of what new ones should (M13 §1.3).
DUST = 0.1
#: What the optics, the air and the detector let through, both ways together (from M13 §1.3's orders of magnitude).
PASSED = 0.005
#: The Moon's geometric albedo in visible light (Wikipedia, "Moon").
ALBEDO = 0.169
#: One photon's random error, mm one way: the station's, and each array's for its tilt.
STATION_MM = 14.0
ARRAY_MM: dict[str, float] = {"apollo15": 30.0, "apollo11": 17.0}

#: What the page's sliders reach: the distance, km, the beam's angle, arcseconds, the telescope's diameter, m.
DISTANCE_KM = (356_500.0, 406_700.0)
BEAM_ARCSEC = (0.5, 3.0)
TELESCOPE_M = (0.5, 4.0)


@dataclass(frozen=True)
class Link:
    target: Target = "apollo15"
    prisms: Prisms = "dusty"
    distance_km: float = 385_000.0
    beam_arcsec: float = 1.0
    telescope_m: float = 3.5

    def __post_init__(self) -> None:
        if self.target not in ("apollo15", "apollo11", "ground"):
            raise ValueError("the target is Apollo 15's array, Apollo 11's or the ground")
        if self.prisms not in ("dusty", "clean"):
            raise ValueError("the prisms are dusty or clean")
        for value, (low, high), says in (
            (self.distance_km, DISTANCE_KM, "the Moon is 356,500 to 406,700 km away"),
            (self.beam_arcsec, BEAM_ARCSEC, "the beam is 0.5 to 3 arcseconds wide"),
            (self.telescope_m, TELESCOPE_M, "the telescope is 0.5 to 4 m wide"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)


def _spot_m(arcsec: float, distance_m: float) -> float:
    return math.radians(arcsec / 3600) * distance_m


@dataclass(frozen=True)
class LinkFigures:
    #: There and back, s.
    trip_s: float
    #: How wide the light's spot is on the Moon, and on Earth when it comes back, km; None where the ground scatters it all over.
    beam_km: float
    return_km: float | None
    #: A pulse's photons, on average: sent, meeting the target, back in the telescope, counted.
    fired: float
    hit: float
    caught: float
    counted: float
    #: Of so many photons sent one is counted.
    one_in: float
    per_second: float
    #: One photon's random error, one way, and how long it takes until the average is good to 1 cm and 1 mm; None for the ground.
    single_mm: float | None
    cm_photons: float | None
    cm_seconds: float | None
    mm_seconds: float | None


def figures(link: Link) -> LinkFigures:
    """The page's numbers for ``link``."""
    d = link.distance_km * 1000
    beam_m = _spot_m(link.beam_arcsec, d)
    fired = PULSE_J * WAVE_M / (PLANCK_J_S * LIGHT_M_S)
    if link.target == "ground":
        hit = fired
        caught = fired * ALBEDO * (link.telescope_m / (2 * d)) ** 2
        single = None
    else:
        hit = fired * PRISMS[link.target] * (PRISM_M / beam_m) ** 2
        kept = DUST if link.prisms == "dusty" else 1.0
        caught = hit * kept * CENTRAL * (link.telescope_m * PRISM_M / (WAVE_M * d)) ** 2
        single = math.hypot(STATION_MM, ARRAY_MM[link.target])
    counted = caught * PASSED
    per_second = counted * PULSES_PER_S
    return LinkFigures(
        trip_s=2 * d / LIGHT_M_S,
        beam_km=beam_m / 1000,
        return_km=None if single is None else _spot_m(RETURN_ARCSEC, d) / 1000,
        fired=fired,
        hit=hit,
        caught=caught,
        counted=counted,
        one_in=fired / counted,
        per_second=per_second,
        single_mm=single,
        cm_photons=None if single is None else (single / 10) ** 2,
        cm_seconds=None if single is None else (single / 10) ** 2 / per_second,
        mm_seconds=None if single is None else single**2 / per_second,
    )


@dataclass(frozen=True)
class Tally:
    #: Pulses whose light is back, the photons counted of them on average, and the average distance's random error, mm: None
    #: before the first whole photon, and for the ground.
    pulses: int
    photons: float
    error_mm: float | None


def tally(f: LinkFigures, seconds: float) -> Tally:
    """What has been counted ``seconds`` after the first pulse left."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is a number, naught or more")
    # A hair more, so that an echo due just now is not lost to rounding.
    pulses = 0 if seconds < f.trip_s else math.floor((seconds - f.trip_s) * PULSES_PER_S + 1e-9) + 1
    photons = pulses * f.counted
    error = None if f.single_mm is None or photons < 1 else f.single_mm / math.sqrt(photons)
    return Tally(pulses, photons, error)
