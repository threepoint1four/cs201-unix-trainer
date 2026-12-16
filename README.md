# Unix practice

[Open Unix practice](https://threepoint1four.github.io/cs201-unix-trainer/) or open **index.html** to practice offline. You start with one Bash transcript and 12 missing commands. Type a command on each underline after a dollar prompt. Use later output to infer earlier changes. Each test starts in a fresh simulated session.

- Click **12 blanks** beside **New test** to choose the size. Pick 8, 12, or 16, or enter a custom number. You can generate 1–50 tests at a time with 1–24 blanks each.
- In a set, use the arrows or the test menu in the terminal title bar to switch tests. Your entries, checks, and revealed answers stay with their test. The browser saves the active set locally when storage is available.
- **New test** or **New set** generates fresh transcripts with the same sizes. Undo is available briefly after you replace work or change sizes. On upgrade, a set containing any typed answers keeps its original questions until you generate a new one.
- **Enter** moves to the next blank. **Shift+Enter** goes back. **⌘ Enter** or **Ctrl+Enter** checks entered answers. Enter on the final blank also checks them.
- **Ctrl+A** on Mac moves to the start of a command. **Ctrl+E** moves to the end. **Ctrl+U** and **Ctrl+K** cut to the start and end, respectively. **Ctrl+Y** pastes the last such cut. This buffer stays in the tab.
- **Expand terminal** in the title bar gives the transcript more space. Double-clicking the title bar also toggles this view. Press **Escape** to restore it.
- **Check answers** compares individual blanks against the evidence. A missed blank shows a short clue so you can retry. **Compare answer** reveals a worked solution and explanation. **Show answers** reveals all worked solutions without replacing your entries.
- **Command guide** searches commands, examples, shortcuts, and operators. Escape closes it.

## Content

The [Fall 2026 final review](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/1211.html) specifies Unix through Principle 6. The guide follows the [course Unix notes](https://zoo.cs.yale.edu/classes/cs201/UNIX.html). The original exercises use the missing-command format of Yale’s [Part 3](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart3.redacted), [Part 4](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart4.redacted), [Part 5](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart5.redacted), and [Part 6](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart6.redacted) practice transcripts. Independent study material, with no official exam prediction.

The format draws on the Unix sections of two past CS 2010 finals. A 12-blank variation connects a short command file, a background job, two timestamps and shell shortcuts in one transcript. The transcript uses fresh data and fictional accounts. No exam scans or student submissions are included. As in that question, avoid `echo` in your answers. A visible `echo` may still tell you what a previous assignment did.

New tests draw from 33 topics, with roughly half the topic slots in longer tests drawn from skills seen on the finals. The trainer compares the commands hidden in each possible transcript, ignoring changes in filenames and arguments. It avoids the previous test’s topics and favors commands you have seen less often. After a `source` blank, the next 11 tests in sequence use other skills. This works both inside a set and across individual tests. The recent command names stay in local browser storage.

Other draws mix those tasks with exercises inspired by Yale’s [sample Unix transcript](https://zoo.cs.yale.edu/classes/cs201/spring_2025/lectures/mt2.script), its [worked answers](https://zoo.cs.yale.edu/classes/cs201/spring_2025/lectures/mt2.script.answer), and the [extra Unix questions in the review slides](https://zoo.cs.yale.edu/classes/cs201/fall_2025/lectures/CS201MT2review4up.pdf#page=20). Look for clues close to each blank. A process ID connects a background job to its entry in `ps`. Two listings can show which file’s timestamp changed. The commands printed near the start can explain several lines of output near the end.

Examples from the [course review](https://zoo.cs.yale.edu/classes/cs201/fall_2025/lectures/midterm2review.pdf#page=82) and [Unix notes](https://zoo.cs.yale.edu/classes/cs201/UNIX.html) also inform the exercises on file modes, redirection, aliases, and foreground and background jobs.

The 8, 12, and 16 test presets put three quarters of each set at Core or Medium. For example, a set of eight has one Warm-up, three Core, three Medium, and one Medium+ test, shuffled. Single tests use the same mix over 20 draws. The levels estimate how much evidence you have to combine. At the upper end, you might distinguish two jobs or work out the order of the files in a comparison. None of the new exercises require a pipeline.

Assume Bash with GNU utilities, C ordering, newline-terminated text, simulated metadata, and abbreviated spacing. The exercise is to reconstruct the operations, without hardcoding output. Some transcripts have multiple solutions. Student input is never executed. The app models a subset of filters and redirections in memory, compares permission changes by their resulting bits, and recognizes common alternatives for other commands. A mismatch can mean a valid spelling is unsupported. Check the worked solution when unsure. Grading is independent so an early error never hides later evidence.

## Development

No dependencies are needed to use the trainer. With Node installed, run `node test.cjs` to check each topic, command variety across sets, saved transcripts, the difficulty distribution, and the grader. Use `node bundle.cjs` to produce a self-contained ZooShell.html. The optional `node tests/browser.cjs` smoke test uses Playwright and Chrome. It accepts an alternate HTML file path as its first argument.

The current exercises live in transcript.js. The generator.js entry point also replays older saved sessions. The file practice.js draws difficulty levels, chooses blanks, and assembles sets. The grader in grade.js implements a restricted in-memory filter model. The searchable reference is in guide.js. Keyboard controls, session state, rendering and feedback are in app.js.

## GitHub Pages

Each push to `main` runs `node test.cjs` before publishing. The [Pages workflow](.github/workflows/pages.yml) bundles the app into a single public `index.html`. You can also run **Publish Unix practice** manually on `main` from the Actions tab.

The browser saves answers locally. The hosted trainer and the offline copy keep separate sessions.
