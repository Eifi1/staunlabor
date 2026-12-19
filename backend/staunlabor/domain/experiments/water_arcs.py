"""The jumping water arcs (the page ``arcs``): smooth jets of water leap from
basin to basin as arcs, and a short piece cut from one flies the same arc as
the whole jet.

The exhibit is a row of nozzles in the ground, each aimed at the next. Calmed
water leaves them as jets so smooth that they look like bent glass rods; now
and then a valve cuts a jet into short pieces, and each piece flies along the
very arc the whole jet drew.

**Every parcel a thrown stone** (:func:`position`). Outside the nozzle the
water's pressure is the air's (its surface tension adds a little, the same
along a smooth jet), so no parcel pushes another along: each flies on its own
under gravity, ``x = v₀·cos θ·t``, ``y = v₀·sin θ·t − g·t²/2`` (Wikipedia,
"Projectile motion"), and lands ``R = v₀²·sin 2θ/g`` away after
``T = 2·v₀·sin θ/g``, highest at ``H = v₀²·sin²θ/(2g)``. The nozzle's speed is
Torricelli's, ``v₀ = √(2g·h)`` for the head ``h``, the pressure at the nozzle
as a height of water (Wikipedia, "Torricelli's law"; there too: "Every jet ...
takes a parabolic path whose directrix is the surface of the water", so at
45° a jet lands ``2h`` away, the farthest). A piece is only a choice of
parcels; the valve decides which fly, not how.

**The piece's centre** (:func:`centre`). Surface tension rounds a piece's
ends and may break it into drops, but it is a force inside the piece, and the
centre of mass of a body moves as a particle under the outside forces alone
(Wikipedia, "Center of mass"): gravity. For parcels that left the nozzle
evenly through the valve's open time ``Δt``, the centre lies on a parabola as
the jet's, ``g·Δt²/24`` under it, the piece being bent along the arc
(derived: the mean of ``y`` over the launch times).

**Thicker at the top** (:func:`radius_at`). Along the jet the flow ``Q`` is
the same, ``Q = π·a²·v``, and the speed follows Bernoulli, ``v² = v₀² − 2g·y``
(Bush, MIT 18.357 lecture notes, lecture 5, eqs. 1, 7 and 8, for a jet falling
straight down): ``a = a₀·√(v₀/v)``. At the top the water moves at
``v₀·cos θ`` only, and the jet is ``1/√cos θ`` as thick as at the nozzle,
1.19 times at 45°. A piece likewise shortens to ``cos θ`` of its length there.

**Smooth, then drops** (:func:`breakup_s`). A jet is unstable (Rayleigh's
analysis, Wikipedia, "Plateau–Rayleigh instability"): a ripple on it grows,
fastest at the wavelength ``λ ≈ 9.02·a``, until it pinches the jet into
drops, each one wavelength's water, ``d = (6·a²·λ)^(1/3)`` across (derived).
A ripple grows ``e``-fold in ``√(ρD³/σ)·(1 + 3Z)`` with the Ohnesorge number
``Z = μ/√(ρσD)``, and the jet breaks once ``δ₀·e^(Ωt)`` reaches its radius:
``t_b = ln(a/δ₀)·√(ρD³/σ)·(1 + 3Z)``, the scaling law
``L/D = ln(D/(2δ₀))·We^(1/2)·(1 + 3Z)`` divided by the speed (Kooij, Jordan,
van Rijn, Ribe and Bonn, *What determines the breakup length of a jet?*,
arXiv:2412.15974, 2024, eq. 4). They found the smallest ripple a laminar jet
starts with to be the surface's thermal one, ``δ₀ = √(k_B·T/(√8·π²·σ))``
(their eq. 6), 4.5·10⁻¹¹ m for water: no smoother nozzle makes a longer jet.
So the breakup time depends on the nozzle and the water, not on the speed:
the page's 8 mm jet stays whole 1.54 s, its arc lasts 0.64 s.

**Why it is smooth at all** (:func:`straw_reynolds`). At the nozzle the
Reynolds number ``Re = v₀·D/ν`` is some 35,000, where water in a long pipe
runs turbulent (above about 2000, Fuller's patent, US 4,795,092, 1989; 2300 to
2900, Wikipedia, "Reynolds number"). A laminar nozzle first calms the water in
small passages, "a plurality of screens ... or a stack of small tubes", where
``Re`` stays under about 500 and the flow "will settle toward and develop into
laminar flow" (Fuller), and lets it out through a thin orifice, with no long
pipe after it in which it could turn. Assumed for the page: a calming tank
15 cm across packed with straws of 5 mm, which puts ``Re`` in a straw at 63.

**The exhibit's jet** (:class:`Jet`). A head of 1 m, 45°, an 8 mm nozzle (all
assumed: the exhibit's own are not published), a valve open 0.1 s a piece:
4.43 m/s, 0.22 L/s, landing 2.00 m away after 0.64 s, pieces of 44 cm.

**What it leaves out.** The air: its drag slows a short piece a little more
than the jet, whose body behind the tip it hardly touches. The valve's own
opening and closing, which in a real one leaves a slower, spraying tail. How
the piece's ends round off and pull in, which moves its parcels but not its
centre. The jet's stretching on the way down and its thickening on the way up,
which change how fast a ripple grows; the breakup time is a straight jet's of
the nozzle's size. Ripples from the pump or the pipes, which only shorten the
jet; turbulence from a nozzle without calming, which breaks a jet far sooner.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Water at 20 °C: its density, kg/m³ ("Water (data page)"), its viscosity,
#: Pa·s ("Viscosity", after the CRC Handbook), its surface tension, N/m
#: ("Surface tension": 72.8 mN/m).
WATER_KG_M3 = 998.2
WATER_PA_S = 1.0016e-3
WATER_N_M = 0.0728
#: Its kinematic viscosity ``ν = μ/ρ``, m²/s.
WATER_NU = WATER_PA_S / WATER_KG_M3
#: Boltzmann's constant (exact since 2019), J/K, and the room's temperature, K.
BOLTZMANN_J_K = 1.380649e-23
ROOM_K = 293.15
#: Rayleigh's fastest ripple: ``λ ≈ 9.02·a`` (Wikipedia; Bush, eq. 30).
FASTEST = 9.02
#: The calming tank behind the nozzle and its straws, m (assumed).
TANK_M = 0.15
STRAW_M = 0.005
#: Fuller's two Reynolds numbers: fully developed flow laminar below, turbulent above.
LAMINAR_RE = 500.0
TURBULENT_RE = 2000.0
#: The nozzles the engine takes, m; the narrowest and widest the search for a
#: whole jet tries, and its halvings.
NOZZLE_LOWEST_M = 0.001
NOZZLE_HIGHEST_M = 0.02
HALVINGS = 60
#: The page's start: the valve cutting the jet into pieces.
START_VALVE = "pieces"


@dataclass(frozen=True)
class Jet:
    #: h: the head, the pressure at the nozzle as a height of water.
    head_m: float = 1.0
    #: θ: the nozzle's angle above the level.
    angle_deg: float = 45.0
    #: D: the nozzle's bore, the jet's thickness as it leaves.
    nozzle_m: float = 0.008
    #: Δt: how long the valve stays open for one piece.
    open_s: float = 0.1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.head_m) and 0.1 <= self.head_m <= 5):
            raise ValueError("a head of 0.1 to 5 m")
        if not (math.isfinite(self.angle_deg) and 5 <= self.angle_deg <= 85):
            raise ValueError("a nozzle aimed 5° to 85° above the level")
        if not (math.isfinite(self.nozzle_m) and NOZZLE_LOWEST_M <= self.nozzle_m <= NOZZLE_HIGHEST_M):
            raise ValueError("a nozzle of 1 to 20 mm")
        if not (math.isfinite(self.open_s) and 0.01 <= self.open_s <= 2):
            raise ValueError("a valve open 0.01 to 2 s a piece")


def _age(age_s: float) -> None:
    if not (math.isfinite(age_s) and age_s >= 0):
        raise ValueError("a parcel's age is naught or more")


def speed_m_s(jet: Jet) -> float:
    """``v₀ = √(2g·h)``: Torricelli's speed at the nozzle."""
    return math.sqrt(2 * G * jet.head_m)


