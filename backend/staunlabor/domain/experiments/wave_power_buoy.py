"""Power from the swell (the page ``wavepower``): how much power a wave carries, and how much of it a buoy takes that goes up
and down in it and turns a generator.

**The wave** is a plain sine on deep water. A metre of its crest carries ``J = ρ·g²·H²·T/(32π)`` (K. Khedkar et al., "The
inertial sea wave energy converter (ISWEC) technology", arXiv:2005.06108, equation 40), its length is ``λ = g·T²/(2π)``
(equation 39). Wikipedia's "Wave power" has 64π for a sea of many waves, reckoned with the significant height.

**The buoy** is an upright cylinder :data:`WIDE_M` across with a flat bottom, as heavy as the water it pushes aside, that only
goes up and down. J. Falnes and A. Kurniawan, "Fundamental formulae for wave-energy conversion", *R. Soc. Open Sci.* 2 (2015)
140305, have its equation of motion (3.4) and, for a buoy narrow beside the wave, the wave's push ``F = σ·ρ·g·S·A`` (after
their 7.13), ``σ ≤ 1`` for the pressure that fades with depth. Here ``σ = e^(−k·d)``, the pressure under the undisturbed wave at
the bottom of the buoy, ``d`` deep (Wikipedia, "Airy wave theory").

A buoy that moves makes waves itself. What that costs follows from the push alone: ``R = k·F²/(8·J)`` (their 7.14). So the most
such a buoy can take is ``F²/(8R) = J/k``, the power of ``λ/2π`` of crest, however wide the buoy is (P. Stansell and D. J.
Pizer, arXiv:1112.3494, §1).

**Water that moves along.** S. Kuchly et al., "Resonance of an object floating within a surface wavefield", arXiv:2501.04857,
put half an ellipsoid's added mass under a floating cylinder (equations 3 to 5). Its limit for a flat body is ``4/3·ρ·a³``, taken
here for every draught: the buoy swings by itself as if it reached ``4a/(3π)`` deeper. For a body
as deep as the page's buoy in step their equation gives less, 1.3 m for 2.1 m and 7.8 s for 8.0 s; the flat one is taken
because the buoy's bottom is flat.

**The generator** brakes in proportion to the speed. The buoy has :data:`MOST_SWING_M` of way up and down; :func:`figures` says
whether the setting keeps within it, and the best brake is the lightest that does and is no lighter than ``|Z|``, the size of
all that hinders the buoy otherwise.

**What it leaves out.** Several waves at once, and waves from several sides; steep and breaking waves; that the wave drives the
water around the buoy's bottom too, which would weaken the push (by 13 % for the page's buoy in step at 8 s); friction and
eddies; the losses of the generator; a brake steered within the swing; the seabed (the wave's formulas want it deeper than half a wavelength,
112 m at 12 s); that a rope only pulls: it is taken as always taut, braking both ways. The buoy is not very narrow beside a wave of
6 s (56 m long), so the numbers are roughest there.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: kg/m³ of sea water, m/s².
RHO = 1025.0
G = 9.81
#: m across, and the area of its section, m².
WIDE_M = 10.0
AREA_M2 = math.pi * WIDE_M**2 / 4
#: m of draught the water moving along adds: 4a/(3π).
ALONG_M = 2 * WIDE_M / (3 * math.pi)
#: m the buoy may go up, and down, from rest.
MOST_SWING_M = 3.0

#: The bounds: the wave's height, m, and period, s; the draught, m; the brake, kN·s/m.
HEIGHT_M = (0.5, 5.0)
PERIOD_S = (6.0, 12.0)
DRAFT_M = (3.0, 35.0)
BRAKE = (10.0, 2500.0)


@dataclass(frozen=True)
class Buoy:
    """A buoy in a wave: the wave from trough to crest, m, its period, s, the buoy's draught, m, and the generator's brake, kN
    for each m/s."""

    height_m: float = 1.5
    period_s: float = 8.0
    draft_m: float = 5.0
    brake: float = 100.0

    def __post_init__(self) -> None:
        if not HEIGHT_M[0] <= self.height_m <= HEIGHT_M[1]:
            raise ValueError("the wave is 0.5 to 5 m high")
        if not PERIOD_S[0] <= self.period_s <= PERIOD_S[1]:
            raise ValueError("a wave takes 6 to 12 s")
        if not DRAFT_M[0] <= self.draft_m <= DRAFT_M[1]:
            raise ValueError("the buoy reaches 3 to 35 m deep")
        if not BRAKE[0] <= self.brake <= BRAKE[1]:
            raise ValueError("the brake is 10 to 2500 kN for each m/s")


@dataclass(frozen=True)
class BuoyFigures:
    #: What a metre of crest carries, kW, and the wave's length, m.
    flux_kw: float
    length_m: float
    #: The period of the buoy left to itself, s, and the draught at which it is the wave's, m.
    own_s: float
    tuned_m: float
    #: The wave's push at its strongest, kN, and what the buoy's own waves cost it, kN·s/m.
    push_kn: float
    waves: float
    #: How far the buoy goes from rest, m, how long after the wave, as a share of a period, and whether it has the way for it.
    swing_m: float
    late: float
    within: bool
    #: What the generator takes, kW, and the width of crest that carries as much, m; the most such a buoy can take, m.
    power_kw: float
    capture_m: float
    most_m: float
    #: The brake that takes most within the buoy's way, kN·s/m.
    best_brake: float


def figures(buoy: Buoy) -> BuoyFigures:
    omega = 2 * math.pi / buoy.period_s
    k = omega**2 / G
    flux_kw = RHO * G**2 * buoy.height_m**2 * buoy.period_s / (32 * math.pi) / 1000
    push = RHO * G * AREA_M2 * math.exp(-k * buoy.draft_m) * buoy.height_m / 2 / 1000
    waves = k * push**2 / (8 * flux_kw)
    # What the buoy's inertia and the water's lift leave over when they do not cancel.
    stiff = RHO * G * AREA_M2 / 1000
    mass = RHO * AREA_M2 * (buoy.draft_m + ALONG_M) / 1000
    over = omega * mass - stiff / omega
    speed = push / math.hypot(waves + buoy.brake, over)
    power_kw = buoy.brake * speed**2 / 2
    swing_m = speed / omega
    # The brake that just keeps the buoy within its way, if it needs one.
    room = (push / (omega * MOST_SWING_M)) ** 2 - over**2
    holding = math.sqrt(room) - waves if room > 0 else 0.0
    return BuoyFigures(
        flux_kw=flux_kw,
        length_m=2 * math.pi / k,
        own_s=2 * math.pi * math.sqrt((buoy.draft_m + ALONG_M) / G),
        tuned_m=1 / k - ALONG_M,
        push_kn=push,
        waves=waves,
        swing_m=swing_m,
        late=0.25 + math.atan2(over, waves + buoy.brake) / (2 * math.pi),
        within=swing_m <= MOST_SWING_M * (1 + 1e-9),
        power_kw=power_kw,
        capture_m=power_kw / flux_kw,
        most_m=1 / k,
        best_brake=max(math.hypot(waves, over), holding),
    )


def heights(buoy: Buoy, t: float) -> tuple[float, float]:
    """The water's height at the buoy's place without the buoy, and the buoy's, m from rest, ``t`` seconds after a crest."""
    if not math.isfinite(t):
        raise ValueError("a moment is a number of seconds")
    shown = figures(buoy)
    turn = 2 * math.pi * t / buoy.period_s
    return buoy.height_m / 2 * math.cos(turn), shown.swing_m * math.cos(turn - 2 * math.pi * shown.late)
