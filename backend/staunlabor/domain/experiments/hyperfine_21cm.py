"""Hydrogen's whisper (the page ``hydrogenline``): the wave of 21 cm that cold hydrogen sends, received along one line of sight
through the Milky Way, and how its Doppler shift tells where the hydrogen stands, dust or no dust.

The exhibit is the galaxy from above with the Sun in it and a radio telescope that is turned round the sky. Below it stands what the
telescope receives: brightness over frequency. The visitor picks a speed in that spectrum and sees the places it can come from.

**The wave** (:data:`LINE_MHZ`). In a hydrogen atom the spins of proton and electron stand the same way or opposite ways; from the
first to the second it sends 1420.4 MHz. Left to itself it does so at the rate ``A = 2.85·10⁻¹⁵`` a second (S. R. Furlanetto, "The
21-cm line as a probe of reionization", arXiv:1511.01131); three quarters of the atoms stand ready, since the upper step counts
threefold and the gas is far warmer than the step is high (:func:`atoms_per_wave`).

**The speed** (:func:`speed_at`). All gas goes round the centre on circles, at one speed ``Θ`` everywhere. Towards us or away it then
moves at ``v = (R₀Θ(R)/R − Θ₀)·sin l``, here ``Θ·sin l·(R₀/R − 1)``: H. Nakanishi and Y. Sofue, "Three-dimensional distribution of
the ISM in the Milky Way Galaxy: I" (arXiv:astro-ph/0304338), equation 2 in the galaxy's plane. ``R₀ = 8.15 kpc`` and ``Θ = 236
km/s`` are those of M. J. Reid and others 2019 (arXiv:1910.03357), whose curve is flat to within some 10 km/s from 6.8 to 14.1 kpc.

**The place** (:func:`places`). The speed gives the ring, ``R = R₀·Θ sin l/(v + Θ sin l)``, and the ring cuts the line of sight at
``d = R₀ cos l ± √(R² − R₀² sin² l)``: once outside the Sun's ring, twice inside it (their equation 3).

**The gas** (:func:`density`). On average ``0.9·e^(−(R − R₀)/3.15 kpc)`` atoms in a cubic centimetre, which P. M. W. Kalberla and L. Dedes
(arXiv:0804.4831) find between 7 and 35 kpc; inside 7 kpc it is held at the value there. The arms (:data:`ARMS`) are the spirals of Reid
and others' table 2, extended with their own slopes past the stretch that was measured, and as wide as they found. **How much more gas
the arms hold than the gaps (:data:`GAP_SHARE`, :data:`ARM_SHARE`) is chosen by eye**: the mean stays about the measured one.

**The brightness** (:func:`spectrum`). ``T = T_s(1 − e^(−τ))`` and ``N = 1.823·10¹⁸·T_s ∫τ dv`` (N. M. McClure-Griffiths and others 2023,
arXiv:2307.08464), the gas smeared by its own jostling of 9.2 km/s (Malhotra 1995, after Nakanishi and Sofue). ``T_s = 250 K`` is the
lower end of the means in the outer disc (J. M. Dickey and others 2009, arXiv:0901.0968).

**The dust** (:func:`light_left`). Visible light loses 1.8 magnitudes on each kiloparsec (Wikipedia, "Extinction (astronomy)", for a
few thousand parsecs), here carried on evenly.

**What it leaves out.** Streams that leave the circles, some 10 km/s and more near the bar; the inner 3 kpc altogether, where the bar
rules; the warp and the thickness of the disc; clouds; cold gas in front that swallows the line; the telescope's own width on the sky.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The line's frequency at rest, MHz; light's speed, km/s; how often an atom left to itself sends it, 1/s; and the share that stands ready.
LINE_MHZ = 1420.405751768
LIGHT_KMS = 299792.458
RATE_PER_S = 2.85e-15
READY = 0.75

#: From the Sun to the centre, kpc, and the speed of the measured rotation, km/s.
SUN_KPC = 8.15
MEASURED_KMS = 236.0

#: Where the model has gas: from the bar's reach to the disc's edge, kpc from the centre.
INNER_KPC = 3.0
OUTER_KPC = 25.0
#: Atoms in a cubic centimetre at the Sun's ring, the length on which they fall to 1/e, kpc, and inside which ring they no longer rise.
ATOMS_CM3 = 0.9
FALL_KPC = 3.15
LEVEL_KPC = 7.0
#: Of the mean density, what the gaps hold and what an arm's middle adds; chosen by eye.
GAP_SHARE = 0.2
ARM_SHARE = 2.7
#: An arm's width (one standard deviation) at the Sun's ring, kpc, and how it grows outwards, kpc per kpc.
WIDTH_KPC = 0.336
WIDTH_GROWS = 0.036

#: The gas's own jostling, km/s (one standard deviation); the spin temperature, K; atoms per cm² for a K km/s; cm in a kpc.
JOSTLE_KMS = 9.2
SPIN_K = 250.0
COLUMN = 1.823e18
KPC_CM = 3.0856775814913673e21

#: What dust takes off visible light, magnitudes for each kpc.
DUST_MAG = 1.8

#: The sliders' ends: the direction, degrees from the centre; the speed looked at, km/s; the galaxy's rotation, km/s.
LONGITUDE_DEG = (0.0, 360.0)
SPEED_KMS = (-220.0, 220.0)
ROTATION_KMS = (0.0, 300.0)

#: The steps along the line of sight, kpc, and between two speeds of the spectrum, km/s.
STEP_KPC = 0.05
STEP_KMS = 2.0
#: Two places closer to each other than this, kpc, are one: the sight touches the ring.
TOUCH_KPC = 0.1
ROUNDING = 1e-9


@dataclass(frozen=True)
class Arm:
    """A spiral arm: the angle round the centre from the Sun's side, degrees with the rotation, where it bends, its distance from the
    centre there, kpc, its slope before and after, degrees; the stretch it is drawn over and the stretch that was measured."""

    key: str
    bend_deg: float
    bend_kpc: float
    slope_before: float
    slope_after: float
    drawn: tuple[float, float]
    measured: tuple[float, float]
    #: A second bend at a smaller angle, degrees, and the slope beyond it.
    far_bend_deg: float | None = None
    far_slope: float = 0.0


#: Reid and others 2019, table 2 and section 3.2; the stretches drawn are the page's.
ARMS: tuple[Arm, ...] = (
    Arm("norma", 18.0, 4.46, -1.0, 19.5, (-40.0, 54.0), (5.0, 54.0)),
    Arm("scutum", 23.0, 4.91, 14.1, 12.1, (-270.0, 104.0), (0.0, 104.0)),
    Arm("sagittarius", 24.0, 6.04, 17.1, 1.0, (-180.0, 97.0), (2.0, 97.0), -33.0, 10.0),
    Arm("local", 9.0, 8.26, 11.4, 11.4, (-8.0, 34.0), (-8.0, 34.0)),
    Arm("perseus", 40.0, 8.87, 10.3, 8.7, (-180.0, 270.0), (-23.0, 115.0)),
    Arm("outer", 18.0, 12.24, 3.0, 9.4, (-60.0, 320.0), (-16.0, 71.0)),
)


@dataclass(frozen=True)
class Setup:
    """The telescope's direction, degrees from the centre; the speed looked at, km/s, away from us above naught; the rotation, km/s."""

    longitude: float = 50.0
    speed: float = -32.0
    rotation: float = MEASURED_KMS

    def __post_init__(self) -> None:
        for value, (lowest, highest), what in (
            (self.longitude, LONGITUDE_DEG, "direction is 0 to 360 degrees"),
            (self.speed, SPEED_KMS, "speed is -220 to 220 km/s"),
            (self.rotation, ROTATION_KMS, "rotation is 0 to 300 km/s"),
        ):
            if not (math.isfinite(value) and lowest <= value <= highest):
                raise ValueError(f"the {what}")


