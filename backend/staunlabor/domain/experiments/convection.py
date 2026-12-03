"""The convection cells: a layer of oil heated from below lies still, then breaks into rolls.

The exhibit is a flat glass dish with a few millimetres of silicone oil on a
hot plate, under a glass lid; shiny flakes in the oil show how it moves. The
plate is turned up a little at a time. For long the oil lies still: the heat
creeps up through it, conducted. Past one heating, all at once, the layer
breaks into rolls side by side, oil rising along one line and sinking along
the next, each pair of rolls about twice as wide as the layer is deep. The
question it asks: does the oil grow restless little by little as it warms, or
stay still up to a point?

**The drive** (:func:`rayleigh`). Warm oil at the bottom is lighter than the
cool oil above it and would rise; its viscosity holds it back, and the heat a
rising blob carries leaks away to its neighbours. Rayleigh's number weighs the
one against the two others, ``Ra = g·α·ΔT·d³/(ν·κ)`` (Wikipedia, "Rayleigh–
Bénard convection").

**The threshold** (:func:`onset`, :func:`neutral_rayleigh`). A small
disturbance of the still layer, rolls of wavenumber ``a`` (in units of
``1/d``), grows or dies; on the line between, the vertical velocity solves
``(D² − a²)³W = −a²·Ra·W`` with the walls' conditions: a lid or a bottom
(rigid, ``W = DW = 0``), a free surface (``W = D²W = 0``), each held at its
temperature (``(D² − a²)²W = 0``). That is an eigenvalue problem: for each
``a`` one ``Ra``, the neutral curve, and the layer moves once ``Ra`` passes its
lowest point. The solution is a sum of ``cos(q₀z)``, ``cosh(qz)`` and
``cosh(q̄z)`` (or ``sin`` and ``sinh``) with ``(q² − a²)³ = −a²·Ra``; with
``Ra = λ³a⁴`` the roots are ``q₀ = a√(λ − 1)`` and ``q² = a²(1 + λ/2 ± iλ√3/2)``,
and the walls' conditions leave one equation in ``λ`` (Chandrasekhar 1961, as
S. Ghorai's lecture notes give it): solved here by halving its bracket, then
the lowest ``Ra`` over ``a`` by the golden section and two parabolas. Between
a bottom and a lid it is ``Ra_c = 1707.76`` at ``a_c = 3.116``, a roll pair
``2π/a_c = 2.016`` depths wide; open at the top, the half of the odd mode of a
layer twice as deep, ``1100.65`` at ``2.682``.

**The rolls' growth** (:func:`step`, :func:`settle_s`). Above the threshold,
``ε = Ra/Ra_c − 1``, the rolls' amplitude follows the amplitude equation
without its spatial term, ``τ₀·dA/dt = εA − A³`` (Newell, Whitehead and Segel;
the cubic's coefficient taken as 1, so ``A`` is counted in the rolls'
amplitude at ``ε = 1``): it settles at ``A = √ε``. Its general solution
(Wikipedia, "Stuart–Landau equation") is the step, exact for any length of
time: no stepping error. ``τ₀`` is computed from the critical mode, ``τ₀ =
(⟨Θ²⟩ + (⟨(DW)²⟩ + a²⟨W²⟩)/(Pr·Ra_c·a²))/⟨WΘ⟩`` in units of ``d²/κ``, the
solvability condition of the next order; between a bottom and a lid it gives
Cross's ``τ₀⁻¹ = 19.65·Pr/(Pr + 0.5117)`` (1980), and the neutral curve's
curvature his ``ξ₀² = 0.148``. A disturbance is always there: the amplitude
never falls below :data:`SEED`, a thousandth of the amplitude at ``ε = 1``.

**The oils** (:data:`OILS`). Three silicone oils (polydimethylsiloxane) of
10, 100 and 1000 mm²/s, their density, thermal expansion and conductivity from
Gelest's table of properties, their heat capacity its 0.35–0.37 cal/(g·°C),
taken at 0.36; ``κ = k/(ρ·c_p)``.

**What it leaves out.** The rolls' places and bends: the model's rolls are
straight and endless, while in a round dish they bend to meet its wall; the
amplitude equation's spatial term, so the rolls come everywhere at once; far
above the threshold (``ε`` of order 1 and more) the amplitude equation says
less and less, and well above it the rolls wobble, break up and turn
turbulent, which the page does not model; an open surface's own pull, the
surface tension that falls as the oil warms (Bénard–Marangoni convection),
which in a thin open layer is often the stronger drive and made Bénard's own
hexagons of 1900; an open surface's heat lost to the air (the model holds it
at one temperature); the oil's viscosity falling as it warms (Boussinesq: the
density's change counts only in the buoyancy); how fast the plate warms.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.constants import G

#: A calorie, J (the thermochemical one).
CALORIE_J = 4.184

#: Gelest's specific heat of polydimethylsiloxane, 0.35–0.37 cal/(g·°C): the
#: middle, J/(kg·K).
HEAT_CAPACITY_J_KG_K = 0.36 * CALORIE_J * 1000


@dataclass(frozen=True)
class Oil:
    #: ν: the kinematic viscosity (1 cSt = 1 mm²/s).
    viscosity_m2_s: float
    #: ρ, kg/m³.
    density_kg_m3: float
    #: α: the volume's thermal expansion, 1/K.
    expansion_per_k: float
    #: k: the thermal conductivity.
    conductivity_w_m_k: float
    #: c_p.
    heat_capacity_j_kg_k: float = HEAT_CAPACITY_J_KG_K


def _gelest(cst: float, density_g_cm3: float, expansion_e4: float, conductivity_e4: float) -> Oil:
    """A row of Gelest's table: cSt, g/cm³, 10⁻⁴/°C and 10⁻⁴ cal/(cm·s·°C)."""
    return Oil(
        viscosity_m2_s=cst * 1e-6,
        density_kg_m3=density_g_cm3 * 1000,
        expansion_per_k=expansion_e4 * 1e-4,
        conductivity_w_m_k=conductivity_e4 * 1e-4 * CALORIE_J * 100,
    )


