"""Build a single offline HTML file. Run python3 shadow/portable.py PATH."""
import argparse
import base64
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
HOME = HERE.parent / "home"


def uri(path, media):
    return "data:" + media + ";base64," + base64.b64encode(path.read_bytes()).decode()


def assemble():
    html = (HERE / "index.html").read_text()
    css = (HERE / "style.css").read_text()
    for font in (HOME / "fonts").glob("*.ttf"):
        ref = "../home/fonts/" + font.name
        if ref in css:
            css = css.replace(ref, uri(font, "font/ttf"))
    html = html.replace('href="market-street-park.pdf"', 'href="https://burhanazeem.github.io/open-cambridge/shadow/market-street-park.pdf"')
    html = html.replace('../home/block.svg', uri(HOME / "block.svg", "image/svg+xml"))
    html = html.replace('class="brand" href="../"', 'class="brand" href="https://burhanazeem.github.io/open-cambridge/"')
    html = re.sub(r'<link rel="stylesheet" href="style.css"\s*/?>', lambda _: "<style>"+css+"</style>", html)
    def inline(m):
        script = (HERE / m[1]).read_text()
        assert "</script" not in script.lower()
        return "<script>\n" + script + "\n</script>"
    html = re.sub(r'<script src="(\w+\.js)"></script>', inline, html)
    notices = [HERE.parent / "LICENSE", HOME / "fonts" / "InstrumentSans-OFL.txt",
               HOME / "fonts" / "barlowcondensed-OFL.txt"]
    comments = "\n".join(p.read_text() for p in notices).replace("--", "- -")
    assert '<script src' not in html and '../home/' not in html and 'SHADOW_PACK=' in html
    return html.replace('</head>', '<!--\n' + comments + '\n-->\n</head>')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    path = parser.parse_args().output
    path.write_text(assemble(), encoding="utf-8")