def _parts(jet: Jet) -> tuple[float, float]:
    """The speed's level and upward parts at the nozzle."""
    v, theta = speed_m_s(jet), math.radians(jet.angle_deg)
    return v * math.cos(theta), v * math.sin(theta)


def position(jet: Jet, age_s: float) -> tuple[float, float]:
    """Where the water that left the nozzle ``age_s`` ago is: ``(x, y)`` from
    the nozzle, ``y`` up; after the flight, below the nozzle's level."""
    _age(age_s)
    vx, vy = _parts(jet)
    return vx * age_s, vy * age_s - G * age_s**2 / 2


def speed_at(jet: Jet, age_s: float) -> float:
    """``|v|`` of that water: the level part stays, the upward part falls by ``g·t``."""
    _age(age_s)
    vx, vy = _parts(jet)
    return math.hypot(vx, vy - G * age_s)


def radius_at(jet: Jet, age_s: float) -> float:
    """``a = a₀·√(v₀/v)``: the jet's radius there, the flow the same all along."""
    return jet.nozzle_m / 2 * math.sqrt(speed_m_s(jet) / speed_at(jet, age_s))


def range_m(jet: Jet) -> float:
    """``R = v₀²·sin 2θ/g``: where the jet comes down to the nozzle's level."""
    return speed_m_s(jet) ** 2 * math.sin(2 * math.radians(jet.angle_deg)) / G


