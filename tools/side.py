#!/usr/bin/env python3
"""Copies to work in, several at once, and back together.
tools/side.py new <folder>      a fresh copy of what is live
tools/side.py merge <folder>    brings what was changed there, seen from the release it started from, into this copy (this one may have moved on). Clashes stay marked in the files."""
import os, re, subprocess, sys, tempfile
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); what, side = sys.argv[1], os.path.abspath(sys.argv[2]); git = lambda d, *a: subprocess.run(['git', *a], cwd=d, capture_output=True)
if what == 'new':
    if os.path.exists(side): sys.exit('there is something already')
    url = git(here, 'remote', 'get-url', 'origin').stdout.decode().strip(); git(here, 'fetch', '-q'); subprocess.run(['cp', '-r', os.path.abspath(here), side], check=True); git(side, 'reset', '-q', '--hard', 'origin/main'); git(side, 'clean', '-qfd'); print(side, git(side, 'log', '--oneline', '-1').stdout.decode().strip(), url)
else:
    flat = lambda b: re.sub(rb'\?v=\d+', b'?v=1', b); rows = (git(side, 'diff', '--name-only', 'HEAD').stdout + git(side, 'ls-files', '--others', '--exclude-standard').stdout).decode().split(); base = git(side, 'rev-parse', 'HEAD').stdout.decode().strip()
    for f in rows:
        old = git(side, 'show', base + ':' + f); new = os.path.join(side, f); mine = os.path.join(here, f)
        if not os.path.exists(new): print('gone there, look at it:', f); continue
        b = open(new, 'rb').read(); a = old.stdout if old.returncode == 0 else None; text = re.search(r'\.(js|mjs|html|md|sh|py|json)$', f)
        if a is not None and (flat(a) == flat(b) if text else a == b): continue
        if a is None or not text or not os.path.exists(mine): os.makedirs(os.path.dirname(mine), exist_ok=True); open(mine, 'wb').write(b); print('taken', f); continue
        t = [tempfile.NamedTemporaryFile(delete=False) for _ in range(3)]
        for q, x in zip(t, (open(mine, 'rb').read(), a, b)): q.write(flat(x)); q.close()
        r = subprocess.run(['git', 'merge-file', '-p', *[q.name for q in t]], capture_output=True); open(mine, 'wb').write(r.stdout); print('merged', f, 'CLASHES: %d' % r.returncode if r.returncode else '')