@dataclass(frozen=True)
class Crossing:
    """Where the line of sight runs through an arm: which, how far from us, kpc, and how fast its gas goes away from us, km/s."""

    arm: str
    distance: float
    speed: float


@dataclass(frozen=True)
class Figures:
    """The page's numbers for a setting."""

    #: The frequency at which the speed looked at is received, MHz, and the brightness there, K.
    mhz: float
    brightness_k: float
    #: Whether speeds here tell places at all: they differ by more than the jostling smears.
    tells: bool
    #: The ring of the speed looked at, kpc from the centre, or none; and the places on the line of sight, kpc from us.
    ring_kpc: float | None
    places_kpc: tuple[float, ...]
    crossings: tuple[Crossing, ...]


def radius_at(distance: float, longitude: float) -> float:
    """``R² = d² + R₀² − 2dR₀ cos l``: how far from the centre a place on the line of sight is, kpc."""
    return math.sqrt(max(0.0, distance**2 + SUN_KPC**2 - 2 * distance * SUN_KPC * math.cos(math.radians(longitude))))


def _angle_at(distance: float, longitude: float) -> float:
    """The angle round the centre of a place on the line of sight, degrees from the Sun's side, with the rotation."""
    turn = math.radians(longitude)
    return math.degrees(math.atan2(distance * math.sin(turn), SUN_KPC - distance * math.cos(turn)))


