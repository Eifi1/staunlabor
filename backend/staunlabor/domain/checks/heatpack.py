"""The heat pad with the click, checked: the highest temperature of the page's
pad after the click, against German Wikipedia's "only up to the melting point";
the share that crystallises at once (derived, from the energy balance); the time
it stays at 58 °C (derived, from Kong et al.'s heat loss); its cooling after,
wrapped in wool, against their eq. (1) stepped by hand; the heat it gives in all,
summed over its time course, against their eq. (7) and its 230 kJ/kg; and its
58 °C against the 56.2 °C at most that Mydske et al. measured on a sodium acetate
pack's surface.

The task's references were written from memory. Rogerson and Cardoso's three
papers (*AIChE J.* 49, 2003) were read as abstracts only: how the disc sets the
pad off, no temperature or share to check against. The row's "about 54 °C" no
source read states; the measured surface's 56.2 °C stands in for it. Kong et
al. were read from the authors' postprint at DTU Orbit.

There is no time loop: the page draws the browser port (``simulate/heatpack.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`~staunlabor.domain.experiments.heat_pack.moment` and
:func:`~staunlabor.domain.experiments.heat_pack.figures`, the numbers the page
shows. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import heat_pack as engine

_URL_KONG = "https://doi.org/10.1016/j.solener.2016.09.045"
_CITE_KONG = (
    "W. Kong, M. Dannemand, J. B. Johansen, J. Fan, J. Dragsted, G. Englmair, S. Furbo, “Experimental "
    "investigations on heat content of supercooled sodium acetate trihydrate by a simple heat loss method”, "
    "Solar Energy 139 (2016) 249–257, read from the authors' postprint at DTU Orbit"
)
_URL_DE = "https://de.wikipedia.org/wiki/Latentw%C3%A4rmespeicher"

_MELT_DE = Source(
    cite="Wikipedia (de), “Latentwärmespeicher”, §Wärmekissen",
    url=_URL_DE,
    quote="Es wird bei einer Schmelztemperatur von 58 °C verflüssigt, was meistens durch das Einlegen der "
    "Wärmekissen in kochendes Wasser erreicht wird. … Wird nun ein Metallplättchen (ähnlich dem in einem "
    "Knackfrosch) im Wärmekissen gedrückt, löst das die Kristallisation aus. Das Kissen erwärmt sich hierbei "
    "aufgrund der Rekaleszenz nur bis maximal auf die Schmelztemperatur. Verbleibt also, nachdem das Kissen „sich "
    "selbst“ auf die Schmelztemperatur (58 °C) erwärmt hat, Flüssigkeit im System, kann diese nicht mehr weiter "
    "kristallisieren. Es müsste erst Wärme aus dem Kissen abgeführt werden, ansonsten erliegt die interne "
    "Kristallisation.",
)
_MELT_EN = Source(
    cite="Wikipedia, “Sodium acetate”, §Heating pad",
    url="https://en.wikipedia.org/wiki/Sodium_acetate",
    quote="Sodium acetate trihydrate crystals melt at 58–58.4 °C (136.4–137.1 °F), and the liquid sodium acetate "
    "dissolves in the released water of crystallization.",
)
_PART_DE = Source(
    cite="Wikipedia (de), “Latentwärmespeicher”, §Wärmekissen",
    url=_URL_DE,
    quote="Es wird ein Teil der Kristallisationsenthalpie zum isobaren Erwärmen der noch im Speicher vorhanden "
    "„unterkühlten Flüssigkeit“ verwendet.",
)
_SALT = Source(
    cite=_CITE_KONG + ", §1.1 and §2.4",
    url=_URL_KONG,
    quote="Sodium acetate trihydrate (SAT), NaCH3COO·3H2O, consisting of 60.3% (wt.%) sodium acetate and 39.7% "
    "(wt.%) water, has the ability to supercool stable to ambient temperatures and has relatively high latent heat "
    "of fusion of 264 kJ/kg at the melting temperature of 58˚C (Zalba et al., 2003). … Assuming that Tend is 20 °C, "
    "the latent heat of fusion is 264 kJ/kg, the specific heat capacity cp(l) and cp(s) are 2.8 kJ/(kg·K) and 1.9 "
    "kJ/(kg·K), respectively (Araki et al., 1995).",
)
_SUPERCOOLED = Source(
    cite=_CITE_KONG + ", §2.4, eq. (6)",
    url=_URL_KONG,
    quote="When the SAT cools down to Tend without crystalizing, assuming that the specific heat of the supercooled "
    "SAT has the same properties as the liquid SAT, then the stored thermal energy in the supercooled PCM is: "
    "Esupercooled = Eheating − cp(l)·(Tmax − Tend)",
)
_LOSS = Source(
    cite=_CITE_KONG + ", §2.1.1, eq. (1)",
    url=_URL_KONG,
    quote="The heat loss process of glass jar inside the box can be described by the differential equation of Eq. "
    "(1). … mc dT/dt = −UA·(T − Ta) … Where mc (J/K) is the total heat capacity of the reference consisting of "
    "glass, water and lid, T (K) is water temperature, … Ta (K) is ambient temperature, t (s) is time",
)
_CONTENT = Source(
    cite=_CITE_KONG + ", §2.1.2, eq. (3), and §2.4, eq. (7)",
    url=_URL_KONG,
    quote="The heat contents E (kJ/kg) of the SAT samples were determined by using the heat loss coefficient and "
    "the recorded temperatures. See Eq. (3), where Ts is the SAT sample average temperature, m is the mass of the "
    "SAT sample. E = ∫ UA(t)·[Ts(t) − Ta(t)]·dt/m … When the temperature of the supercooled SAT and the end "
    "temperature are the same, then the thermal energy stored at supercooled state is: Esupercooled = L − (Tmelt − "
    "Tend)·[cp(l) − cp(s)] … The theoretical heat content of SAT at 20 °C is calculated to 230 kJ/kg.",
)
_SERIES = Source(
    cite="Wikipedia, “Heat transfer coefficient”, §Composition",
    url="https://en.wikipedia.org/wiki/Heat_transfer_coefficient",
    quote="As the areas for each surface approach being equal the equation can be written as the transfer "
    "coefficient per unit area as shown below: 1/U = 1/h1 + dxw/k + 1/h2",
)
_WOOL = Source(
    cite="Wikipedia, “List of thermal conductivities”, Wool felt (after the TPRC data series)",
    url="https://en.wikipedia.org/wiki/List_of_thermal_conductivities",
    quote="Wool felt | 0.0623 | 313.2 | Taylor, T. S., Mech. Eng., 42, 8–10, 1920, TPRC pages 1133 and 1161.",
)
_MYDSKE = Source(
    cite="S. Mydske, G. Brattebø, A. M. Helland, Ø. Wiggen, J. Aßmus, Ø. Thomassen, “Treatment of accidental "
    "hypothermia: Impact of insulation placement above or below an active external rewarming device on temperature "
    "and burn risk”, J. Therm. Biol. 129 (2025) 104126, abstract (PubMed 40344754)",
    url="https://pubmed.ncbi.nlm.nih.gov/40344754/",
    quote="Peak surface temperature was recorded every 30 s, and average surface temperature was calculated after "
    "each test. … The sodium acetate chemical heat pack reached a highest average temperature of 50.4 °C and a peak "
    "temperature of 56.2 °C.",
)

#: The sources' numbers and the page's pad, written out again by hand.
_MELT = 58.0
_LATENT = 264_000.0
_LIQUID = 2800.0
_SOLID = 1900.0
_ROOM = 20.0
_KG = 0.15
#: The pad's two faces of 10 × 15 cm in still air at 10 W/(m²·K): 0.3 W/K bare.
_UA = 2 * 0.10 * 0.15 * 10.0
#: Wrapped in 5 mm of wool felt at 0.0623 W/(m·K).
_WRAP_M = 0.005
_UA_WOOL = 2 * 0.10 * 0.15 / (1 / 10.0 + _WRAP_M / 0.0623)
#: How long after the plateau the cooling is stepped by hand, and the step, s.
_AFTER_S = 1200.0
_STEP_S = 1.0

_PAGE = engine.Pad()
_WOOLLEN = engine.Pad(wrap_mm=5.0)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's pad, 150 g, liquid at the
    room's 20 °C, bare, clicked; and what the case changes."""
    out: dict[str, float | str] = {"mass_kg": _KG, "start_c": _ROOM, "air_c": _ROOM, "wrap_mm": 0.0}
    out.update(values)
    return out


