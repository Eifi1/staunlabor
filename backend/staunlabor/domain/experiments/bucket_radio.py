"""The bucket radio: a vibrating pin that is hardly heard, and a vessel set on
it that makes the music loud.

The exhibit is a metal pin standing out of a box, shaken along its length by
the music. Alone it is all but silent; a cup, a jar or a bucket set on it, its
bottom on the pin's tip, sounds as a loudspeaker. The page computes how loud
each is at one metre, tone by tone, from how well a vibrating face hands its
motion to the air.

**A face's sound** (:func:`power_w`). A rigid face of area ``S``, moving to and
fro with the speed amplitude ``U``, gives the air the power ``Π = ½·ρ·c·S·U²·r``,
``r`` its radiation resistance over ``ρ·c·S`` (Aarts 2026, arXiv:2612.01816,
§VI: "the ratio of the mean pressure on the radiating surface to ρc times its
velocity"). For a circular piston of radius ``a`` in a wall it is
``r = 1 − J₁(2ka)/(ka)`` (Aarts' Eq. 15, its real part), ``½·(ka)²`` for
``ka ≪ 1`` (his Eq. 18) and 1 for ``ka ≫ 1``: a face small against the
wavelength mostly pushes the air aside, and hardly sends any of it off as
sound.

**In the open** (:func:`vessel_resistance`). Neither the pin nor the vessel
stands in a wall. A face whose back is closed (the pin's tip on its rod; a
vessel with its lid on) radiates into the whole space, and for ``ka ≪ 1`` its
resistance is half the piston's in a wall, ``¼·(ka)²`` (Aarts' Eq. 17, the
pipe: "The resistance of the pipe is half that of the piston, because the pipe
radiates into the full space and the piston into a half space only"; the
monopole of Soares & Debut 2023, arXiv:2403.13401, Eqs. 2–4). The model takes
half the piston's at every ``ka``: exact as ``ka → 0``, 11 % under Aarts' pipe at
``ka = 1``, and 3 dB under a face that beams its sound ahead as ``ka`` grows
(every radiator's resistance tends to 1 there).

**The short circuit** (:func:`short_circuit`). An open vessel's bottom pushes
the air inside the other way, and that air leaves at the mouth: a second source
of the opposite sign, a path ``d`` from the first. Two such monopoles give
``2·(1 − sin(kd)/(kd))`` times one alone (derived: their far field squared,
averaged over every direction), the dipole's ``(kd)²/3`` when close (Soares &
Debut §1.2.1). The path is the depth ``h`` and the plate's own edge,
``d = h + 8a/(3π)``: with no depth the vessel is a disc oscillating in free
space, whose low-frequency power ``(8/(27π²))·(ka)⁴·ρ·c·S·U²`` (Mellow &
Kärkkäinen 2005, as Soares & Debut's Eqs. 13–16 give it, ``d = (8/3π)·a``) the
model meets exactly; the depth added to it is the model's own assumption. Open
and with its lid the vessel is equally loud where ``sin(kd)/(kd) = ½``,
``kd = 1.8955``; below, the open one loses ``−6 dB`` an octave more.

**The level** (:func:`level_db`). The sound power level ``L_W = 10·log₁₀(Π/P₀)``,
``P₀ = 1 pW`` (Wikipedia, "Sound power"), and the level on a sphere of 1 m round
the source, ``L = L_W − 10·log₁₀(4π)`` (its ``L_W = L_p + 10·log₁₀(A_S/A₀)``).
Air at 20 °C: ``c = 343 m/s`` (Wikipedia, "Speed of sound"), ``ρ = 1.2041
kg/m³`` (Wikipedia, "Density of air").

**The Bessel function** (:func:`bessel_j1`): Bessel's integral
``J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ`` (Wikipedia, "Bessel function") by
the midpoint rule in ``⌊x⌋ + 40`` points, which for this periodic integrand
is exact to the last digits; below ``ka = 1`` the resistance comes from its
series instead, so ``1 − J₁(2ka)/(ka)`` loses no digits to cancelling.

**The exhibit** (:class:`Radio`). The pin's tip 3 mm across; a cup 6 cm across
its bottom and 9 cm deep, a jar 8 by 12 cm, a bucket 24 by 25 cm; the pin's
speed 2 mm/s (all assumed: the museum gives no sizes). At 440 Hz the pin alone
is far below hearing, the open bucket as loud as speech.

**What it leaves out.** The driver: the pin is taken to move the vessel's bottom
at its own speed, as if the vessel weighed nothing; a real driver slows under
the vessel's mass, so the real gain is smaller. The bottom's own bending (only
its middle moves, at higher tones in rings), the vessel's walls and the hand
that holds it, the air inside as a tube with its own resonances, the box under
the pin and the room's echoes; how the ear weighs the tones.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Air at 20 °C: the speed of sound and the density.
C_M_S = 343.0
RHO_KG_M3 = 1.2041
#: The reference sound power, and the sphere of 1 m round the source the level is spread over.
P0_W = 1e-12
SPHERE_M2 = 4 * math.pi
#: The pin's tip, across.
PIN_D_M = 0.003
#: The plate's own edge, ``8/(3π)`` of its radius: the dipole's path of a disc in free space.
EDGE = 8 / (3 * math.pi)
#: Below this ``ka`` the resistance comes from its series; the series' terms.
SERIES_KA = 1.0
SERIES_TERMS = 20
#: The points of Bessel's integral beyond ``⌊x⌋``.
EXTRA_POINTS = 40
#: Below this ``kd`` the short circuit comes from its series.
SERIES_KD = 0.1
#: The vessels on the page: name, across the bottom and deep, m.
VESSELS: tuple[tuple[str, float, float], ...] = (
    ("cup", 0.06, 0.09),
    ("jar", 0.08, 0.12),
    ("bucket", 0.24, 0.25),
)
#: The page's start: the pin alone, the bucket ready, at the A of 440 Hz.
START_VESSEL = "bucket"
START_ON = False
START_HZ = 440.0
#: The tones the engine answers, Hz.
LOWEST_HZ = 20.0
HIGHEST_HZ = 20_000.0


@dataclass(frozen=True)
class Radio:
    #: Across the vessel's bottom, m.
    bottom_d_m: float = 0.24
    #: How deep the vessel is, m: the back's path to the mouth.
    depth_m: float = 0.25
    #: With its lid on, the vessel's inside holds the back's sound.
    lid: bool = False
    #: U: the pin's speed amplitude, m/s.
    speed_m_s: float = 0.002
    #: Across the pin's tip, m.
    pin_d_m: float = PIN_D_M

    def __post_init__(self) -> None:
        if not (math.isfinite(self.pin_d_m) and 0.001 <= self.pin_d_m <= 0.01):
            raise ValueError("the pin's tip is 1 to 10 mm across")
        if not (math.isfinite(self.bottom_d_m) and self.pin_d_m <= self.bottom_d_m <= 0.6):
            raise ValueError("the bottom is from the pin's tip to 60 cm across")
        if not (math.isfinite(self.depth_m) and 0 <= self.depth_m <= 0.6):
            raise ValueError("the vessel is naught to 60 cm deep")
        if not isinstance(self.lid, bool):
            raise ValueError("the lid is on or off")
        if not (math.isfinite(self.speed_m_s) and 1e-5 <= self.speed_m_s <= 0.1):
            raise ValueError("the pin moves at 0.01 mm/s to 10 cm/s")


def _hz(hz: float) -> None:
    if not (math.isfinite(hz) and LOWEST_HZ <= hz <= HIGHEST_HZ):
        raise ValueError(f"a tone is {LOWEST_HZ:g} Hz to {HIGHEST_HZ:g} Hz")


def vessel(name: str) -> Radio:
    """The page's ``name`` (cup, jar, bucket), open, at the pin's start speed."""
    for known, across, deep in VESSELS:
        if known == name:
            return Radio(bottom_d_m=across, depth_m=deep)
    raise ValueError(f"no vessel {name!r}")


def bessel_j1(x: float) -> float:
    """``J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ``, the midpoint rule in
    ``⌊|x|⌋ + 40`` points."""
    if not (math.isfinite(x) and abs(x) <= 1e4):
        raise ValueError("J₁ is taken for |x| up to 10⁴")
    n = math.floor(abs(x)) + EXTRA_POINTS
    total = 0.0
    for j in range(n):
        tau = math.pi * (j + 0.5) / n
        total += math.cos(tau - x * math.sin(tau))
    return total / n


def wall_resistance(ka: float) -> float:
    """``r = 1 − J₁(2ka)/(ka)``: a circular piston's resistance in a wall, over
    ``ρ·c·S``; below ``ka = 1`` its series ``Σ (−1)^(m+1)·(ka)^(2m)/(m!·(m+1)!)``."""
    if not (math.isfinite(ka) and ka > 0):
        raise ValueError("ka is more than naught")
    if ka >= SERIES_KA:
        return 1 - bessel_j1(2 * ka) / ka
    total, term = 0.0, 1.0
    for m in range(1, SERIES_TERMS + 1):
        term *= -ka * ka / (m * (m + 1)) if m > 1 else ka * ka / 2
        total += term
    return total


def short_circuit(kd: float) -> float:
    """``1 − sin(kd)/(kd)``: two opposite monopoles ``d`` apart over two alone;
    its series below ``kd = 0.1``."""
    if not (math.isfinite(kd) and kd >= 0):
        raise ValueError("kd is naught or more")
    if kd >= SERIES_KD:
        return 1 - math.sin(kd) / kd
    x2 = kd * kd
    return x2 / 6 * (1 - x2 / 20 * (1 - x2 / 42 * (1 - x2 / 72)))


def half_x() -> float:
    """``kd`` where ``sin(kd)/(kd) = ½``: open and with a lid equally loud. By
    halving between 1 and π."""
    lo, hi = 1.0, math.pi
    while True:
        mid = (lo + hi) / 2
        if mid in (lo, hi):
            return lo
        if short_circuit(mid) < 0.5:
            lo = mid
        else:
            hi = mid


def wavenumber(hz: float) -> float:
    """``k = 2π·f/c``."""
    _hz(hz)
    return 2 * math.pi * hz / C_M_S


def path_m(radio: Radio) -> float:
    """``d = h + 8a/(3π)``: from the bottom's back round to its front."""
    return radio.depth_m + EDGE * radio.bottom_d_m / 2


