"""The wheel turned by heat, checked: nickel's magnetisation near its Curie
point against the exponent measured for it; gadolinium's moment above its
Curie point against Nigh, Legvold and Spedding's; the metal's cycle between
22 and 40 °C up to 0.22 T against the work and the Carnot limit Kishore et al.
reckoned for their gadolinium ring; the torque on the page's wheel at rest,
summed over the field instead of along the rim (derived); and the temperature
the turning rim comes back to the magnet with, stepped round the rim by hand
(derived).

The task's references were written from memory. Wikipedia has no "Curie motor";
its "Thermo-magnetic motor" (Curie wheels, Curie-motors, pyromagnetic motors)
names Edison's patent and no wheel's numbers. Trapanese's dq theory of the Curie
motor (*J. Appl. Phys.* 2011) and Franzitta et al.'s gadolinium rotor sit behind
a bot challenge at their repository, Karle (2001) and Bessa et al. (2018)
behind the publisher's: not read, not used. Kishore et al. (*Energy Environ.
Sci.* 12, 1008, 2019) were read in full from the accepted manuscript at the
NSF's public access repository; Tantillo et al. (arXiv:2301.08854) and Thompson
et al. (arXiv:2606.03126) from arXiv; Nigh et al. (1963) as the abstract at
OSTI; Wikipedia's articles from their wikitext. The Feynman Lectures' chapter
on ferromagnetism refused automated fetching.

There is no time loop: what is measured is the engine's
:func:`~staunlabor.domain.experiments.curie_wheel.share`,
:func:`~staunlabor.domain.experiments.curie_wheel.torque_n_m`,
:func:`~staunlabor.domain.experiments.curie_wheel.loop` and
:func:`~staunlabor.domain.experiments.curie_wheel.figures`, the numbers the page
shows through its port. The expected values are the sources' formulas worked
here, with a mean field of the check's own (halving, not the engine's Newton).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import curie_wheel as engine

_KISHORE_URL = "https://doi.org/10.1039/c8ee03084g"
_KISHORE = (
    "R. A. Kishore, B. Davis, J. Greathouse, A. Hannon, D. E. Kennedy, A. Millar, D. Mittel, A. Nozariasbmarz, "
    "M. G. Kang, H. B. Kang, M. Sanghadasa, S. Priya, “Energy scavenging from ultra-low temperature gradients”, "
    "Energy Environ. Sci. 12 (2019) 1008–1018, read from the NSF public access repository (par.nsf.gov 10098924)"
)
_TANTILLO_URL = "https://arxiv.org/abs/2301.08854"
_TANTILLO = (
    "A. N. Tantillo, A. Barcza, V. Zellmann, V. Basso, M. LoBue, N. M. Dempsey, K. G. Sandeman, “Hard "
    "Ferromagnets as a new Perspective on Materials for Thermomagnetic Power Generation Cycles”, arXiv:2301.08854"
)
_THOMPSON_URL = "https://arxiv.org/abs/2606.03126"

_EXPONENT = Source(
    cite="Wikipedia, “Spontaneous magnetization”, §Temperature dependence (after Chikazumi 1997)",
    url="https://en.wikipedia.org/wiki/Spontaneous_magnetization",
    quote="Near the Curie temperature, M(T) ∝ (T_C − T)^β, where β is a critical exponent that depends on the "
    "universality class of the magnetic interaction. Experimentally the exponent is 0.34 for iron and 0.51 for "
    "nickel.",
)
_MEAN_FIELD_EXPONENT = Source(
    cite="Wikipedia, “Curie temperature”, §Curie–Weiss law and §Magnetism",
    url="https://en.wikipedia.org/wiki/Curie_temperature",
    quote="Nickel (Ni) | 627 [K] … M ∼ (T_C − T)^β … The critical exponent differs between materials and for the "
    "mean-field model as taken as β = 1/2",
)
_MEAN_FIELD = Source(
    cite="Wikipedia, “Mean-field theory”, §Ising model",
    url="https://en.wikipedia.org/wiki/Mean-field_theory",
    quote="m = tanh(zJβm + h) … the sum of the external field h and of the mean field induced by the neighboring "
    "spins … T_c is given by the following relation: T_c = Jz/k_B.",
)
_BRILLOUIN = Source(
    cite="Wikipedia, “Brillouin and Langevin functions”, §Brillouin function for paramagnetism",
    url="https://en.wikipedia.org/wiki/Brillouin_and_Langevin_functions",
    quote="B_J(x) = (2J + 1)/(2J) coth((2J + 1)/(2J) x) − 1/(2J) coth(1/(2J) x) … M = N g μ_B J B_J(x) … x = J g μ_B "
    "B/(k_B T) … C = N g² J(J+1) μ_B²/(3k_B)",
)
_NIGH = Source(
    cite="H. E. Nigh, S. Legvold, F. H. Spedding, “Magnetization and Electrical Resistivity of Gadolinium Single "
    "Crystals”, Phys. Rev. 132 (1963) 1092, abstract (OSTI 4628053)",
    url="https://www.osti.gov/biblio/4628053",
    quote="The absolute saturation magnetic momnent was found to be 7.55 Bohr magnetons/ atom. … A ferromagnetic "
    "Curie temperature of 293.2 deg K is reported. The effective Bohr magneton number in the paramagnetic region is "
    "7.98 and the paramagnetic Curie temperature is 317 deg K.",
)
_GD_J = Source(
    cite=_KISHORE + ", p. 1010",
    url=_KISHORE_URL,
    quote="The seven unpaired electrons in its 4f subshell account for a total angular momentum (spin angular "
    "momentum, S, and orbital angular momentum, L) of J = L + S = 7/2. The saturation magnetic moment of Gd has been "
    "reported to be 7.55 μB.",
)
_WORK = Source(
    cite=_KISHORE + ", p. 1011",
    url=_KISHORE_URL,
    quote="Using eqn (S1), ESI,† and integrating around the thermomagnetic cycle, the specific magnetic work per "
    "thermomagnetic cycle occurring between 0 and 0.22 T and 22 and 40 °C can be calculated to be ∼3.5 J kg−1.",
)
_CYCLE = Source(
    cite=_TANTILLO + ", §1.1, eq. (4)",
    url=_TANTILLO_URL,
    quote="The work output, W from the pyromagnetic working material is given by the area bounded by the magnetic "
    "isotherms at Thot and at Tcold [28]: W = −µ0 ∮ H dM = µ0 ∮ M dH",
)
_CARNOT_KISHORE = Source(
    cite=_KISHORE + ", p. 1011",
    url=_KISHORE_URL,
    quote="Please note that the Carnot efficiency of a heat engine working between Tc = 22 °C and Th = 40 °C is 5.8%.",
)
_CARNOT = Source(
    cite=_TANTILLO + ", §1.1, eq. (2)",
    url=_TANTILLO_URL,
    quote="the measure of efficiency, η, of a pyromagnetic heat engine is the ratio of work output (W) to heat input "
    "(Qh) and has a Carnot limit, ηCarnot, defined by the temperature of the heat source, Thot and that of the heat "
    "sink, Tcold: … ηCarnot = 1 − Tcold/Thot",
)
_FORCE = Source(
    cite="R. Thompson et al., “Dynamics of the Thermomagnetic Pendulum”, arXiv:2606.03126, §4.2–4.4, eqs. (9), (12), "
    "(13)",
    url=_THOMPSON_URL,
    quote="H_eff(r) = H_ext(r) − N M(r) … For a differential volume element, the force density is taken as f(r) = "
    "(M(r)·∇)B_ext(r), B_ext(r) = μ0 H_ext(r) … F = ∫_V f(r) dV, τ = ∫_V (L + r) × f(r) dV",
)
_DEMAG = Source(
    cite="Wikipedia, “Demagnetizing field”, §Demagnetizing factor",
    url="https://en.wikipedia.org/wiki/Demagnetizing_field",
    quote="an infinite cylinder (an ellipsoid with one of its axes tending toward infinity with the other two being "
    "the same) which has γ = 0 along its axis and 1/2 perpendicular to its axis.",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Lumped capacitance model",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling",
    quote="dT(t)/dt = −(hA/C)(T(t) − T_env) = −(1/τ) ΔT(t), where the time constant of the system is τ = C/(hA). … The "
    "time constant is then τ = mc/(hA).",
)
_H = Source(
    cite="Wikipedia, “Heat transfer coefficient”, §Convective heat transfer coefficient",
    url="https://en.wikipedia.org/wiki/Heat_transfer_coefficient",
    quote="Air - h = 10 to 100 W/(m2K) … Water - h = 500 to 10,000 W/(m2K).",
)

#: The constants written out again by hand (CODATA 2022 and the exact SI values).
_MU0 = 1.25663706127e-6
_KB = 1.380649e-23
_MU_B = 9.2740100657e-24
_NA = 6.02214076e23
_K = 273.15

#: Kishore et al.'s cycle and ring: 22 to 40 °C, naught to 0.22 T.
_KISHORE_WHEEL = engine.Wheel(material="gadolinium", heat_c=40.0, field_t=0.22, room_c=22.0)
#: The page's wheel, and its nickel one in a flame of 700 °C.
_PAGE = engine.Wheel()
_NICKEL = engine.Wheel(material="nickel", heat_c=700.0)

#: Nickel's Curie point, K, and how close below it the exponent is read.
_NI_CURIE = 627.0
_NEAR = (1e-3, 1e-4)
#: Gadolinium far above its Curie point, K, in a small field, T.
_PARA_K = 600.0
_PARA_T = 0.01


def _setting(wheel: engine.Wheel) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wheel's metal, heater, magnet and room."""
    return {"material": wheel.material, "heat_c": wheel.heat_c, "field_t": wheel.field_t, "room_c": wheel.room_c}


