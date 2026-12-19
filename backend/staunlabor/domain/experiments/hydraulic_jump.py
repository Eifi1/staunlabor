"""The jump in the sink: a jet from a tap hits the flat bottom of a sink and
spreads in a thin, fast film, which at a ring suddenly stands deep and slow,
the circular hydraulic jump.

**The jet** (:func:`jet`). From the tap's mouth, ``R_N`` across its radius, the
water leaves at ``U₀ = Q/(πR_N²)`` and falls ``Z`` to the bottom, faster and
thinner: Bernoulli and continuity with the surface tension's pressure inside
the jet, ``U/U₀ = (1 + 2gZ/U₀² + (2σ/(ρU₀²))(1/R_N − 1/a))^(1/2)`` and
``a/R_N`` the same bracket to the power −1/4 (Bush & Aristoff, *J. Fluid Mech.*
489, 229, 2003, eq. 3.1). ``a`` is on both sides, so it is iterated.

**The film** (:func:`film`). Watson (*J. Fluid Mech.* 20, 481, 1964) solved the
spreading layer with boundary-layer theory, as De Cock et al. ("Dynamics of a
thin radial liquid flow", Gembloux and the von Karman Institute, the authors'
preprint, §2.1) restate it. Near the jet the speed outside a growing boundary
layer is still the jet's ``U``: the layer is ``δ = (√3c³νr/((π − c√3)U))^(1/2)``
thick and the film ``h = a²/(2r) + (1 − 2π/(3√3c²))·δ``, the jet's water spread
over a widening ring plus the layer's displacement (their eqs. 15, 17). From
``r₀ = 0.3155·(Qa²/ν)^(1/3)``, where the layer reaches the surface, the whole
film is a similarity profile ``u = U_s(r)·f(z/h)``, ``U_s = 27c²Q²/(8π⁴ν(r³ + l³))``
and ``h = 2π²ν(r³ + l³)/(3√3Qr)`` with ``l = 0.5673·(Qa²/ν)^(1/3)`` (eqs. 10, 11,
19, 20): friction at the bottom slows it, and it thickens. ``c = 1.402`` is
Watson's constant; the profile carries ``∫f dη = 2π/(3√3c²)`` of the flux (their
eq. 8) and ``∫f² dη = 2/(3c)`` of the momentum (Bhagat et al. 2020 use 0.4755;
from ``f' = c√(1 − f³)``, the profile Watson's equation gives once integrated).
Here ``r₀`` and ``l`` are worked out from ``c``: 0.3156 and 0.5673.

**The jump** (:func:`jump_m`). Where the water stands deep, ``H``, the
momentum the film brings in balances the deep water's pressure and the momentum
it carries away, per unit length of the ring: ``∫u²dz = ½gH² + Q²/(4π²R²H) +
σH/(ρR)``, the film's own ``½gh²`` left out as ``h ≪ H``. The last term is the
surface tension's pull along the ring's curved step, ``2πσH`` round it (Bush &
Aristoff, eqs. 2.8 and 2.9); without it the balance is Watson's. With the film
above, this is Bush and Aristoff's eqs. (2.10) and (2.11). The ring stands where
the film's momentum, falling outward, meets the push, which falls less: inside
it the film pushes the ring out, outside the deep water pushes it in.
Without friction the film's momentum stays ``U²a²/(2r)`` and the ring stands
much farther out (their "inviscid prediction ... in the limit of Re → ∞").

**The depth outside** (:class:`Sink` ``edge``). At an open edge the water
stands as a puddle's rim holds it, ``H ≈ √(2σ/(ρg))``, 3.8 mm for water (Bhagat,
Wilson & Linden, arXiv:2010.04107, 2020, eq. 3.11; Mohajer and Li measured 3.83
mm, their Table 2); or a wall round the sink holds it at its own height, as
Bush and Aristoff's outer wall did.

**Which force sets the radius** — the dispute. Bhagat, Jha, Linden and Wilson
(*J. Fluid Mech.* 851, R5, 2018) found the radius the same on a floor, a wall
and a ceiling, and claimed surface tension, not gravity, sets it, with
``R ≈ 0.29·Q^(3/4)ρ^(1/4)ν^(−1/4)σ^(−1/4)``; their 2020 paper adds gravity
(:func:`bhagat_m`, eq. 3.6). Duchesne, Andersen and Bohr (*Phys. Rev. Fluids*
4, 084001, 2019) showed their new energy term wrong: surface tension acts only
through the Laplace pressure of a curved surface. Duchesne and Limat (*J. Fluid
Mech.* 937, R2, 2022) reconciled the two: with the depth outside set by
surface tension, Watson's balance gives Bhagat's scaling; with a film flowing
far out, Bohr, Dimon and Putkaradze's ``R ∼ Q^(5/8)ν^(−3/8)g^(−1/8)`` (*J. Fluid
Mech.* 254, 635, 1993). The page computes Watson's balance with the curvature
force, and gives Bhagat's formula beside it.

**What it leaves out.** The impact region inside the jet's radius; a film that
turns turbulent at large flows; the water's slope just beyond the ring and the
eddy under it (the ring as a sudden step, Watson's uniform flow beyond); the
deep water's own friction on its way to the edge (Bohr's outer flow); the
weir's head over a wall; the sink's slope; a ring that breaks into polygons.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: Watson's constant of the similarity profile (De Cock et al., eq. 8: "c is a
#: constant of integration equal to 1.402").
C = 1.402
#: The profile's share of the flux, ``∫f dη = 2π/(3√3c²)``, and of the momentum,
#: ``∫f² dη = 2/(3c)``.
FLUX_SHARE = 2 * math.pi / (3 * math.sqrt(3) * C * C)
MOMENTUM_SHARE = 2 / (3 * C)
#: ``r₀`` and ``l`` in units of ``(Qa²/ν)^(1/3)``: where the boundary layer
#: reaches the surface, ``U·δ(r₀)·r₀ = 3√3c²Q/(4π²)``, and where the similarity
#: film's speed is the jet's there.
BOUNDARY_K = (27 * C * (math.pi - C * math.sqrt(3)) / (16 * math.sqrt(3) * math.pi**3)) ** (1 / 3)
LENGTH_K = (27 * C * C / (8 * math.pi**3) - BOUNDARY_K**3) ** (1 / 3)
#: Bhagat et al. 2020's constants: ``R = 0.2705·R_ST·ζ`` and ``Q*_c = 5.78·σ²/(νρ²g)``.
BHAGAT_K = 0.2705
BHAGAT_FLOW_K = 5.78
#: The liquids (Bhagat, Wilson & Linden 2020, Table 1): density kg/m³,
#: kinematic viscosity m²/s, surface tension N/m. Water and water with a
#: surfactant (Mohajer & Li), an ethylene glycol solution (Bohr et al. 1996),
#: water with glycerine (Duchesne et al. 2014).
LIQUIDS: dict[str, tuple[float, float, float]] = {
    "water": (1000.0, 1.002e-6, 0.072),
    "soapy": (1000.0, 1.002e-6, 0.037),
    "glycol": (1100.0, 7.6e-6, 0.045),
    "glycerine": (1190.0, 18e-6, 0.065),
}
#: The depth outside: as an open edge holds it, or as a wall does.
EDGES = ("open", "wall")
#: What stands in the sink: the ring; the deep water up to the jet; a film the
#: water outside is too shallow to stop; a ring beyond the sink's edge.
OUTCOMES = ("jump", "drowned", "shallow", "beyond")
#: The sink's flat bottom from the jet out to its edge, m (assumed).
SINK_M = 0.15
#: The engine's bounds: the flow, L/min; the tap's bore, its radius, m; from the
#: tap to the bottom, m; the wall's depth, m.
FLOW_L_MIN = (0.5, 10.0)
NOZZLE_M = (0.001, 0.008)
FALL_M = (0.0, 0.5)
DEPTH_M = (0.0005, 0.05)
#: The search for the ring: radii from the jet's out to this far, m, in this
#: many steps of equal ratio; then the bracket halved this often.
SEARCH_M = 2.0
SEARCH_STEPS = 600
HALVINGS = 100


def _within(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


@dataclass(frozen=True)
class Sink:
    #: Q: the tap's flow, L/min.
    flow_l_min: float = 3.0
    #: R_N: the radius of the tap's bore, m.
    nozzle_m: float = 0.004
    #: Z: from the tap's mouth down to the bottom, m.
    fall_m: float = 0.2
    #: The liquid, a key of :data:`LIQUIDS`.
    liquid: str = "water"
    #: "open": the water outside stands as deep as an open edge holds it;
    #: "wall": a wall round the sink holds it at ``depth_m``.
    edge: str = "open"
    #: H with a wall, m.
    depth_m: float = 0.006

    def __post_init__(self) -> None:
        if not _within(self.flow_l_min, FLOW_L_MIN):
            raise ValueError("the flow is 0.5 to 10 L/min")
        if not _within(self.nozzle_m, NOZZLE_M):
            raise ValueError("the tap's bore is 1 to 8 mm in radius")
        if not _within(self.fall_m, FALL_M):
            raise ValueError("the tap is naught to 50 cm above the bottom")
        if self.liquid not in LIQUIDS:
            raise ValueError("the liquid is water, soapy, glycol or glycerine")
        if self.edge not in EDGES:
            raise ValueError("the edge is open or a wall")
        if not _within(self.depth_m, DEPTH_M):
            raise ValueError("the wall holds 0.5 to 50 mm of water")


@dataclass(frozen=True)
class Liquid:
    density_kg_m3: float
    viscosity_m2_s: float
    tension_n_m: float


def liquid(s: Sink) -> Liquid:
    rho, nu, sigma = LIQUIDS[s.liquid]
    return Liquid(density_kg_m3=rho, viscosity_m2_s=nu, tension_n_m=sigma)


def flow_m3_s(s: Sink) -> float:
    return s.flow_l_min / 60_000


def puddle_m(s: Sink) -> float:
    """``√(2σ/(ρg))``: how deep the water stands at an open edge."""
    f = liquid(s)
    return math.sqrt(2 * f.tension_n_m / (f.density_kg_m3 * G))


def depth_m(s: Sink) -> float:
    """``H``: the depth outside the ring, at an open edge or held by the wall."""
    return puddle_m(s) if s.edge == "open" else s.depth_m


@dataclass(frozen=True)
class Jet:
    #: U₀: leaving the tap; U: at the bottom, m/s.
    nozzle_m_s: float
    speed_m_s: float
    #: a: the jet's radius at the bottom, m.
    radius_m: float


def jet(s: Sink) -> Jet:
    """The jet at the bottom, Bush and Aristoff's eq. (3.1): ``a`` from the
    bracket, the bracket from ``a``, until ``a`` no longer changes."""
    f, q = liquid(s), flow_m3_s(s)
    u0 = q / (math.pi * s.nozzle_m**2)
    capillary = 2 * f.tension_n_m / (f.density_kg_m3 * u0 * u0)
    a = s.nozzle_m
    for _ in range(200):
        bracket = 1 + 2 * G * s.fall_m / (u0 * u0) + capillary * (1 / s.nozzle_m - 1 / a)
        nxt = s.nozzle_m * bracket**-0.25
        done = abs(nxt - a) <= 1e-15 * a
        a = nxt
        if done:
            break
    return Jet(nozzle_m_s=u0, speed_m_s=q / (math.pi * a * a), radius_m=a)


@dataclass(frozen=True)
class _Bed:
    """What every point of the film needs, worked out once for a sink: the
    flow, the liquid, the jet at the bottom, ``r₀``, ``l³`` and ``H``."""

    q: float
    nu: float
    rho: float
    sigma: float
    a: float
    u: float
    r0: float
    l3: float
    depth: float


def _bed(s: Sink) -> _Bed:
    f, j, q = liquid(s), jet(s), flow_m3_s(s)
    scale = (q * j.radius_m**2 / f.viscosity_m2_s) ** (1 / 3)
    return _Bed(
        q=q,
        nu=f.viscosity_m2_s,
        rho=f.density_kg_m3,
        sigma=f.tension_n_m,
        a=j.radius_m,
        u=j.speed_m_s,
        r0=BOUNDARY_K * scale,
        l3=(LENGTH_K * scale) ** 3,
        depth=depth_m(s),
    )


def reynolds(s: Sink) -> float:
    """``Re = Q/(aν)``, the jet's Reynolds number as Watson's constants take it."""
    b = _bed(s)
    return b.q / (b.a * b.nu)


def boundary_m(s: Sink) -> float:
    """``r₀ = 0.3156·(Qa²/ν)^(1/3)``: where the boundary layer has grown through the whole film."""
    return _bed(s).r0


@dataclass(frozen=True)
class FilmPoint:
    #: h: the film's thickness, m.
    depth_m: float
    #: U_s: its speed at the surface; ū = Q/(2πrh): its mean speed, m/s.
    surface_m_s: float
    mean_m_s: float
    #: ∫u² dz: the momentum it carries, per unit length and density, m³/s².
    momentum_m3_s2: float
    #: δ: the boundary layer's thickness; None where it fills the film.
    layer_m: float | None
    #: Fr = ū/√(gh).
    froude: float


def _layer_k(b: _Bed) -> float:
    """``δ/√r`` under the jet's speed: ``(√3c³ν/((π − c√3)U))^(1/2)``."""
    return math.sqrt(math.sqrt(3) * C**3 * b.nu / ((math.pi - C * math.sqrt(3)) * b.u))