#: Gelest's DMS-T11, DMS-T21 and DMS-T31: 10, 100 and 1000 cSt.
OILS: dict[str, Oil] = {
    "thin": _gelest(10, 0.935, 10.8, 3.2),
    "medium": _gelest(100, 0.966, 9.3, 3.7),
    "thick": _gelest(1000, 0.971, 9.3, 3.8),
}

#: A lid on the oil (rigid at the top too), or the oil open to the air (free).
TOPS = ("lid", "open")

#: The disturbance always there, in the amplitude at ``ε = 1``: the rolls grow
#: from it, and a still layer never falls below it.
SEED = 1e-3

#: The rolls have come once they turn at this share of their final amplitude.
RISEN = 0.9

#: Past ``e^{FADED}`` the dying rolls' amplitude is far under :data:`SEED`
#: (and the exponential near a float's end).
FADED = 600.0

#: The layer's bounds: a few millimetres to two centimetres deep, a plate up
#: to 40 K warmer than the top.
LEAST_DEPTH_M = 0.002
MOST_DEPTH_M = 0.02
MOST_HEATING_K = 40.0

#: The wavenumbers the neutral curve is asked about, in units of ``1/d``.
LEAST_WAVENUMBER = 0.5
MOST_WAVENUMBER = 15.0

#: Halvings of a bracket in ``λ``: past machine precision well before.
BISECTIONS = 80
#: The golden section's search for the lowest ``Ra``, in ``a``, per top, and
#: its stop; then a parabola through three points at each of these spacings.
SEARCH = {"lid": (2.0, 4.5), "open": (1.5, 4.0)}
GOLDEN_WIDTH = 1e-4
PARABOLAS = (1e-3, 1e-4)
#: The neutral curve's curvature is read over this spacing in ``a``.
CURVATURE_STEP = 1e-3
#: Simpson's rule over the layer's depth, for the mode's integrals.
SIMPSON_STEPS = 400
#: The mode's shape is written at this many steps up the layer.
SHAPE_STEPS = 40

_SQRT3 = math.sqrt(3)
_GOLDEN = (math.sqrt(5) - 1) / 2


def _top(top: str) -> None:
    if top not in TOPS:
        raise ValueError(f"the top is one of {', '.join(TOPS)}")


