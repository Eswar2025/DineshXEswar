# LeetCode contest reviews

Open a review in Chrome or Edge. Pick a question in the navbar and choose what to compare from each pane’s dropdown. Use the center divider to resize the panes. The walkthroughs in the optimal solution tab have **Previous** and **Next** controls.

- [Weekly Contest 532](weekly-532/index.html) · 13 December 2026
- [Weekly Contest 531](weekly-531/index.html) · 6 December 2026
- [Example review](example/index.html)

## Add a contest

To request a full contest review, share all four questions, your attempts, and the optimal approaches in one note. The AI automatically assigns the question work to two or three agents when available, then checks their work and builds the offline review. [Contest review workflow](../../AGENTS.md#gemini-assisted-post-contest-workflow)

From the repo root, install the build tools once.

```powershell
python -m pip install -r "DSA/00_LeetCode contests/zz_Backend/requirements.txt"
```

1. Create a contest folder. Use `weekly` or `biweekly` and the contest number.

   ```powershell
   python "DSA/00_LeetCode contests/zz_Backend/contest.py" new weekly 123
   ```

2. After the contest, fill `q1.md` through `q4.md` from the supplied statements or screenshots. Give each file the real problem title on its first line. Keep the four section headings so the builder can find them. Use fenced `cpp` blocks for code. Put screenshots or diagrams you want to display inside the contest folder and link to them with relative Markdown paths.
3. Add your own approach and code under your name. Add the optimal approach and its complexity for comparison. You can leave any section blank while its notes are pending.
4. Build the review and open `weekly-123/index.html` from this folder. Run the same command again after changing the Markdown.

   ```powershell
   python "DSA/00_LeetCode contests/zz_Backend/contest.py" build weekly-123
   ```

Each contest folder sits beside `zz_Backend` and contains its Markdown, images, and generated HTML. The generator, templates, and page assets live in `zz_Backend`. You can open the generated HTML offline.

The folder name sets the title in the navbar and browser tab. For example, `weekly-532` becomes **Weekly Contest 532**.

## Add a walkthrough

Use a fenced `walkthrough` block with JSON in the Markdown. Give it a `title` and `steps`. Each step has a `caption` and `rows` of values. Use `highlight` with zero-based `[row, column]` pairs to mark the cells being discussed. Add `labels` for row names or `openings` for a grid whose cell masks describe open sides. See [the array walkthrough](weekly-531/q1.md) and [the BFS walkthrough](weekly-531/q2.md).
