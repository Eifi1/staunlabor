"""The shrimp with the bang (the page ``pistolshrimp``): a claw shuts, a jet of water shoots out, a bubble grows in it and
falls in, and that fall is the noise.

**The source.** M. Versluis, B. Schmitz, A. von der Heydt and D. Lohse, "How Snapping Shrimp Snap: Through Cavitating
Bubbles", *Science* 289, 2114 (2000), read in full: 108 snaps of seven *Alpheus heterochaelis* filmed at 40,500 pictures a
second with a hydrophone 4 cm away. The bang always coincided with the bubble's collapse, 650 µs after the claw was shut in
the snap they show. From the paper: the jet, "on the order of 25 m/s"; its pressure drop ``P_a ≈ ½ρv²``; the drop's course,
``P(t) = P₀ − P_a·exp(−4 ln2·t²/σ²)``, and ``P₀``, ``P_vap`` and the nucleus of 10 µm; the sound,
``P_s = ρR(2Ṙ² + R·R̈)/r``.

**The bubble** (:func:`run`): ``R·R̈ + (3/2)Ṙ² = (p_gas + P_vap − P(t) − 2S/R)/ρ − 4νṘ/R``, the Rayleigh–Plesset equation;
the paper's own is Keller's, which adds terms in ``Ṙ/c`` for the water's compressibility and a heat and vapour balance. With
the paper's fitted drop (2.2·10⁵ Pa, 360 µs) this simpler one grows to 3.62 mm; theirs reached about 3.6 mm. The page's
start, 21 m/s, is the jet whose ``½ρv²`` is that drop. Classical Runge–Kutta; a step moves the wall by a hundredth of the
radius at most.

**Where it stops**: at a twentieth of the largest radius. There the wall is at half the speed of sound in water, which this
equation takes as endless, and the real bubble breaks up. So the model has no height for the bang, and the page takes the
measured one: 80 kPa at 4 cm (Wikipedia, "Alpheidae", which cites the paper).

**Rayleigh's collapse** (:data:`RAYLEIGH`, :func:`time_share`): an empty ball of radius ``R_m`` in water pressed by ``Δp``
falls in within ``0.9147·R_m·√(ρ/Δp)`` (Obreschkow, Bruderer and Farhat, arXiv:1205.4202, eq. 4).

**How loud** (:func:`loudness`): ``L = 20·lg(p/1 µPa)``; pressure falls as one over the distance. The ship is McKenna et al.'s
loudest, 188 dB re 1 µPa at 1 m (*J. Acoust. Soc. Am.* 131, 92, 2012, the abstract), taken as a steady sound going out evenly
to all sides: a power of ``4πr²·p²/(ρc)``.

**Left out**: the claw and how it drives the jet (the page draws it), the bubble's long shape and its way through the water,
its break-up, the flash of light at the collapse, the sound's 27 µs to the hydrophone, echoes. The depth only adds ``ρgz``
to the pressure all round; how a jet changes with depth is not known here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water: density, sound's speed, kinematic viscosity, surface tension, all at 20 °C; standard gravity.
RHO = 1000.0
SOUND_M_S = 1480.0
NU = 1.0e-6
TENSION = 0.0728
G0 = 9.80665
#: The paper's pressure at the surface and vapour pressure, Pa, and its nucleus, m; the gas in it is compressed adiabatically.
SURFACE_PA = 1.0e5
VAPOUR_PA = 2.0e3
NUCLEUS_M = 1.0e-5
KAPPA = 1.4
#: The hydrophone's distance, m; the measured peak there, Pa.
NEAR_M = 0.04
SNAP_PA = 80_000.0
#: The ship's source level, dB re 1 µPa at 1 m, and what to take off for the same intensity in air, dB re 20 µPa.
SHIP_DB = 188.0
AIR_DB = 61.5
#: √(3π/2)·Γ(5/6)/Γ(1/3), the factor of Rayleigh's collapse time.
RAYLEIGH = 0.9146813565
#: The sliders' ends: the jet's speed, the width of the pressure drop, the depth.
SPEEDS_M_S = (5.0, 30.0)
WIDTHS_US = (100.0, 500.0)
DEPTHS_M = (0.0, 50.0)
#: The run begins this many widths before the drop's deepest point, and ends at this share of the largest radius.
BEFORE = 1.5
LEAST_SHARE = 0.05
#: A step: at most this share of the radius, of the gas's own swing and of the drop's width.
STEP_SHARE = 0.01
SWING_SHARE = 0.06
STEPS = 200
#: A moment is kept every so many parts of the width, whenever the radius has changed by a twentieth, and as it turns. Not
#: 100, two whole steps: there the last digit would decide whether the second is kept.
KEPT = 110
CHANGED = 0.05
#: A bubble that has not grown to this many nuclei when the drop is over will not bang.
SMALL = 20.0
#: The slices of :func:`time_share`'s integral.
SLICES = 400


@dataclass(frozen=True)
class Snap:
    #: v: the jet's speed.
    speed_m_s: float = 21.0
    #: σ: how long the pressure drop lasts, its width at half depth.
    width_us: float = 360.0
    #: z: how deep the shrimp sits.
    depth_m: float = 0.0

    def __post_init__(self) -> None:
        if not SPEEDS_M_S[0] <= self.speed_m_s <= SPEEDS_M_S[1]:
            raise ValueError("the jet has 5 to 30 m/s")
        if not WIDTHS_US[0] <= self.width_us <= WIDTHS_US[1]:
            raise ValueError("the pressure drop lasts 100 to 500 µs")
        if not DEPTHS_M[0] <= self.depth_m <= DEPTHS_M[1]:
            raise ValueError("the shrimp sits 0 to 50 m deep")


@dataclass(frozen=True)
class Moment:
    #: From the drop's deepest point; the pressure in the jet; the bubble's radius and its wall's speed; the sound at 4 cm.
    t_s: float
    jet_pa: float
    radius_m: float
    wall_m_s: float
    sound_pa: float


@dataclass(frozen=True)
class Figures:
    #: ``½ρv²``; the water's pressure at this depth; the lowest in the jet; the deepest this jet still makes a bubble.
    drop_pa: float
    around_pa: float
    lowest_pa: float
    deepest_m: float | None
    #: "none": the jet stays above the vapour pressure; "gentle": the gas catches the bubble; "bang": it falls in.
    ending: str
    #: The largest radius; from the vapour pressure to the end; from the largest radius to the end; Rayleigh's time for it.
    largest_m: float | None
    lasts_s: float | None
    fall_s: float | None
    rayleigh_s: float | None
    #: How much of Rayleigh's time is over when the bubble is half as wide.
    half_s: float | None
    #: The wall's speed at a twentieth of the radius; the work the water does on the bubble; how long the ship takes for it.
    wall_m_s: float | None
    energy_j: float | None
    ship_s: float | None


@dataclass(frozen=True)
class Loudness:
    #: The snap at 4 cm and at 1 m; the same intensity as at 1 m, in air; the snap's and the ship's pressure at 1 m.
    near_db: float
    metre_db: float
    air_db: float
    metre_pa: float
    ship_pa: float
    ship_w: float


def around_pa(snap: Snap) -> float:
    """``P₀ + ρgz``: the pressure of the still water."""
    return SURFACE_PA + RHO * G0 * snap.depth_m


def drop_pa(snap: Snap) -> float:
    """``P_a = ½ρv²``."""
    return RHO * snap.speed_m_s**2 / 2


def jet_pa(snap: Snap, t_s: float) -> float:
    """``P(t) = P₀ − P_a·exp(−4 ln2·t²/σ²)``."""
    return around_pa(snap) - drop_pa(snap) * math.exp(-4 * math.log(2) * (t_s * 1e6 / snap.width_us) ** 2)


def onset_s(snap: Snap) -> float | None:
    """When the pressure in the jet falls to the vapour pressure; ``None`` where it never does."""
    margin = around_pa(snap) - VAPOUR_PA
    drop = drop_pa(snap)
    if drop <= margin:
        return None
    return -snap.width_us * 1e-6 * math.sqrt(math.log(drop / margin) / (4 * math.log(2)))


def _still(snap: Snap) -> list[Moment]:
    """The jet without a bubble: the drop from beginning to end, the nucleus as it was."""
    half = round(BEFORE * KEPT)
    times = [k * snap.width_us * 1e-6 / KEPT for k in range(-half, half + 1)]
    return [Moment(t, jet_pa(snap, t), NUCLEUS_M, 0.0, 0.0) for t in times]


def run(snap: Snap) -> list[Moment]:
    """The bubble from its nucleus to its end, some moments of it."""
    if onset_s(snap) is None:
        return _still(snap)
    width = snap.width_us * 1e-6
    gas0 = around_pa(snap) + 2 * TENSION / NUCLEUS_M - VAPOUR_PA

    def gas(radius: float) -> float:
        return gas0 * (NUCLEUS_M / radius) ** (3 * KAPPA)

    def speeding(t: float, radius: float, wall: float) -> float:
        push = gas(radius) + VAPOUR_PA - jet_pa(snap, t) - 2 * TENSION / radius
        return (push / RHO - 4 * NU * wall / radius - 1.5 * wall * wall) / radius

    def moment(t: float, radius: float, wall: float) -> Moment:
        sound = RHO * radius * (2 * wall * wall + radius * speeding(t, radius, wall)) / NEAR_M
        return Moment(t, jet_pa(snap, t), radius, wall, sound)

    t, radius, wall = -BEFORE * width, NUCLEUS_M, 0.0
    largest, falling = radius, False
    kept = [moment(t, radius, wall)]
    while True:
        swing = radius * math.sqrt(RHO / (3 * KAPPA * gas(radius) + abs(jet_pa(snap, t)) + 1e4))
        h = min(width / STEPS, STEP_SHARE * radius / max(abs(wall), 1e-9), SWING_SHARE * swing)
        a = speeding(t, radius, wall)
        v2, r2 = wall + h / 2 * a, radius + h / 2 * wall
        b = speeding(t + h / 2, r2, v2)
        v3, r3 = wall + h / 2 * b, radius + h / 2 * v2
        c = speeding(t + h / 2, r3, v3)
        v4, r4 = wall + h * c, radius + h * v3
        d = speeding(t + h, r4, v4)
        radius, wall = radius + h / 6 * (wall + 2 * v2 + 2 * v3 + v4), wall + h / 6 * (a + 2 * b + 2 * c + d)
        t += h
        largest = max(largest, radius)
        if not falling and t > 0 and wall < 0:
            # Its largest lies within this step: where the wall stood still.
            falling = True
            slowing = speeding(t, radius, wall)
            largest = radius - wall * wall / (2 * slowing)
            kept.append(moment(t - wall / slowing, largest, 0.0))
        over = falling and (
            radius <= LEAST_SHARE * largest or wall >= 0 or (t >= BEFORE * width and largest < SMALL * NUCLEUS_M)
        )
        last = kept[-1]
        if over or t - last.t_s >= width / KEPT or abs(radius - last.radius_m) >= CHANGED * last.radius_m:
            kept.append(moment(t, radius, wall))
        if over:
            return kept


def loudness() -> Loudness:
    """The measured snap at 4 cm and at a metre, and the ship beside it."""
    metre = SNAP_PA * NEAR_M
    ship = 1e-6 * 10 ** (SHIP_DB / 20)
    level = 20 * math.log10(metre / 1e-6)
    return Loudness(
        near_db=20 * math.log10(SNAP_PA / 1e-6),
        metre_db=level,
        air_db=level - AIR_DB,
        metre_pa=metre,
        ship_pa=ship,
        ship_w=4 * math.pi * ship**2 / (RHO * SOUND_M_S),
    )


def figures(snap: Snap, moments: list[Moment]) -> Figures:
    """The page's numbers for one snap and its run."""
    around, drop = around_pa(snap), drop_pa(snap)
    margin = around - VAPOUR_PA
    deepest = (drop - (SURFACE_PA - VAPOUR_PA)) / (RHO * G0)
    begun = onset_s(snap)
    top = max(moments, key=lambda m: m.radius_m)
    end = moments[-1]
    grown = begun is not None
    bang = grown and end.radius_m <= LEAST_SHARE * top.radius_m * 1.001
    energy = 4 / 3 * math.pi * top.radius_m**3 * margin
    rayleigh = RAYLEIGH * top.radius_m * math.sqrt(RHO / margin)
    return Figures(
        drop_pa=drop,
        around_pa=around,
        lowest_pa=around - drop,
        deepest_m=deepest if deepest >= 0 else None,
        ending="bang" if bang else "gentle" if grown else "none",
        largest_m=top.radius_m if grown else None,
        lasts_s=end.t_s - begun if begun is not None and bang else None,
        fall_s=end.t_s - top.t_s if bang else None,
        rayleigh_s=rayleigh if bang else None,
        half_s=rayleigh * time_share(0.5) if bang else None,
        wall_m_s=-end.wall_m_s if bang else None,
        energy_j=energy if bang else None,
        ship_s=energy / loudness().ship_w if bang else None,
    )


def time_share(radius_share: float) -> float:
    """How much of Rayleigh's collapse time is over when the bubble has shrunk to ``radius_share``: with ``r³ = cos²θ`` the
    time to there is ``√(2/3)·∫cos^(2/3)θ dθ`` in units of ``R_m·√(ρ/Δp)``, by Simpson's rule."""
    if not 0 < radius_share <= 1:
        raise ValueError("the radius is a share of the largest, above naught to 1")
    angle = math.acos(radius_share**1.5)
    h = angle / SLICES
    total = 0.0
    for k in range(SLICES + 1):
        weight = 1 if k in (0, SLICES) else 4 if k % 2 else 2
        total += weight * math.cos(k * h) ** (2 / 3)
    return math.sqrt(2 / 3) * total * h / 3 / RAYLEIGH
