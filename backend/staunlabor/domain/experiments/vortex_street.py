"""The vortex street (the page ``vortex``): behind a round rod in a stream,
vortices leave by turns on one side and the other, and how often.

The exhibit is a shallow tank of water flowing past a rod standing across it.
Slowly, the water closes behind the rod; a little faster, two eddies stand
behind it, turning against each other; faster still, they break away by turns
and swim off in two staggered rows: von Kármán's vortex street.

**The stream** (:class:`Rod`, :func:`reynolds`). A rod of diameter ``D`` in a
stream ``U`` of a liquid of kinematic viscosity ``ν = μ/ρ``: everything below
depends on the Reynolds number ``Re = U·D/ν`` alone (Wikipedia, "Kármán vortex
street"). Two liquids: water at 20 °C (1.0016 mPa·s, Wikipedia's "Viscosity"
after the CRC Handbook; 998.2 kg/m³, "Water (data page)") and unrefined
sunflower oil at 25 °C (0.04914 kg/(m·s) and 918.8 kg/m³, Wikipedia's
"Sunflower oil"), 53 times as viscous for its weight.

**Below the street** (:func:`regime`, :func:`eddy_length_d`). Below
``Re_s = 6.29`` the stream closes behind the rod; above it two eddies stand
there (Sen, Mittal & Biswas, *J. Fluid Mech.* 620, 2009: "Re_s is found to be
6.29", the bubble's length growing "as Re"). The page draws their length on the
straight line from ``Re_s`` through 2.28 rod diameters at ``Re = 40`` (Linnick &
Fasel's computation, as tabled with others by Feldman & Gulberg, arXiv
1512.05159): ``L/D = 2.28·(Re − 6.29)/(40 − 6.29)``, 0.93 at ``Re = 20``, where
Coutanceau & Bouard measured 0.93.

**The street** (:func:`strouhal`, :func:`street`). From ``Re ≈ 47`` on
(Wikipedia, after Jackson 1987 and Provansal, Mathis & Boyer 1987) the eddies
leave by turns, each side ``f`` times a second, ``f = St·U/D``. Roshko's
measurements (NACA Report 1191, 1954) give the Strouhal number in two ranges:
``St = 0.212·(1 − 21.2/Re)`` for ``50 < Re < 150`` (the "stable range", taken
here from 47), ``St = 0.212·(1 − 12.7/Re)`` for ``300 < Re < 2000`` (the
"irregular range", within 4 % of his best fit to 10,000, where his measurements
end and so does the page). Between 150 and 300, which Roshko calls "unstable",
the page joins the two by a straight line: its own choice.

**Kármán's street** (:func:`street`). Two rows of point vortices of opposite
turn are stable only when the rows stand ``h = (1/π)·arcosh √2·λ = 0.281·λ``
apart, ``λ`` the spacing within a row (Lamb, *Hydrodynamics* §156: ``cosh² kπ =
2``, ``b/a = k = 0.281``; Roshko's appendix B). Such a street moves against the
water at ``V = (Γ/2λ)·tanh(πh/λ) = Γ/(2√2·λ)``. The page lets it pass the rod
at ``c·U``, ``c = 0.81`` (Kim & Wu, arXiv 1708.04333: circular rods in a soap
film, "c ≃ 0.81", nearly the same at every ``Re`` they measured), so a row's
vortices stand ``λ = c·U/f`` apart and each turns with ``Γ = 2√2·λ·(1 − c)·U``,
the circulation Kármán's street needs to fall back ``(1 − c)·U`` (derived).

**The drawing** (:func:`vortices`, :func:`shed`). The street at the phase
``φ``, the shedding's periods since the page began (``dφ/dt = f``): the vortex
``k`` leaves :data:`FORMATION_D` rod diameters behind the rod's middle at
``φ = k/2``, from the side above for an even ``k``, turning clockwise there,
and travels ``λ`` a period. Closed forms; no time loop.

**What it leaves out.** How the vortices form, the wake near the rod and the
formation length (the drawing's 1.5 diameters are its own); the rows' widening
and the vortices' decay downstream (Roshko: the spacing ratio is Kármán's only
"close to the cylinder"); the vortices' turbulence above ``Re ≈ 300``; the
three-dimensional modes and the oblique shedding near 180–260; the tank's walls
and floor; the drag crisis far above 10,000.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water at 20 °C: 1.0016 mPa·s (Wikipedia, "Viscosity", after the CRC
#: Handbook) and 998.2 kg/m³ (Wikipedia, "Water (data page)": 0.9982071 g/cm³).
WATER_PA_S = 1.0016e-3
WATER_KG_M3 = 998.2
#: Unrefined sunflower oil at 25 °C (Wikipedia, "Sunflower oil", its table).
OIL_PA_S = 0.04914
OIL_KG_M3 = 918.8
#: The liquids the page offers, the first its start.
LIQUIDS = ("water", "oil")

#: The page's start: a rod 2 cm across in water running at 5 cm/s.
DIAMETER_M = 0.02
SPEED_M_S = 0.05

#: Where the stream first leaves the rod (Sen, Mittal & Biswas 2009).
SEPARATION_RE = 6.29
#: The eddies' length in rod diameters at ``Re = 40`` (Linnick & Fasel 2005),
#: the line's second point.
EDDY_AT = 40.0
EDDY_LENGTH_D = 2.28
#: Where the eddies begin to leave by turns (Wikipedia: "Re ≈ 47").
ONSET_RE = 47.0
#: Roshko's two lines, ``St = ROSHKO_ST·(1 − a/Re)``, and his ranges' ends.
ROSHKO_ST = 0.212
ROSHKO_STABLE = 21.2
ROSHKO_IRREGULAR = 12.7
STABLE_TOP_RE = 150.0
IRREGULAR_RE = 300.0
#: Where Roshko's measurements end, and the page.
MOST_RE = 10_000.0
#: The formula most often quoted (Wikipedia), ``0.198·(1 − 19.7/Re)``, and where it starts.
QUOTED_ST = 0.198
QUOTED_A = 19.7
QUOTED_FROM_RE = 250.0
#: The street passes the rod at this share of the stream (Kim & Wu).
STREET_SPEED = 0.81
#: Kármán's stable spacing: the rows ``h`` apart over the spacing ``λ`` in a row.
KARMAN_RATIO = math.acosh(math.sqrt(2)) / math.pi
#: The drawing's choice: where a vortex leaves, rod diameters behind its middle.
FORMATION_D = 1.5
#: The street counts as there at the onset itself, within this share: a speed
#: set to the onset's comes back a rounding short.
AT_ONSET = 1e-9

#: What the rod and the stream may be: 1 mm to 10 cm across, 1 mm/s to 1 m/s.
LEAST_DIAMETER_M = 0.001
MOST_DIAMETER_M = 0.1
LEAST_SPEED_M_S = 0.001
MOST_SPEED_M_S = 1.0


def viscosity_m2_s(liquid: str) -> float:
    """``ν = μ/ρ`` of the liquid."""
    if liquid == "water":
        return WATER_PA_S / WATER_KG_M3
    if liquid == "oil":
        return OIL_PA_S / OIL_KG_M3
    raise ValueError(f"the liquid is one of {', '.join(LIQUIDS)}")


@dataclass(frozen=True)
class Rod:
    #: D: the rod's diameter.
    diameter_m: float = DIAMETER_M
    #: U: the stream's speed far from the rod.
    speed_m_s: float = SPEED_M_S
    #: The liquid: ``water`` or ``oil``.
    liquid: str = "water"

    def __post_init__(self) -> None:
        if not LEAST_DIAMETER_M <= self.diameter_m <= MOST_DIAMETER_M:
            raise ValueError("the rod is 1 mm to 10 cm across")
        if not LEAST_SPEED_M_S <= self.speed_m_s <= MOST_SPEED_M_S:
            raise ValueError("the stream runs at 1 mm/s to 1 m/s")
        if self.speed_m_s * self.diameter_m / viscosity_m2_s(self.liquid) > MOST_RE:
            raise ValueError(f"the Reynolds number stays at most {MOST_RE:g}, where Roshko's measurements end")


def reynolds(rod: Rod) -> float:
    """``Re = U·D/ν``."""
    return rod.speed_m_s * rod.diameter_m / viscosity_m2_s(rod.liquid)


def _re(re: float) -> None:
    if not (math.isfinite(re) and 0 < re <= MOST_RE):
        raise ValueError(f"the Reynolds number is more than naught and at most {MOST_RE:g}")


def sheds(re: float) -> bool:
    """Whether the eddies leave by turns: ``Re ≥ 47``, within :data:`AT_ONSET`."""
    _re(re)
    return re >= ONSET_RE * (1 - AT_ONSET)


def regime(re: float) -> str:
    """``attached`` below ``Re_s``, ``eddies`` below the onset, then Roshko's
    ``stable``, ``transition`` and ``irregular`` ranges."""
    _re(re)
    if re < SEPARATION_RE:
        return "attached"
    if not sheds(re):
        return "eddies"
    if re < STABLE_TOP_RE:
        return "stable"
    return "transition" if re < IRREGULAR_RE else "irregular"


def _roshko(a: float, re: float) -> float:
    return ROSHKO_ST * (1 - a / re)


def strouhal(re: float) -> float | None:
    """``St = f·D/U`` by Roshko's two lines, joined straight between 150 and
    300; ``None`` while nothing is shed."""
    if not sheds(re):
        return None
    if re < STABLE_TOP_RE:
        return _roshko(ROSHKO_STABLE, re)
    if re < IRREGULAR_RE:
        low = _roshko(ROSHKO_STABLE, STABLE_TOP_RE)
        high = _roshko(ROSHKO_IRREGULAR, IRREGULAR_RE)
        return low + (high - low) * (re - STABLE_TOP_RE) / (IRREGULAR_RE - STABLE_TOP_RE)
    return _roshko(ROSHKO_IRREGULAR, re)


def quoted_strouhal(re: float) -> float | None:
    """The formula most often quoted, for the trick's comparison only:
    ``St = 0.198·(1 − 19.7/Re)`` from ``Re = 250`` on (Wikipedia, "Kármán
    vortex street"); Roshko's stands 7.8 % above it at the page's start. ``None`` below."""
    _re(re)
    if re < QUOTED_FROM_RE:
        return None
    return QUOTED_ST * (1 - QUOTED_A / re)


def eddy_length_d(re: float) -> float | None:
    """The standing eddies' length behind the rod, in rod diameters: naught
    below ``Re_s``, on the line through 2.28 at ``Re = 40`` above it; ``None``
    once they leave."""
    if sheds(re):
        return None
    if re <= SEPARATION_RE:
        return 0.0
    return EDDY_LENGTH_D * (re - SEPARATION_RE) / (EDDY_AT - SEPARATION_RE)


def onset_speed_m_s(diameter_m: float, liquid: str) -> float:
    """The slowest stream at which a rod ``diameter_m`` across sheds: ``47·ν/D``."""
    if not LEAST_DIAMETER_M <= diameter_m <= MOST_DIAMETER_M:
        raise ValueError("the rod is 1 mm to 10 cm across")
    return ONSET_RE * viscosity_m2_s(liquid) / diameter_m


@dataclass(frozen=True)
class Street:
    #: St and f: each side sheds ``f`` vortices a second; the period ``1/f``.
    strouhal: float
    frequency_hz: float
    period_s: float
    #: λ: a row's vortices apart; h: the rows apart (``0.281·λ``).
    wavelength_m: float
    width_m: float
    #: How fast the street passes the rod, ``c·U``, and falls back in the water, ``(1 − c)·U``.
    speed_m_s: float
    lag_m_s: float
    #: Γ: each vortex's circulation, by Kármán's ``V = Γ/(2√2·λ)``.
    circulation_m2_s: float


def street(rod: Rod) -> Street | None:
    """The street behind ``rod``, or ``None`` while nothing is shed."""
    st = strouhal(reynolds(rod))
    if st is None:
        return None
    f = st * rod.speed_m_s / rod.diameter_m
    speed = STREET_SPEED * rod.speed_m_s
    lag = rod.speed_m_s - speed
    wavelength = speed / f
    return Street(
        strouhal=st,
        frequency_hz=f,
        period_s=1 / f,
        wavelength_m=wavelength,
        width_m=KARMAN_RATIO * wavelength,
        speed_m_s=speed,
        lag_m_s=lag,
        circulation_m2_s=2 * math.sqrt(2) * wavelength * lag,
    )


@dataclass(frozen=True)
class VortexFigures:
    reynolds: float
    regime: str
    #: The eddies' length in rod diameters, ``None`` once they leave.
    eddy_length_d: float | None
    #: The slowest stream this rod sheds in, in this liquid.
    onset_speed_m_s: float
    #: The street, ``None`` while nothing is shed.
    street: Street | None


def figures(rod: Rod) -> VortexFigures:
    """The page's numbers for ``rod``."""
    re = reynolds(rod)
    return VortexFigures(
        reynolds=re,
        regime=regime(re),
        eddy_length_d=eddy_length_d(re),
        onset_speed_m_s=onset_speed_m_s(rod.diameter_m, rod.liquid),
        street=street(rod),
    )


def _phase(phase: float) -> None:
    if not (math.isfinite(phase) and phase >= 0):
        raise ValueError("the phase counts the periods from naught on")


def vortices(re: float, phase: float, length_d: float) -> tuple[tuple[float, float, int], ...]:
    """The street at the phase ``φ`` out to ``length_d`` rod diameters behind
    the rod's middle, newest first: each vortex's place in rod diameters,
    ``(x, y)`` with ``y`` up, and its turn, −1 clockwise (the row above) or +1.
    The vortex ``k`` left at ``φ = k/2`` and has gone ``λ/D`` a period since."""
    _phase(phase)
    if not (math.isfinite(length_d) and FORMATION_D <= length_d <= 1000):
        raise ValueError(f"the street is drawn from {FORMATION_D:g} to 1000 rod diameters")
    st = strouhal(re)
    if st is None:
        return ()
    spacing = STREET_SPEED / st
    half = KARMAN_RATIO * spacing / 2
    newest = math.floor(2 * phase)
    oldest = math.ceil(2 * (phase - (length_d - FORMATION_D) / spacing))
    out = []
    for k in range(newest, oldest - 1, -1):
        side = 1 if k % 2 == 0 else -1
        out.append((FORMATION_D + (phase - k / 2) * spacing, side * half, -side))
    return tuple(out)


def shed(phase_from: float, phase_to: float) -> tuple[int, int]:
    """How many vortices left the side above and the side below between the
    phases ``phase_from`` and ``phase_to``: the side above at whole periods,
    the side below half a period later."""
    _phase(phase_from)
    _phase(phase_to)
    if phase_to < phase_from:
        raise ValueError("the phase only grows")
    above = math.floor(phase_to) - math.floor(phase_from)
    below = math.floor(phase_to - 0.5) - math.floor(phase_from - 0.5)
    return above, below
