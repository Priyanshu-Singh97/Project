import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(len(lines)):
    # Increase maximum width 
    if "maxWidth: 1000" in lines[i]:
        lines[i] = lines[i].replace("maxWidth: 1000", "maxWidth: 1200")
        
    # Check for Grid container spacing={4} that are inside the Cards.
    # The first one at line 435 is outside. The others are inside.
    # But wait, we can just add justifyContent='center' to ALL Grid containers in the Profile block!
    if "<Grid container spacing={4}>" in lines[i] and i > 430:
        lines[i] = lines[i].replace("<Grid container spacing={4}>", "<Grid container spacing={4} justifyContent=\"center\" alignItems=\"stretch\">")

with open(target_file, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Applied width expansion and central alignment overrides.")