def _brillouin_by_hand(j: float, x: float) -> float:
    """``B_J(x)``, the series near naught where the cotangents' difference loses its digits."""
    if abs(x) < 1e-6:
        return (j + 1) / (3 * j) * x
    a, c = (2 * j + 1) / (2 * j), 1 / (2 * j)
    return a / math.tanh(a * x) - c / math.tanh(c * x)


def _magnetisation_by_hand(
    tc_k: float, j: float, moment: float, full: float, temp_k: float, field_t: float, demag: float
) -> float:
    """The mean field by halving on ``m``, 200 times: the soft rim's ``M``, A/m;
    at the domains' cap where the mean field would give more."""

    def argument(m: float) -> float:
        inside = field_t - _MU0 * demag * full * m
        return 3 * j / (j + 1) * tc_k / temp_k * m + moment * _MU_B * inside / (_KB * temp_k)

    cap = 1.0 if demag == 0 else min(1.0, field_t / (_MU0 * demag * full))
    if _brillouin_by_hand(j, argument(cap)) >= cap:
        return full * cap
    lo, hi = 0.0, cap
    for _ in range(200):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if _brillouin_by_hand(j, argument(m)) > m else (lo, m)
    return full * (lo + hi) / 2


#: Gadolinium by hand: 293.2 K, J = 7/2, 7.55 Bohr magnetons, 7899 kg/m³, 157.25 g/mol.
_GD_FULL = 7899.0 * _NA / 0.15725 * 7.55 * _MU_B


