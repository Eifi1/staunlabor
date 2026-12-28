"""The skin as a screen, checked: how small a dot at rest is, how much of the skin all dots cover wide open, the skin's colour put together
from the printers' eight cases, how long an opening takes, and CIELAB's middle grey and its way from black to white.

Four are derived: their numbers are the sources' own (a widest dot, a growth, dots on a square millimetre, pictures of a film), the
way from them is worked by hand here, never taken from the engine. The two of CIELAB are the sources' values. No source gives the
colour of a skin of known openings, so none of the six says that the page's colours are an animal's.

No time loop: the page draws the browser port (``simulate/camouflage.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math
from dataclasses import asdict
from itertools import product

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cuttlefish_skin as engine

_SIZES = Source(
    cite="S. P. Hadjisolomou and others, “Quantifying the Speed of Chromatophore Activity at the Single-Organ Level in Response to a Visual "
    "Startle Stimulus in Living, Intact Squid”, Frontiers in Physiology 12, 675252, 2021, introduction",
    url="https://doi.org/10.3389/fphys.2021.675252",
    quote="Sepia (density: 35–50 mm–2; maximum diameter: 300 μm; Hanlon and Messenger, 1988)",
)
_GROWTH = Source(
    cite="L. F. Deravi and others, “The structure–function relationships of a natural nanoscale photonic device in cuttlefish chromatophores”, "
    "Journal of the Royal Society Interface 11, 20130942, 2014, abstract",
    url="https://doi.org/10.1098/rsif.2013.0942",
    quote="This process of adaptive coloration is enabled by the 500% change in chromatophore surface area during actuation.",
)
_BOOLEAN = Source(
    cite="Wikipedia, “Boolean model (probability theory)” (𝓑 is the union of the sets, A their mean area)",
    url="https://en.wikipedia.org/wiki/Boolean_model_(probability_theory)",
    quote="the mean density of 𝓑 equals 1 − exp(−λA)",
)
_DEMICHEL = Source(
    cite="I. Amidror and R. D. Hersch, “Neugebauer and Demichel: Dependence and Independence in n-Screen Superpositions for Colour Printing”, "
    "Color Research and Application 25, 267–277, 2000",
    url="https://lspwww.epfl.ch/publications/colour/naddaiinsfcp_00.pdf",
    quote="they require that the superposed screens be independent of each other, so that the percent area of dot overlap in the "
    "superposition be the product of the individual dot percent areas in the original halftone screens.",
)
_FILM = Source(
    cite="M. D. M. Renard and others, “Disentangling cephalopod chromatophores motor units with computer vision”, eLife 15, RP110074, 2026, "
    "results (filmed at 20 pictures a second)",
    url="https://doi.org/10.7554/eLife.110074",
    quote="Expansion events were spread on average over 4.41±1.91 frames vs. contractions, 5.90±3.50 frames.",
)
_FRAMES = Source(
    cite="The same, methods",
    url="https://doi.org/10.7554/eLife.110074",
    quote="Durations were expressed in frames, equivalent to milliseconds when converted at 20 frames per second (e.g., 50 ms per frame).",
)
_GREY = Source(
    cite="Wikipedia, “Middle gray”, the box at the top",
    url="https://en.wikipedia.org/wiki/Middle_gray",
    quote="50% CIELAB lightness (Y = 18.4%)",
)
_LAB = Source(
    cite="Wikipedia, “CIELAB color space”",
    url="https://en.wikipedia.org/wiki/CIELAB_color_space",
    quote="defines black at 0 and white at 100",
)

_REST = engine.Setup()
_OPEN = engine.Setup(100.0, 100.0, 100.0)
_GRAVEL = engine.Setup(100.0, 21.0, 71.0)


def _eight() -> float:
    """The red light of the gravel's skin, per cent: every case of dot or no dot, its share of the skin times what it throws back."""
    widest = math.pi * 0.15**2
    covers = [1 - math.exp(-n * widest * (1 + 5 * share) / 6) for n, share in ((11, 1.0), (11, 0.21), (20, 0.71))]
    total = 0.0
    for dots in product((False, True), repeat=3):
        case = 80.0
        for there, cover, lets in zip(dots, covers, (0.88, 0.72, 0.07), strict=True):
            case *= cover * lets if there else 1 - cover
        total += case
    return total


CASES: tuple[Case, ...] = (
    Case(
        key="small",
        unit="µm",
        # Six times the area is √6 times the width.
        expected=lambda: 300 / math.sqrt(6),
        measured=lambda: engine.figures(_REST).wide_um[0],
        tolerance=1e-9,
        sources=(_SIZES, _GROWTH),
        derived=True,
        setting=asdict(_REST),
    ),
    Case(
        key="crowded",
        unit="%",
        # 42 discs 0.3 mm across on a square millimetre: 2.97 times its area.
        expected=lambda: 100 * (1 - math.exp(-42 * math.pi * 0.15**2)),
        measured=lambda: 100 * engine.figures(_OPEN).covered,
        tolerance=1e-9,
        sources=(_SIZES, _BOOLEAN),
        derived=True,
        setting=asdict(_OPEN),
    ),
    Case(
        key="eight",
        unit="%",
        expected=_eight,
        measured=lambda: 100 * engine.figures(_GRAVEL).skin[0],
        tolerance=1e-9,
        sources=(_DEMICHEL, _BOOLEAN),
        derived=True,
        setting=asdict(_GRAVEL),
    ),
    Case(
        key="opening",
        unit="s",
        expected=lambda: 4.41 * 0.050,
        measured=lambda: engine.change_s(_REST, _OPEN),
        tolerance=1e-9,
        sources=(_FILM, _FRAMES),
        derived=True,
        setting=asdict(_REST),
    ),
    Case(
        key="grey",
        unit="",
        expected=lambda: 50.0,
        measured=lambda: engine.lab((0.184, 0.184, 0.184))[0],
        # The source rounds: 18.4 % for 18.42 %.
        tolerance=1e-3,
        sources=(_GREY,),
        setting=asdict(_GRAVEL),
    ),
    Case(
        key="black_white",
        unit="",
        expected=lambda: 100.0,
        measured=lambda: engine.difference((1.0, 1.0, 1.0), (0.0, 0.0, 0.0)),
        tolerance=1e-9,
        sources=(_LAB,),
        setting=asdict(_OPEN),
    ),
)
