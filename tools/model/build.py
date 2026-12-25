# python3 tools/model/build.py web/assets/models.bin [names]  → every model of the game in one file (see src/view/models.js)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
ONLY = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
P = Pack(); want = lambda n: ONLY is None or n in ONLY
import hero
if want('hero'):
    b = hero.build(); P.add('hero', [b], bones=[[k, hero.B.index(hero.PARENT[k]) if hero.PARENT[k] else -1, *[float(x) for x in hero.J[k]]] for k in hero.B], far=.25)
if want('hats'):
    for k, parts in hero.hats().items():
        if k in ('sailor', 'captain'): P.add('hat_' + k, [Node('hat', parts)], far=.4)
import cast
cast.build(P, want)
P.save(sys.argv[1] if len(sys.argv) > 1 else 'web/assets/models.bin')
