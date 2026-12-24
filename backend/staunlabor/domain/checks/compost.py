"""The compost heap, checked: the microbes' factor at the page's heap's hottest
against Rosso's cardinal temperature model with Mason's compost temperatures;
the heat a gram of oxygen sets free against Kaiser's 14.0 kJ; the days to 50 °C
against Cornell's two to three; the hottest against the 60 to 70 °C of a hot
heap; the heap's first three days stepped by hand (derived, from the sources'
equations); and the heat set free in twelve weeks against the heat lost, held
and given by the rim (derived, the energy kept).

The task's references were written from memory. Mason's review (*Waste
Management* 26, 3, 2006) holds, read as its abstract; Haug's handbook was not
read (Cornell's pages quote it); English Wikipedia's "Compost" holds. The full
texts of Rosso et al. (1993, 1995) were behind bot checks: their formula is
quoted as Quiroz-Arita et al. print it.

The page draws the browser port (``simulate/compost.ts``), held to this engine
by ``engine-cases.json``; what is measured here is the engine's
:func:`~staunlabor.domain.experiments.compost_heap.run`, the course the page
shows. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import compost_heap as engine

_CITE_QUIROZ = (
    "C. Quiroz-Arita, J. A. Murphy, M. A. Plummer, L. M. Wendt, W. A. Smith, “Microbial Heat and Organic Matter "
    "Loss in an Aerobic Corn Stover Storage Reactor: A Model Validation and Prediction Approach Using "
    "Lumped-Parameter Dynamical Formulation”, Front. Bioeng. Biotechnol. 8 (2020) 777"
)
_URL_QUIROZ = "https://doi.org/10.3389/fbioe.2020.00777"
_CITE_CHAPMAN = (
    "P. D. Chapman, “Application of diffusion laws to composting: theory, implications, and experimental "
    "testing”, PhD thesis, Lincoln University (2008)"
)
_URL_CHAPMAN = "https://researcharchive.lincoln.ac.nz/entities/publication/8e5d6e7d-5c28-4a30-bfd9-e3d50040b584"
_URL_CORNELL = "https://compost.css.cornell.edu/physics.html"

_ROSSO = Source(
    cite=_CITE_QUIROZ + ", §“Microbial Heat Evolution”, eqs. (1) and (2)",
    url=_URL_QUIROZ,
    quote="Substrate degradation modeling has been proposed as a first-order differential equation for composting "
    "processes, including multiplicative environmental factors that change the biological response ( Hamelers, "
    "2004 ) … f ( T ) was computed from Eq. (2) ( Rosso et al., 1993 ; Richard and Walker, 2006 ), describing the "
    "substrate decay rates in the optimal (T opt ) and suboptimal (T max , T min ) range of temperatures (T) … "
    "(2) f(T) = ((T − Tmax)·(T − Tmin)²)/((Topt − Tmin)·((Topt − Tmin)·(T − Topt) − (Topt − Tmax)·(Topt + Tmin − "
    "2*T)))",
)
_MASON_2009 = Source(
    cite="I. G. Mason, “Predicting biodegradable volatile solids degradation profiles in the composting process”, "
    "Waste Management 29 (2009) 559–569, abstract (PubMed 18572400)",
    url="https://doi.org/10.1016/j.wasman.2008.05.001",
    quote="In order to explore the underlying shape of the profiles, measured and predicted data at varying "
    "temperature were corrected to a constant temperature of 40 degrees C, using the temperature correction "
    "function of Rosso et al. […], with cardinal temperatures of 5, 59 and 85 degrees C. … However, when "
    "alternative cardinal temperatures of 5, 55 and 80 degrees C, or 5, 50 and 80 degrees C, were used, the "
    "predicted profiles assumed an exponential shape, and excellent fits were obtained using a double exponential "
    "function.",
)
_RICHARD_WALKER = Source(
    cite="T. L. Richard, L. P. Walker, “Modeling the Temperature Kinetics of Aerobic Solid-State Biodegradation”, "
    "Biotechnol. Prog. 22 (2006) 70–77, abstract (PubMed 16454494)",
    url="https://doi.org/10.1021/bp050176a",
    quote="The models included those of Andrews and Kambhu/Haug, Ratkowsky et al., and the Cardinal Temperature "
    "Model with Inflection (CTMI) of Rosso et al. … Parameters in the CTMI model were more stable over the course "
    "of the degradation process, and that variability which did arise was directly related to changes in the "
    "microbial process.",
)
_MASON_2006 = Source(
    cite="I. G. Mason, “Mathematical modelling of the composting process: A review”, Waste Management 26 (2006) "
    "3–21, abstract (PubMed 15927459)",
    url="https://doi.org/10.1016/j.wasman.2005.01.021",
    quote="Biological energy production functions within the models included first-order, Monod-type or empirical "
    "expressions, and these have predicted volatile solids degradation, oxygen consumption or carbon dioxide "
    "production, with heat generation derived using heat quotient factors. … The most successful models in "
    "predicting temperature profiles were those which … utilised a first-order model for volatile solids "
    "degradation, with empirical corrections for temperature and moisture variations.",
)
_SIZE = Source(
    cite="T. Richard, “Excessive Pile Size”, Cornell Composting, Cornell Waste Management Institute",
    url="https://compost.css.cornell.edu/odors/excessive.pile.size.html",
    quote="Because heat loss in these systems is largely a function of exposed surface area (as well as ambient "
    "temperatures), and microbial heat generation largely a function of volume (assuming the environmental "
    "conditions are near optimum), for any material and configuration there will be an ideal surface to volume "
    "ratio. Larger piles, with a smaller surface to volume ratio, will tend to overheat, while small piles will be "
    "too cool.",
)
_OXYGEN = Source(
    cite=_CITE_CHAPMAN + ", p. 55",
    url=_URL_CHAPMAN,
    quote="Using the experimental data and converting to the same units: Zanoni & Mueller yielded 15.94 kJ/ g O2; "
    "Criddle et al. (1991) 17.3 kJ/ g O2; Lefebvre et al., (2000) 14.3 kJ/g O2; Kaiser (1996) 14.0 kJ/g O2 and "
    "from stoichiometry of glucose oxidation Gliński & Stępniewski (1985) give 16.01 kJ/g O2.",
)
_GLUCOSE_FOOD = Source(
    cite=_CITE_CHAPMAN + ", pp. 18–19",
    url=_URL_CHAPMAN,
    quote="Glucose is the basic building block of cellulose so a significant portion of a composting substrate would "
    "have the stoichiometry of Equation 3-1. … The stoichiometric relationship between substrate and oxygen "
    "consumption in Equation 3-1 means that 1 mole of glucose (180 g) consumes 6 mole (192 g) of oxygen",
)
_GLUCOSE_HEAT = Source(
    cite="Wikipedia, “Glucose”, infobox, Thermochemistry",
    url="https://en.wikipedia.org/wiki/Glucose",
    quote="Heat of combustion, higher value (HHV) 2,805 kJ/mol (670 kcal/mol)",
)
_HEAT_UP = Source(
    cite="Cornell Composting, “Monitoring Compost Temperature”, Cornell Waste Management Institute",
    url="https://compost.css.cornell.edu/monitor/monitortemp.html",
    quote="By graphing compost temperature over time, you can tell how far along the decomposition has progressed. "
    "A well constructed compost system will heat up to 40 or 50C within two to three days.",
)
_PHYSICS = Source(
    cite="N. Trautmann, “Compost Physics”, Cornell Composting, Cornell Waste Management Institute, §Temperature Curve",
    url=_URL_CORNELL,
    quote="At the other end of the range, commercial or municipal scale compost systems may take three to five days "
    "to heat up and reach temperatures of 60-70°C.",
)
_HOT_DE = Source(
    cite="Wikipedia (de), “Kompostierung”, §Faktoren der Kompostierung, Temperatur",
    url="https://de.wikipedia.org/wiki/Kompostierung",
    quote="Der Kompostierungsprozess kann aus Sicht der Temperatur in mehrere Phasen unterteilt werden. Je nach der "
    "Temperatur, die aus der Eigenerhitzung resultiert, spricht man von Heißrotte (bei etwa 60 bis 70 °C) oder "
    "unterhalb dieser Temperatur von Kaltrotte.",
)

#: The page's heap and its assumptions, written out again by hand.
_VOLUME = 1.0
_AIR = 15.0
_FOOD = 0.5
_CARDINAL = (5.0, 55.0, 80.0)
_RATE_S = 0.05 / 86400
_HEAT = 2_805_000.0 / 0.180156
_O2 = 6 * 0.031998 / 0.180156
_U = 1.5
_RIM = 0.15
#: The hand's step: a tenth of the page's hour.
_STEP_S = 360.0

_PAGE = engine.Heap()


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's heap, a cubic metre in air
    of 15 °C, half its dry matter food, built afresh; and what the case changes."""
    out: dict[str, float | str] = {"volume_m3": _VOLUME, "air_c": _AIR, "food": _FOOD}
    out.update(values)
    return out


