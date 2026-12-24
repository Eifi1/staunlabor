"""The pump without a motor, checked: Joukowsky's rise of the head as the waste
valve shuts, with the wave's speed in the steel pipe, against Verspuy and
Tijsseling's eq. (3) and their 165 m; the water a beat lifts, against the
waves stepped by hand by the method of characteristics (derived: their
waterhammer equations without friction, their valve positions); the rise to
the valve's speed, against their momentum equation for a rigid column stepped
by Runge–Kutta by hand (derived); the beat of Tacke's rig, against his
measured 0.70 s; Montgolfier's own ram of 1802, against the 6¾ lignes he
reckoned it lifts a beat; and Wikipedia's 2 m to 10 m, against its 14 %.

The task's references were written from memory. Lansford and Dugan's
Illinois bulletin (1941) could not be read here, nor Watt's ITDG manual (a bot
challenge): both dropped. Verspuy and Tijsseling (*J. Hydraulic Research* 31,
1993) were read from the scan on Tijsseling's page at TU Eindhoven, their
equations and Tacke's data from the page images; Montgolfier's note (*Journal
des Mines* 13, 1803) from the scan at the Annales des Mines, transcribed by
hand; Wikipedia's articles from their wikitext; de Jong's consumers guide from
TU Delft's repository.

There is no time loop: the page draws the browser port (``simulate/ram.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and functions, the numbers the page shows. The
expected values are the sources' formulas worked by hand, never the engine's
closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import hydraulic_ram as engine

_URL_VT = "https://www.win.tue.nl/~atijssel/pdf_files/Verspuy-Tijsseling_1993.pdf"
_CITE_VT = (
    "C. Verspuy and A. S. Tijsseling, “Hydraulic ram analysis”, Journal of Hydraulic Research 31 (2), 267–278 "
    "(1993), doi:10.1080/00221689309498849"
)
_URL_MONTGOLFIER = "https://annales.ensmp.fr/articles/1802-1803-1/32-38.pdf"
_CITE_MONTGOLFIER = (
    "J. M. de Montgolfier, “Note sur le bélier hydraulique, et sur la manière d'en calculer les effets”, Journal "
    "des Mines 13 (73), 42–51 (an XI, 1803)"
)

_WAVE = Source(
    cite=_CITE_VT + ", §2.1, eq. (3); §4, data (8); §5",
    url=_URL_VT,
    quote="in which the pressure wave speed c is given by: c = 1/√((ρ/K + Dρ/(eE))) (3) … H_s = 3 m, H_d = 35 m, "
    "V_c = 1.2 m/s, L = 11.9 m, D = 0.038 m, e = 0.0035 m, ρ = 1000 kg/m³, K = 2.15*10⁹ N/m², E = 2.10*10¹¹ N/m², "
    "f = 0.03, g = 9.813 m/s² (8) … The numerical results presented in section 4 were obtained after changing in "
    "the initial data (8) the values of K to 2.02 GPA, and hence c to 1352 m/s, and f to 0.04.",
)
_HAMMER = Source(
    cite=_CITE_VT + ", §4",
    url=_URL_VT,
    quote="The enormous pressure spike recorded at the beginning of each period of retardation is caused by the "
    "closure of the waste valve. The waste valve closes when the fluid velocity is V_c, so that according to "
    "Joukowsky the pressure head rise equals (c/g)V_c = 165 m. This huge rise in pressure head opens the delivery "
    "valve almost instantaneously, resulting in a local pressure head of 35 m.",
)
_JOUKOWSKY = Source(
    cite="Wikipedia, “Hydraulic shock”, §Instant valve closure; compressible fluid",
    url="https://en.wikipedia.org/wiki/Hydraulic_shock",
    quote="So for a valve closing instantaneously, the maximal magnitude of the water hammer pulse is ΔP = ρ a₀ Δv, "
    "where ΔP is the magnitude of the pressure wave (Pa), ρ is the density of the fluid (kg/m³), a₀ is the speed "
    "of sound in the fluid (m/s), and Δv is the change in the fluid's velocity (m/s).",
)
_EQUATIONS = Source(
    cite=_CITE_VT + ", §2.1, eqs. (1), (2), (6)",
    url=_URL_VT,
    quote="∂V/∂x + (g/c²) ∂H/∂t = 0 (1) ∂V/∂t + g ∂H/∂x = −(f/2D) V|V| (2) … The upstream boundary condition "
    "represents the constant head of the supply reservoir: H = H_s (5) The hydraulic ram is modelled as a "
    "downstream boundary condition in the drive pipe: position 1: H = 0 (6a) position 2: H = H_d (6b) position 3: "
    "V = 0 (6c)",
)
_STEPS = Source(
    cite=_CITE_VT + ", §2.1, eq. (7b)",
    url=_URL_VT,
    quote="When the hydraulic ram is switched to position 2, there instantaneously exists a pressure head "
    "difference H_s − H_d over the fluid column in the drive pipe. Severe pressure waves retard the fluid column, "
    "by decreasing the fluid velocity by an amount ΔV₂ every time that they reflect at a boundary. … If friction "
    "is disregarded, the values of ΔV₁ and ΔV₂ are given by the Joukowsky formula [6]: … ΔV₂ = (g/c)(H_s − H_d) "
    "(7b)",
)
_RIGID = Source(
    cite=_CITE_VT + ", §5",
    url=_URL_VT,
    quote="As can be expected, the wave speed hardly influences the acceleration phase, since this phase of the "
    "cycle can be well described by rigid column theory. … The friction factor f, the value of which is based on "
    "steady state situations, is often used as a parameter accounting for all dissipative mechanisms.",
)
_MEASURED = Source(
    cite=_CITE_VT + ", §3",
    url=_URL_VT,
    quote="The cycle period (T) is about 0.70 s. The opening and closing of the valves is observed to be almost "
    "instantaneous (within 1 ms). The duration (T_a) of the acceleration phase is about 0.64 s and the duration "
    "(T_r) of the retardation phase is about 0.05 s. … With L = 11.9 m and 2L/c = 17.6 ms the wave speed c is "
    "1352 m/s. … In this phase three surges travel up and down the drive pipe.",
)
_MONTGOLFIER = Source(
    cite=_CITE_MONTGOLFIER + ", pp. 43–47",
    url=_URL_MONTGOLFIER,
    quote="Supposons que la colonne A ait une hauteur de cinq pieds, … que la conduite B ait une longueur de 15 "
    "pieds, … Supposons le tube d'ascension F, I, prolongé à une hauteur de 100 pieds … Si donc la soupape "
    "d'arrêt C reste ouverte pendant 30 tierces, les deux colonnes auront acquis une vitesse de 3 pieds ¾ par "
    "seconde, et si le poids de la soupape d'arrêt a été calculé de manière qu'elle puisse céder à la pression "
    "produite par la vitesse 3 pieds ¾, … la soupape d'arrêt C se fermera. … on peut multiplier la longueur des "
    "deux colonnes A et B par la vitesse, diviser ce produit par celui de 30 fois la hauteur de la colonne F, I. "
    "Le quotient de cette division présentera le nombre de secondes pendant lequel la soupape d'ascension O est "
    "restée ouverte. Exemple, 3 ¾ × 20 = 75, qui divisé par 3000, produit de 100 par 30, donne pour quotient "
    "0,025 de seconde … ainsi sa vitesse moyenne a été à raison de 22 pouces ½ par seconde, et comme il n'a coulé "
    "que pendant une tierce ½, il n'a pu s'introduire dans le réservoir D, pendant ce court espace de tems, qu'un "
    "cylindre d'eau de la longueur de 22 pouces ½ = 270 lignes divisé par 40 = 6 lignes ¾. Ainsi, en supposant le "
    "diamètre de la colonne B égal à 4 pouces",
)
_FOOT = Source(
    cite="Wikipedia, “Traditional French units of measurement”, §Length",
    url="https://en.wikipedia.org/wiki/Traditional_French_units_of_measurement",
    quote="The loi du 19 frimaire an VIII (Law of 10 December 1799) states that one decimal metre is exactly "
    "443.296 French lines, or 3 pieds 11.296 lignes de la “Toise du Pérou”. Thus the French royal foot is exactly "
    "4500/13 853 metres (about 0.3248 m). … ligne: 1/12 of a pouce. … pouce: 1/12 of a pied du roi.",
)
_SHARE = Source(
    cite="Wikipedia, “Hydraulic ram”, §Efficiency",
    url="https://en.wikipedia.org/wiki/Hydraulic_ram",
    quote="A typical energy efficiency is 60%, but up to 80% is possible. … Thus if the source is 2 m (6.6 ft) "
    "above the ram and the water is lifted to 10 m (33 ft) above the ram, only 20% of the supplied water can be "
    "available, the other 80% being spilled via the waste valve. These ratios assume 100% energy efficiency. "
    "Actual water delivered will be further reduced by the energy efficiency factor. In the above example, if the "
    "energy efficiency is 70%, the water delivered will be 70% of 20%, i.e. 14%.",
)

#: Tacke's rig as Verspuy and Tijsseling give it, written out again: the
#: heads, the pipe, the valve, the water with their K of 2.02 GPa.
_HS, _HD, _L, _D, _E_WALL, _E, _K, _RHO, _F, _VC = 3.0, 35.0, 11.9, 0.038, 0.0035, 2.10e11, 2.02e9, 1000.0, 0.04, 1.2
#: Montgolfier's French royal foot in metres (the law of 1799), his inch and line.
_PIED = 4500 / 13_853
_POUCE = _PIED / 12
_LIGNE = _POUCE / 12
#: Grid of the characteristics' method: reaches along the pipe.
_REACHES = 40
#: Runge–Kutta's step for the rigid column's rise, s.
_RK_STEP_S = 1e-4

_PAGE = engine.Ram()
_WIKIPEDIA = engine.Ram(supply_m=2.0, delivery_m=10.0)
#: Montgolfier's ram: a fall of 5 pieds, 20 pieds of pipe in all (his 5 of the
#: column A and 15 of the pipe B), a lift of 100 pieds, a pipe 4 pouces wide,
#: the valve shutting at 3 pieds ¾ a second; the page's steel and water.
_MONTGOLFIER_RAM = engine.Ram(
    supply_m=5 * _PIED,
    delivery_m=100 * _PIED,
    length_m=20 * _PIED,
    diameter_m=4 * _POUCE,
    closing_m_s=3.75 * _PIED,
)


def _setting(ram: engine.Ram) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ram's heads, pipe and valve."""
    return {
        "supply_m": ram.supply_m,
        "delivery_m": ram.delivery_m,
        "length_m": ram.length_m,
        "diameter_m": ram.diameter_m,
        "closing_m_s": ram.closing_m_s,
    }


