"""The water rocket, checked: a measured flight against the model flying the
same rocket, the water's time to run out against the burn-time integral of
the adiabatic law, the speed as the water is out against a published
Runge–Kutta solution of the same equations, the water's push without gravity
and drag against Tsiolkovsky's rocket equation, the climb after the push
against the closed form of a throw with quadratic drag, and the best fill
against the rule of thumb.

What is measured is what the page shows: the engine's figures of a launch
(``figures``), stepped as the page steps it, and its search for the best fill
(``best_fill``). The expected values are worked out here from the sources'
formulas, the integrals by Simpson's rule over the air's volume, with the
outside pressure, water's density, the gas constant and the room's
temperature typed in again rather than read from the engine; or they are the
source's measurement as it prints it.

The air pulse after the water has no formula of its own to be held to; the
measured flight holds it: without the pulse the model falls 11 % short of
it, past the case's tolerance.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import rocket as engine

_FINNEY = Source(
    cite="G. A. Finney, “Analysis of a water-propelled rocket: A problem in honors physics”, Am. J. Phys. 68, "
    "223 (2000), §II A, Eq. (2)",
    url="https://pages.uoregon.edu/dlivelyb/phys391/Finney99.pdf",
    quote="Take point 1 as the surface of the water inside the rocket and point 2 just outside the nozzle. "
    "Neglecting the pressure difference due to the height of the water and neglecting the velocity of the water "
    "at the surface compared to the velocity at the nozzle, we obtain P = P_a + ½ρ_w v_e², (2)",
)
_LAUNCHES = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §9, and Table 2, launch 1",
    url="https://arxiv.org/abs/2001.08828",
    quote="The model rocket which was used for the experiment has weight 143 g. It was constructed from a bottle "
    "with a volume of 1000 ml. At launch the rocket was filled with an amount of water Vl and air V0 at pressure p0 "
    "and temperature T. The difference to atmospheric pressure pa ≈ 1 bar is p0 − pa. … The rocket has a radius of "
    "40 mm. … The extrapolation leads to an error of ∆hmed = 0.5 m. … T/◦C 17, Vl/ml 350 ± 10, V0/ml 650 ± 10, "
    "p0/bar 3.5 ± 0.05, hmes/m 17.5 ± 0.5 m",
)
_THEIR_BUILD = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §2.2 and §9",
    url="https://arxiv.org/abs/2001.08828",
    quote="Our nozzle has a diameter of about 9 mm. … The rocket’s drag coefficient was set to cD = 0.6.",
)
_BERNOULLI = Source(
    cite="L. Fischer et al., “On the approximation of D.I.Y. water rocket dynamics including air drag”, "
    "arXiv:2001.08828v2 (2020), §2.2, Eq. (7)",
    url="https://arxiv.org/abs/2001.08828",
    quote="Bernoulli’s equation p = pa + ve² ρ/2, see [22], relates the exhaust speed ve to the pressure "
    "difference p − pa : ve = √(2 (p(V) − pa)/ρ). (7)",
)
_ADIABATIC = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §3, Eq. (11), and §3.1",
    url="https://arxiv.org/abs/2001.08828",
    quote="Pressure p and Volume V are related by pV^n = constant. If p0 and V0 denote the corresponding initial "
    "values this is p(V) = p0 (V0/V)^n. (11) … Frequently, the polytropic index is chosen as n = 1.4, see "
    "[14, 18] for example. This corresponds to the assumption that the gas in the rocket is dry air.",
)
_BURN = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §3, Eq. (14)",
    url="https://arxiv.org/abs/2001.08828",
    quote="In case of V = Vb we receive the rocket’s burn time by numerical integration of "
    "tb = (1/A) √(ρ/2) ∫_{V0}^{Vb} dV/√(p0 V0^n V^−n − pa). (14)",
)
_REFERENCE = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §4, Remark 1, and §4.1, Figure 3",
    url="https://arxiv.org/abs/2001.08828",
    quote="The empty rocket has a mass of 1/8 kg and a volume of 1 dm3, its nozzle has a diameter of 9 mm. The "
    "rocket radius is 4 cm. Initial values for propellant volume and pressure are V0 = 0.35 dm3 and p0 = 3 bar at "
    "a temperature of 15◦ C. The mass of the compressed air is approximately 1.8 g. The air drag coefficient was "
    "set to cD = 1. … we use the following reference values vb ≈ 15.32 m/s at an altitude of hb ≈ 2.71 m at the "
    "end of the water thrust phase.",
)
_MOIST = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §3.1, and §4.1, Eq. (21)",
    url="https://arxiv.org/abs/2001.08828",
    quote="For example, p0 = 3 bar and T = 15◦ C yield n ≈ 1.35. … dV/dt = A √(2 (p0 V0^n V^−n − pa)/ρ), "
    "dh/dt = v, dv/dt = (2A (p0 V0^n V^−n − pa) − Dv²)/(M + mair + ρVb − ρV) − g. (21)",
)
_TSIOLKOVSKY = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, §Most popular derivation",
    url="https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation#Most_popular_derivation",
    quote="If there are no external forces then ∑F_i = 0 (conservation of linear momentum) and "
    "−m dV/dt = v_e dm/dt. Assuming that v_e is constant (known as Tsiolkovsky's hypothesis), so it is not "
    "subject to integration, then the above equation may be integrated as follows: … This then yields "
    "ΔV = v_e ln(m_0/m_f)",
)
_ROCKET_STEP = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §2.1",
    url="https://arxiv.org/abs/2001.08828",
    quote="During the interval of time dt, the rocket ejects the mass element dm with the exhaust speed ve. "
    "According to the law of conservation of momentum, the velocity v of the rocket thereby increases by "
    "dv = −ve m−1 dm … In case of water and air propelled rockets the exhaust speed decreases together with the "
    "internal pressure and mass of the rocket.",
)
_COAST = Source(
    cite="L. Fischer et al., arXiv:2001.08828v2, §6, Eqs. (32) and (35)",
    url="https://arxiv.org/abs/2001.08828",
    quote="With the notation ψ = D/M = ρair cD AR/(2M) (32) the air drag deceleration (4) takes the form "
    "aD = ψv² during the free flight phase … one finally gets hc = (1/(2ψ)) ln(1 + (ψ/g) vmax²) (35)",
)
_THIRD = Source(
    cite="Wikipedia (de), „Wasserrakete“, §Wassermenge",
    url="https://de.wikipedia.org/wiki/Wasserrakete#Wassermenge",
    quote="Als Faustformel bewährt hat sich die Füllung des Drucktanks der Rakete zu 1/3 des Volumens mit Wasser, "
    "bevor sie auf der Startrampe arretiert und mit Luft aufgepumpt wird. Mit dieser Rückstoßmittelmenge bewegt "
    "man sich im Bereich eines breiten Maximums der erreichbaren Höhe.",
)
_VAN = Source(
    cite="Physics Van, University of Illinois, “Why Fill Bottle Rocket 1/3?” (Mike W., 2015)",
    url="https://van.physics.illinois.edu/ask/listing/29838",
    quote="The key idea is that you need air space, to store energy, and you need water space, to store mass to be "
    "expelled to provide momentum from that energy. If those were the only criteria, the optimal fill would be "
    "1/2. The water also increases the weight that needs to be lifted, so that reduces the optimal filling to "
    "roughly 1/3. The exact value is best determined by experiment.",
)

#: The outside air's pressure (the standard atmosphere), water's density, the
#: drag's air, dry air's gas constant and the room the air is pumped in,
#: typed in again rather than read from the engine.
_PA = 101325.0
_RHO = 1000.0
_RHO_AIR = 1.2
_R_AIR = 287.05
_ROOM_K = 293.15

#: Intervals of the Simpson sums over the air's volume: the integrands are
#: smooth while the air stays above the outside pressure.
_SIMPSON = 20000

#: The page's rocket: 1.5 litres, half full, 4 bar over the outside's, the
#: neck's 22 mm, 100 g empty, 9 cm wide, C_d 0.5, dry air's adiabatic 1.4.
_BOTTLE = engine.Rocket()

#: Fischer et al.'s launch 1 (§9, Table 2): 1 litre, 350 ml of water, 3.5 bar
#: absolute against their 1 bar outside (2.5 bar over it here), 143 g empty, 8 cm
#: across; assumed from the rest of the paper: their 9-mm nozzle (§2.2), their
#: C_d = 0.6 (§9) and n = 1.35 (their example at 3 bar and 15 °C, §3.1).
_LAUNCH_1 = engine.Rocket(
    volume_m3=0.001,
    fill=0.35,
    gauge_pa=2.5e5,
    nozzle_m=0.009,
    dry_kg=0.143,
    diameter_m=0.08,
    drag=0.6,
    exponent=1.35,
)

#: Fischer et al.'s rocket (their Remark 1): 1 litre, 0.35 l of water, 3 bar
#: absolute against their 1 bar outside (2 bar over it here), a 9-mm nozzle,
#: 1/8 kg empty, 8 cm across, C_d = 1, and their n ≈ 1.35 for moist air at 15 °C.
_FISCHER = engine.Rocket(
    volume_m3=0.001,
    fill=0.35,
    gauge_pa=2e5,
    nozzle_m=0.009,
    dry_kg=0.125,
    diameter_m=0.08,
    drag=1.0,
    exponent=1.35,
)


def _simpson(f: Callable[[float], float], a: float, b: float, n: int = _SIMPSON) -> float:
    h = (b - a) / n
    total = f(a) + f(b)
    for k in range(1, n):
        total += (4 if k % 2 else 2) * f(a + k * h)
    return total * h / 3


def _p0(r: engine.Rocket) -> float:
    return _PA + r.gauge_pa


def _v0(r: engine.Rocket) -> float:
    """The air's volume at launch: the bottle less the water."""
    return r.volume_m3 * (1 - r.fill)