def apex_m(jet: Jet) -> float:
    """``H = v₀²·sin²θ/(2g)``: the arc's top over the nozzle."""
    return (speed_m_s(jet) * math.sin(math.radians(jet.angle_deg))) ** 2 / (2 * G)


def flight_s(jet: Jet) -> float:
    """``T = 2·v₀·sin θ/g``: how long the water flies back to the nozzle's level."""
    return 2 * speed_m_s(jet) * math.sin(math.radians(jet.angle_deg)) / G


def flow_m3_s(jet: Jet) -> float:
    """``Q = π·a₀²·v₀``: the water through the nozzle."""
    return math.pi * (jet.nozzle_m / 2) ** 2 * speed_m_s(jet)


def centre(jet: Jet, age_s: float) -> tuple[float, float]:
    """The centre of mass of a piece whose front left ``age_s`` ago, the
    whole piece out: the mean over its launch times, ``τ = age − Δt/2`` in the
    middle, ``(v₀ cos θ·τ, v₀ sin θ·τ − g·(τ² + Δt²/12)/2)``."""
    _age(age_s)
    if age_s < jet.open_s:
        raise ValueError("the piece is not yet all out of the nozzle")
    vx, vy = _parts(jet)
    tau = age_s - jet.open_s / 2
    return vx * tau, vy * tau - G * (tau**2 + jet.open_s**2 / 12) / 2


def sag_m(jet: Jet) -> float:
    """``g·Δt²/24``: how far the piece's centre flies under the jet's arc."""
    return G * jet.open_s**2 / 24


def reynolds(jet: Jet) -> float:
    """``Re = v₀·D/ν`` at the nozzle."""
    return speed_m_s(jet) * jet.nozzle_m / WATER_NU


def straw_reynolds(jet: Jet) -> float:
    """``Re`` in a straw of the calming tank: the flow's speed across the tank
    times the straw's bore, over ``ν``."""
    return flow_m3_s(jet) / (math.pi * TANK_M**2 / 4) * STRAW_M / WATER_NU


def weber(jet: Jet) -> float:
    """``We = ρ·v₀²·D/σ``: the jet's momentum against its surface tension."""
    return WATER_KG_M3 * speed_m_s(jet) ** 2 * jet.nozzle_m / WATER_N_M


def ohnesorge(nozzle_m: float) -> float:
    """``Z = μ/√(ρ·σ·D)``: the water's viscosity against its inertia and tension."""
    return WATER_PA_S / math.sqrt(WATER_KG_M3 * WATER_N_M * nozzle_m)


def ripple_m() -> float:
    """``δ₀ = √(k_B·T/(√8·π²·σ))``: the surface's thermal ripple, the smallest
    a laminar jet starts with (Kooij et al., eq. 6)."""
    return math.sqrt(BOLTZMANN_J_K * ROOM_K / (math.sqrt(8) * math.pi**2 * WATER_N_M))


