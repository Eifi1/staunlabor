"""The felt temperature, checked: the index against the published charts of
Bluestein and Osczevski and of Environment Canada at the page's weather, at
the warm and calm edge of their table and at a frostbite example; the metric
formula against the National Weather Service's own in °F; Churchill and
Bernstein's correlation for the face's cylinder; and the face model's felt
temperature against the index's defining equations, solved by hand.

The functions the page calls through its port (``simulate/chill.ts``):
``wind_chill_c``, ``nusselt`` and ``face``. The expected values are the
charts' printed numbers, or worked out here from the sources' formulas with
the air's and the face's numbers typed in again; the face's steady state is
found by halving brackets, never by the engine's repeated substitution.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import wind_chill as engine

_PAPER = Source(
    cite="Bluestein & Osczevski, “The basis for the new wind chill temperature chart”, 15th Conference on "
    "Biometeorology and Aerobiology (AMS, 2002), paper 6B.1, §2 and §3 (the paper's superscripts written here with ^)",
    url="https://ams.confex.com/ams/pdfpapers/48428.pdf",
    quote="The convective heat loss from the face in wind was approximated by calculating the convective heat flow "
    "from the upwind side of a vertical cylinder in cross flow. … The diameter of this cylinder was assumed to be "
    "18 cm. … A still air speed of 1.34 m s^-1 (3 mph) was used as it represents an average walking speed. For the "
    "new chart, it was assumed that the adult would be walking into the wind in the worst case and so this speed was "
    "added to the actual wind speed at face level in developing the wind chill temperature. Lastly the wind speed at "
    "face level was assumed to be two-thirds of that measured at the 10 m height of the weather stations.",
)
_PAPER_HEAT = Source(
    cite="Bluestein & Osczevski, “The basis for the new wind chill temperature chart”, §3, equations (1) to (4) "
    "(the paper's superscripts written here with ^)",
    url="https://ams.confex.com/ams/pdfpapers/48428.pdf",
    quote="A steady state internal body temperature of 38C was assumed in the model … Q = (38 – Ta) [0.091 + "
    "(hc + hr)^-1]^-1 (2) … Q = (38 – Ts) (0.091)^-1 (3) … This value, 0.091 m^2KW^-1, is appropriate for a less fit "
    "population, which is at greater risk for frostbite. … The values of Ts and Q are now applied to the still air "
    "condition so that equation (1) may be solved for the WCT. With a wind speed of 1.34 ms^-1, a Reynolds Number is "
    "calculated and used to find a corrected convective heat transfer coefficient. … Q = (hc + hr) (Ts – WCT) (4)",
)
_TABLE = Source(
    cite="Bluestein & Osczevski, “The basis for the new wind chill temperature chart”, Table 2 (rows: the wind in "
    "km/h; columns: the air from 10 °C down; the superscripts written here with ^)",
    url="https://ams.confex.com/ams/pdfpapers/48428.pdf",
    quote="Table 2. The new Wind Chill Temperature (WCT) Index chart, with T = Air Temperature in C and V = Wind "
    "Speed in km/h at 10m elevation. WCT (°C) =13.12 + 0.6215T – 11.37V^0.16 + 0.3965TV^0.16 … Ca 10 5 0 -5 … 10 8.6 "
    "2.7 -3.3 -9.3 … 30 6.6 0.1 -6.5 -13.0",
)
_WIKIPEDIA = Source(
    cite="Wikipedia, “Wind chill”, §North American and United Kingdom wind chill index",
    url="https://en.wikipedia.org/wiki/Wind_chill",
    quote="T_wc = 13.12 + 0.6215 T_a − 11.37 v^{+0.16} + 0.3965 T_a v^{+0.16}, where T_wc is the wind chill index, "
    "based on the Celsius temperature scale; T_a is the air temperature in degrees Celsius; and v is the wind speed "
    "at 10 m standard anemometer height, in kilometres per hour. … If the temperature remains at −20 °C and the wind "
    "speed increases to 30 km/h, the wind chill index falls to −33. … Windchill temperature is defined only for "
    "temperatures at or below 10 °C and wind speeds above 4.8 km/h.",
)
_CANADA = Source(
    cite="Environment and Climate Change Canada, “Wind chill and the Wind Chill Index” (the chart and the risks)",
    url="https://www.canada.ca/en/services/environment/weather/severeweather/wind-chill-index.html",
    quote="High risk exposure -28 to -39 wind chill value any exposed skin can freeze in 10 to 30 minutes … 30 Wind "
    "raises loose paper, large flags flap and small tree branches move -6 -13 -20 -26 -33 … Temperature Wind Speed "
    "Resulting Wind Chill … -20ºC 30 km/h -33",
)
_NWS = Source(
    cite="National Weather Service, “Understanding Wind Chill” (the introduction and the FAQ)",
    url="https://www.weather.gov/safety/cold-wind-chill-chart",
    quote="If the temperature is 0°F and the wind is blowing at 15 mph, the wind chill is -19°F. At this wind chill "
    "temperature, exposed skin can freeze in 30 minutes. … Wind chill (ºF) = 35.74 + 0.6215T - 35.75(V^0.16) + "
    "0.4275T(V^0.16) Where: T = Air Temperature (F) V = Wind Speed (mph) … Wind chill temperature is only defined for "
    "temperatures at or below 50°F and wind speeds above 3 mph.",
)
_CHURCHILL = Source(
    cite="Wikipedia, “Churchill–Bernstein equation”, §Heat transfer definition",
    url="https://en.wikipedia.org/wiki/Churchill%E2%80%93Bernstein_equation",
    quote="Nu_D = 0.3 + 0.62 Re_D^{1/2} Pr^{1/3} / [1 + (0.4/Pr)^{2/3}]^{1/4} · [1 + (Re_D/282000)^{5/8}]^{4/5}, "
    "Pr Re_D ≥ 0.2 … The correlation is accurate to about 20% due to the wide range of flow conditions that the "
    "equation encompasses.",
)
_AIR = Source(
    cite="Engineering ToolBox, “Air Properties - Density, Viscosity, Heat Capacity, Thermal Conductivity, and more” "
    "(the superscripts written here with ^)",
    url="https://www.engineeringtoolbox.com/air-properties-d_156.html",
    quote="Specific heat capacity (C p ) air at 0°C and 1 bara: 1.006 kJ/kgK … Thermal conductivity at 0°C and 1 "
    "bara: 24.35 mW/(m K) … Viscosity, dynamic , at 0°C and 1 bara: 17.22 μPa s … Viscosity, kinematic , at 0°C and "
    "1 bara: 0.00001349 m^2/s = 13.49 cSt",
)
_SKIN = Source(
    cite="Wikipedia, “Emissivity”, §Emissivities of common surfaces (table)",
    url="https://en.wikipedia.org/wiki/Emissivity#Emissivities_of_common_surfaces",
    quote="Material | Emissivity … Skin, human | 0.97–0.999",
)

#: The air at 0 °C and 1 bar, typed in from the table rather than read from
#: the engine: ν, m²/s; k, W/(m·K); μ, Pa·s; c_p, J/(kg·K).
_NU = 0.00001349
_K = 24.35e-3
_MU = 17.22e-6
_CP = 1.006e3
#: The face (the paper): 18 cm, 38 °C inside, 0.091 m²·K/W, 1.34 m/s, two
#: thirds of the station's wind; the skin's ε inside the table's range.
_D = 0.18
_CORE = 38.0
_TISSUE = 0.091
_WALK = 1.34
_SKIN_E = 0.98
#: CODATA's σ, W/(m²·K⁴).
_SIGMA = 5.670374419e-8
_ZERO_C = 273.15


def _nws_f(t_f: float, v_mph: float) -> float:
    """The National Weather Service's index in °F and mph."""
    x = v_mph**0.16
    return 35.74 + 0.6215 * t_f - 35.75 * x + 0.4275 * t_f * x


