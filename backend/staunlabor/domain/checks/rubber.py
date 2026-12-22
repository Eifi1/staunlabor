"""The rubber band that warms up, checked: Joule's thong of 1859 stretched to
7.75 of its 4 inches at 7.8 °C, against the 0.180 °C he measured; the page's
band let go after it has cooled in the room, against Xie, Sebald and Guyomar's
entropy formula worked by hand (derived: the stress with the rest length
growing); the chains alone, against "all work done on the rubber ... appears
immediately in the polymer as thermal energy" (English Wikipedia, "Rubber
elasticity"); the stretched band a minute later, against Newton's law of
cooling (derived: its surface stretched); the page's weight lifted by the lamp,
against Cardano's root of the cubic the stress makes (derived); and the
rubber's shear modulus at 25 °C, against the value Wood and Martin take for a
modern natural rubber.

The task's references were written from memory. Treloar's book was not read
(no reachable copy); Joule's paper was read in the reprint of his *Scientific
Papers* (1884) at the Internet Archive, from the scan; the measured temperature
rise of a natural rubber at large stretch is Xie et al.'s (arXiv:1604.02686),
whose crystals the model leaves out, so no case stands beyond four times the
rest length.

There is no route: the page draws the browser port (``simulate/rubber.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and :func:`cooled_k`, the numbers the page shows. The
expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rubber_band as engine

_URL_JOULE = "https://archive.org/details/scientificpapers01joul/page/{}/mode/1up"
_CITE_JOULE = (
    "J. P. Joule, “On some thermo-dynamic properties of solids”, Philosophical Transactions 149 (1859) 91, "
    "in The Scientific Papers of James Prescott Joule, vol. 1 (1884), read from the scan at the Internet Archive"
)
_URL_RUBBER = "https://en.wikipedia.org/wiki/Rubber_elasticity"

_TABLE = Source(
    cite=_CITE_JOULE + ", § 46, p. 434",
    url=_URL_JOULE.format(434),
    quote="In my experiments on the thermal effects of stretching vulcanized rubber, a piece about ⅜ of an inch "
    "square, and weighing 1452 grs. to the foot, was employed. … Also pins were stuck into the rubber at 4 inches "
    "distance from each other, in order to measure its length under various tensile forces. The following is a "
    "Table of results:— [Stretching weight, in pounds; Length of measured part, under tensile force, in inches; "
    "Deflection of thermo-multiplier; Thermal effect indicated by the deflection] … 42 | 7·25 | 1° 15'·7 | 0·137; "
    "49 | 7·75 | 1° 39'·3 | 0·180",
)
_THONG = Source(
    cite=_CITE_JOULE + ", § 49, p. 435",
    url=_URL_JOULE.format(435),
    quote="The temperature of the thong during the experiments was 7°·8.",
)
_HEAT = Source(
    cite=_CITE_JOULE + ", § 43, p. 433",
    url=_URL_JOULE.format(433),
    quote="I determined the specific heat of vulcanized india-rubber from portions of the specimens used in the "
    "experiments about to be detailed. … The result, reliable to at least one tenth of its amount, was 0·415.",
)
_DILATATION = Source(
    cite=_CITE_JOULE + ", § 44, p. 433",
    url=_URL_JOULE.format(433),
    quote="The expansion by heat was found by weighing in water 2°·25 above and 2°·25 below the maximum density. "
    "The result showed a cubical dilatation of 0·000526 per degree Centigrade—an expansion greater than that of "
    "any other solid hitherto examined.",
)
_GRAVITY = Source(
    cite=_CITE_JOULE + ", § 45, p. 434",
    url=_URL_JOULE.format(434),
    quote="The result of the first series of experiments was, that the bands unstretched had a specific gravity "
    "·996057; but when pulled twice their natural length, ·994641.",
)
_GOUGH = Source(
    cite=_CITE_JOULE + ", § 33, p. 429, quoting J. Gough, Memoirs of the Literary and Philosophical Society of "
    "Manchester, 2nd series, vol. 1, p. 292",
    url=_URL_JOULE.format(429),
    quote="In his next experiment, he found that “if one end of a slip of caoutchouc be fastened to a rod of metal "
    "or wood, and a weight be fixed to the other extremity, in order to keep it in a vertical position, the thong "
    "will be found to become shorter with heat and longer with cold”.",
)
_EQUAL = Source(
    cite=_CITE_JOULE + ", § 48, p. 435",
    url=_URL_JOULE.format(435),
    quote="These experiments developed the following facts:— 1st. That the effect of laying on the weights was not "
    "sensibly different in quantity from the reverse effect of removing them.",
)
_CALORIE = Source(
    cite="Wikipedia, “Calorie”, §Definitions",
    url="https://en.wikipedia.org/wiki/Calorie",
    quote="15 °C calorie … ≈ 4.1855 J … The amount of energy required to warm one gram of air-free water from 14.5 "
    "to 15.5 °C at standard atmospheric pressure.",
)
_XIE = Source(
    cite="Z. Xie, G. Sebald, D. Guyomar, “Temperature dependence of elastocaloric effect in natural rubber”, "
    "arXiv:1604.02686 (2016), eqs. (1) and (2)",
    url="https://arxiv.org/abs/1604.02686",
    quote="Δs = ∫₀^ε (∂σ/∂T)_ε dε (1) The adiabatic temperature change ΔT can be deduced from the formula: "
    "ΔT = −(T₀/c)·Δs (2) where σ is the engineering stress, ε is the engineering strain, (∂σ/∂T)_ε is the "
    "Clausius-Clapeyron factor [53], c = 1.8×10⁶ J·K⁻¹·m⁻³ is an estimation of specific volumetric heat of NR "
    "[54], and assumed to be independent of the temperature and strain.",
)
_RETRACTION = Source(
    cite="Z. Xie, G. Sebald, D. Guyomar, arXiv:1604.02686 (2016), p. 2",
    url="https://arxiv.org/abs/1604.02686",
    quote="Temperature decrease in retraction is much closer to the equilibrium state. Thus, it is considered as "
    "the adiabatic temperature change and shown in the following figures and texts.",
)
_STRESS = Source(
    cite="Wikipedia, “Rubber elasticity”, §Polymer chain theories, case study: uniaxial deformation",
    url=_URL_RUBBER,
    quote="The engineering stress (by definition) is the first derivative of the energy in terms of the extension "
    "ratio, which is equivalent to the concept of strain: σ_eng = k_B T v_s β (λ_z − 1/λ_z²)",
)
_POSITIVE = Source(
    cite="Wikipedia, “Rubber elasticity”, §Variation of tensile stress with temperature",
    url=_URL_RUBBER,
    quote="Experiments have shown conclusively that, like almost all other materials, the coefficient of thermal "
    "expansion natural rubber is positive.",
)
_WORK = Source(
    cite="Wikipedia, “Rubber elasticity”, §Thermodynamics",
    url=_URL_RUBBER,
    quote="The result is that an elastomer behaves somewhat like an ideal monatomic gas, inasmuch as (to good "
    "approximation) elastic polymers do not store any potential energy in stretched chemical bonds or elastic work "
    "done in stretching molecules, when work is done upon them. Instead, all work done on the rubber is "
    "“released” (not stored) and appears immediately in the polymer as thermal energy.",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Heat transfer version of the law",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling",
    quote="The time constant is then τ = mc / (hA). … T(t) = T_env + (T(0) − T_env) e^(−t/τ).",
)
_AIR = Source(
    cite="Wikipedia, “Heat transfer coefficient”, §Overall heat transfer coefficient",
    url="https://en.wikipedia.org/wiki/Heat_transfer_coefficient",
    quote="Air - h = 10 to 100 W/(m2K)",
)
_LAB = Source(
    cite="T. A. Brzinski, K. E. Daniels, “Stretching Rubber, Stretching Minds: a polymer physics lab for teaching "
    "entropy”, arXiv:1508.00538 (2015), § IV C 3",
    url="https://arxiv.org/abs/1508.00538",
    quote="The solution to Newton's Law of Cooling predicts that an object, starting at temperature To, cools to the "
    "ambient temperature, Ta, exponentially as T(t) = (To − Ta) e−at, where a has units of inverse time, and is a "
    "material property of the system.",
)
_NAGDI = Source(
    cite="Wikipedia, “Gough–Joule effect”, §Examples in literature, quoting K. Nagdi, Rubber as an Engineering "
    "Material (1992), pp. 33–34",
    url="https://en.wikipedia.org/wiki/Gough%E2%80%93Joule_effect",
    quote="The simplest way of demonstrating this effect is to suspend a weight on a rubber band sufficient to "
    "elongate it at least 50%. When the stretched rubber band is warmed up by an infrared lamp, it does not "
    "elongate because of thermal expansion, as may be expected, but it retracts and lifts the weight.",
)
_WOOD = Source(
    cite="L. A. Wood, G. M. Martin, “Compressibility of natural rubber at pressures below 500 kg/cm²”, J. Res. "
    "NBS 68A (1964) 259, § 5, read through Europe PMC",
    url="https://doi.org/10.6028/jres.068A.022",
    quote="The present work on the vulcanizate yields Ka = 22,600×10⁶ dynes/cm² at 25 °C and 1 atm. Assuming the "
    "reasonable value of 4.3 kg/cm² for G one finds 4/3 G = 5.7 kg/cm² = 5.6×10⁶ dynes/cm².",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_LBF = 0.45359237 * 9.80665
_KELVIN = 273.15
_JOULE_K = _KELVIN + 7.8
_HEAT_J_KG_K = 0.415 * 4185.5
_CUBIC = 0.000526
#: Joule's 49 lb, 7.75 of his 4 inches, 0.180 °C; Wood and Martin's G, kgf a square centimetre.
_JOULE_STRETCH = 7.75 / 4
_JOULE_RISE = 0.180
_WOOD_PA = 4.3 * 9.80665 / 1e-4
#: The page's band: three times its length in a room of 20 °C; 0.6 kg warmed to 60 °C; a minute later.
_PAGE = engine.Band()
_ROOM_K = _KELVIN + 20.0
_LAMP_K = _KELVIN + 60.0
_MINUTE_S = 60.0
#: Simpson's intervals along a stretch, and the step of a difference in the temperature, K.
_SIMPSON = 400
_DT_K = 1e-3


def _stiffness() -> float:
    """``s = P/μ``: the least-squares pull of Joule's nine loads, ``Σ F·g/Σ g²``,
    ``g = λ − 1/λ²``, over his thong's mass a metre, 1452 grains a foot."""
    loads = ((2, 4.06), (4, 4.12), (7, 4.3), (14, 4.8), (21, 5.21), (28, 5.87), (35, 6.6), (42, 7.25), (49, 7.75))
    top = bottom = 0.0
    for pounds, inches in loads:
        x = inches / 4
        g = x - 1 / x**2
        top += pounds * _LBF * g
        bottom += g * g
    return top / bottom / (1452 * 64.79891e-6 / 0.3048)


