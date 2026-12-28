"""The giant at the end of the corridor, checked: a drawing taken at its word against the size-distance rule, the
index that a measured illusion comes to and an index of a half (both derived), a plain ground against what people saw
on one, and two depth cues together against each alone, in two studies.

The task's list named two Wikipedia articles, which give no figure. Leibowitz's experiment (Science 1969) was read in
its abstract only and is told as Yildiz and others report it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ponzo_corridor as engine

_RULE = Source(
    cite="Sensation and Perception (CUNY Pressbooks), “Size-distance relationships”",
    url="https://pressbooks.cuny.edu/sensationandperception/chapter/size-distance-relationships/",
    quote="S = k(R × D) Where: S = perceived size R = retinal image size D = perceived distance of the object",
)
_INDEX = Source(
    cite="A. M. Battro, H. C. Reggini, “Perspectives in open spaces. A geometrical application of the Thouless index”, "
    "Perception 7 (1978) 583, abstract",
    url="https://doi.org/10.1068/p070583",
    quote="It is based on the power function r = p(d/t) 1 -i, where i is the Thouless index for the phenomenal "
    "regression to the real object, r is the real size of the object, p is the apparent size, d is the distance between "
    "the subject and the object, and t is the distance between the subject and the projection plane. This model assumes "
    "that i is invariant for different distances and this was verified in seventy children and adults at distances of "
    "15 or 120 m.",
)
_HALLWAY = Source(
    cite="S. O. Murray, H. Boyaci, D. Kersten, “The representation of perceived angular size in human primary visual "
    "cortex”, Nature Neuroscience 9 (2006) 429",
    url="https://doi.org/10.1038/nn1641",
    quote="We used a rendered three-dimensional (3D) scene of a hallway and walls to present objects (spheres) at either "
    "a close (‘front’) or far (‘back’) apparent depth … subjects perceived the angular size (diameter) of the back "
    "sphere to be at least 17% larger (s.e.m. = 1.9%) than that of a front sphere of identical angular size",
)
_CUES = Source(
    cite="G. Y. Yildiz, I. Sperandio, C. Kettle, P. A. Chouinard, “The contribution of linear perspective cues and "
    "texture gradients in the perceptual rescaling of stimuli inside a Ponzo illusion corridor”, PLoS ONE 14 (2019) "
    "e0223583, Table 1",
    url="https://doi.org/10.1371/journal.pone.0223583",
    quote="All Participants (N = 16) M SD … Top Ring: Linear+Texture 109.2 4.48, Texture 104.9 4.03, Linear 107.2 4.22, "
    "No Cues 101.3 3.09",
)
_EARLIER = Source(
    cite="The same, Introduction, on H. Leibowitz and others, Science 166 (1969) 1174",
    url="https://doi.org/10.1371/journal.pone.0223583",
    quote="texture gradients alone and linear perceptive cues alone perceptually rescaled the size of stimuli by 20% and "
    "10%, respectively. The presence of both cues perceptually rescaled the size of stimuli by 30%.",
)

#: The far sphere in the hallway: how many times as large it looked.
HALLWAY = 1.17
#: The far ring's match, per cent of its size: with edges and tiles, with either alone, with nothing; 16 people.
BOTH, TILES, EDGES, NOTHING = 109.2, 104.9, 107.2, 101.3


def _together(*seen: float) -> float:
    """Several cues' indices, each read from how many times as tall it makes the far one look, put together, per cent."""
    index = sum(engine.reading(engine.RUN_FAR_M, 1 / each).index for each in seen)
    return 100 * engine.figures(engine.Setup(index=index)).seen


CASES: tuple[Case, ...] = (
    Case(
        key="word",
        unit="",
        # The same picture, three times the distance.
        expected=lambda: 9 / 3,
        measured=lambda: engine.figures(engine.Setup(index=1.0)).seen,
        tolerance=1e-9,
        sources=(_RULE,),
        setting={"far_m": 9.0, "index": 1.0},
    ),
    Case(
        key="index",
        unit="",
        expected=lambda: math.log10(HALLWAY) / math.log10(3),
        measured=lambda: engine.reading(9.0, 1 / HALLWAY).index,
        tolerance=1e-9,
        sources=(_HALLWAY, _INDEX),
        derived=True,
        setting={"far_m": 9.0, "index": 0.14},
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: math.sqrt(3),
        # The last point of the page's chart.
        measured=lambda: engine.by_distance(0.5)[-1][1],
        tolerance=1e-9,
        sources=(_INDEX,),
        derived=True,
        setting={"far_m": 9.0, "index": 0.5},
    ),
    Case(
        key="bare",
        unit="%",
        expected=lambda: NOTHING,
        measured=lambda: 100 * engine.figures(engine.Setup(index=0.0)).seen,
        # 16 people who scatter by 3.09: the mean is known to 0.8, and to 1.6 at 95 %.
        tolerance=0.016,
        sources=(_CUES,),
        setting={"far_m": 9.0, "index": 0.0},
    ),
    Case(
        key="cues",
        unit="%",
        expected=lambda: BOTH,
        # Edges and tiles each against the plain ground, then both on it.
        measured=lambda: _together(EDGES / NOTHING, TILES / NOTHING, NOTHING / 100),
        # 4.48 between 16 people: the mean is known to 1.1, and to 2.4 at 95 %.
        tolerance=0.022,
        sources=(_CUES,),
        setting={"far_m": 9.0, "index": 0.1},
    ),
    Case(
        key="earlier",
        unit="%",
        expected=lambda: 130.0,
        measured=lambda: _together(1.1, 1.2),
        # The three figures are told in whole tens.
        tolerance=0.04,
        sources=(_EARLIER,),
        setting={"far_m": 9.0, "index": 0.25},
    ),
)
