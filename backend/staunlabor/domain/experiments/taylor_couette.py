"""Vortices in the gap (the page ``couette``): a liquid between two cylinders,
the inner one turning, breaks into stacked rings once it turns faster than a
limit; with the outer one turning along fast enough, never.

The exhibit is two coaxial cylinders with water between them, and flakes in it
that show how it flows. Turn the inner cylinder slowly and the water goes round
in circles, fastest at the inner wall (Couette's flow). Turn it faster than a
limit and the water breaks into rings stacked one above the other, each as
tall as the gap, turning in and out by turns: Taylor's vortices (Taylor,
*Phil. Trans. R. Soc. A* 223, 1923). Turn the outer cylinder along with it,
fast enough, and the rings never come.

**Couette's flow** (:func:`profile`, :func:`speed_m_s`). Between cylinders of
radii ``R₁ < R₂`` turning at ``Ω₁`` and ``Ω₂`` the water goes round at
``v(r) = A·r + B/r``, ``A = Ω₁·(μ − η²)/(1 − η²)``, ``B = Ω₁·R₁²·(1 − μ)/(1 −
η²)``, ``η = R₁/R₂``, ``μ = Ω₂/Ω₁`` (Wikipedia's "Taylor–Couette flow", after
Davey 1962); its angular speed is ``Ω(r) = A + B/r²``.

**Rayleigh's criterion** (:func:`rayleigh`, :func:`rayleigh_stable`). Without
viscosity the flow is stable if and only if ``(r·v)²``, the square of the
angular momentum per mass, grows outwards everywhere:
``Φ = (1/r³)·d(r·v)²/dr = 4·A·Ω(r) ≥ 0``. With the outer cylinder still,
``Φ < 0`` throughout: the flow would break at any speed. It is stable for
``μ ≥ η²``, the outer cylinder turning the same way at ``η²`` times the inner's
rate or faster; turned against it, only the water inside the radius where
``Ω = 0`` (:func:`nodal_radius_m`) breaks the rule.

**Viscosity holds it back: the onset** (:func:`onset`). Small rings
``u_r = u(r)·cos(kz)``, ``u_θ = v'(r)·cos(kz)`` grow where they draw on the
falling angular momentum faster than viscosity takes them down. Steady at the
threshold and the same all round, they obey (Chandrasekhar's form, lengths in
the gap ``d = R₂ − R₁``, speeds in ``ν/d``)
``(DD* − k²)²·u = 2·Ω(x)·k²·v'``, ``(DD* − k²)·v' = 2·A·u``, ``D = d/dx``,
``D* = d/dx + 1/x``, with ``u = Du = v' = 0`` at both walls. At a wavenumber
``k`` this has a solution only at certain inner Reynolds numbers
``Re₁ = Ω₁·R₁·d/ν``, for a given outer ``Re₂ = Ω₂·R₂·d/ν``; the smallest,
over every ``k``, is the onset (:func:`neutral_re`, the minimum over ``k`` by
Brent's search). The rings appear when the inner Reynolds number is above it;
each is ``π·d/k_c`` tall.

**How it is solved** (:func:`neutral_det`). The sixth-order problem as six
first-order equations in ``(u, u', g, g', v', v'')``, ``g = (DD* − k²)·u``;
three solutions started at the inner wall with ``u = u' = v' = 0`` and one of
``g``, ``g'``, ``v''`` at one, stepped across the gap by classical Runge–Kutta
in :data:`STEPS` equal steps. A mix of them vanishes at the outer wall only if
the determinant of their ``(u, u', v')`` there is naught: the smallest inner
Reynolds number above Rayleigh's bound where it changes sign is found by a
geometric scan and the Illinois rule. Only the four arithmetic operations and
square roots: the browser's port lands on the same numbers.

**The exhibit's cylinders** (assumed: the museum gives no sizes). Glass 10 cm
across inside, the inner cylinder 8 cm across, 30 cm of water at 20 °C:
``η = 0.8``, the gap 1 cm, the rings set in at ``Re₁ = 94.73``, 2.26 turns a
minute with the outer cylinder still, each ring 1.00 cm tall.

**What it leaves out.** The cylinders' ends, which make the end rings first
and shift the others a little; rings that are not the same all round (wavy
rings at higher speeds; spirals, the first pattern when the cylinders turn
strongly against each other, a little earlier than rings: the page computes
rings only); how strong the rings grow above the onset and how long they take
to form; the flakes themselves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water at 20 °C: 1.0016 mPa·s (Wikipedia, "Viscosity", after the CRC
#: Handbook) and 998.2 kg/m³ (Wikipedia, "Properties of water").
WATER_PA_S = 1.0016e-3
WATER_KG_M3 = 998.2
#: Its kinematic viscosity ``ν``, m²/s.
WATER_M2_S = WATER_PA_S / WATER_KG_M3

#: The exhibit's cylinders (assumed): the glass 10 cm across inside, the inner
#: cylinder 8 cm, 30 cm of water.
OUTER_RADIUS_M = 0.05
INNER_RADIUS_M = 0.04
HEIGHT_M = 0.3
#: The page's start: the inner cylinder slowly, below the onset; the outer still.
START_INNER_RPM = 1.5
START_OUTER_RPM = 0.0

#: The radius ratios the solver is used for: a wide gap to a narrow one.
LEAST_RATIO = 0.5
MOST_RATIO = 0.99
#: The fastest a cylinder may turn, turns a minute, and the largest Reynolds
#: number asked of the solver.
MOST_RPM = 10_000.0
MOST_RE = 20_000.0

#: Runge–Kutta steps across the gap: the onset's Reynolds number to five
#: figures over the page's range (four times the steps move it by at most
#: 4·10⁻⁶, by 10⁻⁷ with the outer cylinder still).
STEPS = 80
#: Where Brent's search looks for the critical wavenumber, in units of 1/d,
#: and how closely.
K_LEAST = 1.0
K_MOST = 12.0
K_TOLERANCE = 1e-6
#: The scan for the first root: its first step above Rayleigh's bound, in
#: Reynolds numbers, and the factor each step grows by; a hint is started at
#: :data:`_HINTED` of itself.
_FIRST = 4.0
_GROWTH = 1.5
_HINTED = 0.8
#: Turns a minute to radians a second.
RPM = 2 * math.pi / 60
#: The rings count as there at the onset itself, within this share: the
#: inner speed set to the onset's turns a minute comes back a rounding short.
AT_ONSET = 1e-9


@dataclass(frozen=True)
class Cylinders:
    #: R₁: the inner cylinder's radius.
    inner_radius_m: float = INNER_RADIUS_M
    #: R₂: the outer cylinder's, inside: where the water ends.
    outer_radius_m: float = OUTER_RADIUS_M
    #: H: how tall the water stands.
    height_m: float = HEIGHT_M
    #: ν: the liquid's kinematic viscosity.
    viscosity_m2_s: float = WATER_M2_S

    def __post_init__(self) -> None:
        if not 0.005 <= self.outer_radius_m <= 1:
            raise ValueError("the outer cylinder is 5 mm to 1 m in radius")
        ratio = self.inner_radius_m / self.outer_radius_m
        if not (math.isfinite(ratio) and LEAST_RATIO <= ratio <= MOST_RATIO):
            raise ValueError(f"the inner radius is {LEAST_RATIO:g} to {MOST_RATIO:g} of the outer")
        if not 0.01 <= self.height_m <= 2:
            raise ValueError("the water stands 1 cm to 2 m tall")
        if not 1e-7 <= self.viscosity_m2_s <= 1e-3:
            raise ValueError("the liquid's viscosity is 0.1 to 1000 mm²/s")


def radius_ratio(cylinders: Cylinders) -> float:
    """``η = R₁/R₂``."""
    return cylinders.inner_radius_m / cylinders.outer_radius_m


def gap_m(cylinders: Cylinders) -> float:
    """``d = R₂ − R₁``."""
    return cylinders.outer_radius_m - cylinders.inner_radius_m


def _turns(inner_rpm: float, outer_rpm: float) -> None:
    if not (math.isfinite(inner_rpm) and 0 <= inner_rpm <= MOST_RPM):
        raise ValueError(f"the inner cylinder turns forwards, at most {MOST_RPM:g} turns a minute, or stands")
    if not (math.isfinite(outer_rpm) and abs(outer_rpm) <= MOST_RPM):
        raise ValueError(f"the outer cylinder turns at most {MOST_RPM:g} turns a minute either way")


def reynolds(cylinders: Cylinders, inner_rpm: float, outer_rpm: float) -> tuple[float, float]:
    """``Re₁ = Ω₁·R₁·d/ν`` and ``Re₂ = Ω₂·R₂·d/ν``: each wall's speed times the
    gap over the viscosity."""
    _turns(inner_rpm, outer_rpm)
    d, nu = gap_m(cylinders), cylinders.viscosity_m2_s
    return (
        inner_rpm * RPM * cylinders.inner_radius_m * d / nu,
        outer_rpm * RPM * cylinders.outer_radius_m * d / nu,
    )


def inner_rpm_at(cylinders: Cylinders, re_inner: float) -> float:
    """The inner cylinder's turns a minute at the inner Reynolds number ``re_inner``."""
    return re_inner * cylinders.viscosity_m2_s / (cylinders.inner_radius_m * gap_m(cylinders)) / RPM