def _area(r: engine.Rocket) -> float:
    return math.pi * r.nozzle_m**2 / 4


def _pressure(r: engine.Rocket, volume: float) -> float:
    """p(V) = p₀·(V₀/V)^n."""
    return _p0(r) * (_v0(r) / volume) ** r.exponent


def _air_kg(r: engine.Rocket) -> float:
    """The air pumped in, an ideal gas at the room's temperature: p₀V₀/(RT)."""
    return _p0(r) * _v0(r) / (_R_AIR * _ROOM_K)


def _burn_hand(r: engine.Rocket) -> float:
    """t_b = (1/A)·√(ρ/2)·∫ dV/√(p₀V₀ⁿV⁻ⁿ − p_a), from V₀ to the bottle."""
    integral = _simpson(lambda v: 1 / math.sqrt(_pressure(r, v) - _PA), _v0(r), r.volume_m3)
    return math.sqrt(_RHO / 2) * integral / _area(r)


def _ideal_hand(r: engine.Rocket) -> float:
    """Δv = ∫ u·dm/m over the water, ``dm = ρ·dV`` as the air takes its place:
    ∫ √(2(p(V) − p_a)/ρ)·ρ/(m_dry + m_air + ρ(V_b − V)) dV."""

    def rate(v: float) -> float:
        u = math.sqrt(2 * (_pressure(r, v) - _PA) / _RHO)
        return u * _RHO / (r.dry_kg + _air_kg(r) + _RHO * (r.volume_m3 - v))

    return _simpson(rate, _v0(r), r.volume_m3)


