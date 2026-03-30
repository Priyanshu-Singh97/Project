import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(len(lines)):
    # 1. Expand master flex container to consume all empty screen real-estate
    if "maxWidth: 1200" in lines[i]:
        lines[i] = lines[i].replace('maxWidth: 1200, mx: "auto"', 'width: "100%", px: { xs: 1, md: 2 }')
    
    # 2. Tighten padding on the outer glassy card to let internal blocks occupy the unoccupied space
    if "p: { xs: 2, md: 4 }" in lines[i]:
        lines[i] = lines[i].replace("p: { xs: 2, md: 4 }", "p: { xs: 2, md: 2.5 }")
        
    # 3. Tighten the Grid gutter between internal boxes so they merge into the empty space
    if "spacing={4}" in lines[i] and i > 430:
        lines[i] = lines[i].replace("spacing={4}", "spacing={3}")

with open(target_file, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Applied full-bleed expansion to eradicate unoccupied space.")