def profile(cylinders: Cylinders, inner_rpm: float, outer_rpm: float) -> tuple[float, float]:
    """Couette's ``A`` (1/s) and ``B`` (m²/s): ``v(r) = A·r + B/r``, from the
    walls' rates ``Ω₁``, ``Ω₂`` as ``A = (Ω₂R₂² − Ω₁R₁²)/(R₂² − R₁²)``,
    ``B = (Ω₁ − Ω₂)·R₁²R₂²/(R₂² − R₁²)`` (Wikipedia's form, written without
    ``μ`` so the inner cylinder may stand)."""
    _turns(inner_rpm, outer_rpm)
    w1, w2 = inner_rpm * RPM, outer_rpm * RPM
    r1 = cylinders.inner_radius_m * cylinders.inner_radius_m
    r2 = cylinders.outer_radius_m * cylinders.outer_radius_m
    return (w2 * r2 - w1 * r1) / (r2 - r1), (w1 - w2) * r1 * r2 / (r2 - r1)


def _within(cylinders: Cylinders, r: float) -> None:
    if not (cylinders.inner_radius_m <= r <= cylinders.outer_radius_m):
        raise ValueError("a place in the water lies between the walls")


def speed_m_s(cylinders: Cylinders, inner_rpm: float, outer_rpm: float, r: float) -> float:
    """``v(r) = A·r + B/r``, the water's speed round the axis ``r`` from it."""
    _within(cylinders, r)
    a, b = profile(cylinders, inner_rpm, outer_rpm)
    return a * r + b / r