def _wavenumber(a: float) -> None:
    if not LEAST_WAVENUMBER <= a <= MOST_WAVENUMBER:
        raise ValueError(f"rolls of wavenumber {LEAST_WAVENUMBER} to {MOST_WAVENUMBER} (in units of 1/d)")


def _roots(a: float, lam: float) -> tuple[float, float, float]:
    """``q₀ = a√(λ − 1)`` and ``q = q₁ + iq₂``, the root of
    ``q² = a²(1 + λ/2 + iλ√3/2)`` with both parts positive."""
    q0 = a * math.sqrt(lam - 1)
    wide = 0.5 * math.sqrt(1 + lam + lam * lam)
    half = 0.5 * (1 + 0.5 * lam)
    return q0, a * math.sqrt(wide + half), a * math.sqrt(wide - half)


def _even(a: float, lam: float) -> float:
    """The even mode's condition (one row of cells between two rigid walls):
    ``q₀·tan(q₀/2) + ((q₁ + √3q₂)·sinh q₁ + (√3q₁ − q₂)·sin q₂)/(cosh q₁ + cos q₂)``."""
    q0, q1, q2 = _roots(a, lam)
    rest = ((q1 + _SQRT3 * q2) * math.sinh(q1) + (_SQRT3 * q1 - q2) * math.sin(q2)) / (math.cosh(q1) + math.cos(q2))
    return q0 * math.tan(q0 / 2) + rest


def _odd(a: float, lam: float) -> float:
    """The odd mode's condition (two rows): ``q₀·cot(q₀/2) − ((q₁ + √3q₂)·sinh q₁
    − (√3q₁ − q₂)·sin q₂)/(cosh q₁ − cos q₂)``."""
    q0, q1, q2 = _roots(a, lam)
    rest = ((q1 + _SQRT3 * q2) * math.sinh(q1) - (_SQRT3 * q1 - q2) * math.sin(q2)) / (math.cosh(q1) - math.cos(q2))
    return q0 / math.tan(q0 / 2) - rest


def _lambda(even: bool, a: float) -> float:
    """The lowest ``λ`` of the even or odd mode at ``a``, by halving: ``q₀``
    between π and 2π (even), 2π and 3π (odd), where the condition changes sign
    once; a hair inside either end, where ``tan`` or ``cot`` runs off."""
    turns = (1, 2) if even else (2, 3)
    lo, hi = (1 + (k * math.pi / a) ** 2 for k in turns)
    inside = 1e-9 * (hi - lo)
    lo, hi = lo + inside, hi - inside
    condition = _even if even else _odd
    low = condition(a, lo) > 0
    if low == (condition(a, hi) > 0):
        raise ValueError(f"no neutral roll at wavenumber {a}")
    for _ in range(BISECTIONS):
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            break
        if (condition(a, mid) > 0) == low:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def _neutral(top: str, a: float) -> float:
    if top == "lid":
        return _lambda(True, a) ** 3 * a**4
    # Open: the odd mode of a layer twice as deep, its upper half; its
    # wavenumber doubles and its Rayleigh number grows sixteenfold.
    return _lambda(False, 2 * a) ** 3 * (2 * a) ** 4 / 16


def neutral_rayleigh(top: str, a: float) -> float:
    """The neutral curve: the Rayleigh number at which rolls of wavenumber ``a``
    (``k·d``) neither grow nor die."""
    _top(top)
    _wavenumber(a)
    return _neutral(top, a)


def _least(top: str) -> float:
    """The wavenumber of the neutral curve's lowest point: the golden section
    to a bracket :data:`GOLDEN_WIDTH` wide, then the vertex of a parabola
    through three points, twice; a parabola, since the curve is too flat at the
    bottom for comparisons alone to find the last digits."""
    lo, hi = SEARCH[top]
    c, d = hi - _GOLDEN * (hi - lo), lo + _GOLDEN * (hi - lo)
    fc, fd = _neutral(top, c), _neutral(top, d)
    while hi - lo > GOLDEN_WIDTH:
        if fc < fd:
            hi, d, fd = d, c, fc
            c = hi - _GOLDEN * (hi - lo)
            fc = _neutral(top, c)
        else:
            lo, c, fc = c, d, fd
            d = lo + _GOLDEN * (hi - lo)
            fd = _neutral(top, d)
    a = 0.5 * (lo + hi)
    for h in PARABOLAS:
        below, here, above = _neutral(top, a - h), _neutral(top, a), _neutral(top, a + h)
        a -= h * (above - below) / (2 * (above - 2 * here + below))
    return a


