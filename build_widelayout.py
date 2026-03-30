import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

new_content = """                      {/* Top Left: Core Identity & Password Trigger */}
                      <Grid item xs={12} md={8}>
                        <Box sx={{ 
                          p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)",
                          height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center'
                        }}>
                          <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 4, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                            <PersonIcon sx={{ color: '#06B6D4' }} /> Core Identity
                          </Typography>

                          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, gap: 4, alignItems: 'center' }}>
                            {/* Avatar */}
                            <Box sx={{ 
                              width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', flexShrink: 0,
                              display: 'flex', justifyContent: 'center', alignItems: 'center',
                              border: '3px solid rgba(96, 165, 250, 0.5)', boxShadow: '0 0 25px rgba(59, 130, 246, 0.2)'
                            }}>
                              <AccountCircleIcon sx={{ fontSize: 100, color: '#60A5FA' }} />
                            </Box>

                            {/* Info Fields */}
                            <Box sx={{ flexGrow: 1, width: '100%', display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <TextField
                                fullWidth label="Full Name" variant="filled" value={profileData.name}
                                onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                                sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                              />
                              <TextField
                                fullWidth InputProps={{ readOnly: true }} label="Email ID" variant="filled" value={profileData.email}
                                sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                              />
                            </Box>

                            {/* Actions */}
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 220, width: {xs: '100%', lg: 'auto'}, alignSelf: 'stretch', justifyContent: 'center' }}>
                              <Button
                                variant="contained" onClick={handleUpdateProfile} disabled={isSaving}
                                sx={{
                                  background: "linear-gradient(90deg, #3B82F6, #06B6D4)", py: 1.5, borderRadius: 3, fontWeight: 700,
                                  boxShadow: "0 0 15px rgba(6, 182, 212, 0.4)", "&:hover": { boxShadow: "0 0 25px rgba(6, 182, 212, 0.6)" },
                                }}
                              >
                                {isSaving ? "Syncing..." : "Update Profile"}
                              </Button>
                              <Button
                                variant="outlined" onClick={() => setIsPasswordModalOpen(true)}
                                sx={{
                                  color: "#60A5FA", borderColor: "#3B82F6", py: 1.5, borderRadius: 3, fontWeight: 600, borderWidth: 2,
                                  "&:hover": { borderColor: "#60A5FA", background: "rgba(96, 165, 250, 0.1)", borderWidth: 2 },
                                  display: 'flex', alignItems: 'center', gap: 1
                                }}
                              >
                                <VpnKeyIcon fontSize="small" /> Update Credentials
                              </Button>
                            </Box>
                          </Box>
                        </Box>
                      </Grid>

                      {/* Top Right: Professional Resume */}
                      <Grid item xs={12} md={4}>\n"""

# Reconstruct file
# lines[0 : 443] contains lines 1 to 443
# lines[495: ] contains lines 496 onwards
final_lines = lines[:443] + [new_content] + lines[495:]

with open(target_file, "w", encoding="utf-8") as f:
    f.writelines(final_lines)

print("Wide layout updated successfully.")
