import ast

p = r"c:/Users/naincy/jarvish ai/backend/app/ai/graph.py"
with open(p, encoding="utf-8") as f:
    lines = f.read().split("\n")

# Find the line that is exactly "try:" at column 0 (followed by the app invoke)
for i, line in enumerate(lines):
    if line == "try:" and i + 1 < len(lines) and "app = _get_or_create_graph()" in lines[i + 1]:
        lines[i] = "    try:"
        break

src = "\n".join(lines)
try:
    ast.parse(src)
    print("SYNTAX OK")
except SyntaxError as e:
    print("STILL BROKEN:", e)

with open(p, "w", encoding="utf-8") as f:
    f.write(src)
