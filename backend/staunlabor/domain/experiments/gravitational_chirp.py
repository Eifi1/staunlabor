"""The tone of two black holes: two heavy bodies circle each other, lose energy
as gravitational waves, come closer, circle faster, and the wave's pitch climbs
to a chirp until they touch.

The exhibit is the wave the two LIGO detectors measured on 14 September 2015,
GW150914, and any other pair the reader sets. The wave swings as often a second
as an audible tone; it is far too weak to move an ear.

**The orbit** (:func:`separation_km`, :func:`wave_hz`). Two points on circles
round their common centre, by Kepler's law ``ω² = G·M/r³``. Turned by half a
turn the pair's mass is spread as before, so the wave swings twice a turn:
``f = ω/π`` (Cutler and Flanagan 1994, eq. 12 and after; LIGO and Virgo, *The
basic physics of the binary black hole merger GW150914*, 2017).

**The loss** (:func:`time_to_zero_s`). Einstein's quadrupole formula gives the
power radiated, and with Kepler's law ``df/dt = (96/5)·π^(8/3)·(G·Mc/c³)^(5/3)·
f^(11/3)``, in which the two masses stand only as the chirp mass ``Mc =
(m₁·m₂)^(3/5)/(m₁ + m₂)^(1/5)``. Solved, ``f^(−8/3)`` falls in a straight line,
``f^(−8/3) = (8π)^(8/3)/5·(G·Mc/c³)^(5/3)·(t_c − t)`` (the same paper, eqs. 7, 8).

**The strength** (:func:`strain`). ``h = 4/d·(G·Mc/c²)^(5/3)·(π·f/c)^(2/3)``:
the quadrupole formula ``h = 2/d·G/c⁴·d²Q/dt²`` (its eq. 4) for two points on a
circle, seen from above the orbit by a detector lying across the wave. That is
the most a pair can give: GW150914 is 2.5·10⁻²¹ at 150 Hz here, and 1.0·10⁻²¹ was
measured; that near the end the formula is rough, too. An arm of 4 km and the one across it then differ by ``h·4 km``.

**The end** (:func:`contact_km`). The model stops where the two bodies touch:
black holes at the sum of their Schwarzschild radii ``2G·m/c²``; bodies up to
three suns are taken as neutron stars of 10 km radius (the paper: "about ten
kilometers", "about 3 M☉"). It is no good to the last: inside ``r = 6G·M/c²``
no circular orbit is stable (:func:`last_stable_hz`, 4.4 kHz over the mass in
suns), and there the bodies plunge instead of circling. LIGO's own paper follows
Kepler's law on to the strongest wave at 150 Hz, and says that Newton's mechanics
no longer hold for the last orbits. :attr:`ChirpFigures.rough` marks that stretch.

**The masses** are those the wave shows here: the universe's expansion stretches
the wave on its way, so it arrives as from bodies ``1 + z`` times as heavy.
GW150914's 36 and 29 suns at ``z = 0.09`` sound like 39.2 and 31.6 (:data:`PAIRS`).

**What it leaves out.** All of Einstein's theory beyond the first step: the
corrections to Kepler's law (in them the ratio of the two masses counts as well, so a
real rise tells more than the chirp mass), the holes' spins, the plunge, the merger and the
ringing of the new hole, where GW150914 reached 250 Hz. Orbits that are not
circles. Matter pulled off neutron stars. The pair's tilt and the detector's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: CODATA's gravitational constant, the speed of light, the sun's mass.
G = 6.6743e-11
C = 299_792_458.0
SUN_KG = 1.988416e30
#: ``G·M☉/c³``, the sun's mass as a time, s: 4.9 millionths of a second.
SUN_S = G * SUN_KG / C**3
#: ``G·M☉/c²``, the sun's mass as a length, km: half its Schwarzschild radius.
SUN_KM = G * SUN_KG / C**2 / 1000
#: A million light-years, m.
MLY_M = 1e6 * C * 365.25 * 86_400
#: LIGO's arms, m, and an attometre, 10⁻¹⁸ m.
ARM_M = 4000.0
AM = 1e-18
#: A proton's width, twice its charge radius of 0.84075 fm, in attometres.
PROTON_AM = 1681.5

#: Up to this mass, in suns, a body is taken as a neutron star, of this radius.
NEUTRON_SUN = 3.0
NEUTRON_KM = 10.0

#: What can be set: masses in suns, distance in millions of light-years, and the
#: lowest tone, where hearing begins, Hz.
MASS = (1.0, 100.0)
DISTANCE = (50.0, 5000.0)
LOWEST_HZ = 20.0

#: The run's slow motion: the last turns so many a second, and at most so long, s.
TURNS_PER_S = 3.0
RUN_S = 10.0
#: The sound's length at most, s: the last moments before the end, at real speed.
SOUND_S = 3.0

#: Three measured pairs: masses as the wave shows them here, and the distance.
#: GW150914 from its discovery (36 and 29 suns, z = 0.09, 410 Mpc), the others
#: from the catalogue GWTC-1 (13.7 and 7.7 at 0.09, 450 Mpc; 1.46 and 1.27 at
#: 0.01, 40 Mpc).
PAIRS = {
    "gw150914": (39.2, 31.6, 1337.0),
    "gw151226": (14.9, 8.4, 1468.0),
    "gw170817": (1.47, 1.28, 130.0),
}


@dataclass(frozen=True)
class Setup:
    #: The two masses as the wave shows them here, in suns.
    mass_1_sun: float = 39.2
    mass_2_sun: float = 31.6
    #: The distance, millions of light-years.
    distance_mly: float = 1337.0
    #: The moment, told by the wave's tone now, Hz. LIGO's signal begins at 35 Hz.
    hz: float = 35.0

    def __post_init__(self) -> None:
        for mass in (self.mass_1_sun, self.mass_2_sun):
            if not (math.isfinite(mass) and MASS[0] <= mass <= MASS[1]):
                raise ValueError("a body has 1 to 100 suns' mass")
        if not (math.isfinite(self.distance_mly) and DISTANCE[0] <= self.distance_mly <= DISTANCE[1]):
            raise ValueError("the pair is 50 to 5000 million light-years away")
        # A hair of room: the page asks for the very end, reckoned in its own floats.
        if not (math.isfinite(self.hz) and LOWEST_HZ <= self.hz <= end_hz(self.mass_1_sun, self.mass_2_sun) * 1.000001):
            raise ValueError("the tone is 20 Hz up to the one at which the bodies touch")


def chirp_mass_sun(m1: float, m2: float) -> float:
    """``Mc = (m₁·m₂)^(3/5)/(m₁ + m₂)^(1/5)``: all the masses the rise depends on."""
    return (m1 * m2) ** 0.6 / (m1 + m2) ** 0.2


def separation_km(total_sun: float, hz: float) -> float:
    """``r = (G·M/(π·f)²)^(1/3)``: Kepler's law, two waves a turn."""
    return SUN_KM * (math.pi * hz * SUN_S * total_sun) ** (-2 / 3) * total_sun


