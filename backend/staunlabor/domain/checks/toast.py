"""The tumbling slice, checked: where a thin slab begins to slip and how fast it turns there, by the formulas Matthews and
Steinert found; the tilt at which one on a smooth edge comes free, against Borghi's own reckoning; two of the ten turning
rates Bacon, Heald and James filmed; and the overhang at which their board changes sides.

Read on 2026-12-25: Bacon, Heald and James's and Borghi's papers from the copies at gwern.net, Matthews's from the
scan at fermatslibrary.com. Steinert's article was not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tumbling_toast as engine

_BACON = "M. E. Bacon, G. Heald, M. James, “A closer look at tumbling toast”, Am. J. Phys. 69, 38 (2001)"
_BACON_URL = "https://gwern.net/doc/science/2001-bacon.pdf"

_THIN = Source(
    cite=f"{_BACON}, §II, eqs. (14) and (15)",
    url=_BACON_URL,
    quote="α̇² = (6g δ₀ sin α)/(a² + 3δ₀²), (14)  F_f/F_N = (1 + 9 δ₀²/a²) tan α. (15)  The toast begins to slip when "
    "F_f/F_N becomes equal to the coefficient of static friction.",
)
_FRICTION = Source(
    cite=f"{_BACON}, §III",
    url=_BACON_URL,
    quote="Repeated measurement of α_c yielded a value for μ_s = 0.32 ± 0.02. … the value of the coefficient of kinetic "
    "friction was determined to be μ_k = 0.24 ± 0.02.",
)
_RATES = Source(
    cite=f"{_BACON}, table I",
    url=_BACON_URL,
    quote="Overhang (cm) / Measured angular velocity (rad/s): 0.10 / 6.93 ± 0.26 … 1.10 / 11.57 ± 0.37",
)
_RANGES = Source(
    cite=f"{_BACON}, abstract",
    url=_BACON_URL,
    quote="the board, tumbling from a standard table of height 76 cm, will land butter-side down (neglecting any "
    "bounce!) for two ranges of overhang (δ₀). … For our board (length 10.2 cm) the approximate ranges of overhang are "
    "0–0.8 and 2.7–5.1 cm.",
)
_QUARTERS = Source(
    cite=f"{_BACON}, §V",
    url=_BACON_URL,
    quote="The board will land butter-side down for 90° < α_T < 270°; otherwise it will land butter-side up.",
)
_BORGHI = Source(
    cite="R. Borghi, “On the tumbling toast problem”, Eur. J. Phys. 33, 1407 (2012), §2.1, figs. 3 and 4",
    url="https://gwern.net/doc/science/2012-borghi.pdf",
    quote="consider the case of L = 102 mm and d = 100 mm. … Friction is totally absent. … Graphical solution of equation "
    "(16) for the case of figure 3. φ_d ≃ 0.713 rad.",
)

#: The sources' numbers, written out again by hand.
_G = 9.80665
_A = 0.051
_MU = 0.32
#: The thin slab's overhang, m.
_OUT = 0.01


def _slip_rad() -> float:
    """Equation 15 turned round: the tilt at which the friction is ``μ_s`` times the push."""
    return math.atan(_MU / (1 + 9 * _OUT**2 / _A**2))


def _setting(**values: float) -> dict[str, float | str]:
    """Bacon's board at 76 cm, let go without a push, and what the case changes."""
    out: dict[str, float | str] = {
        "overhang_cm": 0.5,
        "push_m_s": 0.0,
        "height_cm": 76.0,
        "length_cm": 10.2,
        "thick_cm": 1.3,
        "grip": 0.32,
        "slide": 0.24,
    }
    out.update(values)
    return out


_THIN_SLAB = engine.Toast(overhang_cm=1.0, thick_cm=0.0)
_SMOOTH = engine.Toast(overhang_cm=1.0, thick_cm=0.0, grip=0.0, slide=0.0)

CASES: tuple[Case, ...] = (
    Case(
        key="slip",
        unit="°",
        # arctan(0.32/(1 + 9·(1/5.1)²)) = 13.37°.
        expected=lambda: math.degrees(_slip_rad()),
        measured=lambda: math.degrees(engine.fall(_THIN_SLAB).slip_tilt or 0.0),
        # The time loop against a closed form.
        tolerance=1e-6,
        sources=(_THIN, _FRICTION),
        setting=_setting(overhang_cm=1.0, thick_cm=0.0),
    ),
    Case(
        key="rate",
        unit="rad/s",
        # √(6·9.80665·0.01·sin 13.37°/(0.051² + 3·0.01²)) = 6.85 rad/s.
        expected=lambda: math.sqrt(6 * _G * _OUT * math.sin(_slip_rad()) / (_A**2 + 3 * _OUT**2)),
        measured=lambda: engine.fall(_THIN_SLAB).slip_spin or 0.0,
        tolerance=1e-6,
        sources=(_THIN, _FRICTION),
        setting=_setting(overhang_cm=1.0, thick_cm=0.0),
    ),
    Case(
        key="smooth",
        unit="rad",
        # The text's "100 mm" is a slip for 10 mm: his figure 3 starts at r/a = 0.34, which is 10 mm over 29.4 mm.
        expected=lambda: 0.713,
        measured=lambda: engine.fall(_SMOOTH).moments[-1].tilt,
        # The source rounds to three digits: 0.0005 of 0.713.
        tolerance=0.001,
        sources=(_BORGHI,),
        setting=_setting(overhang_cm=1.0, thick_cm=0.0, grip=0.0, slide=0.0),
    ),
    Case(
        key="filmed_little",
        unit="rad/s",
        expected=lambda: 6.93,
        measured=lambda: engine.fall(engine.Toast(overhang_cm=0.1)).moments[-1].spin,
        # The measurement's own ± 0.26.
        tolerance=0.26 / 6.93,
        sources=(_RATES, _FRICTION),
        setting=_setting(overhang_cm=0.1),
    ),
    Case(
        key="filmed_more",
        unit="rad/s",
        expected=lambda: 11.57,
        measured=lambda: engine.fall(engine.Toast(overhang_cm=1.1)).moments[-1].spin,
        # The measurement's own ± 0.37.
        tolerance=0.37 / 11.57,
        sources=(_RATES, _FRICTION),
        setting=_setting(overhang_cm=1.1),
    ),
    Case(
        key="changes_sides",
        unit="°",
        # The first range ends at 0.8 cm: there the board has made three quarters of a turn.
        expected=lambda: 270.0,
        measured=lambda: math.degrees(engine.fall(engine.Toast(overhang_cm=0.8)).turn),
        # "Approximate" ranges: this model reaches 270° at 0.91 cm, 0.8 cm falls 2.2 % short.
        tolerance=0.03,
        sources=(_RANGES, _QUARTERS),
        setting=_setting(overhang_cm=0.8),
    ),
)