@dataclass(frozen=True)
class Onset:
    #: Ra_c: the lowest point of the neutral curve.
    rayleigh: float
    #: a_c = k_c·d: the wavenumber there.
    wavenumber: float
    #: τ₀ for an infinite Prandtl number, in d²/κ.
    settle: float
    #: c: τ₀ = settle·(1 + c/Pr).
    prandtl_term: float


@dataclass(frozen=True)
class _Mode:
    even: bool
    a: float
    rayleigh: float
    q0: float
    q: complex
    b: complex
    lam: float


def _mode(top: str, a: float) -> _Mode:
    """The neutral mode at ``a``: ``W = c(q₀z) + 2·Re(B·C(qz))``, ``c, C`` =
    ``cos, cosh`` (even) or ``sin, sinh`` (odd), ``W = DW = 0`` at ``z = ½``
    giving ``B``. Open, the odd mode at ``2a``, its ``z`` from 0 (the free
    surface) to ½ (the bottom)."""
    even = top == "lid"
    wave = a if even else 2 * a
    lam = _lambda(even, wave)
    q0 = wave * math.sqrt(lam - 1)
    q = cmath.sqrt(wave * wave * complex(1 + lam / 2, lam * _SQRT3 / 2))
    if even:
        wall, slope = cmath.cosh(q / 2), q * cmath.sinh(q / 2)
        need = (-math.cos(q0 / 2), q0 * math.sin(q0 / 2))
    else:
        wall, slope = cmath.sinh(q / 2), q * cmath.cosh(q / 2)
        need = (-math.sin(q0 / 2), -q0 * math.cos(q0 / 2))
    # 2·Re(B·Z) = 2·(Re B·Re Z − Im B·Im Z): two real equations for B.
    m11, m12, m21, m22 = 2 * wall.real, -2 * wall.imag, 2 * slope.real, -2 * slope.imag
    det = m11 * m22 - m12 * m21
    b = complex((need[0] * m22 - m12 * need[1]) / det, (m11 * need[1] - m21 * need[0]) / det)
    return _Mode(even=even, a=wave, rayleigh=lam**3 * wave**4, q0=q0, q=q, b=b, lam=lam)


def _profile(top: str, mode: _Mode, height: float) -> tuple[float, float, float]:
    """``W``, ``dW/dζ`` and ``Θ = (D² − a²)²W/(a²·Ra)`` at ``height`` ``ζ`` up
    the layer (0 the bottom, 1 the top), in the layer's own units."""
    q0, q, b, a2l = mode.q0, mode.q, mode.b, mode.a * mode.a * mode.lam
    shift = (q * q - mode.a * mode.a) ** 2
    if mode.even:
        z = height - 0.5
        w = math.cos(q0 * z) + 2 * (b * cmath.cosh(q * z)).real
        dw = -q0 * math.sin(q0 * z) + 2 * (b * q * cmath.sinh(q * z)).real
        m2w = a2l * a2l * math.cos(q0 * z) + 2 * (b * shift * cmath.cosh(q * z)).real
        return w, dw, m2w / (mode.a * mode.a * mode.rayleigh)
    z = (1 - height) / 2
    w = math.sin(q0 * z) + 2 * (b * cmath.sinh(q * z)).real
    dw = -0.5 * (q0 * math.cos(q0 * z) + 2 * (b * q * cmath.cosh(q * z)).real)
    m2w = a2l * a2l * math.sin(q0 * z) + 2 * (b * shift * cmath.sinh(q * z)).real
    # (D_ζ² − a²)² = (D_z² − (2a)²)²/16, and a²·Ra = (2a)²·Ra₂/64.
    return w, dw, 4 * m2w / (mode.a * mode.a * mode.rayleigh)


def _simpson(values: list[float]) -> float:
    """Simpson's rule over ``[0, 1]`` from values at :data:`SIMPSON_STEPS` + 1
    evenly spaced heights."""
    n = len(values) - 1
    inner = sum((4 if k % 2 else 2) * v for k, v in enumerate(values[1:-1], start=1))
    return (values[0] + inner + values[-1]) / (3 * n)