def _rosso(temp: float) -> float:
    """Rosso's factor with Mason's 5, 55 and 80 °C, as Quiroz-Arita et al. print it."""
    t_min, t_opt, t_max = _CARDINAL
    if not t_min < temp < t_max:
        return 0.0
    return ((temp - t_max) * (temp - t_min) ** 2) / (
        (t_opt - t_min) * ((t_opt - t_min) * (temp - t_opt) - (t_opt - t_max) * (t_opt + t_min - 2 * temp))
    )


def _heap() -> tuple[float, float, float, float]:
    """The page's heap: its dome, the core's heat capacity, the core's and the
    rim's food, kg; the hemisphere of a cubic metre and its 15 cm rim."""
    radius = (3 * _VOLUME / (2 * math.pi)) ** (1 / 3)
    core = 2 * math.pi * (radius - _RIM) ** 3 / 3
    food = 500 * (1 - 0.6) * _FOOD
    heat_capacity = core * 500 * (0.6 * 4184 + 0.4 * 1350)
    return 2 * math.pi * radius**2, heat_capacity, food * core, food * (_VOLUME - core)


def _by_hand(days: float) -> tuple[float, float, float]:
    """The core stepped by the classical Runge–Kutta rule every six minutes:
    ``C·dT/dt = H·k·f(T)·B − U·A·(T − T_a)``, ``dB/dt = −k·f(T)·B``, and the heat
    lost through the dome summed along, ``dQ/dt = U·A·(T − T_a)``. The core's
    temperature, its food left and the heat it lost."""
    area, heat_capacity, food, _ = _heap()

    def slope(temp: float, left: float) -> tuple[float, float, float]:
        eat = _RATE_S * _rosso(temp) * left
        lost = _U * area * (temp - _AIR)
        return (_HEAT * eat - lost) / heat_capacity, -eat, lost

    temp, left, lost, h = _AIR, food, 0.0, _STEP_S
    for _ in range(round(days * 86400 / h)):
        a = slope(temp, left)
        b = slope(temp + h / 2 * a[0], left + h / 2 * a[1])
        c = slope(temp + h / 2 * b[0], left + h / 2 * b[1])
        d = slope(temp + h * c[0], left + h * c[1])
        temp += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
        left += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
        lost += h / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2])
    return temp, left, lost