def _nusselt(re: float) -> float:
    """Churchill and Bernstein's Nu with Pr = μ·c_p/k of the table's air."""
    pr = _MU * _CP / _K
    return 0.3 + 0.62 * re**0.5 * pr ** (1 / 3) / (1 + (0.4 / pr) ** (2 / 3)) ** 0.25 * (
        1 + (re / 282000) ** (5 / 8)
    ) ** (4 / 5)


def _h_convection(speed_m_s: float) -> float:
    """``h_c = Nu·k/D``, W/(m²·K), Re = v·D/ν."""
    return _nusselt(speed_m_s * _D / _NU) * _K / _D


def _h_radiation(skin_c: float, air_c: float) -> float:
    """Radiation between the skin and surroundings at the air's temperature,
    linearised exactly: ``εσ(T_s⁴ − T_a⁴)/(T_s − T_a)``."""
    s = skin_c + _ZERO_C
    a = air_c + _ZERO_C
    return _SKIN_E * _SIGMA * (s + a) * (s**2 + a**2)


def _face_felt(air_c: float, wind_kmh: float) -> float:
    """The face's felt temperature: the skin where what the tissue brings,
    (38 − T_s)/0.091, is what convection and radiation take, by halving; then
    the still air's (1.34 m/s) temperature where the same skin loses as much."""
    speed = 2 / 3 * wind_kmh * 1000 / 3600 + _WALK
    h_c = _h_convection(speed)

    def inflow_wins(skin: float) -> bool:
        return (_CORE - skin) / _TISSUE > (h_c + _h_radiation(skin, air_c)) * (skin - air_c)

    skin = bisect(inflow_wins, air_c, _CORE, 60)
    loss = (_CORE - skin) / _TISSUE
    h_still = _h_convection(_WALK)

    def still_takes_more(felt: float) -> bool:
        return (h_still + _h_radiation(skin, felt)) * (skin - felt) > loss

    return bisect(still_takes_more, -200.0, skin, 60)