@lru_cache(maxsize=len(TOPS))
def onset(top: str) -> Onset:
    """Where the layer under ``top`` starts to move, and how fast its rolls
    answer: ``τ₀`` from the critical mode's solvability condition."""
    _top(top)
    a = _least(top)
    mode = _mode(top, a)
    rows = [_profile(top, mode, k / SIMPSON_STEPS) for k in range(SIMPSON_STEPS + 1)]
    ww = _simpson([w * w for w, _, _ in rows])
    dd = _simpson([dw * dw for _, dw, _ in rows])
    tt = _simpson([t * t for _, _, t in rows])
    wt = _simpson([w * t for w, _, t in rows])
    rayleigh = _neutral(top, a)
    return Onset(
        rayleigh=rayleigh,
        wavenumber=a,
        settle=tt / wt,
        prandtl_term=(dd + a * a * ww) / (rayleigh * a * a * tt),
    )


def coherence(top: str) -> float:
    """``ξ₀²``: the neutral curve's curvature at its lowest point,
    ``Ra(a)/Ra_c − 1 ≈ ξ₀²(a − a_c)²``, by a second difference."""
    c = onset(top)
    h = CURVATURE_STEP
    a = c.wavenumber
    second = (_neutral(top, a + h) - 2 * _neutral(top, a) + _neutral(top, a - h)) / (h * h)
    return second / (2 * c.rayleigh)


@dataclass(frozen=True)
class Shape:
    #: The rising speed ``W`` and the warmth ``Θ`` of the critical rolls at
    #: :data:`SHAPE_STEPS` + 1 heights from the bottom to the top, each at most 1.
    w: tuple[float, ...]
    theta: tuple[float, ...]


def shape(top: str) -> Shape:
    """The critical rolls' profile up the layer: where they rise fastest and
    where they are warmest, as the drawing needs it."""
    c = onset(top)
    mode = _mode(top, c.wavenumber)
    rows = [_profile(top, mode, k / SHAPE_STEPS) for k in range(SHAPE_STEPS + 1)]
    w_most = max(rows, key=lambda r: abs(r[0]))[0]
    t_most = max(rows, key=lambda r: abs(r[2]))[2]
    return Shape(w=tuple(r[0] / w_most for r in rows), theta=tuple(r[2] / t_most for r in rows))


@dataclass(frozen=True)
class Layer:
    #: d: the oil's depth.
    depth_m: float = 0.005
    #: ΔT: how much warmer the bottom is than the top.
    heating_k: float = 10.0
    #: A key of :data:`OILS`.
    oil: str = "medium"
    #: A key of :data:`TOPS`.
    top: str = "lid"

    def __post_init__(self) -> None:
        if not LEAST_DEPTH_M <= self.depth_m <= MOST_DEPTH_M:
            raise ValueError("the oil stands 2 to 20 mm deep")
        if not 0 <= self.heating_k <= MOST_HEATING_K:
            raise ValueError("the plate is 0 to 40 K warmer than the top")
        if self.oil not in OILS:
            raise ValueError(f"the oil is one of {', '.join(OILS)}")
        _top(self.top)


def diffusivity_m2_s(oil: Oil) -> float:
    """κ = k/(ρ·c_p): how fast warmth spreads through the oil."""
    return oil.conductivity_w_m_k / (oil.density_kg_m3 * oil.heat_capacity_j_kg_k)


def prandtl(oil: Oil) -> float:
    """Pr = ν/κ."""
    return oil.viscosity_m2_s / diffusivity_m2_s(oil)


def rayleigh(layer: Layer) -> float:
    """Ra = g·α·ΔT·d³/(ν·κ)."""
    oil = OILS[layer.oil]
    return G * oil.expansion_per_k * layer.heating_k * layer.depth_m**3 / (oil.viscosity_m2_s * diffusivity_m2_s(oil))


def epsilon(layer: Layer) -> float:
    """ε = Ra/Ra_c − 1: how far past the threshold, below it negative."""
    return rayleigh(layer) / onset(layer.top).rayleigh - 1


