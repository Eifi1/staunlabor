"""The wagon on the hump, checked: the speed of both wagons after the touch and the energy it leaves in the buffers (English Wikipedia's two
formulas); and, derived, the speed at the foot of the hump, the speed at which the brake must let go, how fast a wagon may touch before the
buffers are full, and what a touch at 12 km/h brings."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import railway_shunting as engine

_INELASTIC = "https://en.wikipedia.org/wiki/Inelastic_collision"
_STICK = Source(
    cite="Wikipedia, “Inelastic collision”, Perfectly inelastic collision, v = (m_a u_a + m_b u_b)/(m_a + m_b)",
    url=_INELASTIC,
    quote="In a perfectly inelastic collision, i.e., a zero coefficient of restitution, the colliding particles stick together.",
)
_LOST = Source(
    cite="Wikipedia, “Inelastic collision”, Perfectly inelastic collision, ΔKE = ½ μ u_rel²",
    url=_INELASTIC,
    quote="where μ is the reduced mass and urel is the relative velocity of the bodies before collision.",
)
_WALK = Source(
    cite="Patent application DE 102005012814 A1, “Steuerung für Zugbildung in Ablaufanlagen”, description",
    url="https://patents.google.com/patent/DE102005012814A1/de",
    quote="andererseits dürfen sie beim Anstoß mit bereits auf dem entsprechenden Richtungsgleis befindlichen Wagen eine "
    "Geschwindigkeit von 1,5 m/s nicht überschreiten.",
)
_HUMP = Source(
    cite="M. Kache, “Musterlösungen der Rechenübungen zur Vorlesung Fahrdynamik/Bahnfahrzeuge”, TU Dresden (2019), exercise 6, "
    "v = √(2·g·Δh/ξ)",
    url="https://bildungsportal.sachsen.de/opal/oer/3Q8i4W0EOsNU",
    quote="Epot → Ekin",
)
_RESISTANCE = Source(
    cite="M. Kache, “Lehrbrief Fahrdynamik (Teil 02)”, TU Dresden (2020), Section 4.3, on S. Lukaszewicz's tests in Sweden",
    url="https://bildungsportal.sachsen.de/opal/oer/13ArGe3SZ__6U",
    quote="Grundwiderstand der vollbeladenen Wagen mit fWF0 ≈ 0,0010 am geringsten war",
)
_BUFFERS = Source(
    cite="OTIF, Joint Coordinating Group of Experts, INF. 1, “Danger of overriding of buffers in the railway sector” (5 August 2019), no. 3",
    url="https://otif.org/fileadmin/new/2-Activities/2D-Dangerous-Goods/2Dg2_workingdoc_JCGE/JCGE_INF_1_TE22_TE25.pdf",
    quote="These buffers have a minimum energy absorption capacity of 30 kJ per buffer (60 kJ per end of the wagon).",
)
_HARD = Source(
    cite="Allgemeiner Vertrag für die Verwendung von Güterwagen (AVV), Anlage 10 (2023), “Außergewöhnlicher Auflaufstoß”",
    url="https://gcubureau.org/wp-content/uploads/Contract/2023/20230101_A10_DE.pdf",
    quote="Wenn ein Güterwagen einen außergewöhnlichen Auflaufstoß erhalten hat, ist davon auszugehen, dass die "
    "Auflaufgeschwindigkeit größer als 12 km/h betrug.",
)

#: What 300 m of track take from the square of the speed at one thousandth of the weight, m²/s².
_LOSS = 2 * 9.81 * 0.001 * 300
_RIGHT = engine.Setup(release_m_s=math.sqrt(1.5**2 + _LOSS))
_TWELVE = engine.Setup(release_m_s=math.sqrt((12 / 3.6) ** 2 + _LOSS))
_FULL = engine.Setup(release_m_s=math.sqrt(6 + _LOSS))


def _release_for(touch_m_s: float) -> float:
    """The brake's speed at which the page's wagon touches at ``touch_m_s``, by halving on the run itself."""
    low, high = 2.5, 5.5
    for _ in range(60):
        middle = (low + high) / 2
        if engine.figures(engine.Setup(release_m_s=middle)).touch_m_s < touch_m_s:
            low = middle
        else:
            high = middle
    return (low + high) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="together",
        unit="m/s",
        expected=lambda: 80 * 1.5 / 160,
        # Just after the touch, read off the run.
        measured=lambda: engine.at(_RIGHT, engine.figures(_RIGHT).touch_s + 1e-9).speed_m_s,
        tolerance=1e-6,
        sources=(_STICK, _WALK),
        setting=dict(asdict(_RIGHT)),
    ),
    Case(
        key="buffers",
        unit="kJ",
        expected=lambda: 0.5 * 40 * 1.5**2,
        measured=lambda: engine.figures(_RIGHT).buffers_kj,
        tolerance=1e-9,
        sources=(_LOST,),
        setting=dict(asdict(_RIGHT)),
    ),
    Case(
        key="foot",
        unit="m/s",
        # Two metres down, a thousandth of 80 m of way lost.
        expected=lambda: math.sqrt(2 * 9.81 * (2 - 0.08)),
        measured=lambda: engine.figures(_RIGHT).entry_m_s,
        tolerance=1e-9,
        sources=(_HUMP, _RESISTANCE),
        setting=dict(asdict(_RIGHT)),
        derived=True,
    ),
    Case(
        key="release",
        unit="m/s",
        expected=lambda: math.sqrt(1.5**2 + _LOSS),
        measured=lambda: _release_for(1.5),
        tolerance=1e-9,
        sources=(_WALK, _RESISTANCE),
        setting=dict(asdict(_RIGHT)),
        derived=True,
    ),
    Case(
        key="full",
        unit="m/s",
        expected=lambda: math.sqrt(2 * 4 * 30 / 40),
        measured=lambda: engine.figures(_FULL).most_m_s,
        tolerance=1e-9,
        sources=(_BUFFERS, _LOST),
        setting=dict(asdict(_FULL)),
        derived=True,
    ),
    Case(
        key="twelve",
        unit="kJ",
        expected=lambda: 0.5 * 40 * (12 / 3.6) ** 2,
        measured=lambda: engine.figures(_TWELVE).buffers_kj,
        tolerance=1e-9,
        sources=(_HARD, _LOST),
        setting=dict(asdict(_TWELVE)),
        derived=True,
    ),
)
