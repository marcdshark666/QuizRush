"""Ersätt texten från START (inklusive) till END (exklusive) i en fil med innehållet i NY.
Användning: python splice.py fil START END ny.txt   (START/END måste vara unika)"""
import sys
fil, start, end, ny = sys.argv[1:5]
s = open(fil, encoding='utf8').read()
assert s.count(start) == 1, f'START förekommer {s.count(start)} ggr'
a = s.index(start)
b = s.index(end, a)
s = s[:a] + open(ny, encoding='utf8').read() + s[b:]
open(fil, 'w', encoding='utf8', newline='').write(s)
print('ok', a, b)