def _heat_by_hand() -> float:
    """The heat set free in twelve weeks, J: what the core lost through its dome
    and still holds over the air's temperature, and the rim's food eaten at the
    air's temperature, ``H·B_r·(1 − e^{−k·f(T_a)·t})``."""
    _, heat_capacity, _, rim = _heap()
    temp, _, lost = _by_hand(84)
    rim_eaten = rim * (1 - math.exp(-_RATE_S * _rosso(_AIR) * 84 * 86400))
    return lost + heat_capacity * (temp - _AIR) + _HEAT * rim_eaten


def _peak() -> float:
    return engine.figures(_PAGE).peak_c


CASES: tuple[Case, ...] = (
    Case(
        key="cardinal",
        unit="",
        # At the heap's hottest, 68.4 °C, Rosso's factor with 5, 55 and 80 °C: 0.7461.
        expected=lambda: _rosso(_peak()),
        measured=lambda: engine.rate_factor(_peak()),
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_ROSSO, _MASON_2009, _RICHARD_WALKER),
        setting=_setting(),
    ),
    Case(
        key="oxygen",
        unit="kJ/g",
        # Kaiser's 14.0 kJ a gram of oxygen; the page's glucose 2805 kJ/mol over 6 · 32 g: 14.61 kJ/g.
        expected=lambda: 14.0,
        measured=lambda: engine.HEAT_J_KG / engine.OXYGEN_KG_KG / 1e6,
        # The values Chapman lists run from Kaiser's 14.0 to Zanoni and Mueller's 15.94, 14 % above it.
        tolerance=0.15,
        sources=(_OXYGEN, _GLUCOSE_FOOD, _GLUCOSE_HEAT),
        setting=_setting(),
    ),
    Case(
        key="heatup",
        unit="d",
        # "Within two to three days" to 40 or 50 °C: the middle, 2.5 days; the page's heap 2.60 days to 50 °C.
        expected=lambda: 2.5,
        measured=lambda: engine.figures(_PAGE).warm_d or math.inf,
        # Half a day either way of the middle; k and U were chosen with it in mind.
        tolerance=0.2,
        sources=(_HEAT_UP, _PHYSICS),
        setting=_setting(),
    ),
    Case(
        key="hot",
        unit="°C",
        # A hot heap at 60 to 70 °C, the middle 65 °C; the page's hottest 68.4 °C.
        expected=lambda: 65.0,
        measured=_peak,
        # The range's half, 5 K of 65 °C; the model loses no more steam as it warms.
        tolerance=5 / 65,
        sources=(_HOT_DE, _PHYSICS),
        setting=_setting(),
    ),
    Case(
        key="course",
        unit="°C",
        # The core on day 3, 59.18 °C, stepped by hand every six minutes.
        expected=lambda: _by_hand(3)[0],
        measured=lambda: engine.run(_PAGE).temp_c[12],
        # Runge–Kutta's error at the page's hour against a tenth of it, on the steep rise: 2·10⁻⁸.
        tolerance=1e-7,
        sources=(_ROSSO, _MASON_2006, _SIZE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="balance",
        unit="J",
        # 942 MJ set free in twelve weeks: lost through the dome, held in the core, given by the rim.
        expected=_heat_by_hand,
        measured=lambda: engine.figures(_PAGE).heat_j,
        # Two Runge–Kutta runs, an hour's step and six minutes', the loss summed along the finer: 5·10⁻¹¹.
        tolerance=1e-9,
        sources=(_MASON_2006, _GLUCOSE_HEAT, _SIZE),
        derived=True,
        setting=_setting(),
    ),
)