def wave_hz(total_sun: float, km: float) -> float:
    """``f = √(G·M/r³)/π``: Kepler's law the other way round."""
    return (km / (SUN_KM * total_sun)) ** -1.5 / (math.pi * SUN_S * total_sun)


def radius_km(mass_sun: float) -> float:
    """A neutron star's 10 km up to three suns, above it ``2G·m/c²``."""
    return NEUTRON_KM if mass_sun <= NEUTRON_SUN else 2 * SUN_KM * mass_sun


def contact_km(m1: float, m2: float) -> float:
    """How far apart the middles are when the two bodies touch."""
    return radius_km(m1) + radius_km(m2)


def end_hz(m1: float, m2: float) -> float:
    """The wave's tone as the bodies touch, where the model stops."""
    return wave_hz(m1 + m2, contact_km(m1, m2))


def last_stable_hz(total_sun: float) -> float:
    """``c³/(6^(3/2)·π·G·M)``: the tone at ``r = 6G·M/c²``, the last stable orbit."""
    return wave_hz(total_sun, 6 * SUN_KM * total_sun)


def time_to_zero_s(chirp_sun: float, hz: float) -> float:
    """``(5/256)·(π·f)^(−8/3)·(G·Mc/c³)^(−5/3)``: until two points would meet."""
    return 5 / 256 * (math.pi * hz) ** (-8 / 3) * (SUN_S * chirp_sun) ** (-5 / 3)


