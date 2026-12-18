"""The Magdeburg hemispheres, checked: the force on English Wikipedia's 50 cm
hemispheres emptied of all air, against its ``P0·π·r²``; German Wikipedia's
42 cm at 0.1 MPa, against its 14 kN; the page's pump without a dead space after
77 strokes, against Boyle's law applied stroke by stroke (derived); its pump's
end pressure, against the dead space's air spread over the cylinder (derived,
from an encyclopaedia's account of the limit); the pull of Guericke's sixteen
horses, eight a side, against German Wikipedia's "only one team pulls" and
Watt's 180 lbf; and the air at the Säntis, 2502 m, against the barometric
formula of the U.S. Standard Atmosphere.

The task's references were written from memory. Guericke's own numbers are in
his *Experimenta nova* (1672), book III, chapter XXIII, read from the scan:
the halves "fere ¾ ulnae Magdeb.", made at 67 hundredths of a Magdeburg ell,
sixteen horses, eight a side, each team holding "onus 2686 lib."; the 24 horses
are his chapter XXIV's larger pair. No source fetched states the pump's law
``p_n = p₀·(V/(V + v))^n`` as a formula (the 1860 Britannica's article that
does reached us only as a transcription that lost its powers), so the two pump
cases are derived from Boyle's law and say so. Ganot was not read.

There is no time loop: the page draws the browser port (``simulate/magdeburg.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import magdeburg as engine

_URL_EN = "https://en.wikipedia.org/wiki/Magdeburg_hemispheres"
_URL_DE = "https://de.wikipedia.org/wiki/Magdeburger_Halbkugeln"
_URL_BARO = "https://en.wikipedia.org/wiki/Barometric_formula"
_URL_NIE = "https://en.wikisource.org/wiki/The_New_International_Encyclop%C3%A6dia/Air_Pump"
_CITE_NIE = "The New International Encyclopædia (1905), vol. I, “Air Pump”, Wikisource"

_FORCE_EN = Source(
    cite="Wikipedia, “Magdeburg hemispheres”, §Overview",
    url=_URL_EN,
    quote="The force holding the hemispheres together was equal to the area bounded by the joint between the "
    "hemispheres, a circle with a diameter of 50 cm, multiplied by the difference in air pressure between the inside "
    "and the outside. It is unclear how strong a vacuum Guericke's pump was able to achieve, but if it was able to "
    "evacuate all of the air from the inside, the hemispheres would have been held together with a force of around "
    "20 kilonewtons (4,500 lbf; 2.2 short tons-force)",
)
_NOTE_EN = Source(
    cite="Wikipedia, “Magdeburg hemispheres”, note to §Overview",
    url=_URL_EN,
    quote="Calculated using a diameter of 0.5 m with atmospheric pressure; force is given by P0 * π * r², where "
    "P0=air pressure and r=cross-sectional radius of the hemisphere.",
)
_SEA = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url=_URL_BARO,
    quote="The reference value for Pb for b = 0 is the defined sea-level value, P0 = 101325 Pa, or 29.92126 inHg.",
)
_FORCE_DE = Source(
    cite="Wikipedia (de), “Magdeburger Halbkugeln”, §Die physikalischen Zusammenhänge",
    url=_URL_DE,
    quote="Die Kraft, mit welcher der äußere Luftdruck die Halbkugeln gegeneinander drückt, berechnet sich bei einer "
    "Kugel mit einem inneren Durchmesser von 42 cm und einem äußeren Luftdruck von 0,1 MPa zu circa 14 kN. Sie ergibt "
    "sich aus der Fläche des Kreises, die vom Dichtungsring eingeschlossen wird, multipliziert mit der "
    "Luftdruckdifferenz zwischen dem Inneren der Kugel und der Umgebung.",
)
_TEAM_DE = Source(
    cite="Wikipedia (de), “Magdeburger Halbkugeln”, §Die physikalischen Zusammenhänge",
    url=_URL_DE,
    quote="Aus mechanischer Sicht ist zu bemerken, dass die effektive Zugkraft der Pferde nur von einem der beiden "
    "Gespanne aufgebracht wird. Es wirkte also im historischen Experiment nur die Zugkraft von 15 bzw. acht Pferden. "
    "Das andere Gespann dient lediglich dazu, die Versuchsanordnung festzuhalten, was auch durch Befestigung einer "
    "der beiden Halbkugeln an einem Fixpunkt hätte erreicht werden können.",
)
_GUERICKE = Source(
    cite="O. von Guericke, Experimenta nova (ut vocantur) Magdeburgica de vacuo spatio (Amsterdam 1672), "
    "lib. III, cap. XXIII, p. 104 (the scan at the Internet Archive, ſ read as s)",
    url="https://archive.org/details/experimentanovau00gueruoft/page/104/mode/1up",
    quote="Curavi duo Hemisphæria seu Lances vel Phialas confici cupreas A & B, in diametro fere ¾ ulnæ Magdeb. seu "
    "(quia opifices non tam exactè, ut ab eis petitur, solent vasa facere) partium centesimarum ulnæ 67 … ut 16 "
    "equi eas divellere non possent, vel difficillimè. … Atque sic ab altera parte, altera phiala eodem premitur "
    "pondere, ita ut 8 Equi in abstrahenda ea sustineant seu trahant, onus 2686 lib. & reliqui 8 ab altera parte in "
    "distrahenda altera phiala par onus 2686 librar. trahant.",
)
_WATT = Source(
    cite="Wikipedia, “Horsepower”, §History of the unit",
    url="https://en.wikipedia.org/wiki/Horsepower",
    quote="Watt judged that the horse could pull with a force of 180 pounds-force (800 N).",
)
_POUND = Source(
    cite="Wikipedia, “Pound (force)”, §Product of avoirdupois pound and standard gravity",
    url="https://en.wikipedia.org/wiki/Pound_(force)",
    quote="1 lbf = 1 lb × 0.45359237 kg/lb × gn = 0.45359237 kg × 9.80665 m/s² = 4.4482216152605 N.",
)
_COLLINS = Source(
    cite="E. V. Collins, A. B. Caine, “Testing Draft Horses”, Iowa Agricultural Experiment Station Bulletin 240 "
    "(1926), Summary, 9",
    url="https://web.archive.org/web/20200611123803/https://lib.dr.iastate.edu/cgi/viewcontent.cgi?article=1466&context=bulletin",
    quote="Three years of experimental work have demonstrated clearly that it is possible for horses to exert a "
    "tractive effort of one-tenth to one-eighth of their own weight and travel a total of 20 miles, per day without "
    "undue fatigue.",
)
_BOYLE = Source(
    cite="Wikipedia, “Boyle's law”, §Equation",
    url="https://en.wikipedia.org/wiki/Boyle%27s_law",
    quote="Boyle's law states that when the temperature of a given mass of confined gas is constant, the product of "
    "its pressure and volume is also constant. When comparing the same substance under two different sets of "
    "conditions, the law can be expressed as: P₁V₁ = P₂V₂.",
)
_STROKES = Source(
    cite=_CITE_NIE,
    url=_URL_NIE,
    quote="Each stroke thus diminishes the quantity of air in the receiver; but from the nature of the process it is "
    "evident that the exhaustion can never be complete. Even theoretically there must always be a portion left, "
    "though that portion may be rendered less than any assignable quantity",
)
_DEAD = Source(
    cite=_CITE_NIE,
    url=_URL_NIE,
    quote="Another limit to the action of this machine is caused by the fact that there must always be some space "
    "between the bottom of the piston and the lower end of the cylinder, which is untraversed by the piston. At the "
    "beginning of the operation this space contains air at atmospheric pressure, which is rarefied at each stroke of "
    "the piston; but some tension always remains there, and when the air of the receiver reaches the same tension no "
    "further effect will be produced by the pump.",
)
_BARO = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url=_URL_BARO,
    quote="The first equation is applicable to the atmospheric layers in which the temperature is assumed to vary "
    "with altitude at a non-zero temperature gradient of LM,b: r = g0′M0/(R∗LM,b), P = Pb (TM,b/(TM,b + LM,b "
    "(H − Hb)))^r … LM,b = temperature gradient (K/m), e.g. -6.5 K/km at sea level … R∗ = universal gas constant, "
    "taken to be 8.31432×10³ J/(kmol·K) … M0 = mean molar mass of air at sea level = 28.9644 kg/kmol … g0′ = the "
    "gravitational acceleration in units of geopotential height = 9.80665 m/s². … [b = 0:] 0 km, 101 325 Pa, "
    "288.15 K, -6.5 K/km",
)
_SAENTIS = Source(
    cite="Wikipedia, “Säntis”, §Geography",
    url="https://en.wikipedia.org/wiki/S%C3%A4ntis",
    quote="Even though its summit is at only 2,502 metres (8,209 ft) above sea level, the mountain ranks number 13th "
    "in the Alps and 29th in Europe in topographic prominence",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_P_SEA = 101_325.0
_T_SEA = 288.15
_LAPSE = -6.5e-3
_R_STAR = 8.31432e3
_M_AIR = 28.9644
_G0 = 9.80665
_LBF = 0.45359237 * 9.80665
#: The page's pump: 2 L a stroke, a dead space of 20 mL; its hemispheres 50 cm across.
_STROKE_L = 2.0
_DEAD_L = 0.02
_PAGE = engine.Hemispheres()
#: Guericke's eight horses on each side.
_EIGHT = 8


def _power() -> float:
    """The source's ``r = g0′·M0/(R*·L)``."""
    return _G0 * _M_AIR / (_R_STAR * _LAPSE)