def rayleigh(cylinders: Cylinders, inner_rpm: float, outer_rpm: float, r: float) -> float:
    """Rayleigh's ``Φ = (1/r³)·d(r·v)²/dr = 4·A·(A + B/r²)``, 1/s²: naught or
    more everywhere for a flow that is stable without viscosity."""
    _within(cylinders, r)
    a, b = profile(cylinders, inner_rpm, outer_rpm)
    return 4 * a * (a + b / (r * r))


def nodal_radius_m(cylinders: Cylinders, inner_rpm: float, outer_rpm: float) -> float | None:
    """Where the water stands still, ``Ω(r) = 0`` at ``r = √(−B/A)``, when the
    cylinders turn against each other; ``None`` otherwise. Rayleigh's ``Φ`` is
    negative inside it only."""
    a, b = profile(cylinders, inner_rpm, outer_rpm)
    if inner_rpm == 0 or outer_rpm >= 0:
        return None
    return math.sqrt(-b / a)


def _ratio(eta: float) -> None:
    if not (math.isfinite(eta) and LEAST_RATIO <= eta <= MOST_RATIO):
        raise ValueError(f"the radius ratio is {LEAST_RATIO:g} to {MOST_RATIO:g}")


def _outer(re_outer: float) -> None:
    if not (math.isfinite(re_outer) and abs(re_outer) <= MOST_RE):
        raise ValueError(f"the outer Reynolds number is at most {MOST_RE:g} either way")


