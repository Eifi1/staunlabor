"""The ring the water holds (du Noüy's ring): a thin ring of platinum wire lifted
slowly out of a liquid. A film of the liquid clings to the wire and hangs from it
as a skirt; it pulls the ring down harder and harder as it is drawn up, passes a
greatest pull and tears a little higher. The greatest pull measures the surface
tension: du Noüy's tensiometer (1925) and every ring tensiometer since read it.

**The thin-ring rule** (:func:`ideal_n`). Two edges of film, one along the inside
of the ring and one along the outside, each pulling with the tension ``σ`` along
its length: ``F = w + 2π·(r_i + r_a)·γ``, for a thin wire ``F = w + 4π·R·γ``
(English Wikipedia, "Du Noüy ring method"). That is the most the film can pull
if both edges stand straight up at once, and it is what Timberg assumed in 1887,
"an approximation of a low order" (Dorsey, *Measurement of surface tension*,
NBS Scientific Paper 540, 1926).

**The film itself** (:func:`solve`). The liquid's surface obeys the Young–Laplace
equation with gravity, ``Δp = ρ·g·h − γ·(1/R₁ + 1/R₂)`` (English Wikipedia,
"Young–Laplace equation"), here round the ring's axis. Lengths are counted in
the capillary length ``a = √(γ/(Δρ·g))`` (Wikipedia, "Capillary length"); along
the surface's arc ``s``, with ``ψ`` its slope and the liquid on the right,
``x′ = cos ψ, z′ = sin ψ, ψ′ = z − sin ψ/x`` (derived from the article's
axisymmetric form; heights from the level far away). The surface outside the
ring goes flat far out; the one inside rises from the ring's middle. Both meet
the wire's round section tangentially (platinum is wetted, the contact angle
naught: KRÜSS's glossary, "Du Noüy ring method"). For each angle at which a
surface leaves the wire, one surface of each family fits: the far part is
started from the linearised solution (``z ∝ K₀(x)`` outside, ``∝ I₀(x)`` inside,
modified Bessel functions; Abramowitz & Stegun 9.8.6 and 9.8.8 for the ratio of
the ``K``'s, the power series for the ``I``'s), stepped by classical Runge–Kutta
and shot until the wire's centre, a wire radius in from where the surface leaves
it, sits at the ring's radius. A table over those angles gives each side's
height and volume; cubic Hermite interpolation between its nodes gives both at
any height of the ring.

**The pull** (:func:`pull_n`). What the film pulls is the weight of the liquid
it holds above the level far away, ``F = ρ·g·V`` (Maxwell and Rayleigh,
*Encyclopædia Britannica* 1911, "Capillary Action": "the weight of the liquid
raised above the level must be equal to T (sin θ₂ − sin θ₁)"; Dorsey's "the
total volume of liquid (P/ρg) lifted by the tension"): the tension at the wire
and the low pressure under it summed in one. ``V`` is the volume between the
two surfaces, the wire's wetted underside and the level, by Green's theorem
``V = π·∮ x² dz`` round it (derived).

**The greatest pull and the tear.** As the ring rises the pull grows, passes its
greatest value, and falls; the film tears where the outer (or inner) surface can
no longer reach the wire, the highest point of its family (derived: a fold of
the family's height over its angle). Harkins and Jordan's correction factor
(1930) is ``f = 4π·R·γ/F_max``, the ratio of the thin-ring rule to the true
greatest pull; Zuidema and Waters fitted their tables (1941) as
``(f − a)² = (4b/π²)·(1/R²)·(P/(D − d)) + C``, ``a = 0.7250``,
``b = 0.0009075 s²/cm``, ``C = 0.04534 − 1.679·r/R`` (English Wikipedia, as
above; Harkins and Jordan's and Huh and Mason's own papers were not read).

**The liquids** (:data:`LIQUIDS`). Water at 20 °C from IAPWS R1-76(2014),
``σ = B·τ^μ·(1 + b·τ)``, 72.74 mN/m, its density 998.2071 kg/m³ (Wikipedia,
"Water (data page)"); ethanol 22.27 mN/m and glycerol 63.00 mN/m at 20 °C
(Wikipedia, "Surface tension", table), 0.78945 and 1.261 g/cm³ (their
articles); soapy water 30.0 mN/m, the 2.5 % toilet soap T3 that Hattiangdi,
Walton and Hoffman measured with a du Noüy ring (J. Res. NBS 42, 1949,
Table 1), its density taken as water's (assumed). The ring of the page is
theirs: "a circumference of 6.014 cm and a ratio of R/r equal to 53.5", of
platinum, 21.452 g/cm³ (Wikipedia, "Platinum").

**What it leaves out.** The air's density (a thousandth of water's); the
vessel's wall, taken as far away (Dorsey: "2 or 3 cm"; Huh and Mason's addendum
of 1977); a ring that is not level; the film's thinning and draining, and its
breaking by a draught before it reaches its highest point; the speed of the pull
(the model is still at every height); evaporation and dirt on the surface; the
surfactant's own slowness to reach a new surface.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity.
G = 9.80665
#: IAPWS R1-76(2014): ``σ = B·τ^μ·(1 + b·τ)``, ``τ = 1 − T/T_c``.
IAPWS_B_N_M = 0.2358
IAPWS_SMALL_B = -0.625
IAPWS_MU = 1.256
CRITICAL_K = 647.096
#: 20 °C, and the coldest the release extrapolates to, −25 °C.
ROOM_K = 293.15
COLDEST_K = 248.15
#: Densities: water at 20 °C, ethanol at 20 °C, glycerol, platinum (kg/m³).
WATER_KG_M3 = 998.2071
ETHANOL_KG_M3 = 789.45
GLYCEROL_KG_M3 = 1261.0
PLATINUM_KG_M3 = 21_452.0
#: Tensions at 20 °C (N/m): the soap solution, ethanol, glycerol.
SOAP_N_M = 0.0300
ETHANOL_N_M = 0.02227
GLYCEROL_N_M = 0.0630
#: The NBS ring of 1949: its circumference and the ratio of its radius to its wire's.
NBS_CIRCUMFERENCE_M = 0.06014
NBS_RATIO = 53.5
NBS_RADIUS_M = NBS_CIRCUMFERENCE_M / (2 * math.pi)
NBS_WIRE_M = NBS_RADIUS_M / NBS_RATIO
#: Zuidema and Waters' fit: a, b (s²/cm), and C's two numbers.
ZW_A = 0.7250
ZW_B = 0.0009075
ZW_C0 = 0.04534
ZW_C1 = 1.679

#: The rings the engine takes: radius and wire radius (m), so at least eight wire radii round.
RADIUS_M = (0.004, 0.05)
WIRE_M = (0.00005, 0.0005)

#: The numerics, in capillary lengths: the Runge–Kutta step along the arc; how far
#: from the ring the far parts start; how close to the axis the inner one starts.
STEP = 0.04
FAR = 5.0
AXIS = 1e-3
#: The contact angles tabulated: nodes a half turn apart divided by NODES, up to REACH half turns.
NODES = 48
REACH = 1.25
#: Samples of the pull for its greatest value; halvings and golden steps of the searches.
SAMPLES = 64
HALVINGS = 64
GOLDEN = 40
#: A root in the shooting parameter is good to this; the most steps of its search.
ROOT_TOLERANCE = 1e-12
ROOT_STEPS = 100


@dataclass(frozen=True)
class Liquid:
    tension_n_m: float
    density_kg_m3: float


def water_tension_n_m(temp_k: float) -> float:
    """IAPWS's ``σ = B·τ^μ·(1 + b·τ)``, ``τ = 1 − T/T_c``: 72.74 mN/m at 20 °C;
    from the triple point to the critical point, and "reasonably accurate"
    down to −25 °C."""
    if not (math.isfinite(temp_k) and COLDEST_K <= temp_k < CRITICAL_K):
        raise ValueError("the formula holds from −25 °C to the critical point")
    tau = 1 - temp_k / CRITICAL_K
    return IAPWS_B_N_M * tau**IAPWS_MU * (1 + IAPWS_SMALL_B * tau)


#: The liquids the page offers, at 20 °C.
LIQUIDS: dict[str, Liquid] = {
    "water": Liquid(water_tension_n_m(ROOM_K), WATER_KG_M3),
    "soap": Liquid(SOAP_N_M, WATER_KG_M3),
    "ethanol": Liquid(ETHANOL_N_M, ETHANOL_KG_M3),
    "glycerol": Liquid(GLYCEROL_N_M, GLYCEROL_KG_M3),
}


@dataclass(frozen=True)
class Ring:
    #: R: from the axis to the wire's middle.
    radius_m: float = NBS_RADIUS_M
    #: r: the wire's own radius.
    wire_m: float = NBS_WIRE_M
    liquid: str = "water"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.radius_m) and RADIUS_M[0] <= self.radius_m <= RADIUS_M[1]):
            raise ValueError("the ring is 4 to 50 mm in radius")
        if not (math.isfinite(self.wire_m) and WIRE_M[0] <= self.wire_m <= WIRE_M[1]):
            raise ValueError("the wire is 0.05 to 0.5 mm in radius")
        if self.liquid not in LIQUIDS:
            raise ValueError("the liquid is water, soap, ethanol or glycerol")


def liquid_of(ring: Ring) -> Liquid:
    return LIQUIDS[ring.liquid]


def capillary_m(ring: Ring) -> float:
    """``a = √(γ/(ρ·g))``: the length that sets the surface's shape."""
    liquid = liquid_of(ring)
    return math.sqrt(liquid.tension_n_m / (liquid.density_kg_m3 * G))


