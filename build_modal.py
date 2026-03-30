import os

target_file = r"d:\Arjuna_Ai\frontend\src\Welcome.jsx"

with open(target_file, "r", encoding="utf-8") as f:
    lines = f.readlines()

# 1. Add Dialog imports
for i, line in enumerate(lines):
    if "Divider," in line:
        # Check if already imported
        if "Dialog," not in "".join(lines[i:i+5]):
            lines.insert(i + 1, "  Dialog,\n  DialogTitle,\n  DialogContent,\n  DialogActions,\n")
        break

# 2. Add State
for i, line in enumerate(lines):
    if "const [notification, setNotification]" in line:
        if "isPasswordModalOpen" not in "".join(lines[i:i+5]):
            lines.insert(i + 1, "  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);\n")
        break

# Recalculate start and end indices dynamically for safety
start_idx = -1
end_idx = -1

for i, line in enumerate(lines):
    if "isProfileLoading ?" in line:
        # The container is the `Grid container` block inside the `else` condition of isProfileLoading
        for j in range(i+1, len(lines)):
            if "<Grid container spacing={4}>" in lines[j]:
                start_idx = j
                break
        break

for i in range(start_idx + 1, len(lines)):
    if "// ✅ UPDATED EXAMS SECTION" in lines[i]:
        # Back up a few lines to hit the outer </Grid>
        for j in range(i-1, start_idx, -1):
            if "</Grid>" in lines[j] and ")} " not in lines[j] and ");" not in lines[j]:
                end_idx = j
                break
        break

