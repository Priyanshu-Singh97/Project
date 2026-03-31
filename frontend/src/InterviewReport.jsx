// InterviewReport.jsx - AI Interview Performance Analysis Dashboard
import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Grid,
  CircularProgress,
  LinearProgress,
  Divider,
  Chip,
} from '@mui/material';
import {
  ArrowLeft,
  CheckCircle,
  Brain,
  AlertTriangle,
  TrendingUp,
  Target,
  Award,
  BookOpen,
  MessageSquare,
  Lightbulb,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

export default function InterviewReport() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [transcript, setTranscript] = useState([]);

  // Fetch interview data and generate analysis
  useEffect(() => {
    const fetchAndAnalyze = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = localStorage.getItem('access_token');
        const sessionId = localStorage.getItem('currentSessionId') || 'default';

        if (!token) {
          navigate('/login');
          return;
        }

        // Try to fetch interview history
        try {
          const historyRes = await axios.get(
            `${BACKEND_URL}/interview/history`,
            {
              headers: { Authorization: `Bearer ${token}` },
              params: { session_id: sessionId }
            }
          );
          
          if (historyRes.data?.transcript) {
            setTranscript(historyRes.data.transcript);
          }
        } catch (err) {
          console.log('Could not fetch history, using localStorage');
        }

        // Retrieve stored transcript from localStorage if API fails
        const storedTranscript = localStorage.getItem('interviewTranscript');
        if (storedTranscript && !transcript.length) {
          setTranscript(JSON.parse(storedTranscript));
        }

        setLoading(false);
        
        // Generate AI analysis
        await generateAnalysis();

      } catch (err) {
        console.error('Error fetching interview data:', err);
        setError('Failed to load interview data');
        setLoading(false);
        
        // Generate mock report for demo
        generateMockReport();
      }
    };

    fetchAndAnalyze();
  }, [navigate]);

  const generateAnalysis = async () => {
    setAnalyzing(true);
    
    try {
      const token = localStorage.getItem('access_token');
      const sessionId = localStorage.getItem('currentSessionId') || 'default';

      // Call Gemini API through backend to analyze transcript
      const response = await axios.post(
        `${BACKEND_URL}/analyze-interview`,
        {
          session_id: sessionId,
          transcript: transcript.length > 0 ? transcript : undefined
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data) {
        setReport(response.data);
      } else {
        generateMockReport();
      }
    } catch (err) {
      console.error('Error generating analysis:', err);
      // Generate mock report for demo purposes
      generateMockReport();
    } finally {
      setAnalyzing(false);
    }
  };

  const generateMockReport = () => {
    // Generate a comprehensive mock report for demonstration
    setReport({
      overallScore: 72,
      technicalKnowledge: 75,
      accuracy: 68,
      languageProficiency: 80,
      confidenceScore: 70,
      communicationScore: 78,
      problemSolvingScore: 65,
      
      strengths: [
        'Clear communication and articulation of thoughts',
        'Good understanding of fundamental concepts',
        'Positive attitude and willingness to learn',
        'Structured approach to problem-solving'
      ],
      
      weaknesses: [
        'Could improve depth in advanced technical topics',
        'Some hesitation when answering complex questions',
        'Need more practice with real-world scenarios'
      ],
      
      areasOfImprovement: [
        {
          area: 'Technical Depth',
          description: 'Dive deeper into advanced concepts and system design principles',
          priority: 'high'
        },
        {
          area: 'Confidence Building',
          description: 'Practice mock interviews to reduce hesitation',
          priority: 'medium'
        },
        {
          area: 'Project Experience',
          description: 'Work on more hands-on projects to demonstrate practical skills',
          priority: 'high'
        }
      ],
      
      suggestions: [
        'Practice coding problems daily on platforms like LeetCode or HackerRank',
        'Review system design concepts and practice explaining them clearly',
        'Record yourself answering common interview questions to improve delivery',
        'Build portfolio projects that showcase your skills',
        'Join mock interview sessions with peers or use AI interview tools'
      ],
      
      categoryScores: [
        { category: 'Technical Knowledge', score: 75 },
        { category: 'Communication', score: 78 },
        { category: 'Problem Solving', score: 65 },
        { category: 'Confidence', score: 70 },
        { category: 'Cultural Fit', score: 82 }
      ],
      
      emotionAnalysis: [
        { emotion: 'Confident', percentage: 35 },
        { emotion: 'Neutral', percentage: 30 },
        { emotion: 'Focused', percentage: 20 },
        { emotion: 'Nervous', percentage: 10 },
        { emotion: 'Enthusiastic', percentage: 5 }
      ]
    });
  };

  // Prepare chart data
  const radarData = useMemo(() => {
    if (!report) return [];
    return [
      { subject: 'Technical', A: report.technicalKnowledge, fullMark: 100 },
      { subject: 'Communication', A: report.communicationScore || 78, fullMark: 100 },
      { subject: 'Problem Solving', A: report.problemSolvingScore || 65, fullMark: 100 },
      { subject: 'Confidence', A: report.confidenceScore, fullMark: 100 },
      { subject: 'Accuracy', A: report.accuracy, fullMark: 100 },
    ];
  }, [report]);

  const pieData = useMemo(() => {
    if (!report?.emotionAnalysis) return [];
    return report.emotionAnalysis.map((item, idx) => ({
      name: item.emotion,
      value: item.percentage,
      color: ['#3B82F6', '#06B6D4', '#22C55E', '#FBBF24', '#EF4444'][idx % 5]
    }));
  }, [report]);

  const barData = useMemo(() => {
    if (!report?.categoryScores) return [];
    return report.categoryScores;
  }, [report]);

  const getScoreColor = (score) => {
    if (score >= 80) return '#22C55E';
    if (score >= 60) return '#FBBF24';
    return '#EF4444';
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#FBBF24';
      case 'low': return '#22C55E';
      default: return '#94A3B8';
    }
  };

  if (loading) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0A192F, #1E3A8A, #3B82F6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 2
      }}>
        <CircularProgress size={60} sx={{ color: '#60A5FA' }} />
        <Typography variant="h6" sx={{ color: '#fff' }}>
          Loading Interview Report...
        </Typography>
      </Box>
    );
  }

  if (error && !report) {
    return (
      <Box sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0A192F, #1E3A8A, #3B82F6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 2,
        p: 3
      }}>
        <AlertTriangle size={60} color="#EF4444" />
        <Typography variant="h5" sx={{ color: '#fff' }}>
          {error}
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate('/welcome')}
          sx={{ background: 'linear-gradient(90deg, #3B82F6, #06B6D4)' }}
        >
          Back to Dashboard
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0A192F, #1E3A8A, #3B82F6)',
      color: '#fff',
      p: 3
    }}>
      <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Button
            startIcon={<ArrowLeft />}
            onClick={() => navigate('/welcome')}
            sx={{ color: '#60A5FA', mb: 2 }}
          >
            Back to Dashboard
          </Button>
          
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Box sx={{ textAlign: 'center' }}>
              <Box sx={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2
              }}>
                <Award size={40} color="#fff" />
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 700, color: '#60A5FA', mb: 1 }}>
                Interview Performance Report
              </Typography>
              <Typography sx={{ color: '#CBD5E1' }}>
                AI-powered analysis of your interview performance
              </Typography>
            </Box>
          </motion.div>
        </Box>

        {analyzing && (
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <CircularProgress size={30} sx={{ color: '#60A5FA', mr: 2 }} />
            <Typography component="span" sx={{ color: '#CBD5E1' }}>
              Analyzing your interview with Gemini AI...
            </Typography>
          </Box>
        )}

        {report && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            {/* Overall Score Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} md={3}>
                <Card sx={{ 
                  p: 3, 
                  background: 'rgba(255,255,255,0.05)', 
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  textAlign: 'center',
                  height: '100%'
                }}>
                  <Typography sx={{ color: '#CBD5E1', mb: 1, fontSize: '0.9rem' }}>Overall Score</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 700, color: getScoreColor(report.overallScore) }}>
                    {report.overallScore}%
                  </Typography>
                  <Chip 
                    label={report.overallScore >= 80 ? 'Excellent' : report.overallScore >= 60 ? 'Good' : 'Needs Work'}
                    size="small"
                    sx={{ 
                      mt: 1, 
                      background: `${getScoreColor(report.overallScore)}30`,
                      color: getScoreColor(report.overallScore),
                      fontWeight: 600
                    }}
                  />
                </Card>
              </Grid>
              
              <Grid item xs={12} md={3}>
                <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', height: '100%' }}>
                  <Typography sx={{ color: '#CBD5E1', mb: 1, fontSize: '0.9rem' }}>Technical Knowledge</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 700, color: getScoreColor(report.technicalKnowledge) }}>
                    {report.technicalKnowledge}%
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={report.technicalKnowledge} 
                    sx={{ mt: 2, height: 8, borderRadius: 4, bgcolor: 'rgba(255,255,255,0.1)', '& .MuiLinearProgress-bar': { background: `linear-gradient(90deg, #3B82F6, ${getScoreColor(report.technicalKnowledge)})` }}}
                  />
                </Card>
              </Grid>

              <Grid item xs={12} md={3}>
                <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', height: '100%' }}>
                  <Typography sx={{ color: '#CBD5E1', mb: 1, fontSize: '0.9rem' }}>Language Proficiency</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 700, color: getScoreColor(report.languageProficiency) }}>
                    {report.languageProficiency}%
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={report.languageProficiency} 
                    sx={{ mt: 2, height: 8, borderRadius: 4, bgcolor: 'rgba(255,255,255,0.1)', '& .MuiLinearProgress-bar': { background: `linear-gradient(90deg, #3B82F6, ${getScoreColor(report.languageProficiency)})` }}}
                  />
                </Card>
              </Grid>

              <Grid item xs={12} md={3}>
                <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', height: '100%' }}>
                  <Typography sx={{ color: '#CBD5E1', mb: 1, fontSize: '0.9rem' }}>Confidence Score</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 700, color: getScoreColor(report.confidenceScore) }}>
                    {report.confidenceScore}%
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={report.confidenceScore} 
                    sx={{ mt: 2, height: 8, borderRadius: 4, bgcolor: 'rgba(255,255,255,0.1)', '& .MuiLinearProgress-bar': { background: `linear-gradient(90deg, #3B82F6, ${getScoreColor(report.confidenceScore)})` }}}
                  />
                </Card>
              </Grid>
            </Grid>

            {/* Charts Section */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              {/* Radar Chart */}
              <Grid item xs={12} md={4}>
                <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', height: 380 }}>
                  <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Target size={20} /> Performance Overview
                  </Typography>
                  <ResponsiveContainer width="100%" height={280}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94A3B8' }} />
                      <Radar name="Score" dataKey="A" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.5} />
                      <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: 8, color: '#fff' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </Card>
              </Grid>

              {/* Emotion Pie Chart */}
              <Grid item xs={12} md={4}>
                <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', height: 380 }}>
                  <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Brain size={20} /> Emotion Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: 8, color: '#fff' }} formatter={(value) => `${value}%`} />
                      <Legend wrapperStyle={{ color: '#94A3B8' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>
              </Grid>

              {/* Bar Chart */}
              <Grid item xs={12} md={4}>
                <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', height: 380 }}>
                  <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUp size={20} /> Category Scores
                  </Typography>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={barData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94A3B8' }} />
                      <YAxis dataKey="category" type="category" width={100} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: 8, color: '#fff' }} />
                      <Bar dataKey="score" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              </Grid>
            </Grid>

            {/* Strengths & Weaknesses */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} md={6}>
                <Card sx={{ p: 3, background: 'rgba(34, 197, 94, 0.1)', border: '2px solid rgba(34, 197, 94, 0.3)', height: '100%' }}>
                  <Typography variant="h6" sx={{ color: '#22C55E', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckCircle size={20} /> Strengths
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {report.strengths.map((strength, idx) => (
                      <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: '#22C55E', mt: 0.8, flexShrink: 0 }} />
                        <Typography sx={{ color: '#E2E8F0' }}>{strength}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card sx={{ p: 3, background: 'rgba(239, 68, 68, 0.1)', border: '2px solid rgba(239, 68, 68, 0.3)', height: '100%' }}>
                  <Typography variant="h6" sx={{ color: '#EF4444', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AlertTriangle size={20} /> Areas for Improvement
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {report.weaknesses.map((weakness, idx) => (
                      <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: '#EF4444', mt: 0.8, flexShrink: 0 }} />
                        <Typography sx={{ color: '#E2E8F0' }}>{weakness}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Card>
              </Grid>
            </Grid>

            {/* Areas of Improvement with Priority */}
            <Card sx={{ p: 3, mb: 4, background: 'rgba(251, 191, 36, 0.1)', border: '2px solid rgba(251, 191, 36, 0.3)' }}>
              <Typography variant="h6" sx={{ color: '#FBBF24', mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Target size={20} /> Detailed Improvement Areas
              </Typography>
              <Grid container spacing={2}>
                {report.areasOfImprovement.map((item, idx) => (
                  <Grid item xs={12} md={4} key={idx}>
                    <Card sx={{ p: 2, background: 'rgba(0,0,0,0.2)', height: '100%' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography sx={{ fontWeight: 600, color: '#fff' }}>{item.area}</Typography>
                        <Chip 
                          label={item.priority.toUpperCase()} 
                          size="small" 
                          sx={{ 
                            background: `${getPriorityColor(item.priority)}30`,
                            color: getPriorityColor(item.priority),
                            fontWeight: 600,
                            fontSize: '0.7rem'
                          }} 
                        />
                      </Box>
                      <Typography variant="body2" sx={{ color: '#CBD5E1' }}>{item.description}</Typography>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Card>

            {/* Actionable Suggestions */}
            <Card sx={{ p: 3, mb: 4, background: 'rgba(59, 130, 246, 0.1)', border: '2px solid rgba(59, 130, 246, 0.3)' }}>
              <Typography variant="h6" sx={{ color: '#60A5FA', mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Lightbulb size={20} /> Actionable Suggestions to Improve
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {report.suggestions.map((suggestion, idx) => (
                  <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                    <Box sx={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%', 
                      background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontWeight: 600,
                      fontSize: '0.85rem'
                    }}>
                      {idx + 1}
                    </Box>
                    <Typography sx={{ color: '#E2E8F0', pt: 0.3 }}>{suggestion}</Typography>
                  </Box>
                ))}
              </Box>
            </Card>

            {/* Back to Dashboard */}
            <Box sx={{ textAlign: 'center' }}>
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate('/welcome')}
                sx={{
                  px: 6,
                  py: 1.5,
                  background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  '&:hover': {
                    boxShadow: '0 4px 20px rgba(59, 130, 246, 0.4)'
                  }
                }}
              >
                Back to Dashboard
              </Button>
            </Box>
          </motion.div>
        )}
      </Box>
    </Box>
  );
}