def ideal_n(ring: Ring) -> float:
    """``4π·R·γ``: two edges of film, each standing straight up."""
    return 4 * math.pi * ring.radius_m * liquid_of(ring).tension_n_m


def weight_n(ring: Ring) -> float:
    """The platinum ring's weight, ``ρ·g·2π·R·π·r²``."""
    return PLATINUM_KG_M3 * G * 2 * math.pi * ring.radius_m * math.pi * ring.wire_m**2


def zuidema_waters(ring: Ring, apparent_n_m: float) -> float | None:
    """Zuidema and Waters' ``f = a + √((4b/π²)·(1/R²)·(P/(D − d)) + C)``, in their
    units (cm, dyn/cm, g/cm³); ``None`` where the root has no value."""
    radius_cm = ring.radius_m * 100
    density = liquid_of(ring).density_kg_m3 / 1000
    c = ZW_C0 - ZW_C1 * ring.wire_m / ring.radius_m
    root = 4 * ZW_B / math.pi**2 / radius_cm**2 * (apparent_n_m * 1000) / density + c
    return ZW_A + math.sqrt(root) if root >= 0 else None


# ── the Young–Laplace shooting, in capillary lengths ─────────────────────────


def _bessel_i(n: int, x: float) -> float:
    """``I_n(x)`` by its power series."""
    term = (x / 2) ** n / math.factorial(n)
    total, k = term, 0
    while term > 1e-17 * total:
        k += 1
        term *= (x / 2) ** 2 / (k * (k + n))
        total += term
    return total


