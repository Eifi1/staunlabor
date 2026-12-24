"""When an eye sees sharply, checked: where parallel light meets in Emsley's
eye; how much longer a short-sighted eye is a dioptre, against 88 eyes measured in
a scanner; the near point at thirty, against Duane's; the glass that stands in for
a contact lens; the disc a point becomes with half a dioptre missing; and the
front of the lens at three dioptres, against 22 people's.

The task's references were written from memory. Emsley's *Visual Optics* (1955)
and Atchison and Smith's *Optics of the Human Eye* are books and were not read:
Emsley's numbers come from course notes that print them, Hofstetter's formula of
1950 from Wikipedia. Duane's paper of 1922 lies at Europe PMC and at Zenodo, which
both turn automated readers away; they were left alone, and his 11 cm at thirty
is Wikipedia's. Strasburger's paper, Xiang's, and Atchison and Charman's were read
at Europe PMC; of Atchison and others 2004 and Anderson and others 2008 the abstracts.

What is measured is the engine's :func:`~staunlabor.domain.experiments.eye_accommodation.figures`
and :func:`~staunlabor.domain.experiments.eye_accommodation.at_glass_d`, the numbers
the page shows through its port (``simulate/eye.ts``, held to the engine by
``engine-cases.json``). The expected values are the sources' own.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eye_accommodation as engine

_EMSLEY = Source(
    cite="Devine Vision Tech, “Schematic eyes” (course notes in physiological optics), after H. H. Emsley, "
    "Visual Optics, vol. 1 (1955)",
    url="https://devinevisiontech.com/optometry-schematic-eyes-notes/",
    quote="The single refracting surface is located 1.67 mm behind the cornea (22.22 mm in front of the retina) and "
    "has a radius of curvature of 5.55 mm. The index of refraction of image space is 4/3 and, thus, the refracting "
    "surface has a refractive power of +60.00 D.",
)
_LONGER = Source(
    cite="D. A. Atchison and others, Eye shape in emmetropia and myopia, Invest. Ophthalmol. Vis. Sci. 45, 3380 "
    "(2004), abstract",
    url="https://doi.org/10.1167/iovs.04-0292",
    quote="With an increase in myopic refractive correction, myopic eyes became much larger in all three dimensions, "
    "but more so in length (0.35 mm/D, 95% confidence interval [CI] 0.28-0.40) than in height",
)
_VERTEX = Source(
    cite="Wikipedia, “Vertex distance”",
    url="https://en.wikipedia.org/wiki/Vertex_distance",
    quote="A patient has −8 D sphere contacts. What is the equivalent prescription for glasses? … "
    "F = 1/(1/F_c + x) = 1/(1/(−8) + 0.012) = −8.84 D",
)
_NEAR = Source(
    cite="Wikipedia, “Near point”, after A. Duane, Am. J. Ophthalmol. 5, 865 (1922)",
    url="https://en.wikipedia.org/wiki/Near_point",
    quote="A normal eye is considered to have a near point at about 11 cm (4.3 in) for a thirty year old.",
)
_HOFSTETTER = Source(
    cite="Wikipedia, “Accommodation (vertebrate eye)”, on H. W. Hofstetter 1950",
    url="https://en.wikipedia.org/wiki/Accommodation_(vertebrate_eye)",
    quote="The average amplitude of accommodation, in diopters, for a patient of a given age was estimated by "
    "Hofstetter in 1950 to be 18.5 − (0.30 × patient age in years)",
)
_BLUR = Source(
    cite="H. Strasburger, M. Bach, S. P. Heinrich, Blur Unblurred — A Mini Tutorial, i-Perception 9 (2018)",
    url="https://doi.org/10.1177/2041669518765850",
    quote="Workplace progressive addition lenses, for example, with half a diopter undercorrection for far vision, "
    "would thus give a blur disk of approximately 0.1° = 6′ visual angle, disregarding other factors. … with pupil "
    "size set at 3.34 mm.",
)
_LENS = Source(
    cite="Y. Xiang and others, Quantitative analysis of internal components of the human crystalline lens during "
    "accommodation in adults, Sci. Rep. 11, 6688 (2021)",
    url="https://doi.org/10.1038/s41598-021-86007-6",
    quote="ALRC decreased on average 0.44 mm/D to accommodative stimuli, from 11.02 ± 1.72 mm to 9.75 ± 1.16 mm "
    "for − 3D, and to 8.38 ± 0.84 mm for − 6D",
)

#: A short-sighted eye for the length, and the one a contact lens of −8 dioptres suits.
_EXTRA = 1.5
_EIGHT = 8 * engine.LENGTH_MM / (engine.POWER_D - 8)


def _setting(**changed: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: an eye that fits, thirty years old, but for ``changed``."""
    return {
        "extra_mm": 0.0,
        "age": 30.0,
        "glass_d": 0.0,
        "book_m": 0.25,
        "pupil_mm": 4.0,
        "looks_at": engine.MOUNTAIN,
        **changed,
    }


