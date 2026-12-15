# ZooShell

Offline Unix exam practice for Yale CS 201 / CPSC 2010, Fall 2026. Open **index.html** in a browser. No installation, account, or local server is needed. Nothing entered in the trainer runs in a real shell.

## A first study session

1. Start in **Practice**. Read beyond each blank before answering. A later prompt can show what a silent command changed. Enter jumps forward, Shift+Enter goes back, and Enter on the fifth practice command checks the transcript.
2. Open **Mock exam** and choose **Select review set (P3–6)** for one transcript from each of the four review topics. Select all six principles and six transcripts for comprehensive practice. The clock counts up unless you set a time limit. A countdown continues across reloads and grades on expiry or when you return.
3. For paper practice, **Print exam + key** puts a fresh selection of questions first, followed by separate solution pages. It uses your topic and length choices. Paper attempts are untracked.
4. In **Progress**, revisit missed or assisted transcripts. A clean practice run clears the corresponding review item. **Command guide** includes search and quick recall rounds of up to ten cards from the active filter.

## What the scores mean

The bank has 30 original five-blank transcripts. Each question is independent. An incorrect command never changes the following evidence. Example dates, paths, accounts, PIDs and system reports are simulated. Assume Bash on Linux with simplified spacing. Each transcript starts a fresh session.

The checker compares tokenized answers, common Bash spelling variants and, for the chmod questions, the resulting permission bits. It does not run an interpreter. Valid alternatives can be missed and textual matches are not a proof of equivalence. Use **Compare answers** for a manual decision. Hints are free in practice. Revealed answers receive no credit. Exam feedback stays hidden until submission. Only the latest submitted exam retains a detailed review, until a new exam replaces it. The last 50 scores, practice attempts and recall progress are stored locally. Use the same browser and file location to keep progress. Browser privacy settings may disable storage.

## Basis and scope

* [Fall 2026 course](https://zoo.cs.yale.edu/classes/cs201/) and [December 11 final review](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/1211.html) specify Unix through Principle 6. The [course Unix guide](https://zoo.cs.yale.edu/classes/cs201/UNIX.html) provides the topic list. Principle 0 covers the command line and editing shortcuts. Principle 7 networking is outside this review.
* The [practice final](https://zoo.cs.yale.edu/classes/cs201/fall_2026/materials/p-final.pdf) has no Unix section. The question format comes from the separate review transcripts for [Part 3](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart3.redacted), [Part 4](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart4.redacted), [Part 5](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart5.redacted) and [Part 6](https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart6.redacted).
* This is an independent study project. The practice weights, lengths and timers are not official predictions. The guide includes supplemental examples. Some less common commands appear only in the guide and recall drills.

## Development

The application is static HTML, CSS and JavaScript, with no external runtime dependencies. Run `node test.cjs` to validate the content and grader. Run `node bundle.cjs` for a portable single-file copy. The optional browser tests use Playwright with locally installed Chrome. Run `node tests/browser.cjs` and `node tests/print.cjs` from the repository root with Playwright available. Screenshots are written in the current directory.

Question sets live in foundations.js, discovery.js, advanced.js and challenge.js. Each exercise has a principle number, title, introduction and transcript lines. A string starting with a dollar prompt is a visible command. An array is a missing command with accepted examples, a hint, an explanation and an optional prompt path. Preserve the order of existing sets to maintain saved practice indices. The checker in grade.js handles common syntax variations. Guide rows are stored in guide.js.