def _k_ratios(x: float) -> tuple[float, float]:
    """``K₁/K₀`` and ``K₂/K₀`` from Abramowitz & Stegun 9.8.6 and 9.8.8 (``x ≥ 2``)."""
    t = 2 / x
    k0 = 1.25331414 + t * (
        -0.07832358 + t * (0.02189568 + t * (-0.01062446 + t * (0.00587872 + t * (-0.0025154 + t * 0.00053208))))
    )
    k1 = 1.25331414 + t * (
        0.23498619 + t * (-0.0365562 + t * (0.01504268 + t * (-0.00780353 + t * (0.00325614 - t * 0.00068245))))
    )
    r1 = k1 / k0
    return r1, 1 + 2 * r1 / x


State = tuple[float, float, float, float]


def _rk4(y: State, h: float) -> State:
    """One classical Runge–Kutta step of ``x′ = cos ψ, z′ = sin ψ, ψ′ = z − sin ψ/x,
    J′ = x²·sin ψ`` (``J = ∫ x² dz``, the volume's integrand)."""
    x, z, p, j = y
    s1, c1 = math.sin(p), math.cos(p)
    x2, z2, p2 = x + h / 2 * c1, z + h / 2 * s1, p + h / 2 * (z - s1 / x)
    s2, c2 = math.sin(p2), math.cos(p2)
    x3, z3, p3 = x + h / 2 * c2, z + h / 2 * s2, p + h / 2 * (z2 - s2 / x2)
    s3, c3 = math.sin(p3), math.cos(p3)
    x4, z4, p4 = x + h * c3, z + h * s3, p + h * (z3 - s3 / x3)
    s4, c4 = math.sin(p4), math.cos(p4)
    return (
        x + h / 6 * (c1 + 2 * c2 + 2 * c3 + c4),
        z + h / 6 * (s1 + 2 * s2 + 2 * s3 + s4),
        p + h / 6 * ((z - s1 / x) + 2 * (z2 - s2 / x2) + 2 * (z3 - s3 / x3) + (z4 - s4 / x4)),
        j + h / 6 * (x * x * s1 + 2 * x2 * x2 * s2 + 2 * x3 * x3 * s3 + x4 * x4 * s4),
    )


