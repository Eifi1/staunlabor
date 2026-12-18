"""The tablecloth trick, checked against the problem «Zaubertrick» of the
German selection for the International Physics Olympiad 2024 and its solution:
the least speed that keeps a vase on a round table (its eq. 1.9, and its 1.1 m/s
for a 30 cm table); that at this speed the vase stops at the table's edge
(its eq. 1.11 and its "d = R"); the vase's speed as it leaves the cloth (eq.
1.10); how far the page's plate slides at the page's start (eq. 1.11), on the
cloth's friction UCSB measured; the slowest pull the vase leaves the cloth at
(the solution's κ = 1); and the friction's impulse on the page's plate, the
momentum it leaves the cloth with (derived: a constant force's impulse is
the force times the time).

The task's references were written from memory: "a physics education paper on
the tablecloth trick (e.g. The Physics Teacher)". The Physics Teacher's notes
(Perez 1977, "The tablecloth pull", doi:10.1119/1.2339614; Hudson 1985,
"There's more to it than inertia", doi:10.1119/1.2341758; Haber-Schaim and
Dodge 1991, "There's more to it than friction", doi:10.1119/1.2958298) and
Vollmer and Möllmann's "The tablecloth pull revisited" (Physics Education 50,
2015, doi:10.1088/0031-9120/50/3/324) are behind paywalls and were not read
beyond their titles and abstract; the olympiad's solution states the model and
its formulas in full and is quoted instead. The task's "μ values from a table":
Wikipedia's table of friction coefficients has no cloth; UCSB's lecture
demonstration measured a plate on its tablecloth, μ_s = 0.19 and μ_k = 0.16.

There is no time loop: the page draws the browser port (``simulate/tablecloth.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the source's formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tablecloth as engine

_URL_IPHO = "https://www.scienceolympiaden.de/media/3284/download/zaubertrick_Lsg.pdf"
_CITE_IPHO = (
    "Auswahlwettbewerb zur Internationalen PhysikOlympiade, 4. Runde zur IPhO 2024, Aufgabe «Zaubertrick» "
    "(Aufgabengruppe der PhysikOlympiade, Stefan Petersen), Lösung, Stand 11. Juli 2025"
)

_SETUP = Source(
    cite=f"{_CITE_IPHO}, Aufgabe und Lösung 1.a",
    url=_URL_IPHO,
    quote="Ein ambitionierter Zauberlehrling zieht die Tischdecke schwungvoll, mit konstanter Geschwindigkeit v in "
    "radiale Richtung. … Die Reibungskräfte FD und FT , die beim Rutschen über die Tischdecke bzw. über den Tisch auf "
    "die Vase wirken, sind unabhängig von der Rutschgeschwindigkeit und gegeben durch: FD = µD m g und FT = −µT m g",
)
_LEAST = Source(
    cite=f"{_CITE_IPHO}, Lösung 1.b, Gl. (1.9)",
    url=_URL_IPHO,
    quote="Die Gleichung lässt sich durch Ausklammern von µT umschreiben zu dem Ergebnis vmin = (√(1 + µD/µT) + "
    "1/√(1 + µD/µT)) √(R µD g/2) = 1,1 m s−1 . Der Zahlenwert ergibt sich dabei durch Einsetzen der gegebenen Werte "
    "R = 30 cm, µD = 0,2, µT = 0,4 sowie g = 9,81 m s−2 .",
)
_EDGE = Source(
    cite=f"{_CITE_IPHO}, Lösung 1.c, Gl. (1.11)",
    url=_URL_IPHO,
    quote="Für die Gesamtrutschstrecke d der Vase bezüglich des Tisches folgt damit: d = (x + x′) R = v²Vase/(2g) "
    "(1/µD + 1/µT) = v²/(2g) (1 − √(1 − 2 µD g R/v²))² (1/µD + 1/µT) . (1.11) Für die minimale Geschwindigkeit (1.9) "
    "ergibt sich aus dem Ergebnis tatsächlich d = R.",
)
_SPEED = Source(
    cite=f"{_CITE_IPHO}, Lösung 1.c, Gl. (1.10)",
    url=_URL_IPHO,
    quote="Die Geschwindigkeit, die die Vase maximal erreicht, ist ihre Geschwindigkeit in dem Moment, in dem sie "
    "von der Tischdecke rutscht. Mit (1.6) ergibt sich diese zu vVase = µD g t = v (1 − √(1 − 2 µD g R/v²))",
)
_KAPPA = Source(
    cite=f"{_CITE_IPHO}, Lösung 1.b, Gl. (1.6) and footnote 2",
    url=_URL_IPHO,
    quote="κ ist das Verhältnis der Geschwindigkeit der Tischdecke zu der Geschwindigkeit, die die Vase erreichen "
    "würde, wenn Sie von der Mitte aus über den gesamten Tischradius mit der Beschleunigung µD g beschleunigt werden "
    "würde. … Eine reelle Lösung für x und t existiert, sofern der Radikand nicht negativ ist, also wenn κ ≥ 1. … "
    "[Fussnote 2:] Dann wäre nämlich ½ m v²Vase = µD m g R und damit vVase = √(2 µD g R).",
)
_KINEMATICS = Source(
    cite=f"{_CITE_IPHO}, Lösung 1.b, Gl. (1.3)",
    url=_URL_IPHO,
    quote="Die Tischdecke wurde in dieser Zeit eine Strecke (1+x) R mit der konstanten Geschwindigkeit v gezogen. Die "
    "Vase hat in dieser Zeit eine Strecke x R in gleichförmig beschleunigter Bewegung mit der Beschleunigung µD g "
    "zurückgelegt. Es müssen daher die beiden folgenden Bedingungen erfüllt sein: v t = (1 + x) R sowie "
    "½ µD g t² = x R .",
)
_UCSB = Source(
    cite="UC Santa Barbara Physics Lecture Demonstrations, 12.12 “Tablecloth”",
    url="https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/12.12.html",
    quote="A rough measurement with the (melamine?) plate and the tablecloth gives μ_s = 0.19 and μ_k = 0.16. … The "
    "normal force on the plate was about 73.2 N, and the force to break static friction and that to maintain sliding "
    "were, approximately, 13.7 N and 11.85 N, respectively. … Coefficients for the glass and silverware are probably "
    "not much different from these.",
)
_KINETIC = Source(
    cite="Wikipedia, “Friction”, §Kinetic friction and §Laws of dry friction",
    url="https://en.wikipedia.org/wiki/Friction",
    quote="The friction force between two surfaces after sliding begins is the product of the coefficient of kinetic "
    "friction and the normal force: F_k = μ_k F_n. … Coulomb's law of friction (after Charles-Augustin de Coulomb): "
    "Kinetic friction is independent of the sliding velocity.",
)
_IMPULSE = Source(
    cite="Wikipedia, “Impulse (physics)”, §Constant mass",
    url="https://en.wikipedia.org/wiki/Impulse_(physics)",
    quote="As a result of the previous result, an impulse may also be regarded as the change in momentum of an object "
    "to which a resultant force is applied. The impulse may be expressed in a simpler form when the mass is constant: "
    "J = ∫ F dt = Δp = m v₂ − m v₁",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.80665
#: The olympiad's table: 30 cm in radius, the vase in its middle; its frictions.
_R = 0.3
_MU_D = 0.2
_MU_T = 0.4
#: The page's table: the plate 40 cm from the cloth's far edge and from the
#: table's edge, UCSB's cloth, the assumed table, the start's pull, the plate's 0.6 kg.
_PAGE_R = 0.4
_PAGE_MU_D = 0.16
_PAGE_MU_T = 0.4
_PAGE_V = 1.5
_PLATE_KG = 0.6
#: The pull the olympiad's vase is checked at for its speed off the cloth.
_PULL = 2.0


def _least() -> float:
    """The source's eq. (1.9): ``(√(1 + μD/μT) + 1/√(1 + μD/μT))·√(R·μD·g/2)``."""
    k = math.sqrt(1 + _MU_D / _MU_T)
    return (k + 1 / k) * math.sqrt(_R * _MU_D * _G / 2)


