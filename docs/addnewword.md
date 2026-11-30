split.py is the helper I use to put new word cards into the right level files without creating duplicates.

What it does

It reads a batch file I write, where each line starts with a level number:
2|발생하다|v|to occur|yuzaga kelmoq|происходить|...
It looks at the first number (1, 2 or 3) and adds the rest of the line to topik1.txt, topik2.txt or topik3.txt.
It skips any word that's already in any of those files. That's how TOPIK 1–3 stay free of duplicates.
At the end it prints a count, for example {'topik1': 19, 'topik2': 370, 'topik3': 66} skipped as duplicates: 5.

Do you need it?

No. The app and ./install.sh build only use build.py and the topik*.txt files.
It's only useful if you add words yourself later. Write the lines with a level number in front, save them as something like new.txt, then run:
python3 content/split.py new.txt
./install.sh build
If you don't plan to do that, you can delete it.