def _start(side: int, u: float, big_r: float) -> State:
    """Where a surface of the family ``u`` (the log of its height there) starts:
    outside (``side`` +1) ``FAR`` beyond the ring on ``K₀``, with the volume
    beyond it, ``z·X²·K₂/K₀``; inside (−1) ``FAR`` within it on ``I₀``, with the
    volume from the axis, ``z·x²·I₂/I₀``."""
    z = math.exp(u)
    if side > 0:
        x = big_r + FAR
        r1, r2 = _k_ratios(x)
        return (x, z, math.atan(-z * r1), z * x * x * r2)
    x = max(big_r - FAR, AXIS)
    i0, i1, i2 = _bessel_i(0, x), _bessel_i(1, x), _bessel_i(2, x)
    return (x, z, math.atan(z * i1 / i0), z * x * x * i2 / i0)


def _passed(side: int, psi: float, target: float) -> bool:
    return psi <= target if side > 0 else psi >= target


def _to_angle(side: int, y: State, target: float, big_r: float, path: list[State] | None = None) -> State | None:
    """March from ``y`` (outside inwards, inside outwards) until the slope is
    ``target``; the last step cut by Newton's rule on its length. ``None`` if
    the surface leaves the region first."""
    h = -STEP * side
    for _ in range(int((FAR + 8) / STEP)):
        if path is not None:
            path.append(y)
        nxt = _rk4(y, h)
        if _passed(side, nxt[2], target):
            cut = (target - y[2]) / (y[1] - math.sin(y[2]) / y[0])
            for _ in range(4):
                at = _rk4(y, cut)
                cut += (target - at[2]) / (at[1] - math.sin(at[2]) / at[0])
            return _rk4(y, cut)
        if not (big_r - 1 < nxt[0] < big_r + FAR + 1 if side > 0 else 0 < nxt[0] < big_r + 1):
            return None
        if not -2 < nxt[1] < 50:
            return None
        y = nxt
    return None


def _miss(side: int, u: float, psi: float, big_r: float, small_r: float) -> tuple[float, State | None]:
    """How far outwards of the ring the wire's centre would sit for the surface
    ``u`` leaving at ``psi`` (growing with ``u``; −∞ where it never gets so steep)."""
    y = _to_angle(side, _start(side, u, big_r), psi, big_r)
    if y is None:
        return -math.inf, None
    return side * (y[0] + small_r * math.sin(psi) - big_r), y