def _vase(v: float, r: float, mu_d: float) -> float:
    """The source's eq. (1.10): ``v·(1 − √(1 − 2·μD·g·R/v²))``."""
    return v * (1 - math.sqrt(1 - 2 * mu_d * _G * r / (v * v)))


def _slide(v: float, r: float, mu_d: float, mu_t: float) -> float:
    """The source's eq. (1.11): ``v²Vase/(2g)·(1/μD + 1/μT)``."""
    return _vase(v, r, mu_d) ** 2 / (2 * _G) * (1 / mu_d + 1 / mu_t)


def _olympiad(speed: float) -> engine.Tablecloth:
    return engine.Tablecloth(speed_m_s=speed, cloth_mu=_MU_D, table_mu=_MU_T, behind_m=_R, edge_m=_R)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the olympiad's table (a vase in the
    middle of a 30 cm round table, μD = 0.2, μT = 0.4) and the page's plate, and
    what the case changes."""
    out: dict[str, float | str] = {
        "speed_m_s": _PULL,
        "cloth_mu": _MU_D,
        "table_mu": _MU_T,
        "behind_m": _R,
        "edge_m": _R,
        "dish": "plate",
    }
    out.update(values)
    return out


_PAGE_SETTING = _setting(speed_m_s=_PAGE_V, cloth_mu=_PAGE_MU_D, table_mu=_PAGE_MU_T, behind_m=_PAGE_R, edge_m=_PAGE_R)


def _page() -> engine.Tablecloth:
    return engine.Tablecloth(
        speed_m_s=_PAGE_V, cloth_mu=_PAGE_MU_D, table_mu=_PAGE_MU_T, behind_m=_PAGE_R, edge_m=_PAGE_R, dish="plate"
    )


def _impulse() -> float:
    """The friction ``μD·m·g`` (Wikipedia's ``F_k = μ_k·F_n``) times the time the
    cloth slips under the plate, ``v·t − ½·μD·g·t² = L`` solved by the school
    formula, its smaller root (the source's eq. 1.3)."""
    a = _PAGE_MU_D * _G
    t = (_PAGE_V - math.sqrt(_PAGE_V**2 - 2 * a * _PAGE_R)) / a
    return _PAGE_MU_D * _PLATE_KG * _G * t


CASES: tuple[Case, ...] = (
    Case(
        key="least_speed",
        unit="m/s",
        # (√1.5 + 1/√1.5)·√(0.3 · 0.2 · 9.80665/2) = 2.04124 · 0.54240 = 1.1072 m/s: the source's 1.1 m/s.
        expected=_least,
        measured=lambda: engine.figures(_olympiad(_PULL)).stay_m_s,
        # The same closed form by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_LEAST, _SETUP),
        setting=_setting(speed_m_s=round(_least(), 4)),
    ),
    Case(
        key="at_edge",
        unit="m",
        # Pulled at the source's least speed, the vase slides 30 cm in all: it stops at the table's edge.
        expected=lambda: _R,
        measured=lambda: float(engine.figures(_olympiad(_least())).slide_m or math.nan),
        # The engine's way, phase by phase, against the source's d = R: rounding only.
        tolerance=1e-9,
        sources=(_EDGE, _LEAST),
        setting=_setting(speed_m_s=round(_least(), 4)),
    ),
    Case(
        key="off_speed",
        unit="m/s",
        # 2 · (1 − √(1 − 2 · 0.2 · 9.80665 · 0.3/4)) = 0.3198 m/s as the cloth's edge passes under the vase.
        expected=lambda: _vase(_PULL, _R, _MU_D),
        measured=lambda: float(engine.figures(_olympiad(_PULL)).off_m_s or math.nan),
        # The engine's root, written to lose no digits on a fast pull, against the source's: rounding only.
        tolerance=1e-9,
        sources=(_SPEED, _KINEMATICS),
        setting=_setting(),
    ),
    Case(
        key="slide",
        unit="m",
        # The page's start: v = 1.5 m/s, L = D = 0.4 m, μD = 0.16, μT = 0.4: u = 0.5026 m/s, d = 11.27 cm.
        expected=lambda: _slide(_PAGE_V, _PAGE_R, _PAGE_MU_D, _PAGE_MU_T),
        measured=lambda: float(engine.figures(_page()).slide_m or math.nan),
        tolerance=1e-9,
        sources=(_EDGE, _UCSB),
        setting=_PAGE_SETTING,
    ),
    Case(
        key="leave_speed",
        unit="m/s",
        # √(2 · 0.2 · 9.80665 · 0.3) = 1.0848 m/s: slower, the vase is as fast as the cloth before its edge passes.
        expected=lambda: math.sqrt(2 * _MU_D * _G * _R),
        measured=lambda: engine.figures(_olympiad(_PULL)).leave_m_s,
        tolerance=1e-12,
        sources=(_KAPPA,),
        setting=_setting(speed_m_s=1.09),
    ),
    Case(
        key="impulse",
        unit="N·s",
        # 0.16 · 0.6 kg · 9.80665 m/s² = 0.9414 N for 0.3203 s: 0.3016 N·s, the plate's 0.6 kg at 0.5026 m/s.
        expected=_impulse,
        measured=lambda: engine.figures(_page()).impulse_n_s,
        # The school formula's root against the engine's: rounding only.
        tolerance=1e-9,
        sources=(_IMPULSE, _KINETIC, _KINEMATICS, _UCSB),
        derived=True,
        setting=_PAGE_SETTING,
    ),
)