def _gd_by_hand(temp_c: float, field_t: float, demag: float) -> float:
    return _magnetisation_by_hand(293.2, 3.5, 7.55, _GD_FULL, temp_c + _K, field_t, demag)


def _exponent() -> float:
    """``ln(m₁/m₂)/ln(ε₁/ε₂)``: the engine's nickel with no field, 0.1 % and
    0.01 % below its Curie point."""
    nickel = engine.MATERIALS["nickel"]
    near = [engine.share(nickel, _NI_CURIE * (1 - e), 0.0, 0.0) for e in _NEAR]
    return math.log(near[0] / near[1]) / math.log(_NEAR[0] / _NEAR[1])


def _effective_moment() -> float:
    """``μ_eff = √(3k_B·(T − T_c)·χ/(μ₀·n))/μ_B``: the engine's gadolinium as a
    paramagnet at 600 K, its susceptibility ``χ = μ₀M/B`` in a small field, read
    as the Curie–Weiss law."""
    gd = engine.MATERIALS["gadolinium"]
    atoms = gd.density_kg_m3 * engine.NA / gd.molar_mass_kg_mol
    chi = _MU0 * engine.full_a_m(gd) * engine.share(gd, _PARA_K, _PARA_T, 0.0) / _PARA_T
    return math.sqrt(3 * _KB * (_PARA_K - gd.curie_k) * chi / (_MU0 * atoms)) / _MU_B


def _rest_by_hand() -> float:
    """At rest the stretch over the water is at 40 °C and the rest of the rim at
    20 °C: ``∫M·dB/ds ds`` is ``∫ M dB`` along each stretch, and the two cold
    stretches' sum with the warm one's is ``A·R·∫_{B(L)}^{B_0} (M_a − M_h) dB``,
    Simpson's rule over the field, 4000 steps."""
    top = _PAGE.field_t
    end = top * math.exp(-(0.010**2) / (2 * 0.005**2))
    n = 4000
    h = (top - end) / n
    acc = 0.0
    for i in range(n + 1):
        b = end + i * h
        weight = 1 if i in (0, n) else (4 if i % 2 else 2)
        acc += weight * (_gd_by_hand(_PAGE.room_c, b, 0.5) - _gd_by_hand(_PAGE.heat_c, b, 0.5))
    section, radius = 0.003 * 0.0015, (0.02525 + 0.02225) / 2
    return section * radius * acc * h / 3


