"""Why a brilliant sparkles, checked: the critical angle, the stone's height, the way of a vertical ray and the lamp at which light begins to
leak, against Marcel Tolkowsky's *Diamond Design* (1919) in Jasper Paulsen's web edition; and how far red and violet part, derived.

Tolkowsky worked with a ruler's angles and a slide rule's sines: he rounds to minutes, to whole degrees and to a tenth of a per cent, and the
tolerances are his roundings. The two angles he gives for light from every direction, 48° 52' and 43° 43', are no cases: no single ray of the
page shows them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import brilliant_cut as engine

_BOOK = "https://www.folds.net/diamond_design/"
_CITE = "M. Tolkowsky, Diamond Design (London 1919), web edition edited by J. Paulsen (2001)"

_DATA = Source(
    cite=f"{_CITE}, “Data”",
    url=_BOOK,
    quote="Index of refraction : n = 2.417 (for a sodium light) dispersion : delta = 0.044 critical angle : i' = 24° 26' (Eq. 7)",
)
_BEST = Source(
    cite=f"{_CITE}, “Best Proportions of a Brilliant”",
    url=_BOOK,
    quote="We have thus as best section of a brilliant one as given in fig. 35 , A B C D E, where alpha = 40° 45' beta = 34° 30'",
)
_HEIGHT = Source(
    cite=f"{_CITE}, table II, the column “Theory”: the whole height M C, in per cent of the width A B",
    url=_BOOK,
    quote="M C 58.7 61.4 55.4 58.5 60 = 58.9 vs. 59.3",
)
_WIKI = Source(
    cite="Wikipedia, “Brilliant (diamond cut)”",
    url="https://en.wikipedia.org/wiki/Brilliant_(diamond_cut)",
    quote="The ideal proportions are 100% diameter, 53% table, 43.1% pavilion and 16.2% crown.",
)
_SECOND = Source(
    cite=f"{_CITE}, “Refraction”; i is the angle to the facet, not to its normal",
    url=_BOOK,
    quote="therefore (90° - alpha ) + i + 180° - 2 * alpha = 180° or i = 3 * alpha - 90°",
)
_OUT = Source(
    cite=f"{_CITE}, “Refraction”",
    url=_BOOK,
    quote="For maximum brilliancy, therefore, the angle of refraction should be 45°.",
)
_OUT_ANGLE = Source(
    cite=f"{_CITE}, equation 14",
    url=_BOOK,
    quote="4 * alpha = 180° - 17° = 163° alpha = 40° 45' (Eq. 14)",
)
_LEAK = Source(
    cite=f"{_CITE}, on the leakage at 40° 45', and the editor's note there",
    url=_BOOK,
    quote="The angle where leakage begins is inclined at 24° 26' to the pavilion",
)
_LEAK_EDITOR = Source(
    cite=f"{_CITE}, the editor on the lamp's angle",
    url=_BOOK,
    quote="Editor's note 9 shows Tolkowsky made a rounding error. The correct angle is 42¾°.",
)
_LINES = Source(
    cite="Wikipedia, “Dispersion (optics)”, §In gemology",
    url="https://en.wikipedia.org/wiki/Dispersion_(optics)",
    quote="dispersion is the difference in the refractive index of a material at the B and G (686.7 nm and 430.8 nm) or C and F (656.3 nm and "
    "486.1 nm) Fraunhofer wavelengths",
)

#: 24° 26', Tolkowsky's critical angle of diamond.
_CRITICAL_DEG = 24 + 26 / 60


def _spread_by_hand() -> float:
    """Red and violet arrive at the table at 17°, each leaves by its own index: ``n(λ)`` through 2.417 at 589.3 nm, 0.044 between B and G."""
    red, sodium, violet = (1 / nm**2 for nm in (686.7, 589.3, 430.8))
    share = (violet - sodium) / (violet - red)
    most = 2.417 + 0.044 * share
    inside = math.sin(math.radians(17))
    return math.degrees(math.asin(most * inside) - math.asin((most - 0.044) * inside))


def _spread(setup: engine.Setup) -> float:
    spread = engine.figures(setup).spread_deg
    return 0.0 if spread is None else spread


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a diamond, Tolkowsky's angle, the lamp straight above, and what the case changes."""
    return {"pavilion_deg": 40.75, "light_deg": 0.0, "stone": "diamond", **values}


CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="°",
        expected=lambda: _CRITICAL_DEG,
        measured=lambda: engine.figures(engine.Setup()).critical_deg,
        # Rounded to a minute of arc.
        tolerance=5e-4,
        sources=(_DATA,),
        setting=_setting(),
    ),
    Case(
        key="height",
        unit="%",
        expected=lambda: 59.3,
        measured=lambda: engine.figures(engine.Setup()).height_pct,
        # The sum of two rounded parts, 43.1 and 16.2.
        tolerance=2e-3,
        sources=(_HEIGHT, _BEST, _WIKI),
        setting=_setting(),
    ),
    Case(
        key="second",
        unit="°",
        # To the facet 3·40.75° − 90° = 32.25°, to its normal the rest of the right angle.
        expected=lambda: 90 - (3 * 40.75 - 90),
        measured=lambda: engine.figures(engine.Setup()).second_deg,
        tolerance=1e-9,
        sources=(_SECOND,),
        setting=_setting(),
    ),
    Case(
        key="leaving",
        unit="°",
        expected=lambda: 45.0,
        measured=lambda: engine.figures(engine.Setup()).out_deg,
        # He rounds the angle inside, 17.01°, to 17°.
        tolerance=1e-3,
        sources=(_OUT, _OUT_ANGLE),
        setting=_setting(),
    ),
    Case(
        key="leak",
        unit="°",
        expected=lambda: _CRITICAL_DEG,
        measured=lambda: engine.figures(engine.Setup(light_deg=42.75)).first_deg,
        # The lamp's angle is given to a quarter of a degree, the critical one to a minute.
        tolerance=5e-4,
        sources=(_LEAK, _LEAK_EDITOR, _DATA),
        setting=_setting(light_deg=42.75),
    ),
    Case(
        key="spread",
        unit="°",
        expected=_spread_by_hand,
        measured=lambda: _spread(engine.Setup()),
        tolerance=1e-9,
        sources=(_DATA, _LINES, _OUT_ANGLE),
        derived=True,
        setting=_setting(),
    ),
)
