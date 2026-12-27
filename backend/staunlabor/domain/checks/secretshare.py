"""Three of five open the safe, checked: Wikipedia's worked example, one share with remainders and the number back from
three in plain whole numbers; Shamir's own statement that two shares leave every number open, on the page's safe; what
plain numbers give away, counted here over every pair of coefficients (derived) for the one share of Wikipedia's example
and for two of the page's; and the 462 padlocks of the example the 1979 paper opens with.

The task's one reference stands. The paper was read beside it, in Benny Chor's copy. Wikipedia lets the coefficients in
plain numbers be any whole ones; this page takes them from 0 to ``p − 1``, which leaves the same even numbers.

There is no time loop: the page draws the browser port (``simulate/secretshare.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' numbers, or their rules worked here by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import secret_sharing as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Shamir%27s_secret_sharing"
_URL_PAPER = "https://cs.tau.ac.il/~bchor/Shamir.html"
_CITE_PAPER = "A. Shamir, “How to Share a Secret”, Commun. ACM 22, 612 (1979), doi:10.1145/359168.359176"

_REMAINDERS = Source(
    cite="Wikipedia, “Shamir's secret sharing”, §Solution using finite field arithmetic",
    url=_URL_WIKI,
    quote="For this example, choose p=1613, so the polynomial becomes f(x)=1234+166x+94x^2 mod 1613 which gives the "
    "points: (1,1494);(2,329);(3,965);(4,176);(5,1188);(6,775)",
)
_BACK = Source(
    cite="Wikipedia, “Shamir's secret sharing”, §Reconstruction",
    url=_URL_WIKI,
    quote="Consider using the 3 points (x0,y0)=(2,1942);(x1,y1)=(4,3402);(x2,y2)=(5,4414). … Recalling that the secret "
    "is the free coefficient, which means that S=1234, and the secret has been recovered.",
)
_EVEN = Source(
    cite="Wikipedia, “Shamir's secret sharing”, §Problem of using integer arithmetic",
    url=_URL_WIKI,
    quote="1942=S+a_1 2+a_2 2^2 ⇒ S=1942−2a_1−4a_2 which leads her to the information that S is even.",
)
_EVERY = Source(
    cite=f"{_CITE_PAPER}, §2",
    url=_URL_PAPER,
    quote="Let us now assume that k - 1 of these n pieces are revealed to an opponent. For each candidate value D' in "
    "[0, p) he can construct one and only one polynomial q'(x) of degree k - 1 such that q'(0) = D' and q'(i) = Di for "
    "the k - 1 given arguments.",
)
_LOCKS = Source(
    cite=f"{_CITE_PAPER}, §1",
    url=_URL_PAPER,
    quote="Eleven scientists are working on a secret project. They wish to lock up the documents in a cabinet so that "
    "the cabinet can be opened if and only if six or more of the scientists are present. … It is not hard to show that "
    "the minimal solution uses 462 locks and 252 keys per scientist.",
)

_WIKI = {"secret": 1234.0, "a1": 166.0, "a2": 94.0, "prime": 1613.0, "guess": 1234.0}
_PAGE = {"secret": 37.0, "a1": 71.0, "a2": 18.0, "prime": 101.0, "guess": 60.0}


def _even_left() -> float:
    """The numbers S = 1942 − 2a₁ − 4a₂ from 0 to 1612: with a₂ = 0 already every even one, and never an odd one."""
    return float(len({1942 - 2 * a1 for a1 in range(1613)} & set(range(1613))))


def _left_by_two() -> float:
    """The numbers left by the page's shares 251 and 609, over every pair of coefficients the dealer may have drawn."""
    pairs = ((a1, a2) for a1 in range(101) for a2 in range(101))
    left = {251 - 2 * a1 - 4 * a2 for a1, a2 in pairs if 251 - 2 * a1 - 4 * a2 == 609 - 4 * a1 - 16 * a2}
    return float(len(left & set(range(101))))


CASES: tuple[Case, ...] = (
    Case(
        key="share",
        unit="",
        expected=lambda: 329.0,
        measured=lambda: float(engine.figures(engine.Safe(1234, 166, 94, 1613)).shares[1]),
        # Whole numbers: they agree or they do not.
        tolerance=1e-9,
        sources=(_REMAINDERS,),
        setting={**_WIKI, "reckoning": "remainders", "present": "2"},
    ),
    Case(
        key="back",
        unit="",
        expected=lambda: 1234.0,
        measured=lambda: float(engine.opened({2: 1942, 4: 3402, 5: 4414}, None)),
        tolerance=1e-9,
        sources=(_BACK,),
        setting={**_WIKI, "reckoning": "plain", "present": "2,4,5"},
    ),
    Case(
        key="every",
        unit="",
        expected=lambda: 101.0,
        measured=lambda: float(len(engine.possible(engine.Safe()))),
        tolerance=1e-9,
        sources=(_EVERY,),
        setting={**_PAGE, "reckoning": "remainders", "present": "2,4"},
    ),
    Case(
        key="even",
        unit="",
        expected=_even_left,
        measured=lambda: float(len(engine.possible(engine.Safe(1234, 166, 94, 1613, "plain", (2,))))),
        tolerance=1e-9,
        sources=(_EVEN,),
        derived=True,
        setting={**_WIKI, "reckoning": "plain", "present": "2"},
    ),
    Case(
        key="twelve",
        unit="",
        expected=_left_by_two,
        measured=lambda: float(len(engine.possible(engine.Safe(reckoning="plain")))),
        tolerance=1e-9,
        sources=(_EVEN,),
        derived=True,
        setting={**_PAGE, "reckoning": "plain", "present": "2,4"},
    ),
    Case(
        key="locks",
        unit="",
        expected=lambda: 462.0,
        measured=lambda: float(engine.cabinet(11, 6).locks),
        tolerance=1e-9,
        sources=(_LOCKS,),
        setting={"people": 11.0, "needed": 6.0},
    ),
)
