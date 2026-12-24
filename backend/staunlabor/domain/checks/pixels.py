"""A picture made of waves, checked: Wikipedia's worked block, its mean, its error after rounding
and its squares; Wallace's worked block and the bits it takes; the steps of a quality; and a hard
edge, by hand.

The task's references were written from memory. What did not hold: figure 10 (d) of Wallace's paper
has six numbers left where its own table gives seven. The fourth wave down has the strength −7.1
and the step 14, and −0.507 rounds to −1, not to the 0 printed. So his block takes 34 bits here,
not 31; with his printed numbers the engine counts his 31 (``test_experiment_pixels.py``). The
text layer of W3C's copy of T.81 is damaged in table K.1 (124 for 24, and so on): the table is
read from the page's picture. Ahmed, Natarajan and Rao's paper of 1974 stands behind a paywall and
was not read; the transform is quoted from the standard.

The page runs the browser port (``simulate/pixels.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from math import pi, tan

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import image_cosines as engine
from staunlabor.domain.experiments import image_pictures as pictures

_T81 = "https://www.w3.org/Graphics/JPEG/itu-t81.pdf"
_WIKIPEDIA = "https://en.wikipedia.org/wiki/JPEG"
_WALLACE = "https://ijg.org/files/Wallace.JPEG.pdf"

_COEFFICIENT = Source(
    cite="Wikipedia, “JPEG”, §Discrete cosine transform: the matrix G, its first entry",
    url=_WIKIPEDIA,
    quote="-415.38 & -30.19 & -61.20 & 27.24 & 56.12 & -20.10 & -2.39 & 0.46",
)
_TRANSFORM = Source(
    cite="ITU-T Recommendation T.81 (1992), §A.3.3, FDCT and IDCT",
    url=_T81,
    quote="The following equations specify the ideal functional definition of the FDCT and the IDCT.",
)
_ERROR = Source(
    cite="Wikipedia, “JPEG”, §Decoding",
    url=_WIKIPEDIA,
    quote="with an average absolute error of about 5 values per pixels (i.e., 1/64 Σ Σ |e(x,y)| = 4.8750).",
)
_BLOCK = Source(
    cite="Wallace, G. K. (1991), “The JPEG Still Picture Compression Standard”, §7.3 and figure 10",
    url=_WALLACE,
    quote="Note that 31 bits are required to represent 64 coefficients, which achieves compression of just "
    "under 0.5 bits/sample",
)
_CODES = Source(
    cite="ITU-T Recommendation T.81 (1992), Annex K, table K.5",
    url=_T81,
    quote="0/0 (EOB) 4 1010 · 0/1 2 00 · 1/2 5 11011 · 2/1 5 11100",
)
_BASIS = Source(
    cite="Wallace, G. K. (1991), §4.1, 8x8 FDCT and IDCT",
    url=_WALLACE,
    quote="The FDCT takes such a signal as its input and decomposes it into 64 orthogonal basis signals.",
)
_SCALING = Source(
    cite="Independent JPEG Group’s library, jcparam.c, jpeg_quality_scaling (libjpeg-turbo’s copy)",
    url="https://github.com/libjpeg-turbo/libjpeg-turbo/blob/main/src/jcparam.c",
    quote="The basic table is used as-is (scaling 100) for a quality of 50. Qualities 50..100 are converted "
    "to scaling percentage 200 - 2*Q",
)
_HALVED = Source(
    cite="ITU-T Recommendation T.81 (1992), Annex K, §K.1",
    url=_T81,
    quote="If these quantization values are divided by 2, the resulting reconstructed image is usually nearly "
    "indistinguishable from the source image.",
)


def _squares(numbers: tuple[float, ...]) -> float:
    return sum(number * number for number in numbers)


def _edge_seventh() -> float:
    strengths = engine.strengths_of("edge")[0]
    return 100 * abs(strengths[7] / strengths[1])


CASES: tuple[Case, ...] = (
    Case(
        key="mean",
        unit="",
        expected=lambda: 4869 / 8 - 8 * 128,
        measured=lambda: engine.strengths_of("wikipedia")[0][0],
        tolerance=1e-9,
        sources=(_COEFFICIENT, _TRANSFORM),
        setting={"picture": "wikipedia", "way": "waves", "waves": 1},
    ),
    Case(
        key="error",
        unit="",
        expected=lambda: 4.875,
        measured=lambda: engine.saved("wikipedia", 50).error,
        tolerance=1e-9,
        sources=(_ERROR,),
        setting={"picture": "wikipedia", "way": "quality", "quality": 50},
    ),
    Case(
        key="bits",
        unit="",
        expected=lambda: 31.0 + (2 + 1),
        measured=lambda: float(engine.saved("wallace", 50).bits or 0),
        tolerance=0.0,
        sources=(_BLOCK, _CODES),
        setting={"picture": "wallace", "way": "quality", "quality": 50},
        derived=True,
    ),
    Case(
        key="squares",
        unit="",
        expected=lambda: _squares(tuple(grey - 128 for grey in pictures.EXAMPLES["wikipedia"])),
        measured=lambda: _squares(engine.strengths_of("wikipedia")[0]),
        tolerance=1e-6,
        sources=(_BASIS,),
        setting={"picture": "wikipedia", "way": "waves", "waves": 64},
        derived=True,
    ),
    Case(
        key="step",
        unit="",
        expected=lambda: 16 * (200 - 2 * 75) / 100,
        measured=lambda: float(engine.steps_at(75)[0]),
        tolerance=0.0,
        sources=(_SCALING, _HALVED),
        setting={"picture": "lake", "way": "quality", "quality": 75},
    ),
    Case(
        key="edge",
        unit="%",
        expected=lambda: 100 * tan(pi / 16),
        measured=_edge_seventh,
        tolerance=1e-9,
        sources=(_TRANSFORM,),
        setting={"picture": "edge", "way": "waves", "waves": 64},
        derived=True,
    ),
)
