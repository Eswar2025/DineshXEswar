"""Scaffold four-question contests and build self-contained review pages."""

import argparse
from base64 import b64encode
from html import escape
import json
from pathlib import Path
import re
from string import Template
from tempfile import NamedTemporaryFile
from urllib.parse import unquote, urlsplit


BACKEND = Path(__file__).resolve().parent
CONTESTS = BACKEND.parent
SECTIONS = {
    "question": "Question",
    "optimal": "Optimal solution",
    "dinesh": "Dinesh's solution",
    "eswar": "Eswar's solution",
}
IMAGE_TYPES = {
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif",
}


def new_contest(kind, number):
    folder = CONTESTS / f"{kind}-{number}"
    folder.mkdir()
    (folder / "contest.md").write_text(f"# {kind.title()} Contest {number}\n", encoding="utf-8")
    blank = (BACKEND / "question-template.md").read_text(encoding="utf-8")
    for number in range(1, 5):
        (folder / f"q{number}.md").write_text(
            blank.replace("# Problem title", f"# Question {number}", 1), encoding="utf-8"
        )
    return folder


def heading(tokens, source):
    if not tokens or tokens[0].type != "heading_open" or tokens[0].tag != "h1":
        raise ValueError(f"{source.name} must start with a # title.")
    return tokens[1].content


def read_question(markdown, source):
    text = source.read_text(encoding="utf-8-sig")
    tokens = markdown.parse(text)
    title = heading(tokens, source)
    lines = text.splitlines(keepends=True)
    section_names = {name.casefold(): key for key, name in SECTIONS.items()}
    sections = {}
    markers = []
    for index, token in enumerate(tokens):
        if token.type == "heading_open" and token.tag == "h2" and token.level == 0:
            name = tokens[index + 1].content.replace("’", "'").casefold()
            if name in section_names:
                markers.append((section_names[name], *token.map))
    for index, (key, _, end) in enumerate(markers):
        if key in sections:
            raise ValueError(f"{source.name} has two {SECTIONS[key]} headings.")
        stop = markers[index + 1][1] if index + 1 < len(markers) else len(lines)
        body = "".join(lines[end:stop]).strip()
        sections[key] = (
            markdown.render(body, {"source": source})
            if body else f'<p class="empty">Add {escape(SECTIONS[key].lower())} in <code>{source.name}</code>.</p>'
        )
    missing = [name for key, name in SECTIONS.items() if key not in sections]
    if missing:
        raise ValueError(f"{source.name} is missing these headings: {', '.join(missing)}.")
    return title, sections


def render_walk_step(step, labels, openings, hidden):
    rows = step["rows"]
    caption = step["caption"]
    if not isinstance(caption, str) or not rows:
        raise ValueError("Each step needs a caption and at least one row.")
    if openings and [len(row) for row in rows] != [len(row) for row in openings]:
        raise ValueError("The opening masks must match the shape of each step.")

    active = {tuple(position) for position in step.get("highlight", [])}
    directions = ("up", "right", "down", "left")
    board = []
    for row_index, row in enumerate(rows):
        if not isinstance(row, list) or not row:
            raise ValueError("Each row must be a nonempty list.")
        cells = []
        if labels:
            cells.append(f'<span class="walk-label">{escape(labels[row_index])}</span>')
        for col, value in enumerate(row):
            attrs = " data-active" if (row_index, col) in active else ""
            if openings:
                mask = openings[row_index][col]
                if not isinstance(mask, int) or not 0 <= mask <= 15:
                    raise ValueError("Opening masks must be integers from 0 to 15.")
                sides = " ".join(side for bit, side in enumerate(directions) if mask & (1 << bit))
                attrs += f' data-open="{sides}"'
            cells.append(f'<span class="walk-cell"{attrs}>{escape(str(value))}</span>')
        board.append(f'<div class="walk-row">{"".join(cells)}</div>')

    grid = " walk-grid" if openings else ""
    return (
        f'<div class="walk-frame"{" hidden" if hidden else ""}>'
        f'<div class="walk-board{grid}">{"".join(board)}</div>'
        f"<p>{escape(caption)}</p></div>"
    )


def render_walkthrough(content, source):
    try:
        data = json.loads(content)
        title = data["title"]
        steps = data["steps"]
        if not isinstance(title, str) or not title.strip() or not isinstance(steps, list) or not steps:
            raise ValueError("A walkthrough needs a title and at least one step.")
        labels = data.get("labels", [])
        if not isinstance(labels, list) or not all(isinstance(label, str) for label in labels):
            raise ValueError("Row labels must be a list of strings.")
        openings = data.get("openings")
        frames = [
            render_walk_step(step, labels, openings, hidden=index > 0)
            for index, step in enumerate(steps)
        ]
    except (ValueError, IndexError, KeyError, TypeError) as error:
        raise ValueError(f"{source.name}: invalid walkthrough data. {error}") from error

    controls = ""
    if len(frames) > 1:
        controls = (
            '<div class="walk-controls">'
            '<button type="button" data-walk-step="-1" disabled>Previous</button>'
            f"<output aria-label=\"Walkthrough step\">1 / {len(frames)}</output>"
            '<button type="button" data-walk-step="1">Next</button></div>'
        )
    return (
        f'<figure class="walkthrough"><figcaption>{escape(title)}</figcaption>'
        f'{"".join(frames)}{controls}</figure>\n'
    )


