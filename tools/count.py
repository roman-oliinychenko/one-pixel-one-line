"""Counts the lines of six open source projects and draws them, one pixel per line.

Needs Python 3.9+, numpy, Pillow and git, and bare clones of the projects:

    git clone --bare --depth 1 --branch v1.3.0 https://github.com/left-pad/left-pad repos/leftpad.git
    git clone --bare --depth 1 https://github.com/id-Software/DOOM repos/doom.git
    git clone --bare --depth 1 https://github.com/chrislgarry/Apollo-11 repos/apollo.git
    git clone --bare --depth 1 --branch v2.98.0 https://github.com/git/git repos/git.git
    git clone --bare --depth 1 --branch REL_19_0 https://github.com/postgres/postgres repos/postgres.git
    git clone --bare --depth 1 --branch v7.4 https://github.com/torvalds/linux repos/linux.git
    python3 tools/count.py repos docs

The rule: every line of every source file at one fixed version. Comments and blank
lines count, text documents, build files, data files and pictures do not. A file is a source file
if its extension is in SOURCE below. The same rule is used for all six projects.
"""
import collections, colorsys, csv, json, math, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

SOURCE = set("""c h cc cpp cxx hh hpp s asm agc rs go py sh bash pl pm perl tcl awk
js jsx ts tsx java rb y l sql dts dtsi dtso lds""".split())
SLASH = set("c h cc cpp cxx hh hpp s asm rs go js jsx ts tsx java y l dts dtsi dtso lds".split())
DASH = {"sql"}                       # everything else marks comments with '#'
WIDTHS = (1000, 680, 320)            # desktop, tablet, phone
SPLIT = 1_000_000                    # a folder with more lines is shown by its subfolders
SQUARE = 8                           # the overview squares are drawn 8 times smaller
BG = (10, 10, 9)
SHADE = {0: 0.13, 1: 0.44, 2: 0.96}  # blank line, comment, code

PROJECTS = [
    # key, clone, name, version, page
    ("leftpad", "leftpad.git", "left-pad", "1.3.0", "https://github.com/left-pad/left-pad"),
    ("doom", "doom.git", "Doom", "1997 source release", "https://github.com/id-Software/DOOM"),
    ("apollo", "apollo.git", "Apollo 11", "1969", "https://github.com/chrislgarry/Apollo-11"),
    ("git", "git.git", "Git", "2.98.0", "https://github.com/git/git"),
    ("postgres", "postgres.git", "PostgreSQL", "19.0", "https://github.com/postgres/postgres"),
    ("linux", "linux.git", "Linux", "7.4", "https://github.com/torvalds/linux"),
]

# Folders inside a band that the page talks about
MARKS = {"linux": ["drivers/gpu/drm/amd/include/asic_reg/"]}


def extension(path):
    name = path.rsplit("/", 1)[-1]
    return name.rsplit(".", 1)[-1].lower() if "." in name[1:] else ""