def _shoot(side: int, psi: float, big_r: float, small_r: float, guess: float) -> tuple[float, State]:
    """The family's ``u`` whose surface leaves the wire at ``psi``: a bracket
    stepped from ``guess``, then the Illinois rule (halving where an end never
    got so steep)."""
    lo, g_lo = guess, _miss(side, guess, psi, big_r, small_r)[0]
    hi, g_hi = lo, g_lo
    for _ in range(60):
        if g_lo < 0 <= g_hi:
            break
        if g_hi < 0:
            lo, g_lo, hi = hi, g_hi, hi + 1.0
            g_hi = _miss(side, hi, psi, big_r, small_r)[0]
        else:
            hi, g_hi, lo = lo, g_lo, lo - 1.0
            g_lo = _miss(side, lo, psi, big_r, small_r)[0]
    else:
        raise ValueError("no surface leaves the wire at that angle")
    side_kept = 0
    for _ in range(ROOT_STEPS):
        if hi - lo <= ROOT_TOLERANCE * max(1.0, abs(lo)):
            break
        if math.isinf(g_lo):
            mid = (lo + hi) / 2
        else:
            mid = hi - g_hi * (hi - lo) / (g_hi - g_lo)
            if not lo < mid < hi:
                mid = (lo + hi) / 2
        g_mid = _miss(side, mid, psi, big_r, small_r)[0]
        if g_mid < 0:
            lo, g_lo = mid, g_mid
            if side_kept == -1:
                g_hi /= 2
            side_kept = -1
        else:
            hi, g_hi = mid, g_mid
            if side_kept == 1 and not math.isinf(g_lo):
                g_lo /= 2
            side_kept = 1
    _, y = _miss(side, hi, psi, big_r, small_r)
    if y is None:
        raise ValueError("no surface leaves the wire at that angle")
    return hi, y


# ── each side's table over the angle at which it leaves the wire ─────────────


@dataclass(frozen=True)
class Side:
    """One family's nodes, a half turn divided by ``NODES`` apart: the angle at
    which the surface leaves the wire, the ring's height that fits (in
    capillary lengths), the volume integral ``J`` and the shooting parameter.
    ``top`` is where its height is greatest, as an interval and a share of it,
    and ``reach`` that height: past it the family cannot hold the wire."""

    psi: tuple[float, ...]
    height: tuple[float, ...]
    volume: tuple[float, ...]
    shot: tuple[float, ...]
    top: tuple[int, float]
    reach: float


def _side(side: int, big_r: float, small_r: float, stop: float = math.inf) -> Side:
    """Shoot the family node by node from a flat surface (the wire just under
    it) until its height has fallen for two nodes, or has passed ``stop`` for two."""
    d = math.pi / NODES
    psi, height, volume, shot = [0.0], [-small_r], [0.0], [-math.inf]
    for k in range(1, int(REACH * NODES) + 1):
        angle = -side * k * d
        guess = shot[-1] if k > 1 else math.log(d) - FAR
        try:
            u, y = _shoot(side, angle, big_r, small_r, guess)
        except ValueError:
            break
        psi.append(angle)
        height.append(y[1] - small_r * math.cos(angle))
        volume.append(y[3])
        shot.append(u)
        if len(height) > 3 and (height[-1] < height[-2] < height[-3] or min(height[-2:]) > stop):
            break
    top = _top(height)
    return Side(tuple(psi), tuple(height), tuple(volume), tuple(shot), top, _cubic(height, *top))


def _slope(values: tuple[float, ...] | list[float], k: int) -> float:
    """The derivative at node ``k``, per node: centred, one-sided at the ends."""
    if k == 0:
        return values[1] - values[0]
    if k == len(values) - 1:
        return values[k] - values[k - 1]
    return (values[k + 1] - values[k - 1]) / 2


def _cubic(values: tuple[float, ...] | list[float], k: int, t: float) -> float:
    """Cubic Hermite between nodes ``k`` and ``k + 1`` at ``t`` in [0, 1]."""
    t2, t3 = t * t, t * t * t
    return (
        (2 * t3 - 3 * t2 + 1) * values[k]
        + (t3 - 2 * t2 + t) * _slope(values, k)
        + (-2 * t3 + 3 * t2) * values[k + 1]
        + (t3 - t2) * _slope(values, k + 1)
    )