def _enters_by_hand() -> float:
    """Newton's law round the rim at the page's steady speed, stepped by the
    classical Runge–Kutta rule: 10 mm in water, ``τ_h = ρc·(V/S)/500``, the other
    139.2 mm in air, ``τ_a = ρc·(V/S)/10``, lap after lap from the room's
    temperature until a lap changes it by less than 10⁻¹³ K; the temperature
    where the rim leaves the air, at the magnet's near side."""
    rho_c = 7899.0 * 37.03 / 0.15725
    depth = 0.003 * 0.0015 / (2 * (0.003 + 0.0015))
    radius = (0.02525 + 0.02225) / 2
    speed = engine.figures(_PAGE).omega * radius
    legs = ((0.010, rho_c * depth / 500.0, 40.0), (2 * math.pi * radius - 0.010, rho_c * depth / 10.0, 20.0))

    def leg(temp: float, length: float, tau: float, toward: float) -> float:
        steps = 400
        h = length / speed / steps
        slope = lambda t: (toward - t) / tau  # noqa: E731
        for _ in range(steps):
            k1 = slope(temp)
            k2 = slope(temp + h * k1 / 2)
            k3 = slope(temp + h * k2 / 2)
            k4 = slope(temp + h * k3)
            temp += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        return temp

    temp, last = 20.0, math.inf
    while abs(temp - last) > 1e-13:
        last = temp
        for length, tau, toward in legs:
            temp = leg(temp, length, tau, toward)
    return temp


CASES: tuple[Case, ...] = (
    Case(
        key="exponent",
        unit="",
        # Nickel's measured 0.51 against the mean field's ½ (0.4998 read 0.1 % and 0.01 % below 627 K).
        expected=lambda: 0.51,
        measured=_exponent,
        # The mean field's exponent is ½ wherever it is read close enough; the
        # measured nickel's 0.51: 2.0 % apart, allowed 5 %.
        tolerance=0.05,
        sources=(_EXPONENT, _MEAN_FIELD_EXPONENT, _MEAN_FIELD),
        setting=_setting(_NICKEL),
    ),
    Case(
        key="paramagnet",
        unit="μ_B",
        # Nigh et al.'s 7.98 against the engine's 7.55·√(9/7) = 8.56 from its Curie–Weiss law at 600 K.
        expected=lambda: 7.98,
        measured=_effective_moment,
        # The mean field's moment above the Curie point is the saturation's
        # times √((J + 1)/J); measured it is 7.98, 7.3 % less: allowed 10 %.
        tolerance=0.10,
        sources=(_NIGH, _GD_J, _BRILLOUIN),
        setting=_setting(_PAGE),
    ),
    Case(
        key="work",
        unit="J/kg",
        # Kishore et al.'s ∼3.5 J/kg a cycle against the engine's 3.73 J/kg.
        expected=lambda: 3.5,
        measured=lambda: engine.cycle_j_kg(_KISHORE_WHEEL),
        # Their figure is integrated from measured curves; the mean field makes
        # gadolinium a little more magnetic just above 22 °C: 6.5 % apart, allowed 10 %.
        tolerance=0.10,
        sources=(_WORK, _CYCLE, _NIGH),
        setting=_setting(_KISHORE_WHEEL),
    ),
    Case(
        key="carnot",
        unit="%",
        # 1 − 295.15/313.15 = 5.75 %, Kishore et al.'s 5.8 % to two digits.
        expected=lambda: 5.8,
        measured=lambda: 100 * engine.figures(_KISHORE_WHEEL).carnot,
        # The source's 5.8 is 5.75 rounded: 0.9 % apart, allowed 1 %.
        tolerance=0.01,
        sources=(_CARNOT_KISHORE, _CARNOT),
        setting=_setting(_KISHORE_WHEEL),
    ),
    Case(
        key="torque",
        unit="N·m",
        # 4.5 mm² · 23.75 mm · ∫ (M_a − M_h) dB from 0.0298 T to 0.22 T: 2.56 mN·m.
        expected=_rest_by_hand,
        measured=lambda: engine.figures(_PAGE).rest_n_m,
        # Simpson's rule along the rim against Simpson's over the field, each
        # past its kinks: some 10⁻⁷ apart, allowed 10⁻⁵.
        tolerance=1e-5,
        sources=(_FORCE, _DEMAG, _MEAN_FIELD, _BRILLOUIN, _GD_J),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="cooling",
        unit="°C",
        # At 29.5 turns a minute the rim comes back to the magnet at 35.48 °C.
        expected=_enters_by_hand,
        measured=lambda: engine.figures(_PAGE).enters_c,
        # Runge–Kutta's error at 400 steps a leg, the legs' time constants far longer: some 10⁻¹².
        tolerance=1e-9,
        sources=(_NEWTON, _H),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