def rayleigh_stable(eta: float, re_outer: float, re_inner: float) -> bool:
    """``μ ≥ η²``, or the inner cylinder still: in Reynolds numbers
    ``Re₁ ≤ Re₂/η``, on or below Rayleigh's line."""
    return re_inner <= 0 or re_inner * eta <= re_outer


def rayleigh_bound(eta: float, re_outer: float) -> float:
    """The largest inner Reynolds number Rayleigh's criterion holds stable for
    ``re_outer``: ``Re₂/η`` turned along, naught turned against or still."""
    return max(0.0, re_outer / eta)


def _base(eta: float, re_outer: float, re_inner: float) -> tuple[float, float, float, float]:
    """The walls at ``x₁ = η/(1 − η)`` and ``x₂ = 1/(1 − η)`` gaps from the
    axis, and Couette's ``A``, ``B`` in units of ``ν/d²``."""
    x1, x2 = eta / (1 - eta), 1 / (1 - eta)
    w1, w2 = re_inner / x1, re_outer / x2
    s1, s2 = x1 * x1, x2 * x2
    return x1, x2, (w2 * s2 - w1 * s1) / (s2 - s1), (w1 - w2) * s1 * s2 / (s2 - s1)


def _slopes(y: list[float], x: float, kk: float, a: float, b: float) -> list[float]:
    """The six equations for three solutions at once, ``y`` in blocks of six:
    ``(u, u', g, g', v', v'')``, ``g = (DD* − k²)·u``."""
    inv = 1 / x
    c = inv * inv + kk
    twice_omega_kk = 2 * (a + b * inv * inv) * kk
    out = [0.0] * 18
    for j in range(0, 18, 6):
        u, du, g, dg, v, dv = y[j], y[j + 1], y[j + 2], y[j + 3], y[j + 4], y[j + 5]
        out[j] = du
        out[j + 1] = g - du * inv + c * u
        out[j + 2] = dg
        out[j + 3] = twice_omega_kk * v - dg * inv + c * g
        out[j + 4] = dv
        out[j + 5] = 2 * a * u - dv * inv + c * v
    return out


def _shoot(eta: float, re_outer: float, re_inner: float, k: float, keep: bool = False) -> list[list[float]]:
    """The three solutions from the inner wall to the outer, by Runge–Kutta:
    their ``(u, u', v')`` at the outer wall, or with ``keep`` each one's ``u``
    at every step."""
    x1, x2, a, b = _base(eta, re_outer, re_inner)
    h = (x2 - x1) / STEPS
    kk = k * k
    y = [0.0] * 18
    y[2], y[9], y[17] = 1.0, 1.0, 1.0
    kept = [[0.0], [0.0], [0.0]]
    for i in range(STEPS):
        x = x1 + i * h
        k1 = _slopes(y, x, kk, a, b)
        k2 = _slopes([y[n] + 0.5 * h * k1[n] for n in range(18)], x + 0.5 * h, kk, a, b)
        k3 = _slopes([y[n] + 0.5 * h * k2[n] for n in range(18)], x + 0.5 * h, kk, a, b)
        k4 = _slopes([y[n] + h * k3[n] for n in range(18)], x + h, kk, a, b)
        y = [y[n] + h / 6 * (k1[n] + 2 * k2[n] + 2 * k3[n] + k4[n]) for n in range(18)]
        if keep:
            for j in range(3):
                kept[j].append(y[6 * j])
    return kept if keep else [[y[6 * j], y[6 * j + 1], y[6 * j + 4]] for j in range(3)]


def _wavenumber(k: float) -> None:
    if not (math.isfinite(k) and K_LEAST <= k <= K_MOST):
        raise ValueError(f"the wavenumber is {K_LEAST:g} to {K_MOST:g} over the gap")


def neutral_det(eta: float, re_outer: float, re_inner: float, k: float) -> float:
    """The determinant of the three solutions' ``(u, u', v')`` at the outer
    wall: naught where rings of wavenumber ``k`` (in units of 1/d) neither grow
    nor fade."""
    _ratio(eta)
    _outer(re_outer)
    _wavenumber(k)
    (a, b, c), (d, e, f), (g, h, i) = _shoot(eta, re_outer, re_inner, k)
    return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)


