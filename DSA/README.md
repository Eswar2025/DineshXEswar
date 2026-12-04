# DSA practice

- [Practice Log](practice-log.html) opens the timer, C++ editor, and Markdown export. Open the HTML file directly from your local checkout in Chrome or Edge.
- [Arrays and Hashing](02_Arrays_and_Hashing/) has the first three C++ attempts and their notes.
- [Trees and BST](10_Trees_and_BST/README.md) starts with traversals, depth, and BST checks.
- [Graphs](16_Graphs/README.md) starts with graph traversal and builds up to shortest paths.

## Save an attempt with the Practice Log

1. Paste the question URL, confirm the problem name, and choose your topic and author. Use Play to start or resume the stopwatch and Pause to fill in your solve time. You can also enter a time in `HH:MM:SS`.
2. Write or paste your attempt. Use `Shift+Alt+F` for clang-format, `Ctrl+Space` for C++ completions, and `Ctrl+F` for editor search. Turn on **Format on paste** to apply clang-format after pasting. Press `Esc` then `Tab` to leave the editor with the keyboard.
3. Preview and download the Markdown. Save it as `notes.md` at the suggested path. If the folder already has notes, use the importer to add your attempt alongside the existing ones.

Run the Python importer from the repo root with the path to your download.

```powershell
python DSA/save_attempt.py "$env:USERPROFILE\Downloads\maximum-depth-of-binary-tree.md"
```

The importer creates the folder on first use, keeps both authors' attempts in `notes.md`, and skips repeat imports of the same export. For Trees and Graphs, update your own status in the topic index.

## Add a problem

1. Pick the topic and check whether the problem already has a folder. If it does, use that folder so both attempts stay together.
2. Create a folder named after the problem in lowercase with hyphens, such as `10_Trees_and_BST/maximum-depth-of-binary-tree/`. Create a topic folder when you first use that topic.
3. Copy the [notes template](notes-template.md) into the problem folder as `notes.md`. Record the problem link, your approach, its time and space complexity, and an edge case.
4. Save independent C++ attempts as `Dinesh_solution.cpp` and `Eswar_solution.cpp` in the same folder. For Trees and Graphs, link the notes in the topic index and update your status when you try, solve, or plan to revisit the problem.

<details>
<summary>Full topic list</summary>

1. Complexity Analysis
2. Arrays and Hashing
3. Sorting and Divide and Conquer
4. Two Pointers and Sliding Window
5. Binary Search
6. Strings
7. Linked Lists
8. Stacks and Queues
9. Intervals and Sweep Line
10. Trees and BST
11. Tries
12. Heaps and Priority Queues
13. Recursion and Backtracking
14. Greedy
15. Dynamic Programming
16. Graphs
17. Bit Manipulation and Math
18. Design Problems
19. Range Query Structures

</details>

## Rebuild the editor bundles

The offline bundles ship with the practice page. To rebuild them after editing the editor or formatter sources, run `npm ci --prefix DSA/practice-log-assets` and `npm run build --prefix DSA/practice-log-assets`. Third-party notices are in [practice-log-assets](practice-log-assets/THIRD-PARTY-NOTICES.txt).