def _air_pa(height_m: float) -> float:
    """``P = Pb·(Tb/(Tb + L·H))^r`` in the lowest layer."""
    return _P_SEA * (_T_SEA / (_T_SEA + _LAPSE * height_m)) ** _power()


def _height_for(pressure_pa: float) -> float:
    """The source's formula turned round: where the air is ``pressure_pa``."""
    return _T_SEA / _LAPSE * ((pressure_pa / _P_SEA) ** (-1 / _power()) - 1)


#: Where the standard air is German Wikipedia's 0.1 MPa: 110.9 m up.
_AT_100_KPA = _height_for(1e5)


def _left_by_boyle(strokes: int) -> float:
    """The share of the air left after ``strokes`` strokes of a pump without a
    dead space, Boyle's law stroke by stroke: the air of the 50 cm ball,
    ``π·d³/6``, spread over the ball and the cylinder, ``p·V = p′·(V + v)``."""
    ball_l = math.pi * 0.5**3 / 6 * 1000
    left = 1.0
    for _ in range(strokes):
        left = left * ball_l / (ball_l + _STROKE_L)
    return left


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's hemispheres and pump at the
    sea, full of air, Guericke's two teams of eight, and what the case changes."""
    out: dict[str, float | str] = {
        "diameter_m": 0.5,
        "stroke_l": _STROKE_L,
        "dead_l": _DEAD_L,
        "altitude_m": 0.0,
        "strokes": 0.0,
        "horses": float(_EIGHT),
        "teams": "two",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="full_vacuum",
        unit="N",
        # 101325 Pa · π · (0.25 m)² = 19,895 N: the source's "around 20 kilonewtons".
        expected=lambda: _P_SEA * math.pi * 0.25**2,
        measured=lambda: engine.figures(_PAGE, 0, _EIGHT).most_force_n,
        # The same product by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_FORCE_EN, _NOTE_EN, _SEA),
        setting=_setting(),
    ),
    Case(
        key="forty_two",
        unit="N",
        # 0.1 MPa · π · (0.21 m)² = 13,854 N: the source's "circa 14 kN".
        expected=lambda: 1e5 * math.pi * 0.21**2,
        measured=lambda: (
            engine.figures(engine.Hemispheres(diameter_m=0.42, altitude_m=_AT_100_KPA), 0, _EIGHT).most_force_n
        ),
        # The page's air at 110.9 m is 0.1 MPa to the last bits.
        tolerance=1e-9,
        sources=(_FORCE_DE, _BARO),
        setting=_setting(diameter_m=0.42, altitude_m=_AT_100_KPA),
    ),
    Case(
        key="boyle",
        unit="",
        # (65.45/(65.45 + 2))^77 = 0.098499: under a tenth at the 77th stroke, over it at the 76th.
        expected=lambda: _left_by_boyle(77),
        measured=lambda: engine.figures(engine.Hemispheres(dead_l=0.0), 77, _EIGHT).left,
        # A product of 77 factors against a power: rounding only.
        tolerance=1e-9,
        sources=(_BOYLE, _STROKES),
        derived=True,
        setting=_setting(dead_l=0.0, strokes=77.0),
    ),
    Case(
        key="end_pressure",
        unit="Pa",
        # The dead space's 20 mL at 101325 Pa, spread over 2.02 L: 1003.2 Pa, 0.99 % of the air.
        expected=lambda: _P_SEA * _DEAD_L / (_DEAD_L + _STROKE_L),
        measured=lambda: engine.figures(_PAGE, 1000, _EIGHT).inside_pa,
        # After 1000 strokes 0.9701^1000 of the excess is left, 6·10⁻¹² of the end pressure.
        tolerance=1e-9,
        sources=(_DEAD, _BOYLE),
        derived=True,
        setting=_setting(strokes=1000.0),
    ),
    Case(
        key="one_team",
        unit="N",
        # Eight horses at 180 lbf each, 4.4482216 N a pound-force: 6405.4 N; the other eight only hold.
        expected=lambda: _EIGHT * 180 * _LBF,
        measured=lambda: engine.figures(_PAGE, 0, _EIGHT).pull_n,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_TEAM_DE, _GUERICKE, _WATT, _POUND, _COLLINS),
        setting=_setting(),
    ),
    Case(
        key="saentis",
        unit="Pa",
        # 101325 · (288.15/(288.15 − 0.0065 · 2502))^(−5.25588) = 74,664 Pa: 74 % of the air at the sea.
        expected=lambda: _air_pa(2502.0),
        measured=lambda: engine.figures(engine.Hemispheres(altitude_m=2502.0), 0, _EIGHT).outside_pa,
        # The source's formula and constants by another hand.
        tolerance=1e-9,
        sources=(_BARO, _SAENTIS),
        setting=_setting(altitude_m=2502.0),
    ),
)
