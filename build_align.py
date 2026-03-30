import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

start_idx = -1
end_idx = -1

for i, line in enumerate(lines):
    if "{/* Top Half: Core Identity & Upload Resume */}" in line:
        for j in range(i, i+10):
            if "<Grid container spacing={4}>" in lines[j]:
                start_idx = j + 1
                break
        break

for i in range(start_idx, len(lines)):
    if "{/* Bottom Half: Academic & Technical Skills */}" in line:
        # Find the end of the lower container grid
        for j in range(i+5, len(lines)):
            if "                  </Card>" in lines[j]:
                # The line before </Card> is the </Grid> for the lower grid container
                end_idx = j - 1
                break
        break

# We will completely replace both Grid containers inner content (the 4 Grid item xs=12 md=6 boxes).

new_content = """                      {/* Top Left: Core Identity & Actions */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{
                          p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)",
                          height: '100%', display: 'flex', flexDirection: 'column'
                        }}>
                          <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 3, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                            <PersonIcon sx={{ color: '#06B6D4' }} /> Core Identity
                          </Typography>

                          {/* Top Flexible Content */}
                          <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}>
                              <Box sx={{
                                width: 110, height: 110, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', flexShrink: 0,
                                display: 'flex', justifyContent: 'center', alignItems: 'center',
                                border: '3px solid rgba(96, 165, 250, 0.5)', boxShadow: '0 0 20px rgba(59, 130, 246, 0.2)'
                              }}>
                                <AccountCircleIcon sx={{ fontSize: 80, color: '#60A5FA' }} />
                              </Box>
                            </Box>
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

                          {/* Pinned Bottom Actions */}
                          <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 2, pt: 3.5 }}>
                            <Button
                              variant="contained" onClick={handleUpdateProfile} disabled={isSaving}
                              sx={{
                                background: "linear-gradient(90deg, #3B82F6, #06B6D4)", py: 1.5, borderRadius: 3, fontWeight: 700, width: '100%',
                                boxShadow: "0 0 15px rgba(6, 182, 212, 0.4)", "&:hover": { boxShadow: "0 0 25px rgba(6, 182, 212, 0.6)" },
                              }}
                            >
                              {isSaving ? "Syncing..." : "Update Profile"}
                            </Button>
                            <Button
                              variant="outlined" onClick={() => setIsPasswordModalOpen(true)}
                              sx={{
                                color: "#60A5FA", borderColor: "#3B82F6", py: 1, borderRadius: 3, fontWeight: 600, width: '100%', borderWidth: 2,
                                "&:hover": { borderColor: "#60A5FA", background: "rgba(96, 165, 250, 0.1)", borderWidth: 2 },
                                display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'center'
                              }}
                            >
                              <VpnKeyIcon fontSize="small" /> Update Credentials
                            </Button>
                          </Box>
                        </Box>
                      </Grid>

                      {/* Top Right: Professional Resume */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{
                          p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)",
                          height: '100%', display: 'flex', flexDirection: 'column'
                        }}>
                          <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 3, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                            <FileText /> Professional Resume
                          </Typography>
                          
                          {/* Top Flexible Content (Centered Icon Block) */}
                          <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <Box sx={{
                              py: 4, px: 2, border: uploadSuccess ? '3px solid #22C55E' : '2px dashed rgba(255,255,255,0.2)', 
                              borderRadius: 4, background: profileData.resume_path ? 'rgba(34, 197, 94, 0.1)' : 'rgba(0,0,0,0.2)', textAlign: 'center',
                              transition: 'all 0.5s ease', animation: uploadSuccess ? 'pulse-green 1.5s infinite' : 'none',
                              '@keyframes pulse-green': {
                                '0%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0.4)' },
                                '70%': { boxShadow: '0 0 0 15px rgba(34, 197, 94, 0)' },
                                '100%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0)' },
                              }
                            }}>
                              {profileData.resume_path ? (
                                <Box>
                                  <VerifiedIcon sx={{ color: '#22C55E', fontSize: 60, mb: 1, filter: 'drop-shadow(0 0 5px rgba(34, 197, 94, 0.5))' }} />
                                  <Typography variant="h6" sx={{ color: '#fff' }}>Verified Resume</Typography>
                                  <Typography variant="caption" sx={{ color: '#22C55E', fontWeight: 600 }}>Ready for Representation</Typography>
                                </Box>
                              ) : (
                                <Box>
                                  <CloudUploadIcon sx={{ color: '#3B82F6', fontSize: 60, mb: 1 }} />
                                  <Typography variant="body2" sx={{ color: '#CBD5E1' }}>Enhance Profile completeness</Typography>
                                </Box>
                              )}
                            </Box>
                          </Box>

                          {/* Pinned Bottom Actions */}
                          <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', pt: 3.5, pb: 1.5 }}>
                            <input accept="application/pdf" style={{ display: 'none' }} id="resume-upload-input" type="file" onChange={handleResumeUpload} />
                            <label htmlFor="resume-upload-input" style={{ width: '100%', margin: 0 }}>
                              <Button
                                variant="outlined" component="span" disabled={isSaving} fullWidth
                                sx={{ 
                                  color: '#60A5FA', borderColor: '#3B82F6', borderWidth: 2, py: 1.5, borderRadius: 3, fontWeight: 600,
                                  '&:hover': { borderWidth: 2, background: 'rgba(59, 130, 246, 0.15)', borderColor: '#60A5FA' }
                                }}
                              >
                                {profileData.resume_path ? "Replace Document" : "Upload Resume"}
                              </Button>
                            </label>
                          </Box>
                        </Box>
                      </Grid>
                    </Grid>
                  </Card>
                </Grid>

                {/* Bottom Half: Academic & Technical Skills */}
                <Grid item xs={12} sx={{ width: '100%' }}>
                  <Card sx={{ 
                    width: '100%', p: { xs: 2, md: 4 }, borderRadius: 5, 
                    background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)",
                    border: "1px solid rgba(96, 165, 250, 0.3)", boxShadow: "0 0 25px rgba(59, 130, 246, 0.15)", mt: -2
                  }}>
                    <Grid container spacing={4}>
                      
                      {/* Bottom Left: Academic & Experience */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{
                          p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)",
                          height: '100%', display: 'flex', flexDirection: 'column'
                        }}>
                          <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 3, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                            <SchoolIcon sx={{ color: '#06B6D4' }} /> Academic & Experience
                          </Typography>
                          
                          {/* Dynamically Stretchy Content */}
                          <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                            <TextField
                              fullWidth multiline minRows={2} label="Qualifications" variant="filled"
                              value={profileData.qualifications} onChange={(e) => setProfileData({...profileData, qualifications: e.target.value})}
                              sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                            />
                            <TextField
                              fullWidth multiline minRows={3} label="Work Experience" variant="filled"
                              value={profileData.experience} onChange={(e) => setProfileData({...profileData, experience: e.target.value})}
                              sx={{ flexGrow: 1, display: 'flex', "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2, height: '100%' }, "& .MuiInputBase-root": { color: "#fff", height: '100%', alignItems: 'flex-start' }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                            />
                          </Box>
                        </Box>
                      </Grid>

                      {/* Bottom Right: Technical Skills */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{
                          p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)",
                          height: '100%', display: 'flex', flexDirection: 'column'
                        }}>
                          <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 3, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                            <TerminalIcon sx={{ color: '#06B6D4' }} /> Technical Skills
                          </Typography>
                          
                          {/* Dynamically Stretchy Content */}
                          <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                            <TextField
                              fullWidth multiline minRows={8} label="Your Tech Stack" variant="filled"
                              value={profileData.skills} onChange={(e) => setProfileData({...profileData, skills: e.target.value})}
                              sx={{ flexGrow: 1, display: 'flex', "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2, height: '100%' }, "& .MuiInputBase-root": { color: "#fff", height: '100%', alignItems: 'flex-start' }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                            />
                          </Box>
                        </Box>
                      </Grid>\n"""

if start_idx != -1 and end_idx != -1:
    final_lines = lines[:start_idx] + [new_content] + lines[end_idx:]
    with open(target_file, "w", encoding="utf-8") as f:
        f.writelines(final_lines)
    print("Inner boxes aligned flawlessly.")
else:
    print("Could not find boundaries!")
