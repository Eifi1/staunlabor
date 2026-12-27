"""The ball of sparks, checked: the stars' speed, worked out from how wide the balls are, against Shimizu's own from photographs; the
air's pull against his; a star shot straight up against the one Ooki et al. filmed; and the ball without air, whose width, fall and
drift follow from the throw's two formulas.

That the ball comes out as wide as the table says is **not** a case: the speed was chosen so.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import firework_shell as engine

_SHIMIZU = (
    "T. Shimizu, “Conditions for Designing Japanese Fire-Display-Shells of Chrythanthemum Type”, "
    "J. Industrial Explosives Society Japan 18, 123 (1957), English summary"
)
_SHIMIZU_URL = "https://www.jes.or.jp/mag/stem/Vol.18/documents/Vol.18,No.2,p.123-134.pdf"

_SPEED = Source(
    cite=f"{_SHIMIZU}, p. 134",
    url=_SHIMIZU_URL,
    quote="Calculated initial velocities of stars are 50~130 meters per second.",
)
_PULL = Source(
    cite=f"{_SHIMIZU}, p. 134",
    url=_SHIMIZU_URL,
    quote="where V is initial velocity of the star, k is a constant equal to 0.366, determined by air resistance",
)
_SHOT = Source(
    cite="Y. Ooki, D. Ding, M. Higaki, T. Yoshida, “Burning and air resistance of fireworks stars”, "
    "Sci. Tech. Energetic Materials 67, 43 (2006), p. 47 and figure 7",
    url="https://jes.or.jp/mag/stem/Vol.67/documents/Vol.67,No.1,p.43-47.pdf",
    quote="Assuming CD of 0.0, 0.3, 0.5 and 0.7, the height of the star was calculated for time and plotted in Fig. 7. In this "
    "case, CD = 0.5 was best fit to the observed value.",
)
_THROW = Source(
    cite="Wikipedia, “Projectile motion”, §Displacement",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="Consider the equations, x(t) = v0 t cos(θ) and y(t) = v0 t sin(θ) − ½gt²",
)

#: The start of the page: size 5, 97 m/s, 1.9 s.
_START = {"shell": "5", "speed_m_s": 97.0, "scatter": 0.0, "drift_m_s": 0.0}
_FREE = engine.Burst(air=False)


def _shot_m() -> float:
    """How high the star of the paper's shot climbs: 8.48 g, 22.0 mm, 91 m/s straight up, for the 4.3 s it was seen."""
    k = engine.drag_per_m(8.48, 22.0)
    return max(up for _, up, _, _ in engine.fly(k, (0.0, 91.0, 0.0), 4.3))


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        # The middle of 50 to 130, this page's own: the source gives no single value. A star that shrank to nothing would need
        # 141 m/s and fall outside.
        expected=lambda: 90.0,
        measured=lambda: engine.fitting_speed("5"),
        # The source gives a range over many charges; its ends lie 44 % from the middle.
        tolerance=0.44,
        sources=(_SPEED,),
        setting={**_START, "air": 1.0},
    ),
    Case(
        key="pull",
        unit="kg/m³",
        expected=lambda: 0.366,
        measured=lambda: engine.AIR_KG_M3 * engine.DRAG / 2,
        # Two measurements, half a century apart, of different stars.
        tolerance=0.2,
        sources=(_PULL,),
        setting={**_START, "air": 1.0},
    ),
    Case(
        key="shot",
        unit="m",
        # Read off the figure's squares at their highest, to some 2 m.
        expected=lambda: 90.0,
        measured=_shot_m,
        tolerance=0.05,
        sources=(_SHOT,),
        setting={**_START, "speed_m_s": 91.0, "air": 1.0},
    ),
    Case(
        key="width",
        unit="m",
        # 97 m/s to each side for 1.9 s.
        expected=lambda: 2 * 97 * 1.9,
        measured=lambda: engine.figures(_FREE).width_m,
        # The same sum by the steps.
        tolerance=1e-9,
        sources=(_THROW,),
        derived=True,
        setting={**_START, "air": 0.0},
    ),
    Case(
        key="fall",
        unit="m",
        # ½ · 9.8 m/s² · (1.9 s)².
        expected=lambda: 9.8 * 1.9**2 / 2,
        measured=lambda: engine.figures(_FREE).fall_m,
        tolerance=1e-9,
        sources=(_THROW,),
        derived=True,
        setting={**_START, "air": 0.0},
    ),
    Case(
        key="drift",
        unit="m",
        # 30 m/s for 1.9 s.
        expected=lambda: 30 * 1.9,
        measured=lambda: engine.figures(engine.Burst(drift_m_s=30.0, air=False)).drift_m,
        tolerance=1e-9,
        sources=(_THROW,),
        derived=True,
        setting={**_START, "drift_m_s": 30.0, "air": 0.0},
    ),
)
