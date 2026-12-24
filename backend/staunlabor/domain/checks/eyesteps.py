"""How chance makes an eye, checked: Nilsson and Pelger's number of generations and the change a generation brings, as
others report them; the light a narrower field of view costs, against Nilsson's own figure; where the finished lens
ends up, against the fishes'; and, derived, the end every run comes to and the odds of getting there in one go.

The paper itself is not open. Its passage on the change a generation brings is quoted by a critic of it, whose verdict
is not used here. There is no time loop on the server: the page draws the browser port (``simulate/eyesteps.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eye_evolution as engine

_PAPER = "“A pessimistic estimate of the time required for an eye to evolve”, Proc. R. Soc. B 256 (1994), 53–58"
_STEPS = Source(
    cite="Stanford University, “Wheye, Windows on Evolution”, on the work at Lund University",
    url="https://web.stanford.edu/group/stanfordbirds/SAN/Darwin/T/html/Wheye/Wheye1.html",
    quote="the development of the camera-like eye from a light-sensitive patch might require roughly 1,829 steps "
    "(each involving no more than one percent change) and only 364,000 years.",
)
_YEARS = Source(
    cite="E. Yong, “Inside the Eye: Nature’s Most Exquisite Creation”, National Geographic, February 2016",
    url="https://www.nationalgeographic.com/magazine/article/evolution-of-eyes",
    quote="With each yearlong generation, it becomes a little thicker. … Even under the most pessimistic conditions, "
    "with the eye improving by just 0.005 percent each generation, it takes just 364,000 years for the simple sheet to "
    "become a fully functioning camera-like organ.",
)
_ABSTRACT = Source(
    cite=f"D.-E. Nilsson and S. Pelger, {_PAPER}, the abstract",
    url="https://europepmc.org/article/MED/8008757",
    quote="If selection constantly favours an increase in the amount of detectable spatial information, a "
    "light-sensitive patch will gradually turn into a focused lens eye through continuous small improvements of "
    "design.",
)
_RESPONSE = Source(
    cite=f"D.-E. Nilsson and S. Pelger, {_PAPER}, p. 57, as quoted by a critic on “Evolution under the microscope”",
    url="https://evolutionunderthemicroscope.com/eyes02.html",
    quote="For our estimate we have chosen h2 = 0.50, which is a common value for heritability, while deliberately low "
    "values were chosen for both i (0.01) and V (0.01) … which means that the small variation and weak selection cause "
    "a change of only 0.005% per generation.",
)
_CUP = Source(
    cite="D.-E. Nilsson, “The evolution of eyes and visually guided behaviour”, Phil. Trans. R. Soc. B 364 (2009), "
    "2833–2847",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2781862/",
    quote="Going from the 180° fields of the larval eye of Platynereis dumerilii … to a 25° degree field in a small "
    "pigment-cup eye … involves a 42 times reduction in photon detection rate.",
)
_FISH = Source(
    cite="D.-E. Nilsson, E. Warrant and S. Johnsen, “Computational visual ecology in the pelagic realm”, Phil. Trans. "
    "R. Soc. B 369 (2014), 20130038",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3886326/",
    quote="We know that aquatic camera eyes typically have focal lengths of 2.55 lens radii (Matthiessen's ratio, M ).",
)
_LENSLESS = Source(
    cite="Wikipedia, “Evolution of the eye”, §Lens formation and diversification",
    url="https://en.wikipedia.org/wiki/Evolution_of_the_eye",
    quote="In a lensless eye, the light emanating from a distant point hits the back of the eye with about the same "
    "size as the eye's aperture. With the addition of a lens this incoming light is concentrated on a smaller surface "
    "area, without reducing the overall intensity of the stimulus.",
)
#: The page's start, and the eye every run of it ends with.
_START = engine.Setup()
_END = {"light_log10": 6.0, "lens": 1.0, "intensity": 0.01, "narrowed": 127, "strength": 100}


def _finest_by_hand() -> float:
    """The end's finest stripes from the formulas, the bend by Newton's steps instead of halving."""
    opening = 1.01**-127
    bend = 2.4
    for _ in range(20):
        bend -= (math.sin(bend) - opening * bend) / (math.cos(bend) - opening)
    depth = (1 - math.cos(bend)) / (2 * bend)
    spot = opening - depth / 1.275
    half = math.atan(math.sqrt(spot**2 + 0.005**2) / (2 * depth))
    photons = 1e6 * math.pi / 4 * opening**2 * 4 * math.pi * math.sin(half / 2) ** 2
    return math.degrees(2 * half) * math.pi / (2 * math.sqrt(math.log(2) * math.log(math.sqrt(photons))))


CASES: tuple[Case, ...] = (
    Case(
        key="generations",
        unit="",
        expected=lambda: 364_000.0,
        measured=lambda: engine.generations(engine.PAPER_STEPS, 0.01),
        # The sources round to whole thousands.
        tolerance=0.0014,
        sources=(_STEPS, _YEARS),
        setting={**_END},
    ),
    Case(
        key="response",
        unit="%",
        expected=lambda: 0.005,
        measured=lambda: 100 * engine.response(0.01),
        tolerance=1e-9,
        sources=(_RESPONSE,),
        setting={**_END, "narrowed": 0, "strength": 0},
    ),
    Case(
        key="cup",
        unit="",
        expected=lambda: 42.0,
        measured=lambda: engine.cone_sr(180) / engine.cone_sr(25),
        # The source's 42 is a whole number.
        tolerance=0.012,
        sources=(_CUP,),
        # 186 steps of narrowing: a field of 25° without a lens.
        setting={**_END, "lens": 0.0, "narrowed": 186, "strength": 0},
    ),
    Case(
        key="fish",
        unit="",
        expected=lambda: engine.MATTHIESSEN,
        measured=lambda: 2 * engine.look(_START, engine.route(_START)[-1]).depth / 1.01**-127,
        # The opening moves in steps of one per cent.
        tolerance=0.01,
        sources=(_FISH,),
        setting={**_END},
    ),
    Case(
        key="climb",
        unit="°",
        expected=_finest_by_hand,
        measured=lambda: engine.look(_START, engine.evolve(_START, 1, 1000).better).finest_deg or math.nan,
        tolerance=1e-6,
        sources=(_LENSLESS, _FISH),
        setting={**_END},
        derived=True,
    ),
    Case(
        key="odds",
        unit="",
        # 4 to the power of 227 has this many digits before the point, less one: its logarithm.
        expected=lambda: math.log10(4**227),
        measured=lambda: engine.odds_log10(_START, len(engine.route(_START)) - 1),
        tolerance=1e-6,
        sources=(_ABSTRACT,),
        setting={**_END},
        derived=True,
    ),
)