def _hottest_c(pad: engine.Pad) -> float:
    """The highest temperature of the page's course, every second from the
    click until it is back at the air's temperature."""
    end = int(engine.settled_s(pad)) + 1
    return max(engine.moment(pad, float(t)).temp_c for t in range(end))


def _share_by_hand() -> float:
    """The crystals' heat warms the whole pad, still mostly liquid, from 20 °C to
    58 °C: ``f·L = c_l·(T_m − T₀)``."""
    return _LIQUID * (_MELT - _ROOM) / _LATENT


def _plateau_by_hand() -> float:
    """The rest's latent heat lost at ``UA·(T_m − T_a)`` a second."""
    return (1 - _share_by_hand()) * _KG * _LATENT / (_UA * (_MELT - _ROOM))


def _newton_by_hand() -> float:
    """Kong et al.'s eq. (1) for the solid pad wrapped in wool, from 58 °C,
    stepped by the classical Runge–Kutta rule for 20 minutes."""
    heat = _KG * _SOLID

    def slope(temp: float) -> float:
        return -_UA_WOOL * (temp - _ROOM) / heat

    temp = _MELT
    for _ in range(int(_AFTER_S / _STEP_S)):
        k1 = slope(temp)
        k2 = slope(temp + _STEP_S * k1 / 2)
        k3 = slope(temp + _STEP_S * k2 / 2)
        k4 = slope(temp + _STEP_S * k3)
        temp += _STEP_S * (k1 + 2 * k2 + 2 * k3 + k4) / 6
    return temp