def _coast_hand(r: engine.Rocket) -> float:
    """The push's end, as the engine's launch gives it, plus Fischer et al.'s
    climb h_c = (1/(2ψ))·ln(1 + ψ·v²/g), ψ = ρ_air·C_d·A_R/(2M), M the empty
    rocket and the air left in it at the outside pressure."""
    shown = engine.figures(r)
    left = _air_kg(r) * r.volume_m3 / _v0(r) * (_PA / _p0(r)) ** (1 / r.exponent)
    psi = _RHO_AIR * r.drag * math.pi * r.diameter_m**2 / 4 / (2 * (r.dry_kg + left))
    return shown.top_m + math.log(1 + psi * shown.top_m_s**2 / G) / (2 * psi)


def _setting(r: engine.Rocket) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the rocket, and a launch."""
    return {**asdict(r), "start": "launch"}


CASES: tuple[Case, ...] = (
    Case(
        key="flight",
        unit="m",
        # The height they read off a video against a rod, as they print it.
        expected=lambda: 17.5,
        measured=lambda: engine.figures(_LAUNCH_1).apogee_m,
        # Their ±0.5 m is 3 %, and the nozzle, C_d and n are taken from the
        # rest of their paper: 5 %. Without the air pulse the model gives
        # 15.5 m, 11 % short, which the case would catch.
        tolerance=0.05,
        sources=(_LAUNCHES, _THEIR_BUILD, _MOIST),
        setting=_setting(_LAUNCH_1),
    ),
    Case(
        key="burn",
        unit="s",
        expected=lambda: _burn_hand(_BOTTLE),
        measured=lambda: engine.figures(_BOTTLE).burn_s,
        # Classical Runge–Kutta at 0.1 ms over a tenth of a second, the last
        # step cut where the water is out, against Simpson's sum of 20 000.
        tolerance=1e-9,
        sources=(_BURN, _ADIABATIC, _BERNOULLI, _FINNEY),
        setting=_setting(_BOTTLE),
    ),
    Case(
        key="reference",
        unit="m/s",
        # The source's speed as the water is out, as it prints it.
        expected=lambda: 15.32,
        measured=lambda: engine.figures(_FISCHER).burnout_m_s,
        # Their equations with their numbers, but 1 bar outside where the page
        # takes 1.013, g = 9.81 and 1.8 g of air where the page has 2.3 g at
        # 20 °C: 0.34 % slower here.
        tolerance=0.01,
        sources=(_REFERENCE, _MOIST),
        setting=_setting(_FISCHER),
    ),
    Case(
        key="tsiolkovsky",
        unit="m/s",
        expected=lambda: _ideal_hand(_BOTTLE),
        measured=lambda: engine.figures(_BOTTLE).ideal_dv_m_s,
        # Runge–Kutta in time against Simpson in the air's volume.
        tolerance=1e-9,
        sources=(_TSIOLKOVSKY, _ROCKET_STEP, _BERNOULLI, _ADIABATIC),
        derived=True,
        setting=_setting(_BOTTLE),
    ),
    Case(
        key="coast",
        unit="m",
        expected=lambda: _coast_hand(_BOTTLE),
        measured=lambda: engine.figures(_BOTTLE).apogee_m,
        # Runge–Kutta at 5 ms over two and a half seconds, the top cut within its step.
        tolerance=1e-9,
        sources=(_COAST,),
        setting=_setting(_BOTTLE),
    ),
    Case(
        key="best",
        unit="",
        # The rule of thumb: a third of the bottle.
        expected=lambda: 1 / 3,
        measured=lambda: engine.best_fill(_BOTTLE)[0],
        # A rule for every bottle and pressure, the middle of a broad maximum:
        # the model's best lies at 28 % with the air pulse and at 38 % without
        # it, and a third climbs within 1 % of the best. A fifth either way.
        tolerance=0.2,
        sources=(_THIRD, _VAN),
        setting=_setting(_BOTTLE),
    ),
)