def speed_at(radius: float, longitude: float, rotation: float) -> float:
    """``v = Θ sin l (R₀/R − 1)``: how fast gas on a ring goes away from us along the line of sight, km/s."""
    return rotation * math.sin(math.radians(longitude)) * (SUN_KPC / radius - 1)


def arm_radius(arm: Arm, angle: float) -> float:
    """``ln(R/R_b) = −(β − β_b) tan ψ``: how far from the centre an arm's middle is at an angle, kpc."""
    slope = arm.slope_after if angle > arm.bend_deg else arm.slope_before
    from_deg, from_kpc = arm.bend_deg, arm.bend_kpc
    if arm.far_bend_deg is not None and angle < arm.far_bend_deg:
        from_kpc *= math.exp(-math.radians(arm.far_bend_deg - from_deg) * math.tan(math.radians(slope)))
        from_deg, slope = arm.far_bend_deg, arm.far_slope
    return from_kpc * math.exp(-math.radians(angle - from_deg) * math.tan(math.radians(slope)))


def _turns(arm: Arm, angle: float) -> Iterator[tuple[int, float]]:
    """The turns of an arm that pass an angle: which turn, and how far from the centre, kpc."""
    for turn in (-1, 0, 1):
        there = angle + 360 * turn
        if arm.drawn[0] <= there <= arm.drawn[1]:
            yield turn, arm_radius(arm, there)


def density(radius: float, angle: float) -> float:
    """Hydrogen atoms in a cubic centimetre at a place in the galaxy's plane."""
    if not INNER_KPC <= radius <= OUTER_KPC:
        return 0.0
    mean = ATOMS_CM3 * math.exp(-(max(radius, LEVEL_KPC) - SUN_KPC) / FALL_KPC)
    width = WIDTH_KPC + WIDTH_GROWS * (radius - SUN_KPC)
    nearest = min((abs(radius - middle) for arm in ARMS for _, middle in _turns(arm, angle)), default=math.inf)
    return mean * (GAP_SHARE + ARM_SHARE * math.exp(-((nearest / width) ** 2) / 2))


def _sight(longitude: float) -> Iterator[tuple[float, float, float]]:
    """The places along the line of sight, a step apart, to the disc's edge: distance, radius, angle."""
    count = int((SUN_KPC + OUTER_KPC) / STEP_KPC)
    for k in range(count):
        distance = (k + 0.5) * STEP_KPC
        radius = radius_at(distance, longitude)
        if radius <= OUTER_KPC:
            yield distance, radius, _angle_at(distance, longitude)