def _film(b: _Bed, r: float) -> FilmPoint:
    if r <= b.r0:
        layer = _layer_k(b) * math.sqrt(r)
        h = b.a * b.a / (2 * r) + (1 - FLUX_SHARE) * layer
        momentum = b.u * b.u * (b.a * b.a / (2 * r) + (MOMENTUM_SHARE - FLUX_SHARE) * layer)
        surface: float = b.u
        shown: float | None = layer
    else:
        cube = r**3 + b.l3
        surface = 27 * C * C * b.q * b.q / (8 * math.pi**4 * b.nu * cube)
        h = 2 * math.pi**2 * b.nu * cube / (3 * math.sqrt(3) * b.q * r)
        momentum = surface * surface * h * MOMENTUM_SHARE
        shown = None
    mean = b.q / (2 * math.pi * r * h)
    return FilmPoint(
        depth_m=h,
        surface_m_s=surface,
        mean_m_s=mean,
        momentum_m3_s2=momentum,
        layer_m=shown,
        froude=mean / math.sqrt(G * h),
    )


def film(s: Sink, r_m: float) -> FilmPoint:
    """Watson's film at ``r_m`` from the jet's axis: the boundary layer under
    the jet's speed out to ``r₀``, the similarity profile beyond."""
    b = _bed(s)
    if not (math.isfinite(r_m) and r_m >= b.a):
        raise ValueError("the film begins at the jet's radius")
    return _film(b, r_m)


