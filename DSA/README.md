# DSA practice

Open [`practice-log.html`](practice-log.html) from your local repo in Chrome or Edge. The timer, C++ editor, and Markdown download work offline.

Open the [C++ for DSA refresher](CPP_Refresher.html) locally for quick syntax reminders, worked STL examples, and a walkthrough from recursion to memoization.

Pick a question from [Trees and BST](10_Trees_and_BST/README.md) or [Graphs](16_Graphs/README.md). For examples of existing notes, look in [Arrays and Hashing](02_Arrays_and_Hashing/).

After a contest, use [LeetCode contest reviews](00_LeetCode%20contests/README.md) to compare the question, optimal solution, and both attempts side by side.

## Add a problem

1. **Set up the attempt.** Paste the problem URL, check the name, and choose your topic and author.
2. **Solve it.** Press Play to time yourself. Write or paste your C++ in the editor. Press Pause to fill in your solve time, or enter it as `HH:MM:SS`.
3. **Write a few notes.** Record your approach, time and space complexity, and an edge case or something worth revisiting.
4. **Download the notes.** Use **Preview Markdown** to check your entry, then click **Download Markdown**.

**Draft saved** means you can reopen the same HTML file in the same browser profile and continue. The editor and notes come back and the timer resumes only when you press Play. The draft stays after download. When you’re ready to move on, click **Start new attempt** and confirm.

## Put the notes in the repo

From the repo root, run the importer with the path to your download. For example, in PowerShell:

```powershell
python DSA/save_attempt.py "$env:USERPROFILE\Downloads\maximum-depth-of-binary-tree.md"
```

The importer creates a folder named after the problem and saves `notes.md` inside it. If either of you has already started the problem, it adds the new attempt to the same notes file. It skips repeat imports of the same export.

You can also save the first download by hand. Use the folder shown under **Save attempt** and rename the file to `notes.md`. For example, Maximum Depth of Binary Tree goes in `DSA/10_Trees_and_BST/maximum-depth-of-binary-tree/notes.md`. Use the importer when notes already exist so both attempts stay together.

For Trees and Graphs, add the notes link to the topic index and update your own status.

<details>
<summary>Editor shortcuts and handwritten notes</summary>

- `Shift+Alt+F` formats C++. **Format on paste** formats automatically when you paste code.
- `Ctrl+Space` shows suggestions. `Ctrl+F` searches the editor. Press `Esc` then `Tab` to leave the editor with the keyboard.
- To write notes by hand, copy the [notes template](notes-template.md) into the problem folder as `notes.md`. Keep separate C++ files there as `Dinesh_solution.cpp` and `Eswar_solution.cpp` when you want to run each attempt on its own.

</details>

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

<details>
<summary>Rebuild the editor bundles</summary>

The offline bundles ship with the practice page. To rebuild them after editing the editor or formatter sources, run `npm ci --prefix DSA/practice-log-assets` and `npm run build --prefix DSA/practice-log-assets`. Third-party notices are in [practice-log-assets](practice-log-assets/THIRD-PARTY-NOTICES.txt).

</details>
