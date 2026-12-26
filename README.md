# One pixel. One line of code.

**[Open the page](https://roman-oliinychenko.github.io/one-pixel-one-line/)**

[![Doom, Apollo 11, Git and PostgreSQL next to Linux, all at one scale](docs/preview.jpg)](https://roman-oliinychenko.github.io/one-pixel-one-line/)

Six programs drawn to one scale. Every pixel is a real line from the source code. Bright is code, dim is a comment, dark is a blank line, and a new color is a new folder.

| Program | Version | Lines |
|---|---|---:|
| [left-pad](https://github.com/left-pad/left-pad) | 1.3.0, with tests and benchmarks | 219 |
| [Doom](https://github.com/id-Software/DOOM) | 1997 source release | 59,393 |
| [Apollo 11](https://github.com/chrislgarry/Apollo-11) | command and lunar module | 130,186 |
| [Git](https://github.com/git/git) | 2.98.0 | 862,657 |
| [PostgreSQL](https://github.com/postgres/postgres) | 19.0 | 2,144,022 |
| [Linux](https://github.com/torvalds/linux) | 7.4 | 41,547,828 |

The guidance code of the two Apollo 11 spacecraft is more than twice the size of Doom. And 64% of Linux is drivers, while the folder named `kernel` is 1.4%.

At the end of the page you can type the size of your own code and see how many Apollos it is. The number stays in your browser, unless you share the link with it.

## How it was counted

Every line of every source file at one fixed version. Comments and blank lines count. Text documents, build files, data files and pictures do not. Scripts kept in a documentation folder do. A file is a source file if its extension is in the list at the top of [count.py](tools/count.py), and the list is the same for all six programs.

`git grep -c ''` over the same files gives the same totals. Other counts of Linux differ because they include other files. The split into code and comments is a simple reading of each line, so treat it as an estimate. Size says nothing about quality.

All numbers are in [lines.csv](docs/lines.csv), folder by folder, with the exact commit.

## Run it yourself

You need Python 3.9 or newer, numpy, Pillow and git.

```bash
git clone --bare --depth 1 --branch v1.3.0 https://github.com/left-pad/left-pad repos/leftpad.git
git clone --bare --depth 1 https://github.com/id-Software/DOOM repos/doom.git
git clone --bare --depth 1 https://github.com/chrislgarry/Apollo-11 repos/apollo.git
git clone --bare --depth 1 --branch v2.98.0 https://github.com/git/git repos/git.git
git clone --bare --depth 1 --branch REL_19_0 https://github.com/postgres/postgres repos/postgres.git
git clone --bare --depth 1 --branch v7.4 https://github.com/torvalds/linux repos/linux.git
python3 tools/count.py repos docs
```

Doom and Apollo 11 have no release tags, so the exact commits are in lines.csv.

The page is plain HTML, CSS and JavaScript with no libraries and no tracking.

## Who made this

I'm [Roman Oliinychenko](https://github.com/roman-oliinychenko). I am not an engineer. I run [a company of engineers](https://newwavedevs.com) and build my own tools with Claude Code, this page included.

The idea goes back to SeeSoft, a research tool from Bell Labs in the early 1990s that drew every line of code as a thin colored row.

The code is under the MIT license. The [Geist](https://github.com/vercel/geist-font) font is under the [SIL Open Font License](docs/geist-OFL.txt).
