// Welcome.jsx
// ------------------------------------------------------------
// Arjuna AI - Student Dashboard (Enhanced Version)
// Features: Interactive Dashboard, Smart Chatbot, Animated Stats
// Theme: Glassmorphism + Neon Blue Gradient
// ------------------------------------------------------------

import React, { useState, useEffect } from "react";
import AdaptiveExam from './AdaptiveExam.jsx';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  IconButton,
  TextField,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  LinearProgress,
  CircularProgress,
  Snackbar,
  Alert,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import {
  Chat as ChatIcon,
  Close as CloseIcon,
  Dashboard as DashboardIcon,
  AccountCircle as AccountCircleIcon,
  School as SchoolIcon,
  Psychology as PsychologyIcon,
  Menu as MenuIcon,
} from "@mui/icons-material";
import { 
  FileText,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  CloudUpload as CloudUploadIcon,
  Delete as DeleteIcon,
  VpnKey as VpnKeyIcon,
  Person as PersonIcon,
  Work as WorkIcon,
  Terminal as TerminalIcon,
  Verified as VerifiedIcon,
  Error as ErrorIcon
} from "@mui/icons-material";

export default function Welcome() {
  const navigate = useNavigate();

  // -------------------- STATE MANAGEMENT --------------------
  const [chatOpen, setChatOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("Dashboard");
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hey Sahaj! 👋 I’m Arjuna AI. How can I help you today?" },
  ]);
  const [userInput, setUserInput] = useState("");
  const [streak, setStreak] = useState(0);
  const [showAdaptiveInterview, setShowAdaptiveInterview] = useState(false);
  
  // Profile State
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    qualifications: "",
    experience: "",
    skills: "",
    resume_path: ""
  });
  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: "", severity: "info" });
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const calculateProfileStrength = () => {
    let score = 0;
    if (profileData.name) score += 20;
    if (profileData.qualifications) score += 20;
    if (profileData.experience) score += 20;
    if (profileData.skills) score += 20;
    if (profileData.resume_path) score += 20;
    return score;
  };
  
  

  // Simulate streak animation
  useEffect(() => {
    let counter = 0;
    const interval = setInterval(() => {
      if (counter < 7) {
        counter++;
        setStreak(counter);
      } else clearInterval(interval);
    }, 200);
  }, []);

  // -------------------- CHATBOT LOGIC (Hardcoded) --------------------
  const handleSendMessage = () => {
    if (!userInput.trim()) return;
    const userMessage = userInput.toLowerCase();
    setMessages([...messages, { from: "user", text: userInput }]);
    setUserInput("");

    let botReply = "";

    // Basic AI logic (mocked)
    if (userMessage.includes("hi") || userMessage.includes("hello")) {
      botReply = "Hey there! 👋 How’s your day going?";
    } else if (userMessage.includes("how are you")) {
      botReply = "I’m doing great, thanks! Hope your studies are going well. 📚";
    } else if (userMessage.includes("exam")) {
      botReply = "Your next exam is DBMS Midterm on 25th Oct 2025. Don’t forget to revise ER diagrams!";
    } else if (userMessage.includes("interview")) {
      botReply = "Your next Avatar Interview is scheduled for 5th Nov 2025. Practice confidence! 💪";
    } else if (userMessage.includes("profile")) {
      botReply = "You can check your Profile under the Profile section. It contains your inbox & details.";
    } else if (userMessage.includes("dashboard")) {
      botReply = "The Dashboard gives a quick summary of your progress and streaks.";
    } else if (userMessage.includes("logout")) {
      botReply = "Click the Logout button on top-right corner to exit securely.";
    } else {
      botReply = "Hmm... I didn’t quite get that. Try asking about exams, profile, or interview. 🤔";
    }

    setTimeout(() => {
      setMessages((prev) => [...prev, { from: "bot", text: botReply }]);
    }, 600);
  };

  // -------------------- PROFILE LOGIC --------------------
  const fetchProfile = async () => {
    setIsProfileLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      const res = await axios.get("http://localhost:8000/user/profile", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfileData(res.data);
    } catch (err) {
      console.error("Failed to fetch profile", err);
      showNotify("Failed to load profile data", "error");
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    setIsSaving(true);
    try {
      const token = localStorage.getItem("access_token");
      await axios.post("http://localhost:8000/user/profile/update", profileData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showNotify("Profile updated successfully!", "success");
    } catch (err) {
      showNotify("Failed to update profile", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (passwordData.new_password !== passwordData.confirm_password) {
      showNotify("New passwords do not match", "error");
      return;
    }
    setIsSaving(true);
    try {
      const token = localStorage.getItem("access_token");
      await axios.post("http://localhost:8000/user/profile/update-password", passwordData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showNotify("Password updated successfully!", "success");
      setPasswordData({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      showNotify(err.response?.data?.detail || "Failed to update password", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      showNotify("Please upload a PDF file", "error");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setIsSaving(true);
    try {
      const token = localStorage.getItem("access_token");
      const res = await axios.post("http://localhost:8000/user/profile/upload-resume", formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      setProfileData({ ...profileData, resume_path: res.data.path });
      setUploadSuccess(true);
      showNotify("Resume uploaded successfully!", "success");
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err) {
      showNotify("Failed to upload resume", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("CRITICAL: Are you sure you want to delete your account? This action is IRREVERSIBLE and all your data will be permanently wiped.")) return;
    
    try {
      const token = localStorage.getItem("access_token");
      await axios.delete("http://localhost:8000/user/profile", {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.clear();
      navigate("/");
      window.location.reload();
    } catch (err) {
      showNotify("Failed to delete account", "error");
    }
  };

  const showNotify = (message, severity = "info") => {
    setNotification({ open: true, message, severity });
  };

  useEffect(() => {
    if (activeSection === "Profile") {
      fetchProfile();
    }
  }, [activeSection]);
  

  // -------------------- SIDEBAR NAVIGATION --------------------
  const sections = [
    { name: "Dashboard", icon: <DashboardIcon /> },
    { name: "Profile", icon: <AccountCircleIcon /> },
    { name: "Exams", icon: <SchoolIcon /> },
    { name: "Avatar Interviews", icon: <PsychologyIcon /> },
  ];

  // -------------------- DASHBOARD CONTENT --------------------
  const renderDashboard = () => (
    <Box>
      <Typography variant="h4" sx={{ mb: 3, color: "#60A5FA", fontWeight: "600" }}>
        📊 Your Learning Dashboard
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3}>
        {[
          { label: "Exams Attempted", value: 12, desc: "Total till date" },
          { label: "Interviews Attended", value: 4, desc: "AI-based mock sessions" },
        ].map((stat, i) => (
          <Grid item xs={12} sm={6} md={4} key={i}>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.2 }}
            >
              <Card
                sx={{
                  borderRadius: 4,
                  backdropFilter: "blur(20px)",
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  boxShadow: "0 0 25px rgba(0,255,255,0.15)",
                }}
              >
                <CardContent>
                  <Typography variant="h5" sx={{ color: "#60A5FA", mb: 1 }}>
                    {stat.label}
                  </Typography>
                  <Typography variant="h3" sx={{ fontWeight: "700", mb: 0.5 }}>
                    {stat.value}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#CBD5E1" }}>
                    {stat.desc}
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}

        {/* Streak Circle */}
        <Grid item xs={12} sm={6} md={4}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card
              sx={{
                textAlign: "center",
                borderRadius: 4,
                p: 3,
                backdropFilter: "blur(20px)",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
              }}
            >
              <Typography variant="h6" sx={{ mb: 2, color: "#60A5FA" }}>
                🔥 Streak So Far
              </Typography>
              <Box sx={{ position: "relative", display: "inline-flex" }}>
                <CircularProgress
                  variant="determinate"
                  value={streak * 14.3}
                  size={100}
                  sx={{ color: "#06B6D4" }}
                />
                <Box
                  sx={{
                    top: 0,
                    left: 0,
                    bottom: 0,
                    right: 0,
                    position: "absolute",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {streak} 🔥
                  </Typography>
                </Box>
              </Box>
              <Typography sx={{ mt: 2, color: "#CBD5E1" }}>
                Great consistency! Keep your streak alive.
              </Typography>
            </Card>
          </motion.div>
        </Grid>
      </Grid>

      {/* Progress Overview */}
      <Box sx={{ mt: 5 }}>
        <Typography variant="h5" sx={{ mb: 1, color: "#60A5FA" }}>
          📈 Overall Progress
        </Typography>
        <LinearProgress
          variant="determinate"
          value={78}
          sx={{
            height: 10,
            borderRadius: 5,
            backgroundColor: "rgba(255,255,255,0.1)",
            "& .MuiLinearProgress-bar": {
              background: "linear-gradient(90deg, #3B82F6, #06B6D4)",
            },
          }}
        />
        <Typography sx={{ mt: 1, color: "#CBD5E1" }}>
          You’re 78% towards your semester goals. 💪
        </Typography>
      </Box>
    </Box>
  );

  // -------------------- MAIN CONTENT SWITCH --------------------
  const renderContent = () => {
    switch (activeSection) {
      case "Dashboard":
        return renderDashboard();
      case "Profile":
        const strength = calculateProfileStrength();
        return (
          <Box sx={{ maxWidth: 1000, mx: "auto" }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 4 }}>
              <Typography variant="h4" sx={{ 
                color: "#60A5FA", 
                fontWeight: 800, 
                display: 'flex', 
                alignItems: 'center', 
                gap: 2,
                textShadow: "0 0 15px rgba(96, 165, 250, 0.4)"
              }}>
                <AccountCircleIcon sx={{ fontSize: 40 }} /> My Professional Identity
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, minWidth: 250 }}>
                <Box sx={{ width: '100%', textAlign: 'right' }}>
                  <Typography variant="caption" sx={{ color: "#94A3B8", textTransform: 'uppercase', letterSpacing: 1.5 }}>
                    Profile Strength: {strength}%
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={strength} 
                    sx={{ 
                      mt: 1, 
                      height: 8, 
                      borderRadius: 4,
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      '& .MuiLinearProgress-bar': {
                        background: strength === 100 
                          ? 'linear-gradient(90deg, #22C55E, #10B981)' 
                          : 'linear-gradient(90deg, #3B82F6, #06B6D4)',
                        boxShadow: strength === 100 ? '0 0 10px rgba(34, 197, 94, 0.5)' : 'none'
                      }
                    }}
                  />
                </Box>
              </Box>
            </Box>

            {isProfileLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
                <CircularProgress sx={{ color: '#60A5FA' }} />
              </Box>
            ) : (
              <>
              <Grid container spacing={4} justifyContent="center" alignItems="stretch">
                {/* Top Half: Core Identity & Upload Resume */}
                <Grid item xs={12} sx={{ width: "100%" }}>
                  <Card sx={{ width: "100%", 
                    p: { xs: 2, md: 4 }, borderRadius: 5, 
                    background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)",
                    border: "1px solid rgba(96, 165, 250, 0.3)", boxShadow: "0 0 25px rgba(59, 130, 246, 0.15)"
                  }}>
                    <Grid container spacing={4} justifyContent="center" alignItems="stretch">
                      {/* Top Left: Core Identity & Actions */}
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
                    <Grid container spacing={4} justifyContent="center" alignItems="stretch">
                      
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
              </Dialog>
              </>
            )}
          </Box>
        );
      
      // ✅ UPDATED EXAMS SECTION
      case "Exams":
        if (showAdaptiveInterview) {
          return (
            <AdaptiveExam 
              onBack={() => setShowAdaptiveInterview(false)} 
            />
          );
        }
        return (
          <Box>
            <Typography variant="h4" sx={{ color: "#60A5FA", mb: 3 }}>
              🧠 Exam Center
            </Typography>
            
            <Grid container spacing={3}>
              {/* AI-Powered Adaptive Interview Card */}
              <Grid item xs={12} md={6}>
                <Card sx={{ 
                  p: 3, 
                  borderRadius: 3, 
                  background: "rgba(255,255,255,0.05)",
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  transition: 'all 0.3s',
                  '&:hover': {
                    borderColor: '#3B82F6',
                    transform: 'translateY(-4px)',
                    boxShadow: '0 8px 24px rgba(59, 130, 246, 0.2)'
                  }
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{
                      width: 50,
                      height: 50,
                      borderRadius: 2,
                      background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      🧠
                    </Box>
                    <Box sx={{
                      px: 2,
                      py: 0.5,
                      borderRadius: 2,
                      background: 'rgba(34, 197, 94, 0.2)',
                      color: '#22C55E',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      height: 'fit-content'
                    }}>
                      ACTIVE
                    </Box>
                  </Box>
                  
                  <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                    AI-Powered Adaptive Interview
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#CBD5E1', mb: 3 }}>
                    Smart interviews with emotion analysis, cheat detection, and adaptive difficulty.
                  </Typography>
                  
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#CBD5E1', fontSize: '0.9rem' }}>
                      <span>⏱️</span>
                      <span>Duration: 20-30 minutes</span>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#CBD5E1', fontSize: '0.9rem' }}>
                      <span>📈</span>
                      <span>Difficulty: Adaptive</span>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#CBD5E1', fontSize: '0.9rem' }}>
                      <span>🎯</span>
                      <span>Questions: 10 MCQs</span>
                    </Box>
                  </Box>
                  
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={() => setShowAdaptiveInterview(true)}
                    sx={{
                      background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
                      py: 1.5,
                      fontWeight: 600,
                      '&:hover': {
                        boxShadow: '0 4px 20px rgba(59, 130, 246, 0.4)'
                      }
                    }}
                  >
                    ▶️ Start Interview
                  </Button>
                </Card>
              </Grid>

              {/* Traditional Exams Card */}
              <Grid item xs={12} md={6}>
                <Card sx={{ 
                  p: 3, 
                  borderRadius: 3, 
                  background: "rgba(255,255,255,0.05)",
                  border: '1px solid rgba(255,255,255,0.15)'
                }}>
                  <Typography variant="h6" sx={{ mb: 2 }}>📘 Upcoming Exams</Typography>
                  <ul style={{ color: '#CBD5E1' }}>
                    <li>📘 DBMS Midterm - 25 Oct 2025</li>
                    <li>📗 MIS Viva - 30 Oct 2025</li>
                  </ul>
                </Card>
              </Grid>
            </Grid>
          </Box>
        );
      
      case "Avatar Interviews":
        return (
          <Box>
            <Typography variant="h4" sx={{ color: "#60A5FA", mb: 2 }}>
              🤖 Avatar-Based Interviews
            </Typography>
            <Card sx={{ p: 3, borderRadius: 3, background: "rgba(255,255,255,0.05)" }}>
              <Typography>
                Practice with AI-driven avatars to enhance your communication and soft skills.
              </Typography>
              <Button
                variant="contained"
                sx={{
                  mt: 2,
                  background: "linear-gradient(90deg, #3B82F6, #06B6D4)",
                }}
                onClick={() => navigate("/interview")}
              >
                Start Interview
              </Button>
            </Card>
          </Box>
        );
      default:
        return renderDashboard();
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0A192F, #1E3A8A, #3B82F6)",
        color: "#fff",
        fontFamily: "'Poppins', sans-serif",
        p: 3,
      }}
    >
      {/* -------------------- TOP BAR -------------------- */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          {!showAdaptiveInterview && (
            <IconButton onClick={() => setDrawerOpen(true)} sx={{ color: "#60A5FA" }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Arjuna AI
          </Typography>
        </Box>
        {activeSection === "Profile" && (
          <Button
            variant="outlined"
            onClick={handleDeleteAccount}
            startIcon={<DeleteIcon />}
            sx={{
              borderColor: 'rgba(239, 68, 68, 0.5)',
              color: '#FCA5A5',
              borderRadius: 3,
              px: { xs: 2, md: 3 },
              py: 0.8,
              fontWeight: 500,
              textTransform: 'none',
              '&:hover': {
                background: 'rgba(239, 68, 68, 0.15)',
                borderColor: '#EF4444',
                color: '#EF4444'
              }
            }}
          >
            Delete Account
          </Button>
        )}
      </Box>

      {/* Sidebar Drawer */}
      <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box
          sx={{
            width: 250,
            background: "linear-gradient(180deg, #0A192F, #1E3A8A)",
            height: "100%",
            color: "#fff",
            p: 2,
          }}
        >
          <Typography variant="h5" sx={{ mb: 3, textAlign: "center", color: "#60A5FA" }}>
            Navigation
          </Typography>
          <List>
            {sections.map((sec) => (
              <ListItemButton
                key={sec.name}
                onClick={() => {
                  setActiveSection(sec.name);
                  setDrawerOpen(false);
                }}
                selected={activeSection === sec.name}
                sx={{
                  borderRadius: 2,
                  mb: 1,
                  "&.Mui-selected": {
                    background: "linear-gradient(90deg, #3B82F6, #06B6D4)",
                  },
                }}
              >
                {sec.icon}
                <ListItemText sx={{ ml: 2 }} primary={sec.name} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

      {/* -------------------- MAIN CONTENT -------------------- */}
      <motion.div
        key={activeSection}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {renderContent()}
      </motion.div>

      {/* -------------------- FLOATING CHATBOT -------------------- */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              position: "fixed",
              bottom: "90px",
              right: "30px",
              width: "320px",
              height: "400px",
              borderRadius: "16px",
              backdropFilter: "blur(20px)",
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.15)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Header */}
            <Box
              sx={{
                p: 1.5,
                background: "linear-gradient(90deg, #3B82F6, #06B6D4)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography variant="subtitle1">💬 Arjuna Assistant</Typography>
              <IconButton size="small" sx={{ color: "#fff" }} onClick={() => setChatOpen(false)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>

            {/* Chat messages */}
            <Box sx={{ flex: 1, overflowY: "auto", p: 1.5 }}>
              {messages.map((msg, i) => (
                <Typography
                  key={i}
                  align={msg.from === "user" ? "right" : "left"}
                  sx={{
                    my: 0.5,
                    p: 1,
                    borderRadius: 2,
                    display: "inline-block",
                    background:
                      msg.from === "user"
                        ? "linear-gradient(90deg, #3B82F6, #06B6D4)"
                        : "rgba(255,255,255,0.1)",
                    color: msg.from === "user" ? "#fff" : "#E2E8F0",
                  }}
                >
                  {msg.text}
                </Typography>
              ))}
            </Box>

            {/* Input box */}
            <Box sx={{ display: "flex", p: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Type a message..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                sx={{
                  "& .MuiInputBase-root": {
                    color: "#fff",
                    background: "rgba(255,255,255,0.1)",
                  },
                }}
              />
              <IconButton onClick={handleSendMessage} sx={{ color: "#60A5FA", ml: 1 }}>
                <ChatIcon />
              </IconButton>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Chat Button */}
      {!chatOpen && (
        <IconButton
          onClick={() => setChatOpen(true)}
          sx={{
            position: "fixed",
            bottom: "30px",
            right: "30px",
            background: "linear-gradient(90deg, #3B82F6, #06B6D4)",
            color: "#fff",
            p: 2,
            "&:hover": { boxShadow: "0 0 20px rgba(59,130,246,0.5)" },
          }}
        >
          <ChatIcon />
        </IconButton>
      )}

      {/* Global Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert 
          onClose={() => setNotification({ ...notification, open: false })} 
          severity={notification.severity} 
          variant="filled"
          sx={{ width: '100%', borderRadius: 2 }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