def _top(height: list[float]) -> tuple[int, float]:
    """Where the interpolated heights are greatest: the last node if they never
    fall, else a golden-section search round the highest node."""
    last = len(height) - 1
    m = max(range(len(height)), key=lambda k: height[k])
    if m == last:
        return last - 1, 1.0
    lo, hi = max(0.0, m - 1.0), m + 1.0

    def at(s: float) -> float:
        k = min(int(s), last - 1)
        return _cubic(height, k, s - k)

    ratio = (math.sqrt(5) - 1) / 2
    a, b = hi - ratio * (hi - lo), lo + ratio * (hi - lo)
    fa, fb = at(a), at(b)
    for _ in range(GOLDEN):
        if fa < fb:
            lo, a, fa = a, b, fb
            b = lo + ratio * (hi - lo)
            fb = at(b)
        else:
            hi, b, fb = b, a, fa
            a = hi - ratio * (hi - lo)
            fa = at(a)
    s = (lo + hi) / 2
    k = min(int(s), last - 1)
    return k, s - k


def _locate(table: Side, h: float) -> tuple[int, float]:
    """Where on the rising part of ``table`` the height is ``h``: the interval
    and the share of it, by halving the cubic."""
    top_k, top_t = table.top
    for k in range(top_k + 1):
        end = top_t if k == top_k else 1.0
        if k < top_k and _cubic(table.height, k, end) < h:
            continue
        lo, hi = 0.0, end
        for _ in range(HALVINGS):
            mid = (lo + hi) / 2
            if _cubic(table.height, k, mid) < h:
                lo = mid
            else:
                hi = mid
        return k, (lo + hi) / 2
    raise ValueError("the ring is higher than the film reaches")


def _wire_j(big_r: float, small_r: float, theta: float) -> float:
    """``∫ x² dz`` along the wire's section to the angle ``theta``, ``x = R + r cos θ``,
    ``z = H + r sin θ``."""
    s, c = math.sin(theta), math.cos(theta)
    return small_r * (big_r**2 * s + big_r * small_r * (theta + s * c) + small_r**2 * (s - s**3 / 3))


@dataclass(frozen=True)
class Solution:
    """A ring in its liquid, solved once: both families, where the film tears
    and where it pulls hardest (heights in capillary lengths)."""

    ring: Ring
    capillary_m: float
    big_r: float
    small_r: float
    outer: Side
    inner: Side
    tear: float
    top: float
    top_volume: float


def _angles(sol: Solution, h: float) -> tuple[float, float, float, float]:
    """Both surfaces at the ring's height ``h``: their angles at the wire and volume integrals."""
    out: list[float] = []
    for table in (sol.outer, sol.inner):
        k, t = _locate(table, h)
        out.append(table.psi[k] + t * (table.psi[k + 1] - table.psi[k]))
        out.append(_cubic(table.volume, k, t))
    return out[0], out[1], out[2], out[3]


def _volume(sol: Solution, h: float) -> float:
    """``V = π·∮ x² dz`` (in capillary lengths cubed): under the outer surface,
    the wire's wetted underside from where the outer leaves it round to the inner,
    minus under the inner surface."""
    psi_o, j_o, psi_i, j_i = _angles(sol, h)
    wire = _wire_j(sol.big_r, sol.small_r, psi_i - 1.5 * math.pi) - _wire_j(sol.big_r, sol.small_r, psi_o + math.pi / 2)
    return math.pi * (j_o + wire - j_i)