def pin_resistance(radio: Radio, hz: float) -> float:
    """The pin's tip, on its rod, in the open: half a piston's in a wall."""
    return wall_resistance(wavenumber(hz) * radio.pin_d_m / 2) / 2


def vessel_resistance(radio: Radio, hz: float) -> float:
    """The vessel's bottom: with its lid on, half a piston's in a wall; open,
    a piston's times the short circuit over the path ``d``."""
    k = wavenumber(hz)
    wall = wall_resistance(k * radio.bottom_d_m / 2)
    return wall / 2 if radio.lid else wall * short_circuit(k * path_m(radio))


def power_w(across_m: float, speed_m_s: float, resistance: float) -> float:
    """``Π = ½·ρ·c·S·U²·r``: what a face ``across_m`` wide gives the air."""
    if not (math.isfinite(across_m) and across_m > 0 and math.isfinite(speed_m_s) and speed_m_s >= 0):
        raise ValueError("a face is wider than naught and moves at naught or more")
    if not (math.isfinite(resistance) and resistance >= 0):
        raise ValueError("a resistance is naught or more")
    area = math.pi * across_m * across_m / 4
    return 0.5 * RHO_KG_M3 * C_M_S * area * speed_m_s * speed_m_s * resistance


def level_db(power: float) -> float:
    """``L = 10·log₁₀(Π/P₀) − 10·log₁₀(4π)``: the level on a sphere of 1 m round
    the source; minus infinity for no sound."""
    if not (math.isfinite(power) and power >= 0):
        raise ValueError("a power is naught or more")
    if power == 0:
        return -math.inf
    return 10 * math.log10(power / P0_W) - 10 * math.log10(SPHERE_M2)