CASES: tuple[Case, ...] = (
    Case(
        key="chart",
        unit="°C",
        expected=lambda: -13.0,
        measured=lambda: engine.wind_chill_c(-5.0, 30.0),
        # The table prints a tenth: half of it is 3.8 · 10⁻³ of 13.0.
        tolerance=4e-3,
        sources=(_TABLE, _CANADA, _WIKIPEDIA),
        setting={"air_c": -5.0, "wind_kmh": 30.0},
    ),
    Case(
        key="edge",
        unit="°C",
        expected=lambda: 8.6,
        measured=lambda: engine.wind_chill_c(10.0, 10.0),
        # A tenth printed: half of it is 5.8 · 10⁻³ of 8.6.
        tolerance=6e-3,
        sources=(_TABLE, _WIKIPEDIA),
        setting={"air_c": 10.0, "wind_kmh": 10.0},
    ),
    Case(
        key="canada",
        unit="°C",
        expected=lambda: -33.0,
        measured=lambda: engine.wind_chill_c(-20.0, 30.0),
        # Whole degrees printed: half of one is 1.52 · 10⁻² of 33.
        tolerance=1.52e-2,
        sources=(_CANADA, _WIKIPEDIA),
        setting={"air_c": -20.0, "wind_kmh": 30.0},
    ),
    Case(
        key="nws",
        unit="°F",
        expected=lambda: _nws_f(0.0, 15.0),
        measured=lambda: engine.wind_chill_c((0.0 - 32) / 1.8, 15 * 1.609344) * 1.8 + 32,
        # Two fits of the same model, each rounded to four digits: here 0.05 °F
        # apart, 2.7 · 10⁻³ of the whole; across the page's range at most 0.11 °F.
        tolerance=5e-3,
        sources=(_NWS, _WIKIPEDIA),
        setting={"air_c": (0.0 - 32) / 1.8, "wind_kmh": 15 * 1.609344},
    ),
    Case(
        key="cylinder",
        unit="",
        expected=lambda: _nusselt((2 / 3 * 30.0 / 3.6 + _WALK) * _D / _NU),
        measured=lambda: engine.nusselt(engine.reynolds(engine.face_wind_m_s(30.0))),
        tolerance=1e-12,
        sources=(_CHURCHILL, _PAPER, _AIR),
        setting={"air_c": -5.0, "wind_kmh": 30.0},
    ),
    Case(
        key="face",
        unit="°C",
        expected=lambda: _face_felt(-5.0, 30.0),
        measured=lambda: engine.face(-5.0, 30.0).felt_c,
        # Sixty halvings leave 10⁻¹⁵ °C of the brackets; the engine's forty
        # substitutions as little.
        tolerance=1e-9,
        sources=(_PAPER, _PAPER_HEAT, _CHURCHILL, _AIR, _SKIN),
        derived=True,
        setting={"air_c": -5.0, "wind_kmh": 30.0},
    ),
)