def _summed_kj_kg(pad: engine.Pad) -> float:
    """Kong et al.'s eq. (3) over the page's course: ``∫ UA·(T − T_a) dt/m``
    from the click, Simpson's rule on the plateau and on forty time constants
    after it, in kJ/kg."""
    ua, plateau, tau = engine.loss_w_k(pad), engine.plateau_s(pad), engine.tau_s(pad)

    def simpson(start: float, end: float, steps: int) -> float:
        h = (end - start) / steps
        total = 0.0
        for i in range(steps + 1):
            weight = 1 if i in (0, steps) else (4 if i % 2 else 2)
            total += weight * ua * (engine.moment(pad, start + i * h).temp_c - pad.air_c)
        return total * h / 3

    # The plateau's end is the course's kink: summed on each side of it.
    joules = simpson(0.0, plateau * (1 - 1e-12), 2) + simpson(plateau, plateau + 40 * tau, 4000)
    return joules / pad.mass_kg / 1000


CASES: tuple[Case, ...] = (
    Case(
        key="melting",
        unit="°C",
        # The source's 58 °C: the pad warms up to the melting point and no further.
        expected=lambda: _MELT,
        measured=lambda: _hottest_c(_PAGE),
        # The page's course at the plateau is the melting point itself.
        tolerance=1e-12,
        sources=(_MELT_DE, _MELT_EN),
        setting=_setting(),
    ),
    Case(
        key="share",
        unit="",
        # 2800 J/(kg·K) · 38 K / 264,000 J/kg = 0.4030: two fifths crystallise at the click.
        expected=_share_by_hand,
        measured=lambda: engine.moment(_PAGE, 0.0).solid,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_PART_DE, _SUPERCOOLED, _SALT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="plateau",
        unit="s",
        # 0.597 · 0.15 kg · 264,000 J/kg / (0.3 W/K · 38 K) = 2073.7 s, 34.6 minutes at 58 °C.
        expected=_plateau_by_hand,
        measured=lambda: engine.figures(_PAGE).plateau_s,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_LOSS, _SALT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="newton",
        unit="°C",
        # Wrapped in 5 mm of wool, UA = 0.166 W/K: 20 minutes after the plateau 38.9 °C.
        expected=_newton_by_hand,
        measured=lambda: engine.moment(_WOOLLEN, engine.plateau_s(_WOOLLEN) + _AFTER_S).temp_c,
        # Runge–Kutta's error at a step of 1 s, a 1712 s time constant: some 10⁻¹³.
        tolerance=1e-9,
        sources=(_LOSS, _SERIES, _WOOL, _SALT),
        setting=_setting(wrap_mm=5.0),
    ),
    Case(
        key="content",
        unit="kJ/kg",
        # 264 − (58 − 20) · (2.8 − 1.9) = 229.8 kJ/kg: the source's 230.
        expected=lambda: (_LATENT - (_MELT - _ROOM) * (_LIQUID - _SOLID)) / 1000,
        measured=lambda: _summed_kj_kg(_PAGE),
        # Simpson's rule on an exponential, 4000 steps over forty time constants.
        tolerance=1e-9,
        sources=(_CONTENT,),
        setting=_setting(),
    ),
    Case(
        key="surface",
        unit="°C",
        # A pack's surface measured at 56.2 °C at most against the page's 58 °C inside.
        expected=lambda: 56.2,
        measured=lambda: engine.figures(_PAGE).peak_c,
        # The page's pad is one temperature, the melting point; the measured surface
        # is cooler than the inside, under layers of cloth: 3.2 % off, allowed 5 %.
        tolerance=0.05,
        sources=(_MYDSKE, _MELT_DE),
        setting=_setting(),
    ),
)
