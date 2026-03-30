import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(len(lines)):
    # 1. Revert to 1000px max width to compress the inner boxes and eliminate inner void space
    if 'width: "100%", px: { xs: 1, md: 2 }' in lines[i]:
        lines[i] = lines[i].replace('width: "100%", px: { xs: 1, md: 2 }', 'maxWidth: 1000, mx: "auto"')
    
    # 2. Revert outer glassy padding to push content pleasantly towards center
    if 'p: { xs: 2, md: 2.5 }' in lines[i]:
        lines[i] = lines[i].replace('p: { xs: 2, md: 2.5 }', 'p: { xs: 2, md: 4 }')
        
    # 3. Restore comfortable layout spacing
    if 'spacing={3} justifyContent="center" alignItems="stretch"' in lines[i]:
        lines[i] = lines[i].replace('spacing={3} justifyContent="center" alignItems="stretch"', 'spacing={4} justifyContent="center" alignItems="stretch"')

with open(target_file, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Reverted to compact grid to crush inner unoccupied space.")