def _wave_by_hand(diameter_m: float = _D) -> float:
    """Their eq. (3) with their data (8) and K = 2.02 GPa."""
    return 1 / math.sqrt(_RHO / _K + diameter_m * _RHO / (_E_WALL * _E))


def _hammer_by_hand() -> float:
    return _wave_by_hand() * _VC / G


def _lifted_by_waves(hs: float, hd: float, length: float, diameter: float, vc: float) -> float:
    """The water a beat lifts, m³: the drive pipe cut into reaches, its column
    at ``V_c`` and ``H_s`` as the waste valve shuts, then stepped along the
    characteristics, the source holding ``H_s`` and the ram ``H_d`` (their
    position 2) while the water at it runs forwards; the flow into the vessel
    summed step by step until a step would turn it back. Without friction,
    each characteristic carries its value exactly."""
    c = _wave_by_hand(diameter)
    b = c / G
    dt = length / _REACHES / c
    heads = [hs] * (_REACHES + 1)
    speeds = [vc] * (_REACHES + 1)
    lifted = 0.0
    # The valve shuts: the ram's own C+ (the column uniform), its head now H_d.
    speeds[-1] = speeds[-1] + (heads[-1] - hd) / b
    heads[-1] = hd
    while speeds[-1] > 0:
        lifted += speeds[-1] * dt
        new_h, new_v = heads[:], speeds[:]
        for i in range(1, _REACHES):
            cp = heads[i - 1] + b * speeds[i - 1]
            cm = heads[i + 1] - b * speeds[i + 1]
            new_h[i], new_v[i] = (cp + cm) / 2, (cp - cm) / (2 * b)
        new_h[0], new_v[0] = hs, (hs - (heads[1] - b * speeds[1])) / b
        new_h[-1], new_v[-1] = hd, (heads[-2] + b * speeds[-2] - hd) / b
        heads, speeds = new_h, new_v
    return lifted * math.pi * diameter**2 / 4


