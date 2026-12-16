# Unix practice

Open **index.html** to practice offline. You start with one Bash transcript and 12 missing commands. Type on the underlines after the dollar prompts. Use later evidence to infer earlier changes. Each blank represents one command or pipeline, and each test starts in a fresh simulated session.

- Click **12 blanks** beside **New test** to choose the size. Pick 8, 12, or 16, or enter a custom number. You can generate 1–50 tests at a time with 1–24 blanks each.
- In a set, use the arrows or the test menu in the terminal title bar to switch tests. Your entries, checks, and revealed answers stay with their test. The browser saves the active set locally when storage is available.
- **New test** or **New set** generates fresh transcripts with the same sizes. Undo is available briefly after you replace work or change sizes. The trainer preserves an older saved transcript until you generate a new one.

- **Enter** moves to the next blank. **Shift+Enter** goes back. **⌘ Enter** or **Ctrl+Enter** checks entered answers. Enter on the final blank also checks them.
- **Ctrl+A** on Mac moves to the start of a command. **Ctrl+E** moves to the end. **Ctrl+U** and **Ctrl+K** cut to the start and end, respectively. **Ctrl+Y** pastes the last such cut. This buffer stays in the tab.
- **Expand terminal** in the title bar gives the transcript more space. Double-clicking the title bar also toggles this view. Press **Escape** to restore it.
- **Check answers** compares individual blanks against the evidence. **Compare answer** opens one explanation after an unmatched answer. **Show answers** reveals all worked solutions without replacing your entries.
- **Command guide** searches commands, examples, shortcuts, and operators. Escape closes it.

## Content

The [Fall 2026 final review](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/1211.html) specifies Unix through Principle 6. The guide follows the [course Unix notes](https://zoo.cs.yale.edu/classes/cs201/UNIX.html). The original exercises use the missing-command format of Yale’s [Part 3](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart3.redacted), [Part 4](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart4.redacted), [Part 5](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart5.redacted), and [Part 6](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart6.redacted) practice transcripts. Independent study material, with no official exam prediction.

Every test draws from connected tasks. A missing copy or redirection determines which rows enter a later filter, and the filter changes what a background script prints. Short tests focus on a subset of the transcript. Longer tests add linked operations on the same report. Commands left visible supply evidence for the blanks.

The 8, 12, and 16 test presets put three quarters of each set in the medium and medium-hard range. The remaining tests mix warm-ups with harder draws. For example, a set of eight has one warm-up, three medium, three medium-hard, and one hard test in shuffled order. Single tests use the same mix over 20 draws. Difficulty is an estimate based on the topics, the operations hidden, and how much state you need to track. Most answers are single commands. Generated solutions use at most two pipes.

Assume Bash with GNU utilities, C ordering, newline-terminated text, simulated metadata, and abbreviated spacing. The exercise is to reconstruct the operations, without hardcoding output. Some transcripts have multiple solutions. Student input is never executed. The app models a subset of filters and redirections in memory, compares permission changes by their resulting bits, and recognizes common alternatives for other commands. A mismatch can mean a valid spelling is unsupported. Check the worked solution when unsure. Grading is independent so an early error never hides later evidence.

## Development

No dependencies are needed to use the trainer. With Node installed, run `node test.cjs` to exercise 2,400 adjustable tests, 3,000 older sessions, the difficulty distribution, and the grader. Use `node bundle.cjs` to produce a self-contained ZooShell.html. The optional `node tests/browser.cjs` smoke test uses Playwright and Chrome. It accepts an alternate HTML file path as its first argument.

The generator in generator.js returns the transcript and its answer checks. practice.js draws difficulty levels, chooses blanks, and assembles sets. grade.js implements a restricted in-memory filter model. guide.js stores the searchable reference, and app.js handles keyboard controls, session state, rendering, and feedback.