def _illinois(eta: float, re_outer: float, k: float, lo: float, ends: tuple[float, float, float, float]) -> float:
    """The root between ``lo + s_a`` and ``lo + s_b``, by false position with
    the Illinois rule; ``ends`` are ``(s_a, d_a, s_b, d_b)``."""
    sa, da, sb, db = ends
    for _ in range(200):
        s = sb - db * (sb - sa) / (db - da)
        ds = neutral_det(eta, re_outer, lo + s, k)
        if ds == 0:
            return lo + s
        if (ds > 0) != (db > 0):
            sa, da = sb, db
        else:
            da *= 0.5
        sb, db = s, ds
        if abs(sb - sa) <= 1e-12 * (lo + abs(sb)):
            break
    return lo + sb


def neutral_re(eta: float, re_outer: float, k: float, hint: float | None = None) -> float:
    """The smallest inner Reynolds number above Rayleigh's bound at which rings
    of wavenumber ``k`` neither grow nor fade, for the outer ``re_outer``.
    Scanned up from the bound in steps growing by :data:`_GROWTH`, from
    :data:`_FIRST` or from :data:`_HINTED` of ``hint`` (an earlier answer's
    distance above the bound), to a change of sign, then found by the Illinois
    rule."""
    lo = rayleigh_bound(eta, re_outer)
    d0 = neutral_det(eta, re_outer, lo, k)
    prev, s = 0.0, _FIRST if hint is None else max(_FIRST, _HINTED * hint)
    while True:
        if lo + s > MOST_RE:
            raise ValueError(f"no onset below an inner Reynolds number of {MOST_RE:g}")
        ds = neutral_det(eta, re_outer, lo + s, k)
        if (ds > 0) != (d0 > 0):
            break
        prev, d0 = s, ds
        s *= _GROWTH
    return _illinois(eta, re_outer, k, lo, (prev, d0, s, ds))


@dataclass(frozen=True)
class Onset:
    #: Re₁: the inner Reynolds number where the rings set in.
    re_inner: float
    #: k_c·d: their wavenumber over the gap; a ring is π/k_c gaps tall.
    wavenumber: float


def _least(f, a: float, b: float) -> tuple[float, float]:  # type: ignore[no-untyped-def]
    """Brent's search for the least of ``f`` on ``[a, b]`` (golden sections and
    parabolas, his *localmin*), to :data:`K_TOLERANCE`."""
    golden = 0.5 * (3 - math.sqrt(5))
    x = w = v = a + golden * (b - a)
    fx = fw = fv = f(x, None)
    d = e = 0.0
    while True:
        m = 0.5 * (a + b)
        tol = 1.4901161193847656e-08 * abs(x) + K_TOLERANCE / 3
        if abs(x - m) <= 2 * tol - 0.5 * (b - a):
            return x, fx
        p = q = r = 0.0
        if abs(e) > tol:
            r = (x - w) * (fx - fv)
            q = (x - v) * (fx - fw)
            p = (x - v) * q - (x - w) * r
            q = 2 * (q - r)
            if q > 0:
                p = -p
            else:
                q = -q
            r, e = e, d
        if abs(p) < abs(0.5 * q * r) and q * (a - x) < p < q * (b - x):
            d = p / q
            if (x + d) - a < 2 * tol or b - (x + d) < 2 * tol:
                d = tol if x < m else -tol
        else:
            e = (b if x < m else a) - x
            d = golden * e
        u = x + (d if abs(d) >= tol else (tol if d > 0 else -tol))
        fu = f(u, fx)
        if fu <= fx:
            if u < x:
                b = x
            else:
                a = x
            v, fv, w, fw, x, fx = w, fw, x, fx, u, fu
        else:
            if u < x:
                a = u
            else:
                b = u
            if fu <= fw or w == x:
                v, fv, w, fw = w, fw, u, fu
            elif fu <= fv or v in (x, w):
                v, fv = u, fu