def files(repo):
    """Yields (path, content) for every source file, symlinks and submodules left out."""
    tree = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "-z", "HEAD"], capture_output=True, check=True).stdout
    want = []
    for row in tree.split(b"\0"):
        if not row:
            continue
        meta, path = row.split(b"\t", 1)
        mode, kind, sha = meta.split()
        path = path.decode("utf-8", "replace")
        if kind == b"blob" and mode != b"120000" and extension(path) in SOURCE:
            want.append((path, sha))
    proc = subprocess.Popen(["git", "-C", repo, "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    for path, sha in want:
        proc.stdin.write(sha + b"\n")
        proc.stdin.flush()
        size = int(proc.stdout.readline().split()[2])
        data = proc.stdout.read(size)
        proc.stdout.read(1)
        yield path, data
    proc.stdin.close()
    proc.stdout.close()
    proc.wait()


def kinds(data, ext):
    """One number per line: 0 blank, 1 comment, 2 code. A simple reading, not a parser."""
    lines = data.split(b"\n")
    if lines[-1] == b"":
        lines.pop()
    out = bytearray()
    inside = False
    for line in lines:
        text = line.strip()
        if not text:
            out.append(0)
        elif ext in SLASH:
            if inside:
                out.append(1)
                if b"*/" in text:
                    inside = False
            elif text.startswith(b"//"):
                out.append(1)
            elif text.startswith(b"/*"):
                end = text.find(b"*/", 2)
                inside = end < 0
                out.append(1 if inside or end + 2 == len(text) else 2)
            else:
                out.append(2)
                at = text.rfind(b"/*")
                inside = at >= 0 and b"*/" not in text[at:] and b'"' not in text and b"//" not in text[:at]
        elif text.startswith(b"--" if ext in DASH else b"#") and not text.startswith(b"#!"):
            out.append(1)
        else:
            out.append(2)
    return bytes(out)


def colours(groups):
    """One hue per top folder. Its subfolders get neighbouring hues, so the family shows."""
    base = [66, 222, 24, 168, 268, 350, 200, 96, 40, 300, 142, 8]
    tops = list(dict.fromkeys(g.split("/")[0] for g in groups))
    seen, out = collections.Counter(), {}
    for g in groups:
        top = g.split("/")[0]
        n = seen[top]
        seen[top] += 1
        at = tops.index(top)
        hue = base[at % len(base)] + (0, 17, -12, 30, 8, -20, 24)[n % 7]
        if at == 0 and n == 0:
            out[g] = (235, 254, 0)
            continue
        light = (0.62, 0.55, 0.69)[n % 3]
        r, gr, b = colorsys.hls_to_rgb((hue % 360) / 360, light, 0.78 if at < 8 else 0.45)
        out[g] = (int(r * 255), int(gr * 255), int(b * 255))
    return out


def tile(cells, shades, width, path):
    """Saves one PNG. Each tile gets its own palette, because a PNG holds only 256 colours."""
    used, part = np.unique(cells, return_inverse=True)
    rows = math.ceil(len(cells) / width)
    full = np.full(width * rows, len(used), dtype=np.uint8)
    full[:len(cells)] = part.reshape(-1)
    image = Image.frombytes("P", (width, rows), full.tobytes())
    image.putpalette([v for c in [shades[u] for u in used] + [BG] for v in c])
    image.save(path, optimize=True)


def main(repos, out):
    missing = [clone for _, clone, _, _, _ in PROJECTS if not os.path.isdir(os.path.join(repos, clone))]
    if missing:
        sys.exit("Not found in %s: %s. The clone commands are at the top of this file." % (repos, ", ".join(missing)))
    tiles = os.path.join(out, "tiles")
    shutil.rmtree(tiles, ignore_errors=True)
    os.makedirs(tiles)
    result, table = [], []
    for key, clone, name, version, page in PROJECTS:
        repo = os.path.join(repos, clone)
        commit = subprocess.run(["git", "-C", repo, "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
        read = [(path, kinds(data, extension(path))) for path, data in files(repo)]
        top = collections.Counter()
        for path, k in read:
            top[path.split("/")[0] if "/" in path else ""] += len(k)

        def group(path):
            parts = path.split("/")
            if len(parts) == 1:
                return "(root)"
            if top[parts[0]] > SPLIT and len(parts) > 2:
                return parts[0] + "/" + parts[1]
            return parts[0]

        size = collections.Counter()
        for path, k in read:
            size[group(path)] += len(k)
        lead = lambda g: "" if g == "(root)" else g.split("/")[0]
        order = sorted(size, key=lambda g: (-top[lead(g)], lead(g), -size[g], g))
        place = {g: i for i, g in enumerate(order)}
        read.sort(key=lambda r: (place[group(r[0])], r[0]))

        colour = colours(order)
        shades = list(dict.fromkeys(tuple(int(c * SHADE[k]) for c in colour[g]) for g in order for k in range(3)))
        number = {shade: i for i, shade in enumerate(shades)}
        cells = []
        for path, k in read:
            c = colour[group(path)]
            look = np.array([number[tuple(int(v * SHADE[i]) for v in c)] for i in range(3)], dtype=np.uint16)
            cells.append(look[np.frombuffer(k, dtype=np.uint8)])
        cells = np.concatenate(cells)
        lines = len(cells)
        with ThreadPoolExecutor(4) as pool:
            jobs = [pool.submit(tile, cells[n:n + width * 1000], shades, width, os.path.join(tiles, "%s-%d-%d.png" % (key, width, n // (width * 1000))))
                    for width in WIDTHS for n in range(0, lines, width * 1000)]
            for job in jobs:
                job.result()
        side = math.ceil(math.sqrt(lines) / SQUARE) * SQUARE
        rows = math.ceil(lines / side / SQUARE) * SQUARE
        full = np.full(side * rows, len(shades), dtype=np.uint16)
        full[:lines] = cells
        square = Image.fromarray(np.array(shades + [BG], dtype=np.uint8)[full].reshape(rows, side, 3))
        square = square.resize((side // SQUARE, rows // SQUARE), Image.BOX) if side >= SQUARE * 4 else square
        square.save(os.path.join(tiles, key + "-square.webp"), quality=82, method=6)

        bands, at = [], 0
        for g in order:
            bands.append([g, at, size[g]])
            at += size[g]
        assert at == lines
        marks = {}
        for prefix in MARKS.get(key, []):
            first = next(i for i, (path, _) in enumerate(read) if path.startswith(prefix))
            marks[prefix] = [sum(len(k) for _, k in read[:first]), sum(len(k) for path, k in read if path.startswith(prefix))]
        by_kind = collections.Counter()
        for path, k in read:
            for i in range(3):
                by_kind[i] += k.count(i)
        result.append(dict(key=key, name=name, version=version, page=page, commit=commit, lines=lines, files=len(read),
                           code=by_kind[2], comments=by_kind[1], blank=by_kind[0], bands=bands, marks=marks))
        for g, _, n in bands:
            table.append([name, version, commit, g, n])
        print("%-12s %12s lines %8s files" % (name, format(lines, ","), format(len(read), ",")), flush=True)
    with open(os.path.join(out, "data.json"), "w") as f:
        json.dump(result, f, separators=(",", ":"))
    with open(os.path.join(out, "lines.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["project", "version", "commit", "folder", "lines"])
        w.writerows(table)


if __name__ == "__main__":
    main(*sys.argv[1:3])