def _push(b: _Bed, r: float, curvature: bool) -> float:
    out = G * b.depth * b.depth / 2 + b.q * b.q / (4 * math.pi**2 * r * r * b.depth)
    return out + (b.sigma * b.depth / (b.rho * r) if curvature else 0.0)


def push_m3_s2(s: Sink, r_m: float, curvature: bool = True) -> float:
    """What the deep water outside a ring at ``r_m`` holds against, per unit
    length and density: its pressure ``½gH²``, the momentum it carries away
    ``Q²/(4π²r²H)`` and, with ``curvature``, the step's pull ``σH/(ρr)``."""
    if not (math.isfinite(r_m) and r_m > 0):
        raise ValueError("a ring has a positive radius")
    return _push(_bed(s), r_m, curvature)


def _outermost_root(excess: Callable[[float], float], lo_m: float) -> float | None:
    """The outermost radius where ``excess`` turns from below naught to above
    it, outward: scanned in equal ratios from ``lo_m`` out to
    :data:`SEARCH_M`, then the bracket halved; None where it never does."""
    ratio = (SEARCH_M / lo_m) ** (1 / SEARCH_STEPS)
    above = excess(SEARCH_M) >= 0
    for i in range(SEARCH_STEPS - 1, -1, -1):
        inner = lo_m * ratio**i
        below = excess(inner) < 0
        if below and above:
            lo, hi = inner, lo_m * ratio ** (i + 1)
            for _ in range(HALVINGS):
                mid = (lo + hi) / 2
                if excess(mid) < 0:
                    lo = mid
                else:
                    hi = mid
            return (lo + hi) / 2
        above = not below
    return None