def solve(ring: Ring) -> Solution:
    """The ring's two families, the tear and the greatest pull."""
    a = capillary_m(ring)
    big_r, small_r = ring.radius_m / a, ring.wire_m / a
    outer = _side(1, big_r, small_r)
    inner = _side(-1, big_r, small_r, stop=outer.reach)
    tear = min(outer.reach, inner.reach)
    sol = Solution(ring, a, big_r, small_r, outer, inner, tear, 0.0, 0.0)
    span = tear + small_r
    heights = [-small_r + span * k / SAMPLES for k in range(SAMPLES + 1)]
    values = [_volume(sol, h) for h in heights]
    best = max(range(len(values)), key=lambda k: values[k])
    lo, hi = heights[max(best - 1, 0)], heights[min(best + 1, SAMPLES)]
    ratio = (math.sqrt(5) - 1) / 2
    a1, b1 = hi - ratio * (hi - lo), lo + ratio * (hi - lo)
    fa, fb = _volume(sol, a1), _volume(sol, b1)
    for _ in range(GOLDEN):
        if fa < fb:
            lo, a1, fa = a1, b1, fb
            b1 = lo + ratio * (hi - lo)
            fb = _volume(sol, b1)
        else:
            hi, b1, fb = b1, a1, fa
            a1 = hi - ratio * (hi - lo)
            fa = _volume(sol, a1)
    top = (lo + hi) / 2
    return Solution(ring, a, big_r, small_r, outer, inner, tear, top, _volume(sol, top))


def _height(sol: Solution, height_m: float) -> float:
    """The ring's height in capillary lengths; the tear's own height, gone
    through metres and back, a last bit over it, is the tear's."""
    h = height_m / sol.capillary_m
    if math.isfinite(h) and sol.tear < h <= sol.tear * (1 + 1e-12):
        return sol.tear
    if not (math.isfinite(h) and -sol.small_r <= h <= sol.tear):
        raise ValueError("the ring's middle is from a wire radius under the level to where the film tears")
    return h


def pull_n(sol: Solution, height_m: float) -> float:
    """What the film pulls with the ring's middle ``height_m`` above the level
    far away: ``F = ρ·g·V = γ·a·V̂``."""
    return liquid_of(sol.ring).tension_n_m * sol.capillary_m * _volume(sol, _height(sol, height_m))


@dataclass(frozen=True)
class Profile:
    """The two surfaces at one height, in metres from the axis and the level:
    the outer one from the wire outwards to where it is all but flat, the inner
    one from the axis to the wire; and where each leaves the wire's section,
    as the angle round its middle from the outward horizontal."""

    outer: tuple[tuple[float, float], ...]
    inner: tuple[tuple[float, float], ...]
    outer_theta: float
    inner_theta: float


def _surface(sol: Solution, side: int, h: float) -> tuple[list[tuple[float, float]], float]:
    """One surface's points (in capillary lengths) at the ring's height ``h``,
    from where it starts to the wire, and its angle at the wire."""
    table = sol.outer if side > 0 else sol.inner
    k, t = _locate(table, h)
    psi = table.psi[k] + t * (table.psi[k + 1] - table.psi[k])
    if abs(psi) < 1e-9:
        start = sol.big_r + FAR if side > 0 else 0.0
        return [(start, 0.0), (sol.big_r, 0.0)], psi
    guess = table.shot[k + 1] if k == 0 else table.shot[k] + t * (table.shot[k + 1] - table.shot[k])
    u, _ = _shoot(side, psi, sol.big_r, sol.small_r, guess)
    path: list[State] = []
    first = _start(side, u, sol.big_r)
    end = _to_angle(side, first, psi, sol.big_r, path)
    if end is None:
        raise ValueError("no surface leaves the wire at that angle")
    points = [(y[0], y[1]) for y in path[::2]] + [(end[0], end[1])]
    if side < 0:
        # From the axis to where the shot starts, the linearised surface ``z ∝ I₀(x)``.
        rise = _bessel_i(0, first[0])
        reach = 8 if first[0] > AXIS else 1
        axis = [(first[0] * j / reach, first[1] * _bessel_i(0, first[0] * j / reach) / rise) for j in range(reach)]
        points = axis + points
    return points, psi