def hz_before(chirp_sun: float, to_zero_s: float) -> float:
    """The tone ``to_zero_s`` before two points would meet: the last function turned round."""
    return (256 / 5 * to_zero_s * (SUN_S * chirp_sun) ** (5 / 3)) ** (-3 / 8) / math.pi


def waves_to_zero(chirp_sun: float, hz: float) -> float:
    """``(π·f·G·Mc/c³)^(−5/3)/(32π)``: how many waves are still to come, two a turn."""
    return (math.pi * hz * SUN_S * chirp_sun) ** (-5 / 3) / (32 * math.pi)


def strain(chirp_sun: float, distance_mly: float, hz: float) -> float:
    """``h = 4/d·(G·Mc/c²)^(5/3)·(π·f/c)^(2/3)``: the share by which lengths change."""
    size = SUN_S * chirp_sun
    return 4 * C * size / (distance_mly * MLY_M) * (math.pi * hz * size) ** (2 / 3)


def slow_motion(m1: float, m2: float) -> float:
    """How many times slower the page draws the pair: the last turns three a second."""
    return end_hz(m1, m2) / 2 / TURNS_PER_S


def hz_from_end(m1: float, m2: float, left_s: float) -> float:
    """The tone ``left_s`` before the bodies touch, but never below 20 Hz."""
    chirp = chirp_mass_sun(m1, m2)
    return max(LOWEST_HZ, hz_before(chirp, time_to_zero_s(chirp, end_hz(m1, m2)) + left_s))


@dataclass(frozen=True)
class ChirpFigures:
    chirp_mass_sun: float
    #: The bodies' distance now, and when they touch.
    separation_km: float
    contact_km: float
    #: The tone at the last stable orbit and at the end.
    last_stable_hz: float
    end_hz: float
    #: Time and waves until the bodies touch.
    left_s: float
    waves_left: float
    #: The bodies' speed against each other, a share of light's: ``(π·f·G·M/c³)^(1/3)``.
    speed_share: float
    #: The share lengths change by; how much LIGO's two arms then differ, attometres.
    strain: float
    change_am: float
    #: The energy gone into waves since the bodies were far apart, as a mass in suns.
    radiated_sun: float
    #: Past the last stable orbit: from here the real bodies plunge.
    rough: bool
    #: The page's slow motion, where its run begins and where the sound does.
    slow: float
    run_hz: float
    sound_hz: float


def figures(s: Setup) -> ChirpFigures:
    """The page's numbers for this pair at this moment."""
    m1, m2, total = s.mass_1_sun, s.mass_2_sun, s.mass_1_sun + s.mass_2_sun
    chirp, end, last = chirp_mass_sun(m1, m2), end_hz(m1, m2), last_stable_hz(total)
    apart = separation_km(total, s.hz)
    slow = slow_motion(m1, m2)
    h = strain(chirp, s.distance_mly, s.hz)
    return ChirpFigures(
        chirp_mass_sun=chirp,
        separation_km=apart,
        contact_km=contact_km(m1, m2),
        last_stable_hz=last,
        end_hz=end,
        left_s=max(0.0, time_to_zero_s(chirp, s.hz) - time_to_zero_s(chirp, end)),
        waves_left=max(0.0, waves_to_zero(chirp, s.hz) - waves_to_zero(chirp, end)),
        speed_share=(math.pi * s.hz * SUN_S * total) ** (1 / 3),
        strain=h,
        change_am=h * ARM_M / AM,
        # Half of what the two would gain falling to this distance: G·m₁·m₂/(2r·c²).
        radiated_sun=m1 * m2 * SUN_KM / (2 * apart),
        rough=s.hz > last,
        slow=slow,
        run_hz=hz_from_end(m1, m2, RUN_S / slow),
        sound_hz=hz_from_end(m1, m2, SOUND_S),
    )