def spectrum(longitude: float, rotation: float) -> tuple[float, ...]:
    """The brightness, K, at every :data:`STEP_KMS` from the lowest speed to the highest."""
    first, last = SPEED_KMS
    count = round((last - first) / STEP_KMS) + 1
    depth = [0.0] * count
    peak = STEP_KPC * KPC_CM / (COLUMN * SPIN_K * math.sqrt(2 * math.pi) * JOSTLE_KMS)
    for _, radius, angle in _sight(longitude):
        atoms = density(radius, angle)
        if atoms == 0:
            continue
        middle = speed_at(radius, longitude, rotation)
        for k in range(count):
            off = (first + k * STEP_KMS - middle) / JOSTLE_KMS
            if abs(off) < 5:
                depth[k] += atoms * peak * math.exp(-off * off / 2)
    return tuple(SPIN_K * (1 - math.exp(-tau)) for tau in depth)


def crossings(longitude: float, rotation: float) -> tuple[Crossing, ...]:
    """Where the line of sight runs through the arms' middles, the nearest first."""
    found: list[Crossing] = []
    before: dict[tuple[str, int], tuple[float, float]] = {}
    for distance, radius, angle in _sight(longitude):
        now = {(arm.key, turn): (distance, radius - middle) for arm in ARMS for turn, middle in _turns(arm, angle)}
        for key, (there, off) in now.items():
            if key not in before or before[key][1] * off > 0:
                continue
            was, off_before = before[key]
            at = was + (there - was) * off_before / (off_before - off)
            found.append(Crossing(key[0], at, speed_at(radius_at(at, longitude), longitude, rotation)))
        before = now
    return tuple(sorted(found, key=lambda crossing: crossing.distance))


def places(setup: Setup) -> tuple[float | None, tuple[float, ...]]:
    """The ring whose gas has the speed looked at, kpc, and where the line of sight cuts it, kpc from us."""
    turn = math.radians(setup.longitude)
    along = setup.rotation * math.sin(turn)
    if abs(along) < JOSTLE_KMS or setup.speed / along <= -1:
        return None, ()
    ring = SUN_KPC * along / (setup.speed + along)
    aside = ring**2 - (SUN_KPC * math.sin(turn)) ** 2
    if not INNER_KPC <= ring <= OUTER_KPC or aside < -ROUNDING:
        return None, ()
    middle, half = SUN_KPC * math.cos(turn), math.sqrt(max(0.0, aside))
    both = (middle,) if 2 * half < TOUCH_KPC else (middle - half, middle + half)
    cuts = tuple(max(0.0, distance) for distance in both if distance > -ROUNDING)
    return (ring, cuts) if cuts else (None, ())


def light_left(distance: float) -> float:
    """The share of visible light that dust lets through over a distance, kpc."""
    return 10 ** (-0.4 * DUST_MAG * distance)


def atoms_per_wave() -> float:
    """How many atoms, left to themselves, it takes for one such wave a second."""
    return 1 / (READY * RATE_PER_S)


def figures(setup: Setup) -> Figures:
    """The page's figures for a setting."""
    ring, cuts = places(setup)
    received = spectrum(setup.longitude, setup.rotation)
    at = (setup.speed - SPEED_KMS[0]) / STEP_KMS
    low = min(int(at), len(received) - 2)
    return Figures(
        mhz=LINE_MHZ * (1 - setup.speed / LIGHT_KMS),
        brightness_k=received[low] + (at - low) * (received[low + 1] - received[low]),
        tells=abs(setup.rotation * math.sin(math.radians(setup.longitude))) >= JOSTLE_KMS,
        ring_kpc=ring,
        places_kpc=cuts,
        crossings=crossings(setup.longitude, setup.rotation),
    )
