"""How much fits into the head, checked: a ten-digit telephone number in four groups, against Wikipedia's example; the
information in seven digits, against Miller's 23 bits; Miller's Table 1, 18 binary digits in threes; Sidney Smith's
twelve octal digits worth 36 binary ones; the same twelve places with groups of four, where Smith reached about 40 and
the count gives 48; and Cowan's four chunks at three digits each (derived).

The fifth case is off by a fifth on purpose: it is where the count is known to promise too much, and the page says so.

Read on 2026-12-25: Miller's paper whole (York's Classics in the History of Psychology), Cowan's review of 2001 in part
(the abstract, sections 3.3.1 and 3.4.1, from his laboratory's copy), Wikipedia's three articles. Smith never published
his experiment as a paper that was found; Miller's account of it is the source. There is no time loop: what is measured
is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import memory_span as engine

_CITE_MILLER = (
    "G. A. Miller, “The Magical Number Seven, Plus or Minus Two: Some Limits on Our Capacity for Processing "
    "Information”, Psychological Review 63 (1956) 81–97"
)
_URL_MILLER = "https://psychclassics.yorku.ca/Miller/"

_PHONE = Source(
    cite="Wikipedia, “Chunking (psychology)”",
    url="https://en.wikipedia.org/wiki/Chunking_(psychology)",
    quote="While recalling a mobile phone number such as 9849523450, this might be broken down into 98 495 234 50. "
    "Thus, instead of remembering 10 separate digits that are beyond the putative “seven plus-or-minus two” memory "
    "span, four groups of numbers need to be remembered instead.",
)
_BITS = Source(
    cite=_CITE_MILLER,
    url=_URL_MILLER,
    quote="For example, decimal digits are worth 3.3 bits apiece. We can recall about seven of them, for a total of 23 "
    "bits of information.",
)
_TABLE = Source(
    cite=f"{_CITE_MILLER}, on Table 1",
    url=_URL_MILLER,
    quote="In the next line the same sequence of binary digits is regrouped into chunks of three. There are eight "
    "possible sequences of three, so we give each sequence a new name between 0 and 7. Now we have recoded from a "
    "sequence of 18 binary digits into a sequence of 6 octal digits, and this is well within the span of immediate "
    "memory.",
)
_SMITH = Source(
    cite=f"{_CITE_MILLER}, on Fig. 9",
    url=_URL_MILLER,
    quote="He could remember 12 octal digits. With the 2:1 recoding, these 12 chunks were worth 24 binary digits. With "
    "the 3:1 recoding they were worth 36 binary digits. With the 4:1 and 5:1 recodings, they were worth about 40 "
    "binary digits.",
)
_COWAN = Source(
    cite="N. Cowan, “The magical number 4 in short-term memory: a reconsideration of mental storage capacity”, "
    "Behavioral and Brain Sciences 24 (2001) 87–114, abstract",
    url="https://doi.org/10.1017/S0140525X01003922",
    quote="A single, central capacity limit averaging about four chunks is implicated along with other, "
    "noncapacity-limited sources.",
)
_SUBLISTS = Source(
    cite="N. Cowan, Behavioral and Brain Sciences 24 (2001) 87–114, section 3.4.1",
    url="https://memory.psych.missouri.edu/assets/doc/articles/2001/cowan-bbs-2001.pdf",
    quote="Several investigators have shown that short-term memory performance is best when items are grouped into "
    "sublists of no more than three or four (Broadbent 1975; Ryan 1969; Wickelgren 1964).",
)


def _setting(kind: str, items: int, group: int, slots: int) -> dict[str, float | str]:
    return {"kind": kind, "items": float(items), "group": float(group), "slots": float(slots)}


def _figures(kind: str, items: int, group: int, slots: int) -> engine.Figures:
    return engine.figures(engine.Setup(kind=kind, items=items, group=group, slots=slots))


CASES: tuple[Case, ...] = (
    Case(
        key="phone",
        unit="",
        # The source's own split of its ten digits, counted.
        expected=lambda: float(len(["98", "495", "234", "50"])),
        measured=lambda: float(_figures("digits", 10, 3, 7).pieces),
        tolerance=1e-12,
        sources=(_PHONE,),
        setting=_setting("digits", 10, 3, 7),
    ),
    Case(
        key="bits",
        unit="bit",
        # Miller's rounded total; 7 · log₂ 10 is 23.25.
        expected=lambda: 23.0,
        measured=lambda: _figures("digits", 7, 1, 7).bits,
        # The source rounds to whole bits: half a bit of 23 is 2.2 %.
        tolerance=0.022,
        sources=(_BITS,),
        setting=_setting("digits", 7, 1, 7),
    ),
    Case(
        key="octal",
        unit="",
        expected=lambda: 6.0,
        measured=lambda: float(_figures("binary", 18, 3, 7).pieces),
        tolerance=1e-12,
        sources=(_TABLE,),
        setting=_setting("binary", 18, 3, 7),
    ),
    Case(
        key="smith",
        unit="",
        expected=lambda: 36.0,
        measured=lambda: float(_figures("binary", 36, 3, 12).most_items),
        tolerance=1e-12,
        sources=(_SMITH,),
        setting=_setting("binary", 36, 3, 12),
    ),
    Case(
        key="fours",
        unit="",
        expected=lambda: 40.0,
        measured=lambda: float(_figures("binary", 40, 4, 12).most_items),
        # The count promises 48, a fifth more than Smith reached: the names of 16 groups had to be learnt.
        tolerance=0.25,
        sources=(_SMITH,),
        setting=_setting("binary", 40, 4, 12),
    ),
    Case(
        key="four",
        unit="",
        # Four chunks of three digits each.
        expected=lambda: 4.0 * 3.0,
        measured=lambda: float(_figures("digits", 12, 3, 4).most_items),
        tolerance=1e-12,
        sources=(_COWAN, _SUBLISTS),
        derived=True,
        setting=_setting("digits", 12, 3, 4),
    ),
)