def _jump(b: _Bed, curvature: bool) -> float | None:
    return _outermost_root(lambda r: _push(b, r, curvature) - _film(b, r).momentum_m3_s2, b.a)


def jump_m(s: Sink, curvature: bool = True) -> float | None:
    """The ring's radius: where the film's momentum meets the deep water's
    push, turning from below it to above it outward (Bush and Aristoff's eqs.
    2.10 and 2.11; Watson's without ``curvature``); None where the deep water
    is everywhere the stronger."""
    return _jump(_bed(s), curvature)


def inviscid_m(s: Sink) -> float | None:
    """The ring without friction: the film's momentum stays ``U²a²/(2r)``, so
    ``gH²a²R/Q² + a²/(2π²RH) = 1/π²``, the larger root; None where there is none."""
    b = _bed(s)
    k2, k0 = G * b.depth**2 * b.a**2 / b.q**2, b.a**2 / (2 * math.pi**2 * b.depth)
    disc = 1 / math.pi**4 - 4 * k2 * k0
    return None if disc < 0 else (1 / math.pi**2 + math.sqrt(disc)) / (2 * k2)


def critical_m(s: Sink) -> float | None:
    """Where the film, had it not jumped, would slow to ``Fr = 1``: the
    outermost radius where its Froude number falls through one."""
    b = _bed(s)
    return _outermost_root(lambda r: 1 - _film(b, r).froude, b.a)


