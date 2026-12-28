"""Why ice is slippery (the page ``slipperyice``): a small ball, held so that it slides and does not roll, on ice and on glass.

**The model** is R. W. Liefferink, F.-C. Hsia, B. Weber and D. Bonn's, *Phys. Rev. X* 11, 011025 (2021), after B. Weber and others,
*J. Phys. Chem. Lett.* 9, 2838 (2018): two frictions, of which the larger is taken, as the two curves lie over their measurements.

* **The loose top layer** (:func:`surface_friction`). Well below the melting point the coefficient falls with warmth as
  ``μ_s = c·e^(ΔE/RT)``, ``c = 1.5·10⁻⁴``, ``ΔE = 11.5 kJ/mol`` (their equation 1, a fit). Molecular simulations of Weber and others gave
  the mobility of the ice's outermost molecules nearly the same ``ΔE``.
* **The groove** (:func:`groove_friction`). Ice yields once the pressure reaches its penetration hardness, measured with a ball pushed in at
  3.8 µm/s: ``P_h = (−1.01·T + 19.2) MPa``, ``T`` in °C (their appendix A). Only the front half of a sliding ball's contact bears, so
  ``N = P_h·πr²/2``; it pushes ice aside over ``(4/3)·r·δ``, ``δ = r²/2R``: ``μ_g = (4√2/(3π^(3/2)))·√(N/P_h)/R`` (their equation 3).

**Pressure melting** (:func:`melting_mpa`): ice at ``T`` melts from ``13.5 MPa`` per degree below zero on (their equation A3, from Clausius
and Clapeyron). Pressed at 3.8 µm/s, ice yields before it melts, but for the last degree and a half; there the melting pressure takes the
hardness's place, as in their figure 2. **This says nothing of a skate**: the hardness is "highly speed dependent" (their section III.D), and by
their fit over the speed (equation A2) ice pressed fast bears several times as much, more than it takes to melt it. The page says so.

**The push** (:func:`way_mm`): 0.1 m/s, and a friction that does not depend on the speed. **Ours, and said so**: both papers measured the
friction over the temperature at 0.38 mm/s, some 260 times slower. Glass gets 0.5, which Weber and others call typical of the same steel
ball on glass.

**What it leaves out.** The heat of rubbing: at these slow speeds the authors found it hardly mattered, but S. L. Bore, B. N. J. Persson and
H. A. Sveinsson (arXiv:2603.11539, 2026) hold it for the main cause from about 0.1 m/s on, and nobody has settled it. The
speed (friction and hardness both change with it: at −20 °C the friction rises and falls, on very cold ice it grows), the slider's roughness, which raises the pressure at its peaks, water and
snow on the ice. Close to the melting point the groove is no longer shallow, and its formula is rough. Weber and others measured 0.01 at
−7 °C, the formula of 2021 gives 0.027: the place of the least friction is the model's, its depth is not.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Liefferink and others' fit: the factor, and the activation energy, J/mol.
FACTOR = 1.5e-4
ACTIVATION_J_MOL = 11_500.0
#: The gas constant, J/(mol·K), and 0 °C in kelvin.
GAS_J_MOL_K = 8.314462618
KELVIN = 273.15
#: The penetration hardness at 0 °C, MPa, for a ball pushed in at 3.8 µm/s, and what each degree of cold adds, MPa.
HARDNESS_MPA = 19.2
HARDNESS_PER_C = 1.01
#: The pressure that melts ice, MPa for each degree below zero.
MELTING_PER_C = 13.5
#: Steel on glass, dry.
GLASS_FRICTION = 0.5
#: The push, m/s, and standard gravity, m/s².
PUSH_M_S = 0.1
G_M_S2 = 9.80665
#: The bounds: the ice, °C; the ball's radius, mm; the load on it, N.
TEMPERATURE_C = (-100.0, -0.3)
RADIUS_MM = (0.75, 6.0)
LOAD_N = (1.0, 2.5)
#: How often the search for the best temperature halves its span.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    """The ice's temperature, °C; the ball's radius, mm; the load on it, N: at the start Weber and others' steel ball."""

    temperature_c: float = -20.0
    radius_mm: float = 2.4
    load_n: float = 1.0

    def __post_init__(self) -> None:
        for name, value, (lowest, highest) in (
            ("the ice, °C,", self.temperature_c, TEMPERATURE_C),
            ("the radius, mm,", self.radius_mm, RADIUS_MM),
            ("the load, N,", self.load_n, LOAD_N),
        ):
            if not (math.isfinite(value) and lowest <= value <= highest):
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