def _rest(temp_k: float) -> float:
    """The rest length for each metre at Joule's temperature: the cubical dilatation's cube root."""
    return (1 + _CUBIC * (temp_k - _JOULE_K)) ** (1 / 3)


def _pull_per_kg(temp_k: float, length: float) -> float:
    """``F/m = (s/T_r)·(T/ℓ)·(λ − 1/λ²)``, ``λ = L/ℓ``: Wikipedia's stress times the
    area, the chains per volume thinned as the rest length grows, for each
    kilogram of a band one metre long at rest at Joule's temperature."""
    rest = _rest(temp_k)
    x = length / rest
    return _stiffness() / _JOULE_K * temp_k / rest * (x - 1 / x**2)


def _simpson(f: Callable[[float], float], start: float, end: float) -> float:
    """Simpson's rule over ``_SIMPSON`` intervals."""
    h = (end - start) / _SIMPSON
    total = sum((1 if i in (0, _SIMPSON) else 4 if i % 2 else 2) * f(start + i * h) for i in range(_SIMPSON + 1))
    return total * h / 3


def _release_by_hand() -> float:
    """Xie et al.'s eqs. (1)–(2) for the page's band let go from three times its
    rest length at 20 °C: ``ΔT = −(T₀/c)·∫ (∂σ/∂T) dε``, the stress's slope in
    the temperature by a central difference at a fixed length, summed by
    Simpson's rule over the length, for each kilogram."""
    rest = _rest(_ROOM_K)

    def slope(length: float) -> float:
        return (_pull_per_kg(_ROOM_K + _DT_K, length) - _pull_per_kg(_ROOM_K - _DT_K, length)) / (2 * _DT_K)

    return -_ROOM_K / _HEAT_J_KG_K * _simpson(slope, rest, _PAGE.stretch * rest)