def _rest_by_hand() -> float:
    """The column's speed as the delivery valve shuts: ``V_c`` less two steps
    of their eq. (7b) for every wave that lifted."""
    dv = G * (_HD - _HS) / _wave_by_hand()
    lifted_waves = 0
    while _VC - (2 * lifted_waves + 1) * dv > 0:
        lifted_waves += 1
    return _VC - 2 * lifted_waves * dv


def _rise_by_hand() -> float:
    """``L·dV/dt = g·H_s − f·L·V·|V|/(2·D)`` (their eq. 2 for one speed along
    the pipe, the head at the open valve naught) from ``−|u|`` by Runge–Kutta in
    0.1 ms steps; the step that passes ``V_c`` halved down to where it does."""

    def slope(v: float) -> float:
        return G * _HS / _L - _F * v * abs(v) / (2 * _D)

    def step(v: float, h: float) -> float:
        k1 = slope(v)
        k2 = slope(v + h * k1 / 2)
        k3 = slope(v + h * k2 / 2)
        k4 = slope(v + h * k3)
        return v + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6

    v, t = -abs(_rest_by_hand()), 0.0
    while step(v, _RK_STEP_S) < _VC:
        v, t = step(v, _RK_STEP_S), t + _RK_STEP_S
    lo, hi = 0.0, _RK_STEP_S
    for _ in range(60):
        mid = (lo + hi) / 2
        if step(v, mid) < _VC:
            lo = mid
        else:
            hi = mid
    return t + (lo + hi) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="hammer",
        unit="m",
        # c = 1352.4 m/s; (c/g)·V_c = 1352.4 · 1.2 / 9.80665 = 165.5 m.
        expected=_hammer_by_hand,
        measured=lambda: engine.figures(_PAGE).hammer_m,
        # The same two formulas by another hand.
        tolerance=1e-12,
        sources=(_WAVE, _HAMMER, _JOUKOWSKY),
        setting=_setting(_PAGE),
    ),
    Case(
        key="waves",
        unit="mL",
        # Three waves at 0.968, 0.503 and 0.039 m/s for 17.6 ms each: 30.17 mL.
        expected=lambda: 1e6 * _lifted_by_waves(_HS, _HD, _L, _D, _VC),
        measured=lambda: 1e3 * engine.figures(_PAGE).lifted_l,
        # The characteristics carry their values exactly; the sums differ in the last bits.
        tolerance=1e-9,
        sources=(_EQUATIONS, _STEPS, _WAVE),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="rise",
        unit="s",
        # From −0.192 m/s back to 1.2 m/s: 0.6243 s with the valve open.
        expected=_rise_by_hand,
        measured=lambda: engine.figures(_PAGE).rise_s or 0.0,
        # Runge–Kutta at 0.1 ms against a rise of 0.6 s: some 10⁻¹⁴.
        tolerance=1e-9,
        sources=(_EQUATIONS, _RIGID, _WAVE, _STEPS),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="period",
        unit="s",
        # Tacke's measured beat: about 0.70 s; the page's 0.677 s.
        expected=lambda: 0.70,
        measured=lambda: engine.figures(_PAGE).period_s or 0.0,
        # "About": read off a recording; the model's rise is 2 % short of the
        # measured 0.64 s. A tenth.
        tolerance=0.1,
        sources=(_MEASURED, _WAVE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="montgolfier",
        unit="mm",
        # 6¾ lignes of his 4-inch pipe a beat: 15.23 mm; the page's 15.32 mm.
        expected=lambda: 1000 * 6.75 * _LIGNE,
        measured=lambda: 1000 * engine.figures(_MONTGOLFIER_RAM).lifted_l / 1000 / engine.area_m2(_MONTGOLFIER_RAM),
        # His g of 30 pieds, his column pushing against the whole 100 pieds
        # (95 above the fall here) and the waves' steps: 5 %.
        tolerance=0.05,
        sources=(_MONTGOLFIER, _FOOT, _STEPS),
        setting=_setting(_MONTGOLFIER_RAM),
    ),
    Case(
        key="wikipedia",
        unit="",
        # Wikipedia's 70 % of 20 %: 14 %; the page's 15.7 %.
        expected=lambda: 0.70 * 2.0 / 10.0,
        measured=lambda: engine.figures(_WIKIPEDIA).share,
        # Wikipedia's own range, 60 to 80 %, is 12 to 16 % here: a seventh either way.
        tolerance=1 / 7,
        sources=(_SHARE,),
        setting=_setting(_WIKIPEDIA),
    ),
)