def make_renderer(folder):
    from markdown_it import MarkdownIt
    from markdown_it.renderer import RendererHTML
    from pygments import highlight
    from pygments.formatters import HtmlFormatter
    from pygments.lexers import CppLexer

    formatter = HtmlFormatter(style="github-dark", linenos="inline", cssclass="highlight")

    class ReviewRenderer(RendererHTML):
        def fence(self, tokens, idx, options, env):
            token = tokens[idx]
            language = token.info.strip().split(maxsplit=1)
            if language and language[0].lower() == "walkthrough":
                return render_walkthrough(token.content, env["source"])
            if not language or language[0].lower() not in {"cpp", "c++", "cxx", "cc"}:
                return super().fence(tokens, idx, options, env)
            rendered = highlight(token.content, CppLexer(stripnl=False), formatter)
            return (
                '<figure class="code-viewer"><figcaption><span>C++</span>'
                '<div class="code-actions"><button type="button" class="quiet" data-wrap '
                'aria-pressed="false">Wrap lines</button>'
                '<button type="button" class="quiet" data-copy>Copy code</button></div></figcaption>'
                f"{rendered}</figure>\n"
            )

        def image(self, tokens, idx, options, env):
            token = tokens[idx]
            source = env["source"]
            src = urlsplit(token.attrGet("src"))
            if src.scheme or src.netloc:
                raise ValueError(f"{source.name}: save images in the contest folder and use relative paths.")
            path = (source.parent / unquote(src.path)).resolve()
            if not path.is_relative_to(folder) or path.suffix.lower() not in IMAGE_TYPES or not path.is_file():
                raise ValueError(f"{source.name}: missing or unsupported image {src.path}.")
            image = b64encode(path.read_bytes()).decode("ascii")
            token.attrSet("src", f"data:{IMAGE_TYPES[path.suffix.lower()]};base64,{image}")
            return super().image(tokens, idx, options, env)

    markdown = MarkdownIt("js-default", renderer_cls=ReviewRenderer)
    return markdown, formatter.get_style_defs(".highlight")


def build_contest(slug):
    if not re.fullmatch(r"example|(?:weekly|biweekly)-[1-9][0-9]*", slug):
        raise ValueError("Use a contest folder name like weekly-123 or biweekly-45.")
    folder = (CONTESTS / slug).resolve()
    if folder.parent != CONTESTS or folder == BACKEND:
        raise ValueError(f"The contest folder must be directly inside {CONTESTS.name}.")
    markdown, highlight_css = make_renderer(folder)
    metadata = folder / "contest.md"
    title = heading(markdown.parse(metadata.read_text(encoding="utf-8-sig")), metadata)
    options, templates = [], []
    for number in range(1, 5):
        name, sections = read_question(markdown, folder / f"q{number}.md")
        options.append(f'<option value="{number}">Q{number} · {escape(name)}</option>')
        for key, content in sections.items():
            templates.append(f'<template id="q{number}-{key}">\n{content}\n</template>')

    assets = BACKEND / "assets"
    page = Template((assets / "page.html").read_text(encoding="utf-8")).substitute(
        title=escape(title), options="\n".join(options), sections="\n".join(templates),
        css=(assets / "review.css").read_text(encoding="utf-8") + "\n" + highlight_css,
        js=(assets / "review.js").read_text(encoding="utf-8"),
    )
    output = folder / "index.html"
    with NamedTemporaryFile(mode="w", dir=folder, encoding="utf-8", delete=False) as temporary:
        temp_path = Path(temporary.name)
        try:
            temporary.write(page)
            temporary.close()
            temp_path.replace(output)
        finally:
            temporary.close()
            temp_path.unlink(missing_ok=True)
    return output


def positive_number(value):
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError("contest number must be positive")
    return number


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subcommands = parser.add_subparsers(dest="command", required=True)
    new = subcommands.add_parser("new", help="create a folder and four blank question files")
    new.add_argument("kind", choices=("weekly", "biweekly"))
    new.add_argument("number", type=positive_number)
    build = subcommands.add_parser("build", help="turn one contest into an offline index.html")
    build.add_argument("folder", help="contest folder name, for example weekly-123")
    args = parser.parse_args()
    try:
        if args.command == "new":
            output = new_contest(args.kind, args.number)
        else:
            output = build_contest(args.folder)
    except ModuleNotFoundError:
        parser.exit(1, f'Install the build dependencies with python -m pip install -r "{BACKEND / "requirements.txt"}".\n')
    except (OSError, ValueError) as error:
        parser.exit(1, f"Could not {args.command} contest. {error}\n")
    print(output)


if __name__ == "__main__":
    main()