def profile(sol: Solution, height_m: float) -> Profile:
    """Both surfaces at the ring's height ``height_m``, for the drawing."""
    h = _height(sol, height_m)
    a = sol.capillary_m
    outer, psi_o = _surface(sol, 1, h)
    inner, psi_i = _surface(sol, -1, h)
    return Profile(
        outer=tuple((x * a, z * a) for x, z in reversed(outer)),
        inner=tuple((x * a, z * a) for x, z in inner),
        outer_theta=psi_o + math.pi / 2,
        inner_theta=psi_i + math.pi / 2,
    )


@dataclass(frozen=True)
class TensionFigures:
    #: γ and ρ of the liquid, and the capillary length a.
    tension_n_m: float
    density_kg_m3: float
    capillary_m: float
    #: The thin-ring rule's 4π·R·γ, and the ring's own weight.
    ideal_n: float
    weight_n: float
    #: The film's greatest pull, the ring's height there, where the film tears and what it pulls then.
    greatest_n: float
    greatest_m: float
    tear_m: float
    tear_n: float
    #: P = F_max/(4π·R), the tension the thin-ring rule would read; f = γ/P.
    apparent_n_m: float
    factor: float
    #: Zuidema and Waters' f for that P, and the tension it gives back; None outside their fit.
    zw_factor: float | None
    zw_tension_n_m: float | None
    #: The liquid the film holds at its greatest pull (mL), Harkins and Jordan's R³/V and R/r.
    held_ml: float
    shape: float
    ratio: float


def figures(sol: Solution) -> TensionFigures:
    """The page's numbers for one solved ring."""
    ring, a = sol.ring, sol.capillary_m
    liquid = liquid_of(ring)
    greatest = liquid.tension_n_m * a * sol.top_volume
    apparent = greatest / (4 * math.pi * ring.radius_m)
    zw = zuidema_waters(ring, apparent)
    held = greatest / (liquid.density_kg_m3 * G)
    return TensionFigures(
        tension_n_m=liquid.tension_n_m,
        density_kg_m3=liquid.density_kg_m3,
        capillary_m=a,
        ideal_n=ideal_n(ring),
        weight_n=weight_n(ring),
        greatest_n=greatest,
        greatest_m=sol.top * a,
        tear_m=sol.tear * a,
        tear_n=liquid.tension_n_m * a * _volume(sol, sol.tear),
        apparent_n_m=apparent,
        factor=liquid.tension_n_m / apparent,
        zw_factor=zw,
        zw_tension_n_m=None if zw is None else zw * apparent,
        held_ml=held * 1e6,
        shape=ring.radius_m**3 / held,
        ratio=ring.radius_m / ring.wire_m,
    )


def edge_share(height_a: float) -> float:
    """One straight edge of film, the thin-ring rule's: its pull over ``γ``, ``sin θ``,
    with the edge ``height_a`` capillary lengths up. Maxwell and Rayleigh's
    ``cos θ = 1 − z²/(2a²)`` for a flat surface far away gives
    ``sin θ = (z/a)·√(1 − z²/(4a²))``: most at ``z = √2·a``, gone at ``2a``."""
    if not (math.isfinite(height_a) and 0 <= height_a <= 2):
        raise ValueError("a straight edge stands from the level up to two capillary lengths")
    return height_a * math.sqrt(1 - height_a**2 / 4)


def curve(sol: Solution, points: int) -> tuple[tuple[float, float, float], ...]:
    """The film's pull from the ring's start, a wire radius under the level, up
    to the tear: ``points + 1`` heights evenly apart (m), the pull there (N),
    and beside it what two straight edges would pull, ``4π·R·γ·sin θ``, naught
    below the level and past two capillary lengths."""
    if isinstance(points, bool) or not isinstance(points, int) or not 1 <= points <= 1000:
        raise ValueError("a curve has 1 to 1000 steps")
    a, low = sol.capillary_m, -sol.small_r
    tension, ideal = liquid_of(sol.ring).tension_n_m, ideal_n(sol.ring)
    out = []
    for k in range(points + 1):
        h = low + (sol.tear - low) * k / points
        edges = ideal * edge_share(h) if 0 <= h <= 2 else 0.0
        out.append((h * a, tension * a * _volume(sol, h), edges))
    return tuple(out)