def _figures(setting: dict[str, float | str]) -> engine.EyeFigures:
    return engine.figures(engine.Eye(**setting))  # type: ignore[arg-type]


_BLURRED = _setting(glass_d=0.5, pupil_mm=3.34)
_THIRD = _setting(book_m=1 / 3, looks_at=engine.BOOK)

CASES: tuple[Case, ...] = (
    Case(
        key="fits",
        unit="mm",
        expected=lambda: 22.22,
        measured=lambda: _figures(_setting()).mountain.focus_mm,
        # Printed to a hundredth: half of it.
        tolerance=2.3e-4,
        sources=(_EMSLEY,),
        setting=_setting(),
    ),
    Case(
        key="longer",
        unit="mm/dpt",
        expected=lambda: 0.35,
        # 1.5 mm longer asks for a glass of −3.97 dioptres: 0.378 mm each.
        measured=lambda: _EXTRA / -engine.at_glass_d(engine.refraction_d(_EXTRA)),
        # The upper end of the measurement's 95 % interval, 0.40.
        tolerance=0.143,
        sources=(_LONGER, _EMSLEY),
        setting=_setting(extra_mm=_EXTRA, glass_d=-4.0),
    ),
    Case(
        key="thirty",
        unit="cm",
        expected=lambda: 11.0,
        # 1/9.5 m = 10.5 cm.
        measured=lambda: 100 * (_figures(_setting()).near_m or 0.0),
        # "About 11 cm": half a centimetre.
        tolerance=0.0455,
        sources=(_NEAR, _HOFSTETTER),
        setting=_setting(book_m=0.11, looks_at=engine.BOOK),
    ),
    Case(
        key="glasses",
        unit="dpt",
        expected=lambda: -8.84,
        measured=lambda: engine.at_glass_d(engine.refraction_d(_EIGHT)),
        # −8.8496, printed cut off after two places: one of the last.
        tolerance=0.00114,
        sources=(_VERTEX,),
        setting=_setting(extra_mm=_EIGHT, glass_d=engine.at_glass_d(-8.0)),
    ),
    Case(
        key="blur",
        unit="′",
        expected=lambda: 6.0,
        measured=lambda: _figures(_BLURRED).mountain.blur_arcmin,
        # Printed to one minute of arc: half of it.
        tolerance=0.083,
        sources=(_BLUR,),
        setting=_BLURRED,
    ),
    Case(
        key="lens",
        unit="mm",
        expected=lambda: 9.75,
        # The curvature halfway between 1/11.02 and 1/8.38: 9.52 mm.
        measured=lambda: _figures(_THIRD).front_mm,
        # The standard error of 22 people's mean (23 were recruited, one left out), 1.16/√22 = 0.25 mm.
        tolerance=0.0253,
        sources=(_LENS,),
        setting=_THIRD,
    ),
)