def bhagat_m(s: Sink) -> float:
    """Bhagat, Wilson and Linden's radius (2020, eqs. 3.1 and 3.6):
    ``R = 0.2705·R_ST·(√(Q*⁻² + 2Q*⁻¹) − Q*⁻¹)^(1/4)``, ``R_ST =
    Q^(3/4)ρ^(1/4)/(ν^(1/4)σ^(1/4))``, ``Q* = Q/(5.78·σ²/(νρ²g))``."""
    b = _bed(s)
    scale = b.q**0.75 * b.rho**0.25 / (b.nu**0.25 * b.sigma**0.25)
    inverse = BHAGAT_FLOW_K * b.sigma**2 / (b.nu * b.rho**2 * G) / b.q
    return BHAGAT_K * scale * (math.sqrt(inverse * inverse + 2 * inverse) - inverse) ** 0.25


def _outcome(b: _Bed, ring: float | None) -> str:
    """What stands in the sink: the ring; the deep water up to the jet; a film
    the water outside is too shallow to stop (no deeper than it, or flowing on
    faster than its waves, ``Fr ≥ 1``); a ring beyond the sink's edge. Where
    no ring stands, the water outside is too deep where it would flow away
    slower than its waves even at the jet, too shallow where faster."""
    if ring is None:
        at_jet = b.q / (2 * math.pi * b.a * b.depth)
        return "shallow" if at_jet / math.sqrt(G * b.depth) >= 1 else "drowned"
    after = b.q / (2 * math.pi * ring * b.depth)
    if _film(b, ring).depth_m >= b.depth or after / math.sqrt(G * b.depth) >= 1:
        return "shallow"
    return "beyond" if ring > SINK_M else "jump"


def outcome(s: Sink) -> str:
    """One of :data:`OUTCOMES` for the ring with the curvature force."""
    b = _bed(s)
    return _outcome(b, _jump(b, True))


def _inside_s(b: _Bed, r: float) -> float:
    """``∫2πrh dr/Q`` within the film from the jet's edge to ``r``: the layer's
    part to ``r₀``, the similarity film's beyond, both in closed form."""
    upto = max(b.a, min(r, b.r0))
    volume = math.pi * b.a * b.a * (upto - b.a)
    volume += 2 * math.pi * (1 - FLUX_SHARE) * _layer_k(b) * 0.4 * (upto**2.5 - b.a**2.5)
    start = max(b.a, b.r0)
    if r > start:
        k = 4 * math.pi**3 * b.nu / (3 * math.sqrt(3) * b.q)
        volume += k * ((r**4 - start**4) / 4 + b.l3 * (r - start))
    return volume / b.q


