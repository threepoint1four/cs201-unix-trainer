# Unix practice

Open **index.html**. The app is a single, offline Bash transcript with 12–15 missing commands. Type directly on the underlines after the dollar prompts. Use later evidence to infer earlier changes. Each blank represents one command or pipeline, and each transcript starts in a fresh simulated session.

- **Enter** moves to the next blank. **Shift+Enter** goes back. **⌘ Enter** or **Ctrl+Enter** checks entered answers. Enter on the final blank also checks them.
- **Ctrl+A** on Mac moves to the start of a command. **Ctrl+E** moves to the end. **Ctrl+U** and **Ctrl+K** cut to the start and end, respectively. **Ctrl+Y** pastes the last such cut. This buffer stays in the tab.
- **Expand terminal** in the title bar gives the transcript more space. Double-clicking the title bar also toggles this view. Press **Escape** to restore it.
- **New transcript** changes the setup, transformations, and final task. If you were typing, Undo is available briefly. Only the active transcript is saved locally. There are no accounts or progress screens.
- **Check answers** compares individual blanks against the evidence. **Compare answer** opens one explanation after an unmatched answer. **Show answers** reveals all worked solutions without replacing your entries.
- **Command guide** searches commands, examples, shortcuts, and operators. Escape closes it.

## Content

The [Fall 2026 final review](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/1211.html) specifies Unix through Principle 6. The guide follows the [course Unix notes](https://zoo.cs.yale.edu/classes/cs201/UNIX.html). The original exercises use the missing-command format of Yale’s [Part 3](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart3.redacted), [Part 4](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart4.redacted), [Part 5](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart5.redacted), and [Part 6](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart6.redacted) practice transcripts. Independent study material, with no official exam prediction.

Seven setup patterns, six data transformations and eight endings combine in 336 ways before file names, rows, branches and operands vary. The stages share data. For example, a missing copy or redirection determines which rows enter a later filter, and the filter changes what a background script prints. The next transcript replaces all three patterns. Patterns can recur in later sessions.

Assume Bash with GNU utilities, C ordering, newline-terminated text, simulated metadata, and abbreviated spacing. The exercise is to reconstruct the operations, without hardcoding output. Some transcripts have multiple solutions. Student input is never executed. The app models a subset of filters and redirections in memory, compares permission changes by their resulting bits, and recognizes common alternatives for other commands. A mismatch can mean a valid spelling is unsupported. Check the worked solution when unsure. Grading is independent so an early error never hides later evidence.

## Development

No dependencies are needed to use the trainer. With Node installed, run `node test.cjs` to exercise 3,000 deterministic sessions and the grader. Use `node bundle.cjs` to produce a self-contained ZooShell.html. The optional `node tests/browser.cjs` smoke test uses Playwright and Chrome. It accepts an alternate HTML file path as its first argument.

The generator in generator.js returns the transcript and its answer checks. grade.js implements a restricted in-memory filter model. guide.js stores the searchable reference, and app.js handles keyboard controls, session state, rendering, and feedback.