def growth_s(nozzle_m: float) -> float:
    """``√(ρD³/σ)·(1 + 3Z)``: the time in which a ripple grows ``e``-fold."""
    return math.sqrt(WATER_KG_M3 * nozzle_m**3 / WATER_N_M) * (1 + 3 * ohnesorge(nozzle_m))


def breakup_s(nozzle_m: float) -> float:
    """``t_b = ln(a/δ₀)·√(ρD³/σ)·(1 + 3Z)``: how long a jet of that nozzle
    stays whole, whatever its speed."""
    return math.log(nozzle_m / 2 / ripple_m()) * growth_s(nozzle_m)


def wavelength_m(jet: Jet) -> float:
    """``λ = 9.02·a₀``: the fastest ripple's length at the nozzle."""
    return FASTEST * jet.nozzle_m / 2


def drop_m(jet: Jet) -> float:
    """``d = (6·a₀²·λ)^(1/3)``: a drop of one wavelength's water."""
    return (6 * (jet.nozzle_m / 2) ** 2 * wavelength_m(jet)) ** (1 / 3)


def whole_from_m(jet: Jet) -> float:
    """The narrowest nozzle whose jet arrives whole at this head and angle,
    by halving between 1 and 20 mm (a wider nozzle stays whole longer); the
    narrowest itself where even it arrives whole. The widest keeps a jet whole
    6.4 s, longer than any flight the engine takes (2.0 s at most), so there
    always is one."""
    flight = flight_s(jet)
    if breakup_s(NOZZLE_LOWEST_M) >= flight:
        return NOZZLE_LOWEST_M
    low, high = NOZZLE_LOWEST_M, NOZZLE_HIGHEST_M
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if breakup_s(middle) >= flight:
            high = middle
        else:
            low = middle
    return high


@dataclass(frozen=True)
class ArcsFigures:
    #: v₀ and Q at the nozzle.
    speed_m_s: float
    flow_l_s: float
    #: R, H and T; the farthest any angle reaches at this head, v₀²/g = 2h.
    range_m: float
    apex_m: float
    flight_s: float
    best_range_m: float
    #: The jet's radius at the top, and how much thicker than at the nozzle.
    apex_radius_m: float
    thicker: float
    #: A piece's length as it leaves and at the top; its centre under the arc.
    piece_m: float
    piece_apex_m: float
    sag_m: float
    #: Re at the nozzle and in a straw; We; Z.
    reynolds: float
    straw_reynolds: float
    weber: float
    ohnesorge: float
    #: δ₀, ln(a/δ₀), the e-fold time, how long and how far the jet stays whole.
    ripple_m: float
    log_factor: float
    growth_s: float
    breakup_s: float
    breakup_m: float
    #: λ and a drop's diameter.
    wavelength_m: float
    drop_m: float
    #: Whether the jet lands whole; where it breaks if not; the narrowest whole nozzle.
    whole: bool
    breaks_at: tuple[float, float] | None
    whole_from_m: float


def figures(jet: Jet) -> ArcsFigures:
    """The page's numbers for ``jet``."""
    v, flight, broken = speed_m_s(jet), flight_s(jet), breakup_s(jet.nozzle_m)
    whole = broken >= flight
    return ArcsFigures(
        speed_m_s=v,
        flow_l_s=flow_m3_s(jet) * 1000,
        range_m=range_m(jet),
        apex_m=apex_m(jet),
        flight_s=flight,
        best_range_m=v * v / G,
        apex_radius_m=radius_at(jet, flight / 2),
        thicker=radius_at(jet, flight / 2) / (jet.nozzle_m / 2),
        piece_m=v * jet.open_s,
        piece_apex_m=_parts(jet)[0] * jet.open_s,
        sag_m=sag_m(jet),
        reynolds=reynolds(jet),
        straw_reynolds=straw_reynolds(jet),
        weber=weber(jet),
        ohnesorge=ohnesorge(jet.nozzle_m),
        ripple_m=ripple_m(),
        log_factor=math.log(jet.nozzle_m / 2 / ripple_m()),
        growth_s=growth_s(jet.nozzle_m),
        breakup_s=broken,
        breakup_m=v * broken,
        wavelength_m=wavelength_m(jet),
        drop_m=drop_m(jet),
        whole=whole,
        breaks_at=None if whole else position(jet, broken),
        whole_from_m=whole_from_m(jet),
    )