def _travel(b: _Bed, ring: float | None, kind: str, r: float) -> float:
    if kind == "drowned":
        return math.pi * b.depth * (r * r - b.a * b.a) / b.q
    if kind != "jump" or ring is None or r <= ring:
        return _inside_s(b, r)
    return _inside_s(b, ring) + math.pi * b.depth * (r * r - ring * ring) / b.q


def travel_s(s: Sink, r_m: float) -> float:
    """How long the water takes from the jet's edge out to ``r_m``: the volume
    between the two over the flow, ``∫2πrh dr/Q``: through the film inside the
    ring and the deep water beyond; the deep water alone where it reaches the
    jet; the film alone where there is no ring in the sink."""
    b = _bed(s)
    if not (math.isfinite(r_m) and r_m >= b.a):
        raise ValueError("the film begins at the jet's radius")
    ring = _jump(b, True)
    return _travel(b, ring, _outcome(b, ring), r_m)


@dataclass(frozen=True)
class JumpFigures:
    #: The liquid: ρ, ν, σ.
    density_kg_m3: float
    viscosity_m2_s: float
    tension_n_m: float
    #: The jet: leaving the tap and at the bottom, m/s; its radius there, m; Re.
    nozzle_m_s: float
    jet_m_s: float
    jet_m: float
    reynolds: float
    #: r₀: where the boundary layer fills the film, m.
    boundary_m: float
    #: H: the depth outside; and an open edge's, m.
    depth_m: float
    puddle_m: float
    #: One of :data:`OUTCOMES`.
    outcome: str
    #: The ring with the curvature force, and Watson's without it; without
    #: friction; where the film would reach Fr = 1; Bhagat et al.'s, m.
    radius_m: float | None
    watson_m: float | None
    inviscid_m: float | None
    critical_m: float | None
    bhagat_m: float
    #: At the ring, where it stands in the sink (None otherwise): the film's
    #: thickness h₁, its mean and surface speeds, the deep water's mean speed,
    #: the Froude numbers before and after, H/h₁ and Bélanger's h₂/h₁ at Fr₁,
    #: the Bond number ρgRH/σ, the time from the jet's edge to the ring.
    before_m: float | None
    before_m_s: float | None
    surface_m_s: float | None
    after_m_s: float | None
    froude_before: float | None
    froude_after: float | None
    ratio: float | None
    belanger: float | None
    bond: float | None
    transit_s: float | None


def belanger(froude: float) -> float:
    """Bélanger's ``h₂/h₁ = (√(1 + 8Fr²) − 1)/2``."""
    return (math.sqrt(1 + 8 * froude * froude) - 1) / 2


def figures(s: Sink) -> JumpFigures:
    """The page's numbers for the sink ``s``."""
    b = _bed(s)
    ring, watson = _jump(b, True), _jump(b, False)
    kind = _outcome(b, ring)
    at = _film(b, ring) if kind == "jump" and ring is not None else None
    after = None if at is None or ring is None else b.q / (2 * math.pi * ring * b.depth)
    return JumpFigures(
        density_kg_m3=b.rho,
        viscosity_m2_s=b.nu,
        tension_n_m=b.sigma,
        nozzle_m_s=b.q / (math.pi * s.nozzle_m**2),
        jet_m_s=b.u,
        jet_m=b.a,
        reynolds=b.q / (b.a * b.nu),
        boundary_m=b.r0,
        depth_m=b.depth,
        puddle_m=puddle_m(s),
        outcome=kind,
        radius_m=ring,
        watson_m=watson,
        inviscid_m=inviscid_m(s),
        critical_m=critical_m(s),
        bhagat_m=bhagat_m(s),
        before_m=None if at is None else at.depth_m,
        before_m_s=None if at is None else at.mean_m_s,
        surface_m_s=None if at is None else at.surface_m_s,
        after_m_s=after,
        froude_before=None if at is None else at.froude,
        froude_after=None if after is None else after / math.sqrt(G * b.depth),
        ratio=None if at is None else b.depth / at.depth_m,
        belanger=None if at is None else belanger(at.froude),
        bond=None if ring is None or at is None else b.rho * G * ring * b.depth / b.sigma,
        transit_s=None if ring is None or at is None else _inside_s(b, ring),
    )