def _work_by_hand() -> float:
    """The work of a stretch to three times at 20 °C with the rest length held,
    ``∫ F dL/m``, all of it heat, ``ΔT = W/(m·c)``."""
    rest = _rest(_ROOM_K)
    return _simpson(lambda length: _pull_per_kg(_ROOM_K, length), rest, _PAGE.stretch * rest) / _HEAT_J_KG_K


def _left_by_hand() -> float:
    """``e^(−t/τ)``, ``τ = m·c/(h·A)``: a band 6 by 2 mm stretched to three times
    keeps its volume, a third the section and ``√3`` the surface."""
    density = 996.057
    mass_per_m = density * 0.006 * 0.002
    surface_per_m = 2 * (0.006 + 0.002) * math.sqrt(_PAGE.stretch)
    tau = mass_per_m * _HEAT_J_KG_K / (10.0 * surface_per_m)
    return math.exp(-_MINUTE_S / tau)


def _left_measured() -> float:
    """The page's band a minute after its stretch: its warmth then over its warmth at once."""
    warm = engine.figures(_PAGE).warm_k
    return (engine.cooled_k(_ROOM_K + warm, _ROOM_K, _PAGE.stretch, _MINUTE_S) - _ROOM_K) / warm


def _cardano(c: float) -> float:
    """The real root of ``λ³ − C·λ² − 1 = 0``: ``λ = y + C/3`` with ``y³ + p·y + q = 0``."""
    p = -(c**2) / 3
    q = -2 * c**3 / 27 - 1
    root = math.sqrt(q**2 / 4 + p**3 / 27)
    return math.cbrt(-q / 2 + root) + math.cbrt(-q / 2 - root) + c / 3


