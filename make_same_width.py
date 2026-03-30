import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    # Fix top card
    if "top half" in line.casefold():
        # find the <Grid item xs={12}> enclosing it and force width
        for j in range(i, i+3):
            if "<Grid item" in lines[j]:
                lines[j] = lines[j].replace("<Grid item xs={12}>", '<Grid item xs={12} sx={{ width: "100%" }}>')
                break
        # find the <Card> and force width
        for j in range(i, i+10):
            if "<Card sx={{" in lines[j]:
                lines[j] = lines[j].replace("<Card sx={{", '<Card sx={{ width: "100%",')
                break
    
    # Fix bottom card
    if "bottom half" in line.casefold():
        for j in range(i, i+3):
            if "<Grid item" in lines[j]:
                lines[j] = lines[j].replace("<Grid item xs={12}>", '<Grid item xs={12} sx={{ width: "100%" }}>')
                break
        for j in range(i, i+10):
            if "<Card sx={{" in lines[j]:
                lines[j] = lines[j].replace("<Card sx={{", '<Card sx={{ width: "100%",')
                break

with open(target_file, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Forced width 100% onto both outer blocks.")
