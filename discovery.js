// Original exercises for Principle 3. The account and machine reports are simulated.
const DISCOVERY = [
  {
    title: 'The revised guest list',
    p: 3,
    intro: 'Two replies changed the guest list. Search by the YES or NO label and preserve the order of the names.',
    lines: [
      '$ ls -1',
      'draft',
      'final',
      '$ cat draft',
      'YES Ada',
      'NO Ben',
      'YES Cal',
      'YES Eve',
      '$ cat final',
      'YES Ada',
      'YES Ben',
      'YES Cal',
      'YES Eve',
      'NO Gia',
      [
        ['file draft'],
        'The output describes the contents of one file without printing any names.',
        'file inspects the data in draft. The filename followed by ASCII text identifies its report.'
      ],
      'draft: ASCII text',
      [
        ['diff draft final'],
        'The line marked < belongs to the first input. The line marked > belongs to the second.',
        '2c2 changes the second line from NO Ben to YES Ben. Then 4a5 adds Gia after line 4 of draft. Both clues put draft first.'
      ],
      '2c2',
      '< NO Ben',
      '---',
      '> YES Ben',
      '4a5',
      '> NO Gia',
      [
        [
          'grep YES final > guests', 'grep ^YES final > guests', "grep '^YES ' final > guests",
          'grep -F YES final > guests', 'fgrep YES final > guests', 'grep -v NO final > guests',
          'grep -v ^NO final > guests', 'grep YES < final > guests', 'cat final | grep YES > guests',
          'cat final | grep ^YES > guests', 'cat final | grep -v NO > guests'
        ],
        'Read the next command. The new file must include Ben and exclude Gia.',
        'Only final has Ben marked YES. Filtering its YES lines into guests creates the file silently, which explains the immediate next prompt.'
      ],
      '$ cat guests',
      'YES Ada',
      'YES Ben',
      'YES Cal',
      'YES Eve',
      [
        ['diff final guests'],
        'Which file has a fifth line that would need to disappear?',
        '5d4 deletes line 5 of the first file to match the second. The < marker confirms that NO Gia belongs to final.'
      ],
      '5d4',
      '< NO Gia',
      [
        ['grep NO draft final', 'grep ^NO draft final', "grep '^NO ' draft final", 'grep -F NO draft final', 'fgrep NO draft final', 'grep -v YES draft final', 'grep -v ^YES draft final', 'grep NO *', 'grep ^NO *', 'grep -v YES *'],
        'Both matching lines carry a filename. Pass the files together so the search can label each match.',
        'grep prefixes each match with its filename when given multiple files. Searching draft before final gives Ben first and Gia second. Piping both files through cat would lose the labels.'
      ],
      'draft:NO Ben',
      'final:NO Gia'
    ]
  },
  {
    title: 'A dot in the data',
    p: 3,
    intro: 'A recorder stored four tags separated by zero bytes. Use the pattern lab. in both searches, first as a regular expression and then as literal text.',
    lines: [
      "$ printf 'lab.1\\000labX1\\000lab.2\\000x-lab\\000' > raw",
      '$ file --help | head -n 2',
      'Usage: file [OPTION...] [FILE...]',
      'Determine type of FILEs.',
      '$ file raw',
      'raw: data',
      [
        ['stat raw'],
        'Look for the command that reports an inode, permissions and three timestamps together.',
        'stat shows file metadata. Each of the four tags has five printable bytes and a zero byte, accounting for all 24 bytes.'
      ],
      '  File: raw',
      '  Size: 24         Blocks: 8          IO Block: 4096   regular file',
      'Device: 8,1    Inode: 41725       Links: 1',
      'Access: (0644/-rw-r--r--)  Uid: (10412/ student)   Gid: (10412/ student)',
      'Access: 2026-12-08 10:19:40.000000000 -0500',
      'Modify: 2026-12-08 10:19:37.000000000 -0500',
      'Change: 2026-12-08 10:19:37.000000000 -0500',
      ' Birth: -',
      [
        ['strings raw > tags', 'strings < raw > tags', 'cat raw | strings > tags', 'strings -a raw > tags', "tr '\\000' '\\n' < raw > tags", "tr '\\0' '\\n' < raw > tags", "cat raw | tr '\\000' '\\n' > tags"],
        'Extract the printable runs from raw and save them in the file read at the next prompt.',
        'strings prints runs of at least four printable characters by default. Each zero byte ends a run. Redirecting the output puts one tag per line in tags.'
      ],
      '$ cat tags',
      'lab.1',
      'labX1',
      'lab.2',
      'x-lab',
      [
        ["grep 'lab.' tags", "grep 'lab.' < tags", "cat tags | grep 'lab.'", "grep -E 'lab.' tags", "egrep 'lab.' tags", "grep '^lab.' tags"],
        'The X counts as a match, but the final line ends too soon.',
        'In a regular expression, a dot matches one character. The first three lines have a character after lab. The last line ends immediately after lab.'
      ],
      'lab.1',
      'labX1',
      'lab.2',
      [
        [
          "grep -F 'lab.' tags > exact", "fgrep 'lab.' tags > exact", "grep 'lab\\.' tags > exact",
          "grep 'lab[.]' tags > exact", "grep -F 'lab.' < tags > exact", "fgrep 'lab.' < tags > exact",
          "cat tags | grep -F 'lab.' > exact", "cat tags | fgrep 'lab.' > exact", "cat tags | grep 'lab\\.' > exact"
        ],
        'The saved list skips labX1. Use a fixed-string search to give the dot its literal meaning.',
        'grep -F and fgrep look for the literal string lab. A period must follow the b, so only lab.1 and lab.2 reach exact.'
      ],
      '$ cat exact',
      'lab.1',
      'lab.2',
      [
        ['diff tags exact'],
        'The two discarded lines both carry < markers. Start with the longer file.',
        'Removing lines 2 and 4 of tags leaves the two lines in exact. The right side of each d counts the lines retained up to that point.'
      ],
      '2d1',
      '< labX1',
      '4d2',
      '< x-lab'
    ]
  },
  {
    title: 'A shared login node',
    p: 3,
    intro: 'Identify your account and check who else is using the machine. Use a single command for each report.',
    lines: [
      '$ date',
      'Tue Dec  8 10:41:00 EST 2026',
      [
        ['whoami', 'echo $USER', 'id -un', 'id -nu', 'id -u -n', 'id -n -u', 'logname', 'printenv USER'],
        'Find the command that prints only your account name.',
        'whoami prints the name associated with your effective user ID. id -un asks for the same user ID in name form.'
      ],
      'student',
      [
        ['id', 'id student', 'id $USER'],
        'One report ties together the user number, primary group and other memberships.',
        'id gives the numeric user and group IDs alongside their names. The extra group cs201 appears in the groups field.'
      ],
      'uid=10412(student) gid=10412(student) groups=10412(student),20001(cs201)',
      '$ finger student | head -n 2',
      'Login: student                      Name: Alex Student',
      'Directory: /home/student             Shell: /bin/bash',
      [
        ['who', 'who -s'],
        'There is one row per active terminal, each with a login time and origin.',
        'who lists current logins. The pts entries identify terminals, and each parenthesized name tells you where the session came from.'
      ],
      'student  pts/0        2026-12-08 09:15 (library)',
      'riley    pts/1        2026-12-08 10:30 (studio)',
      [
        ['uptime'],
        'The duration is time since the machine booted. The three trailing numbers describe system load.',
        'uptime combines the current time, time since boot, logged-in user count and load averages over 1, 5 and 15 minutes.'
      ],
      ' 10:41:12 up 2 days,  3:15,  2 users,  load average: 0.08, 0.12, 0.10',
      [
        ['w'],
        'This combines a load summary with each session’s current activity. Look at the WHAT column.',
        'w adds per-session activity to an uptime-style header. The WHAT column shows student running the reporting command and riley editing notes.'
      ],
      ' 10:41:15 up 2 days,  3:15,  2 users,  load average: 0.08, 0.12, 0.10',
      'USER     TTY      FROM       LOGIN@   IDLE   JCPU   PCPU WHAT',
      'student  pts/0    library    09:15    0.00s  0.13s  0.01s w',
      'riley    pts/1    studio     10:30    3:02   0.30s  0.25s vim notes',
      '$ last -n 2 | head -n 2',
      'riley    pts/1        studio           Tue Dec  8 10:30   still logged in',
      'student  pts/0        library          Tue Dec  8 09:15   still logged in'
    ]
  },
  {
    title: 'Running out of space',
    p: 3,
    intro: 'Identify the kernel and distribution, then check storage and memory. This Linux host has the release-reporting tool installed. Use default units.',
    lines: [
      [
        ['uname', 'uname -s', 'uname --kernel-name'],
        'The output names the kernel alone, without a version, machine name or distribution.',
        'uname prints the kernel name by default. The -s option requests that same field explicitly.'
      ],
      'Linux',
      [
        ['lsb_release -a', 'lsb_release --all'],
        'The Linux Standard Base utility can report all distribution fields with the -a option.',
        'lsb_release -a identifies the distribution, version and codename. The first line concerns optional LSB modules. The distribution details still follow.'
      ],
      'No LSB modules are available.',
      'Distributor ID: Ubuntu',
      'Description:    Ubuntu 22.04.3 LTS',
      'Release:        22.04',
      'Codename:       jammy',
      '$ pwd',
      '/home/student',
      '$ info ls > guide',
      [
        ['du', 'du .', 'du -k', 'du -k .'],
        'Each directory gets a subtotal. The final dot includes everything under the current directory.',
        'du walks the current directory tree. The total for ./project already includes ./project/data, so adding all the displayed rows would count the data twice.'
      ],
      '24      ./notes',
      '48000   ./project/data',
      '48120   ./project',
      '48200   .',
      [
        ['quota', 'quota student', 'quota -u student', 'quota -u', 'quota $USER'],
        'Look for a per-account disk limit. The previous report measured usage alone.',
        'quota reports account usage and limits. With 48,200 blocks used and a hard limit of 50,000, the account can use 1,800 more blocks.'
      ],
      'Disk quotas for user student (uid 10412):',
      '     Filesystem  blocks   quota   limit   grace   files   quota   limit   grace',
      '     home:/data   48200       0   50000             613       0       0',
      [
        ['free', 'free -k', 'free --kibi'],
        'The Mem and Swap rows refer to resources shared by processes across the machine.',
        'free shows system memory and swap in KiB by default. The available memory column cannot tell you how many blocks remain in your home-directory quota.'
      ],
      '               total        used        free      shared  buff/cache   available',
      'Mem:        16384000     4132000     8012000      124000     4240000    11896000',
      'Swap:        4194304           0     4194304'
    ]
  }
];