def _hang_by_hand(temp_k: float) -> float:
    """The page's 0.6 kg on its band, 10 cm long, 6 by 2 mm at rest at Joule's
    temperature: ``(n·k·T/ℓ)·(λ − 1/λ²) = m·g``, the length ``λ·ℓ``, m."""
    rest = 0.10 * _rest(temp_k)
    chains = 996.057 * _stiffness() * 0.006 * 0.002 * 0.10 / _JOULE_K
    return _cardano(_PAGE.weight_kg * 9.80665 * rest / (chains * temp_k)) * rest


def _setting(**values: float) -> dict[str, float]:
    """What the page's "Set it up" sets: its band three times stretched in a room
    of 20 °C, its 0.6 kg weight warmed to 60 °C, and what the case changes."""
    out = {"stretch": 3.0, "room_c": 20.0, "weight_kg": 0.6, "lamp_c": 60.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="joule",
        unit="K",
        # Joule's thong at 49 lb, 7.75 of 4 inches at 7.8 °C: 0.180 °C measured; the page 0.173 K.
        expected=lambda: _JOULE_RISE,
        measured=lambda: engine.figures(engine.Band(stretch=_JOULE_STRETCH, room_c=7.8)).warm_k,
        # His specific heat "reliable to at least one tenth of its amount": 4.0 % off, allowed 10 %.
        tolerance=0.1,
        sources=(_TABLE, _THONG, _HEAT, _DILATATION, _GRAVITY, _CALORIE),
        setting=_setting(stretch=_JOULE_STRETCH, room_c=7.8),
    ),
    Case(
        key="release",
        unit="K",
        # Let go from three times at 20 °C: −(293.15 K/1737 J/(kg·K)) · 4.21 J/(kg·K) = −0.710 K.
        expected=_release_by_hand,
        measured=lambda: engine.figures(_PAGE).cold_k,
        # The formula holds the temperature at T₀ while the page's band cools by 0.7 K
        # as it shrinks, 0.24 % of 293 K: allowed 1 %.
        tolerance=0.01,
        sources=(_XIE, _RETRACTION, _STRESS, _POSITIVE, _EQUAL, _HEAT, _DILATATION),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="work",
        unit="K",
        # The chains alone stretched to three times at 20 °C: 1422 J/kg of work, 0.819 K.
        expected=_work_by_hand,
        measured=lambda: engine.figures(_PAGE).chains_k,
        # The source counts the work as heat at the start's temperature; the page's chains
        # warm as they go, 0.14 % more: allowed 1 %.
        tolerance=0.01,
        sources=(_WORK, _STRESS, _HEAT, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="newton",
        unit="",
        # Stretched to three times, τ = 74.9 s: a minute later 45 % of the warmth is left.
        expected=_left_by_hand,
        measured=_left_measured,
        # The same exponential by another hand.
        tolerance=1e-12,
        sources=(_NEWTON, _AIR, _LAB, _HEAT, _GRAVITY),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="lifts",
        unit="mm",
        # 0.6 kg stretch the band by 56 % at 20 °C; warmed to 60 °C it rises by 7.40 mm.
        expected=lambda: 1000 * (_hang_by_hand(_ROOM_K) - _hang_by_hand(_LAMP_K)),
        measured=lambda: 1000 * engine.figures(_PAGE).rise_m,
        # Sixty halvings against Cardano's formula: rounding only.
        tolerance=1e-9,
        sources=(_NAGDI, _GOUGH, _STRESS, _POSITIVE, _DILATATION, _TABLE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="modulus",
        unit="MPa",
        # 4.3 kgf/cm² = 0.4217 MPa for a modern natural rubber at 25 °C; Joule's 0.428 MPa there.
        expected=lambda: _WOOD_PA / 1e6,
        measured=lambda: engine.figures(engine.Band(room_c=25.0)).modulus_pa / 1e6,
        # Two rubbers a century apart, and Wood and Martin's value a reasonable one: 1.6 % off,
        # allowed 10 %.
        tolerance=0.1,
        sources=(_WOOD, _TABLE, _GRAVITY, _DILATATION),
        setting=_setting(room_c=25.0),
    ),
)