def onset(eta: float, re_outer: float) -> Onset:
    """Where the rings set in for the outer Reynolds number ``re_outer``: the
    least over the wavenumber of :func:`neutral_re`, each search hinted by the
    best answer so far."""
    _ratio(eta)
    _outer(re_outer)
    lo = rayleigh_bound(eta, re_outer)

    def at(k: float, best: float | None) -> float:
        return neutral_re(eta, re_outer, k, None if best is None else best - lo)

    k, re = _least(at, K_LEAST, K_MOST)
    return Onset(re_inner=re, wavenumber=k)


def mode(eta: float, re_outer: float, found: Onset) -> tuple[float, ...]:
    """The rings' shape across the gap at the onset ``found``: ``x·u(x)`` at
    the :data:`STEPS` + 1 points from the inner wall to the outer, scaled to
    its largest, positive there. Their stream function is this times
    ``sin(k·z)``: the page draws its contours."""
    _ratio(eta)
    _outer(re_outer)
    _wavenumber(found.wavenumber)
    ends = _shoot(eta, re_outer, found.re_inner, found.wavenumber)
    kept = _shoot(eta, re_outer, found.re_inner, found.wavenumber, keep=True)
    # The mix that keeps u and u' naught at the outer wall: the cross product of
    # the three solutions' u and u' there.
    (u1, d1, _), (u2, d2, _), (u3, d3, _) = ends
    mix = (u2 * d3 - u3 * d2, u3 * d1 - u1 * d3, u1 * d2 - u2 * d1)
    x1 = eta / (1 - eta)
    h = 1.0 / STEPS
    shape = [(x1 + i * h) * (mix[0] * kept[0][i] + mix[1] * kept[1][i] + mix[2] * kept[2][i]) for i in range(STEPS + 1)]
    peak = shape[0]
    for value in shape:
        if abs(value) > abs(peak):
            peak = value
    return tuple(value / peak for value in shape)


def boundary(eta: float, re_outers: tuple[float, ...]) -> tuple[Onset, ...]:
    """The onset at each outer Reynolds number: the line in the plane of the
    two Reynolds numbers above which the rings appear."""
    return tuple(onset(eta, re) for re in re_outers)


@dataclass(frozen=True)
class CouetteFigures:
    #: η and the gap d.
    radius_ratio: float
    gap_m: float
    #: Re₁, Re₂: the walls' Reynolds numbers.
    re_inner: float
    re_outer: float
    #: μ = Ω₂/Ω₁; None while the inner cylinder stands.
    speed_ratio: float | None
    #: Whether Rayleigh's criterion holds the flow stable (no viscosity needed).
    rayleigh_stable: bool
    #: The onset at this outer speed: the inner Reynolds number and turns a minute.
    onset_re: float
    onset_rpm: float
    #: k_c·d, a ring's height and how many stand in the water.
    wavenumber: float
    ring_m: float
    rings_in_height: float
    #: Whether the rings are there: the inner Reynolds number at the onset or
    #: above, within :data:`AT_ONSET`.
    rings: bool


def figures(cylinders: Cylinders, inner_rpm: float, outer_rpm: float) -> CouetteFigures:
    """The page's numbers for ``cylinders`` turning at ``inner_rpm`` and ``outer_rpm``."""
    eta, d = radius_ratio(cylinders), gap_m(cylinders)
    re_inner, re_outer = reynolds(cylinders, inner_rpm, outer_rpm)
    found = onset(eta, re_outer)
    ring = math.pi * d / found.wavenumber
    return CouetteFigures(
        radius_ratio=eta,
        gap_m=d,
        re_inner=re_inner,
        re_outer=re_outer,
        speed_ratio=None if inner_rpm == 0 else outer_rpm / inner_rpm,
        rayleigh_stable=rayleigh_stable(eta, re_outer, re_inner),
        onset_re=found.re_inner,
        onset_rpm=inner_rpm_at(cylinders, found.re_inner),
        wavenumber=found.wavenumber,
        ring_m=ring,
        rings_in_height=cylinders.height_m / ring,
        rings=re_inner >= found.re_inner * (1 - AT_ONSET),
    )