new_content = """              <Grid container spacing={4}>
                {/* Top Half: Core Identity & Upload Resume */}
                <Grid item xs={12}>
                  <Card sx={{ 
                    p: { xs: 2, md: 4 }, borderRadius: 5, 
                    background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)",
                    border: "1px solid rgba(96, 165, 250, 0.3)", boxShadow: "0 0 25px rgba(59, 130, 246, 0.15)"
                  }}>
                    <Grid container spacing={4}>
                      {/* Top Left: Core Identity & Password Trigger */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{ 
                          p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)",
                          height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center'
                        }}>
                          <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 3, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, alignSelf: 'flex-start', textTransform: 'uppercase', letterSpacing: 1 }}>
                            <PersonIcon sx={{ color: '#06B6D4' }} /> Core Identity
                          </Typography>

                          <Box sx={{ 
                            width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', 
                            display: 'flex', justifyContent: 'center', alignItems: 'center', mb: 3,
                            border: '2px solid rgba(96, 165, 250, 0.5)', boxShadow: '0 0 20px rgba(59, 130, 246, 0.2)'
                          }}>
                            <AccountCircleIcon sx={{ fontSize: 75, color: '#60A5FA' }} />
                          </Box>

                          <TextField
                            fullWidth label="Full Name" variant="filled" value={profileData.name}
                            onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                            sx={{ mb: 2, "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff", textAlign: 'center' }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                          />
                          <TextField
                            fullWidth InputProps={{ readOnly: true }} label="Email ID" variant="filled" value={profileData.email}
                            sx={{ mb: 4, "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff", textAlign: 'center' }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                          />

                          <Button
                            variant="contained" onClick={handleUpdateProfile} disabled={isSaving}
                            sx={{
                              mt: 'auto', background: "linear-gradient(90deg, #3B82F6, #06B6D4)", py: 1.5, borderRadius: 3, fontWeight: 700, width: '100%',
                              boxShadow: "0 0 15px rgba(6, 182, 212, 0.4)", "&:hover": { boxShadow: "0 0 25px rgba(6, 182, 212, 0.6)" },
                            }}
                          >
                            {isSaving ? "Syncing..." : "Update Profile"}
                          </Button>
                          <Button
                            variant="outlined" onClick={() => setIsPasswordModalOpen(true)}
                            sx={{
                              mt: 2, color: "#60A5FA", borderColor: "#3B82F6", py: 1, borderRadius: 3, fontWeight: 600, width: '100%', borderWidth: 2,
                              "&:hover": { borderColor: "#60A5FA", background: "rgba(96, 165, 250, 0.1)", borderWidth: 2 },
                              display: 'flex', alignItems: 'center', gap: 1
                            }}
                          >
                            <VpnKeyIcon fontSize="small" /> Update Credentials
                          </Button>
                        </Box>
                      </Grid>

                      {/* Top Right: Professional Resume */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <Box sx={{ 
                            flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 3, 
                            borderRadius: 4, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(96, 165, 250, 0.2)", textAlign: 'center'
                          }}>
                            <Typography variant="h6" sx={{ color: "#06B6D4", mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, fontWeight: 700 }}>
                              <FileText /> Professional Resume
                            </Typography>
                            
                            <Box sx={{ 
                              py: 4, px: 2, border: uploadSuccess ? '3px solid #22C55E' : '2px dashed rgba(255,255,255,0.2)', 
                              borderRadius: 4, mb: 3, background: profileData.resume_path ? 'rgba(34, 197, 94, 0.1)' : 'rgba(0,0,0,0.2)',
                              transition: 'all 0.5s ease', animation: uploadSuccess ? 'pulse-green 1.5s infinite' : 'none',
                              '@keyframes pulse-green': {
                                '0%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0.4)' },
                                '70%': { boxShadow: '0 0 0 15px rgba(34, 197, 94, 0)' },
                                '100%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0)' },
                              }
                            }}>
                              {profileData.resume_path ? (
                                <Box>
                                  <VerifiedIcon sx={{ color: '#22C55E', fontSize: 50, mb: 1, filter: 'drop-shadow(0 0 5px rgba(34, 197, 94, 0.5))' }} />
                                  <Typography variant="h6" sx={{ color: '#fff' }}>Verified Resume</Typography>
                                  <Typography variant="caption" sx={{ color: '#22C55E', fontWeight: 600 }}>Ready for Professional Representation</Typography>
                                  {uploadSuccess && (
                                    <Typography variant="body2" sx={{ mt: 1, color: '#22C55E', animation: 'fadeIn 0.5s' }}>
                                      ✨ Successfully Uploaded!
                                    </Typography>
                                  )}
                                </Box>
                              ) : (
                                <Box>
                                  <CloudUploadIcon sx={{ color: '#3B82F6', fontSize: 50, mb: 1 }} />
                                  <Typography variant="body2" sx={{ color: '#CBD5E1' }}>Enhance your Profile completeness by uploading a PDF resume</Typography>
                                </Box>
                              )}
                            </Box>

                            <input accept="application/pdf" style={{ display: 'none' }} id="resume-upload-input" type="file" onChange={handleResumeUpload} />
                            <label htmlFor="resume-upload-input">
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
                <Grid item xs={12}>
                  <Card sx={{ 
                    p: { xs: 2, md: 4 }, borderRadius: 5, 
                    background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)",
                    border: "1px solid rgba(96, 165, 250, 0.3)", boxShadow: "0 0 25px rgba(59, 130, 246, 0.15)", mt: -2
                  }}>
                    <Grid container spacing={4}>
                      
                      {/* Bottom Left: Academic & Experience */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <Box sx={{ 
                            p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)",
                            border: "1px solid rgba(96, 165, 250, 0.2)", flexGrow: 1
                          }}>
                            <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 2, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                              <SchoolIcon sx={{ color: '#06B6D4' }} /> Academic & Experience
                            </Typography>
                            <Grid container spacing={3}>
                              <Grid item xs={12}>
                                <TextField
                                  fullWidth multiline minRows={2} label="Qualifications" variant="filled"
                                  value={profileData.qualifications} onChange={(e) => setProfileData({...profileData, qualifications: e.target.value})}
                                  sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                                />
                              </Grid>
                              <Grid item xs={12}>
                                <TextField
                                  fullWidth multiline minRows={3} label="Work Experience" variant="filled"
                                  value={profileData.experience} onChange={(e) => setProfileData({...profileData, experience: e.target.value})}
                                  sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                                />
                              </Grid>
                            </Grid>
                          </Box>
                        </Box>
                      </Grid>

                      {/* Bottom Right: Technical Skills */}
                      <Grid item xs={12} md={6}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <Box sx={{ 
                            p: 3, borderRadius: 4, background: "rgba(255,255,255,0.03)",
                            border: "1px solid rgba(96, 165, 250, 0.2)", flexGrow: 1
                          }}>
                            <Typography variant="subtitle1" sx={{ color: "#e2e8f0", mb: 2, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                              <TerminalIcon sx={{ color: '#06B6D4' }} /> Technical Skills
                            </Typography>
                            <TextField
                              fullWidth multiline minRows={8} label="Your Tech Stack" variant="filled"
                              value={profileData.skills} onChange={(e) => setProfileData({...profileData, skills: e.target.value})}
                              sx={{ flexGrow: 1, display: 'flex', "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 2, height: '100%'}, "& .MuiInputBase-root": { color: "#fff", height: '100%', alignItems: 'flex-start' }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                            />
                          </Box>
                        </Box>
                      </Grid>

                    </Grid>
                  </Card>
                </Grid>
              </Grid>

              {/* Password Change Modal */}
              <Dialog 
                open={isPasswordModalOpen} 
                onClose={() => setIsPasswordModalOpen(false)}
                disableScrollLock
                PaperProps={{
                  sx: {
                    background: "rgba(15, 23, 42, 0.95)",
                    backdropFilter: "blur(20px)",
                    border: "1px solid rgba(96, 165, 250, 0.3)",
                    borderRadius: 4,
                    minWidth: { xs: '90vw', sm: 400 },
                    boxShadow: "0 0 30px rgba(59, 130, 246, 0.3)"
                  }
                }}
              >
                <DialogTitle sx={{ color: "#fff", display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
                  <VpnKeyIcon sx={{ color: "#06B6D4" }} /> Renew Credentials
                </DialogTitle>
                <DialogContent>
                  <Typography variant="body2" sx={{ color: "#94A3B8", mb: 3, pt: 1 }}>
                    Update your secure login key here. You will need to log in again upon success.
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <TextField
                      fullWidth type="password" label="Current Login Key" variant="filled" size="small"
                      value={passwordData.current_password} onChange={(e) => setPasswordData({...passwordData, current_password: e.target.value})}
                      sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                    />
                    <TextField
                      fullWidth type="password" label="New Login Key" variant="filled" size="small"
                      value={passwordData.new_password} onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})}
                      sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                    />
                    <TextField
                      fullWidth type="password" label="Confirm New Login Key" variant="filled" size="small"
                      value={passwordData.confirm_password} onChange={(e) => setPasswordData({...passwordData, confirm_password: e.target.value})}
                      sx={{ "& .MuiFilledInput-root": { backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 2 }, "& .MuiInputBase-root": { color: "#fff" }, "& .MuiInputLabel-root": { color: "#94A3B8" } }}
                    />
                  </Box>
                </DialogContent>
                <DialogActions sx={{ p: 3, pt: 1 }}>
                  <Button 
                    onClick={() => setIsPasswordModalOpen(false)} 
                    sx={{ color: '#94A3B8', '&:hover': { background: 'rgba(255,255,255,0.05)' } }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained" onClick={() => {
                        handleUpdatePassword();
                        setIsPasswordModalOpen(false);
                    }} disabled={isSaving}
                    sx={{
                      background: "linear-gradient(90deg, #3B82F6, #06B6D4)", borderRadius: 2, color: "#fff", fontWeight: 600,
                      '&:hover': { boxShadow: "0 0 15px rgba(6, 182, 212, 0.5)" }
                    }}
                  >
                    Update Key
                  </Button>
                </DialogActions>
              </Dialog>\n"""

if start_idx != -1 and end_idx != -1:
    final_lines = lines[:start_idx] + [new_content] + lines[end_idx+1:]
    with open(target_file, "w", encoding="utf-8") as f:
        f.writelines(final_lines)
    print(f"Replaced {start_idx} to {end_idx} successfully!")
else:
    print(f"Failed to find bounds. start: {start_idx}, end: {end_idx}")