def corner_hz(radio: Radio) -> float:
    """Where the open vessel is as loud as with its lid: ``kd = 1.8955``."""
    return half_x() * C_M_S / (2 * math.pi * path_m(radio))


@dataclass(frozen=True)
class BucketFigures:
    #: The tone and its wavenumber.
    hz: float
    k: float
    #: ka of the pin's tip and of the bottom, kd of the path.
    ka_pin: float
    ka_bottom: float
    kd: float
    #: The resistances over ρ·c·S: the pin's, the bottom's in a wall, the vessel's as it is.
    pin_resistance: float
    wall_resistance: float
    vessel_resistance: float
    #: The powers and the levels at 1 m, and how much louder the vessel is.
    pin_power_w: float
    vessel_power_w: float
    pin_db: float
    vessel_db: float
    gain_db: float
    #: The vessel's level with its lid on and open.
    closed_db: float
    open_db: float
    #: The gain far down in the bass, the lid on: 40·log₁₀ of the diameters' ratio.
    low_gain_db: float
    #: How many times the pin's tip the bottom's area is.
    area_ratio: float
    #: Where open and closed are equally loud.
    corner_hz: float
    #: The pin's swing, U/ω, m.
    swing_m: float


def figures(radio: Radio, hz: float) -> BucketFigures:
    """The page's numbers for ``radio`` at the tone ``hz``."""
    k = wavenumber(hz)
    pin_r = pin_resistance(radio, hz)
    wall = wall_resistance(k * radio.bottom_d_m / 2)
    closed = Radio(radio.bottom_d_m, radio.depth_m, True, radio.speed_m_s, radio.pin_d_m)
    opened = Radio(radio.bottom_d_m, radio.depth_m, False, radio.speed_m_s, radio.pin_d_m)
    vessel_r = vessel_resistance(radio, hz)
    pin_p = power_w(radio.pin_d_m, radio.speed_m_s, pin_r)
    vessel_p = power_w(radio.bottom_d_m, radio.speed_m_s, vessel_r)
    pin_db, vessel_db = level_db(pin_p), level_db(vessel_p)

    def db_of(r: Radio) -> float:
        return level_db(power_w(r.bottom_d_m, r.speed_m_s, vessel_resistance(r, hz)))

    return BucketFigures(
        hz=hz,
        k=k,
        ka_pin=k * radio.pin_d_m / 2,
        ka_bottom=k * radio.bottom_d_m / 2,
        kd=k * path_m(radio),
        pin_resistance=pin_r,
        wall_resistance=wall,
        vessel_resistance=vessel_r,
        pin_power_w=pin_p,
        vessel_power_w=vessel_p,
        pin_db=pin_db,
        vessel_db=vessel_db,
        gain_db=vessel_db - pin_db,
        closed_db=db_of(closed),
        open_db=db_of(opened),
        low_gain_db=40 * math.log10(radio.bottom_d_m / radio.pin_d_m),
        area_ratio=(radio.bottom_d_m / radio.pin_d_m) ** 2,
        corner_hz=corner_hz(radio),
        swing_m=radio.speed_m_s / (2 * math.pi * hz),
    )