def surface_friction(temperature_c: float) -> float:
    """``μ_s = c·e^(ΔE/RT)``: the friction of the loose top layer, the less the warmer."""
    return FACTOR * math.exp(ACTIVATION_J_MOL / (GAS_J_MOL_K * (temperature_c + KELVIN)))


def melting_mpa(temperature_c: float) -> float:
    """The pressure under which ice of this temperature melts, MPa."""
    return -MELTING_PER_C * temperature_c


def hardness_mpa(temperature_c: float) -> float:
    """``P_h``: the pressure under which the ice gives way, MPa, pressed at 3.8 µm/s: by yielding, near 0 °C by melting."""
    return min(HARDNESS_MPA - HARDNESS_PER_C * temperature_c, melting_mpa(temperature_c))


def groove_radius_mm(s: Setup) -> float:
    """``r = √(2N/(π·P_h))``: half the groove's width, mm; a newton on a square millimetre is a megapascal."""
    return math.sqrt(2 * s.load_n / (math.pi * hardness_mpa(s.temperature_c)))


def groove_friction(s: Setup) -> float:
    """``μ_g = (4√2/(3π^(3/2)))·√(N/P_h)/R``: the friction of ploughing a groove."""
    shape = 4 * math.sqrt(2) / (3 * math.pi**1.5)
    return shape * math.sqrt(s.load_n / hardness_mpa(s.temperature_c)) / s.radius_mm


def best_c(s: Setup) -> float:
    """The temperature at which this ball slides best, °C: where the falling curve meets the rising one."""
    cold, warm = TEMPERATURE_C
    for _ in range(HALVINGS):
        middle = (cold + warm) / 2
        if surface_friction(middle) > groove_friction(Setup(middle, s.radius_mm, s.load_n)):
            cold = middle
        else:
            warm = middle
    return (cold + warm) / 2


def stop_s(friction: float) -> float:
    """``v/(μ·g)``: how long the push lasts, s."""
    return PUSH_M_S / (friction * G_M_S2)


def way_mm(friction: float, seconds: float) -> float:
    """``v·t − μ·g·t²/2`` until it stands: how far the ball has slid, mm."""
    t = min(seconds, stop_s(friction))
    return 1000 * (PUSH_M_S * t - friction * G_M_S2 * t * t / 2)


@dataclass(frozen=True)
class IceFigures:
    """The page's numbers for one setup."""

    #: The two frictions, and the larger, which counts.
    surface: float
    groove: float
    friction: float
    #: How far and how long the ball slides on the ice and on the glass, mm and s.
    ice_mm: float
    ice_s: float
    glass_mm: float
    glass_s: float
    #: What the ice holds, and what would melt it, MPa.
    hardness_mpa: float
    melting_mpa: float
    #: The groove's width and depth, mm, were the ice to yield.
    width_mm: float
    depth_mm: float
    #: The ball's best temperature, °C, and the friction there.
    best_c: float
    best_friction: float
    #: How mobile the top layer is, 1 at the warmest the page goes.
    mobility: float


def figures(s: Setup) -> IceFigures:
    """The page's numbers for ``s``."""
    surface, groove = surface_friction(s.temperature_c), groove_friction(s)
    friction = max(surface, groove)
    radius, best = groove_radius_mm(s), best_c(s)
    ice_s, glass_s = stop_s(friction), stop_s(GLASS_FRICTION)
    return IceFigures(
        surface=surface,
        groove=groove,
        friction=friction,
        ice_mm=way_mm(friction, ice_s),
        ice_s=ice_s,
        glass_mm=way_mm(GLASS_FRICTION, glass_s),
        glass_s=glass_s,
        hardness_mpa=hardness_mpa(s.temperature_c),
        melting_mpa=melting_mpa(s.temperature_c),
        width_mm=2 * radius,
        depth_mm=radius * radius / (2 * s.radius_mm),
        best_c=best,
        best_friction=surface_friction(best),
        mobility=surface_friction(TEMPERATURE_C[1]) / surface,
    )
