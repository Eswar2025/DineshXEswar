"""Save a Markdown export from practice-log.html in the DSA problem folder."""

import argparse
import json
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit


TOPICS = frozenset("""
01_Complexity_Analysis
02_Arrays_and_Hashing
03_Sorting_and_Divide_and_Conquer
04_Two_Pointers_and_Sliding_Window
05_Binary_Search
06_Strings
07_Linked_Lists
08_Stacks_and_Queues
09_Intervals_and_Sweep_Line
10_Trees_and_BST
11_Tries
12_Heaps_and_Priority_Queues
13_Recursion_and_Backtracking
14_Greedy
15_Dynamic_Programming
16_Graphs
17_Bit_Manipulation_and_Math
18_Design_Problems
19_Range_Query_Structures
""".split())


def read_export(source: Path) -> tuple[str, str, str, str, str, str]:
    markdown = source.read_text(encoding="utf-8-sig")
    lines = markdown.split("\n", 7)
    metadata = re.fullmatch(r"<!-- dsa-practice-v1 (.+) -->", lines[0])
    if len(lines) != 8 or not metadata:
        raise ValueError("Choose a Markdown download from the DSA Practice Log.")

    data = json.loads(metadata[1])
    if not isinstance(data, dict):
        raise ValueError("The Markdown export is missing its problem details.")
    topic, slug, attempt_id = (data.get(key) for key in ("topic", "slug", "id"))
    if not isinstance(topic, str) or topic not in TOPICS:
        raise ValueError("The export contains an unknown DSA topic.")
    if not isinstance(slug, str) or not (
        len(slug) <= 80
        and re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug)
        and not re.fullmatch(r"con|prn|aux|nul|com[1-9]|lpt[1-9]", slug)
    ):
        raise ValueError("The export contains an invalid problem folder name.")
    if not isinstance(attempt_id, str) or not re.fullmatch(r"[a-f0-9]{32}", attempt_id):
        raise ValueError("The export contains an invalid attempt ID.")

    marker = f"<!-- dsa-attempt {attempt_id} -->"
    problem_link = re.fullmatch(r"Problem: <([^<>\s]+)>", lines[4])
    if not (lines[1] == lines[3] == lines[5] == "" and lines[2].startswith("# ")
            and problem_link and lines[6] == marker
            and re.match(r"\n## (Eswar|Dinesh) · \d{4}-\d{2}-\d{2}\n", lines[7])):
        raise ValueError("The Markdown export is missing its problem header or attempt.")
    url = urlsplit(problem_link[1])
    if url.scheme not in ("http", "https") or not url.hostname or url.username or url.password:
        raise ValueError("The export contains an invalid problem URL.")
    return topic, slug, marker, problem_link[1], marker + "\n" + lines[7], markdown


def write_notes(destination: Path, content: bytes) -> None:
    """Replace the file only after its new contents have been written."""
    with NamedTemporaryFile(dir=destination.parent, delete=False) as temp:
        pending = Path(temp.name)
        try:
            temp.write(content)
            temp.close()
            os.replace(pending, destination)
        finally:
            temp.close()
            pending.unlink(missing_ok=True)


def save_attempt(source: Path, dsa: Path) -> tuple[Path, str]:
    topic, slug, marker, url, attempt, markdown = read_export(source)
    destination = dsa / topic / slug / "notes.md"
    if destination.resolve() != destination:
        raise ValueError(f"Choose a regular problem folder inside {dsa}.")
    destination.parent.mkdir(parents=True, exist_ok=True)

    lock = destination.with_name(".notes-import.lock")
    try:
        lock_handle = lock.open("x")
    except FileExistsError:
        raise ValueError(f"Another import is saving {destination}. Retry after it finishes.") from None

    try:
        with lock_handle:
            previous = destination.read_bytes() if destination.exists() else b""
            if not previous:
                write_notes(destination, markdown.encode("utf-8"))
                return destination, "Saved"

            if marker.encode("utf-8") in previous.splitlines():
                return destination, "Already imported"

            existing_link = re.search(
                r"^Problem: <([^<>\r\n]+)>\r?$|^\[Problem statement\]\(([^)\r\n]+)\)\r?$",
                previous.decode("utf-8-sig"), flags=re.MULTILINE,
            )
            if existing_link:
                saved_url = existing_link[1] or existing_link[2]
                if url.rstrip("/") != saved_url.rstrip("/"):
                    raise ValueError(f"A different problem URL is recorded in {destination}.")

            newline = b"\r\n" if b"\r\n" in previous else b"\n"
            separator = b""
            if not previous.endswith(newline * 2):
                separator = newline if previous.endswith(newline) else newline * 2
            write_notes(destination, previous + separator + attempt.encode("utf-8").replace(b"\n", newline))
            return destination, "Appended attempt to"
    finally:
        lock.unlink()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("markdown", type=Path, help="path to the downloaded .md file")
    args = parser.parse_args()
    dsa = Path(__file__).resolve().parent
    try:
        path, action = save_attempt(args.markdown, dsa)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Could not save attempt. {error}\n")
    print(f"{action} {path.relative_to(dsa.parent).as_posix()}")


if __name__ == "__main__":
    main()