def onset_heating_k(layer: Layer) -> float:
    """The heating at which the layer starts to move, ΔT_c = Ra_c·ν·κ/(g·α·d³)."""
    per_kelvin = rayleigh(Layer(layer.depth_m, 1.0, layer.oil, layer.top))
    return onset(layer.top).rayleigh / per_kelvin


def pair_width_m(layer: Layer) -> float:
    """A pair of rolls, one up and one down: 2π·d/a_c."""
    return 2 * math.pi * layer.depth_m / onset(layer.top).wavenumber


def settle_s(layer: Layer) -> float:
    """τ₀ = τ∞·(1 + c/Pr)·d²/κ: the amplitude equation's time."""
    oil = OILS[layer.oil]
    c = onset(layer.top)
    return c.settle * (1 + c.prandtl_term / prandtl(oil)) * layer.depth_m**2 / diffusivity_m2_s(oil)


def final_amplitude(eps: float) -> float:
    """Where the rolls settle: √ε above the threshold, none below."""
    return math.sqrt(eps) if eps > 0 else 0.0


def step(amplitude: float, eps: float, time_tau: float) -> float:
    """The rolls' amplitude after ``time_tau`` (in τ₀) at ``ε``: the general
    solution of ``dA/ds = εA − A³``, ``A⁻² = A₀⁻²·e^{−2εs} + (1 − e^{−2εs})/ε``
    (``2s`` at ``ε = 0``), never below :data:`SEED`."""
    if amplitude <= 0:
        raise ValueError("the rolls' amplitude is positive: a disturbance is always there")
    if time_tau < 0:
        raise ValueError("time runs forward")
    exponent = -2 * eps * time_tau
    if exponent > FADED:
        # Below the threshold for so long that e^{−2εs} would overflow: the
        # rolls are long gone, down to the disturbance.
        return SEED
    fade = math.exp(exponent)
    gained = 2 * time_tau if eps == 0 else -math.expm1(exponent) / eps
    inverse = fade / (amplitude * amplitude) + gained
    return max(SEED, 1 / math.sqrt(inverse))


def run(layer: Layer, seconds: float, step_s: float, start: float = SEED) -> tuple[float, ...]:
    """The amplitude every ``step_s`` for ``seconds``, from ``start``: what the
    page steps frame by frame, the first entry the start."""
    if step_s <= 0 or seconds < 0:
        raise ValueError("a run takes steps forward")
    eps, tau = epsilon(layer), settle_s(layer)
    out = [start]
    for _ in range(round(seconds / step_s)):
        out.append(step(out[-1], eps, step_s / tau))
    return tuple(out)


def rise_s(layer: Layer) -> float | None:
    """How long the rolls take from :data:`SEED` to :data:`RISEN` of their
    final amplitude; none below the threshold, where they never come."""
    eps = epsilon(layer)
    if eps <= 0:
        return None
    u0, target = SEED * SEED, RISEN * RISEN * eps
    if target <= u0:
        return 0.0
    return settle_s(layer) * math.log(RISEN * RISEN * (eps - u0) / ((1 - RISEN * RISEN) * u0)) / (2 * eps)


@dataclass(frozen=True)
class ConvectionFigures:
    #: Ra, Ra_c and ε.
    rayleigh: float
    critical: float
    epsilon: float
    #: ΔT_c: the heating at the threshold.
    onset_k: float
    #: a_c, and a pair of rolls' width.
    wavenumber: float
    pair_width_m: float
    #: τ₀, and how long the rolls take to come (none below the threshold).
    settle_s: float
    rise_s: float | None
    #: √ε above the threshold, none below.
    final: float
    #: Pr and κ of the oil.
    prandtl: float
    diffusivity_m2_s: float


def figures(layer: Layer) -> ConvectionFigures:
    """The page's numbers for ``layer``."""
    oil = OILS[layer.oil]
    c = onset(layer.top)
    eps = epsilon(layer)
    return ConvectionFigures(
        rayleigh=rayleigh(layer),
        critical=c.rayleigh,
        epsilon=eps,
        onset_k=onset_heating_k(layer),
        wavenumber=c.wavenumber,
        pair_width_m=pair_width_m(layer),
        settle_s=settle_s(layer),
        rise_s=rise_s(layer),
        final=final_amplitude(eps),
        prandtl=prandtl(oil),
        diffusivity_m2_s=diffusivity_m2_s(oil),
    )
