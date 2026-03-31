// AdaptiveInterview.jsx - With Gemini AI & Real Object Detection
import React, { useState, useEffect, useRef, useReducer, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  LinearProgress,
  Grid,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  Camera,
  Eye,
  Send,
  Shield,
  Monitor,
  Smartphone,
  Book,
  ArrowLeft,
  CheckCircle,
  Brain,
  AlertTriangle,
} from 'lucide-react';
import { motion } from 'framer-motion';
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
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

// ============================================================================
// CONSTANTS
// ============================================================================
const TOTAL_QUESTIONS = 10;
const EMOTION_DETECTION_INTERVAL = 3000;
const OBJECT_DETECTION_INTERVAL = 2000;

const EMOTIONS = ['neutral', 'happy', 'confused', 'focused', 'surprised'];
const LANGUAGES = ['Python', 'Java', 'C', 'JavaScript', 'C++'];
const DIFFICULTY_LEVELS = ['easy', 'medium', 'hard'];

// Objects to detect as suspicious
const SUSPICIOUS_OBJECTS = ['cell phone', 'book', 'laptop', 'person'];

// ============================================================================
// REDUCER
// ============================================================================
const initialState = {
  currentScreen: 'setup',
  selectedLanguage: '',
  difficulty: 'medium',
  currentQuestion: null,
  questionNumber: 1,
  selectedAnswer: null,
  isProcessing: false,
  currentEmotion: 'neutral',
  score: 0,
  emotions: [],
  cheatDetection: {
    tabSwitches: 0,
    multipleFaces: 0,
    phoneDetected: 0,
    bookDetected: 0,
    laptopDetected: 0,
    multiplePersons: 0,
    suspiciousActivity: []
  },
  notification: { open: false, message: '', severity: 'info' },
  detectedObjects: []
};

const actionTypes = {
  SET_SCREEN: 'SET_SCREEN',
  SET_LANGUAGE: 'SET_LANGUAGE',
  SET_DIFFICULTY: 'SET_DIFFICULTY',
  SET_QUESTION: 'SET_QUESTION',
  SET_ANSWER: 'SET_ANSWER',
  SET_PROCESSING: 'SET_PROCESSING',
  SET_EMOTION: 'SET_EMOTION',
  ADD_EMOTION: 'ADD_EMOTION',
  INCREMENT_SCORE: 'INCREMENT_SCORE',
  INCREMENT_QUESTION: 'INCREMENT_QUESTION',
  ADD_CHEAT_DETECTION: 'ADD_CHEAT_DETECTION',
  SET_DETECTED_OBJECTS: 'SET_DETECTED_OBJECTS',
  SHOW_NOTIFICATION: 'SHOW_NOTIFICATION',
  HIDE_NOTIFICATION: 'HIDE_NOTIFICATION',
  RESET_STATE: 'RESET_STATE'
};

function interviewReducer(state, action) {
  switch (action.type) {
    case actionTypes.SET_SCREEN:
      return { ...state, currentScreen: action.payload };
    case actionTypes.SET_LANGUAGE:
      return { ...state, selectedLanguage: action.payload };
    case actionTypes.SET_DIFFICULTY:
      return { ...state, difficulty: action.payload };
    case actionTypes.SET_QUESTION:
      return { ...state, currentQuestion: action.payload };
    case actionTypes.SET_ANSWER:
      return { ...state, selectedAnswer: action.payload };
    case actionTypes.SET_PROCESSING:
      return { ...state, isProcessing: action.payload };
    case actionTypes.SET_EMOTION:
      return { ...state, currentEmotion: action.payload };
    case actionTypes.ADD_EMOTION:
      return { ...state, emotions: [...state.emotions, action.payload] };
    case actionTypes.INCREMENT_SCORE:
      return { ...state, score: state.score + 1 };
    case actionTypes.INCREMENT_QUESTION:
      return { ...state, questionNumber: state.questionNumber + 1 };
    case actionTypes.ADD_CHEAT_DETECTION:
      return {
        ...state,
        cheatDetection: {
          ...state.cheatDetection,
          [action.payload.type]: state.cheatDetection[action.payload.type] + 1,
          suspiciousActivity: [
            ...state.cheatDetection.suspiciousActivity,
            action.payload.activity
          ]
        }
      };
    case actionTypes.SET_DETECTED_OBJECTS:
      return { ...state, detectedObjects: action.payload };
    case actionTypes.SHOW_NOTIFICATION:
      return {
        ...state,
        notification: {
          open: true,
          message: action.payload.message,
          severity: action.payload.severity
        }
      };
    case actionTypes.HIDE_NOTIFICATION:
      return { ...state, notification: { ...state.notification, open: false } };
    case actionTypes.RESET_STATE:
      return initialState;
    default:
      return state;
  }
}

// ============================================================================
// CHILD COMPONENTS
// ============================================================================

const GlobalStyles = () => (
  <style>{`
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `}</style>
);

const SecurityMonitor = ({ cheatDetection }) => {
  const securityItems = [
    { icon: Monitor, label: 'Tab Switches', value: cheatDetection.tabSwitches },
    { icon: Smartphone, label: 'Phone', value: cheatDetection.phoneDetected },
    { icon: Book, label: 'Books', value: cheatDetection.bookDetected },
    { icon: AlertTriangle, label: 'Laptop', value: cheatDetection.laptopDetected },
  ];

  return (
    <Card sx={{ p: 2, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
      <Typography sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#EF4444', fontWeight: 600 }}>
        <Shield size={20} />
        Security Monitor
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, fontSize: '0.9rem' }}>
        {securityItems.map((item, idx) => (
          <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#CBD5E1' }}>
              <item.icon size={16} />
              {item.label}
            </Box>
            <Typography sx={{ 
              fontWeight: 600,
              color: item.value > 0 ? '#EF4444' : '#22C55E'
            }}>
              {item.value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Card>
  );
};

const LiveCamera = ({ videoRef, detectedObjects, isFixed = false }) => {
  if (isFixed) {
    return (
      <Box sx={{
        position: 'fixed',
        top: 16,
        right: 16,
        zIndex: 1000,
        width: 200,
        borderRadius: 2,
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
        border: '2px solid rgba(59, 130, 246, 0.5)',
        background: 'rgba(0, 0, 0, 0.9)',
      }}>
        <Box sx={{ 
          px: 1.5, 
          py: 0.5, 
          background: 'linear-gradient(90deg, #3B82F6, #06B6D4)', 
          display: 'flex', 
          alignItems: 'center', 
          gap: 0.5,
          justifyContent: 'center'
        }}>
          <Camera size={14} />
          <Typography sx={{ fontSize: '0.75rem', fontWeight: 600 }}>Live Monitoring</Typography>
        </Box>
        <Box sx={{ position: 'relative' }}>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            aria-label="Live camera feed for proctoring"
            style={{
              width: '100%',
              height: '150px',
              background: '#000',
              objectFit: 'cover',
              display: 'block',
              transform: 'scaleX(-1)'
            }}
          />
          {detectedObjects.length > 0 && (
            <Box sx={{
              position: 'absolute',
              bottom: 4,
              left: 4,
              right: 4,
              background: 'rgba(239, 68, 68, 0.95)',
              color: '#fff',
              padding: '3px 6px',
              borderRadius: 1,
              fontSize: '0.65rem',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5
            }}>
              <AlertTriangle size={12} />
              {detectedObjects.join(', ')}
            </Box>
          )}
        </Box>
      </Box>
    );
  }

  return (
    <Card sx={{ p: 2, background: 'rgba(255,255,255,0.05)' }}>
      <Typography sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.9rem' }}>
        <Camera size={18} />
        Live Monitoring
      </Typography>
      <Box sx={{ position: 'relative' }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label="Live camera feed for proctoring"
          style={{
            width: '100%',
            height: '180px',
            borderRadius: 8,
            background: '#000',
            objectFit: 'cover',
            transform: 'scaleX(-1)'
          }}
        />
        {detectedObjects.length > 0 && (
          <Box sx={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            right: 8,
            background: 'rgba(239, 68, 68, 0.9)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: 1,
            fontSize: '0.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: 0.5
          }}>
            <AlertTriangle size={14} />
            Detected: {detectedObjects.join(', ')}
          </Box>
        )}
      </Box>
    </Card>
  );
};

const ProgressTracker = ({ questionNumber }) => {
  const progress = ((questionNumber - 1) / TOTAL_QUESTIONS) * 100;
  
  return (
    <Card sx={{ p: 2, background: 'rgba(255,255,255,0.05)' }}>
      <Typography sx={{ mb: 1, fontSize: '0.9rem' }}>Progress</Typography>
      <Typography variant="body2" sx={{ mb: 1, color: '#CBD5E1', fontSize: '0.85rem' }}>
        {questionNumber - 1}/{TOTAL_QUESTIONS} answered
      </Typography>
      <LinearProgress
        variant="determinate"
        value={progress}
        aria-label={`Interview progress: ${progress.toFixed(0)}%`}
        sx={{
          height: 6,
          borderRadius: 4,
          backgroundColor: 'rgba(255,255,255,0.1)',
          '& .MuiLinearProgress-bar': {
            background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
          }
        }}
      />
    </Card>
  );
};

const QuestionCard = ({ question, selectedAnswer, onAnswerSelect, onSubmit, isProcessing }) => {
  if (isProcessing) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexGrow: 1, height: '100%' }}>
        <Box sx={{ 
          width: 60, 
          height: 60, 
          border: '4px solid rgba(59, 130, 246, 0.2)',
          borderTop: '4px solid #3B82F6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          mb: 2
        }} />
        <Typography sx={{ color: '#CBD5E1' }}>Generating question with AI...</Typography>
      </Box>
    );
  }

  if (!question) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ flexGrow: 1, overflowY: 'auto', pr: 1, mb: 3 }}>
        <Typography variant="h5" sx={{ mb: 3, color: '#fff', fontWeight: 500 }}>
          {question.question}
        </Typography>
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {question.options.map((option, idx) => (
            <Button
              key={idx}
            onClick={() => onAnswerSelect(option[0])}
            variant={selectedAnswer === option[0] ? 'contained' : 'outlined'}
            aria-pressed={selectedAnswer === option[0]}
            sx={{
              justifyContent: 'flex-start',
              p: 2,
              textAlign: 'left',
              background: selectedAnswer === option[0] 
                ? 'rgba(59, 130, 246, 0.3)'
                : 'transparent',
              borderColor: selectedAnswer === option[0]
                ? '#3B82F6'
                : 'rgba(255,255,255,0.2)',
              color: '#fff',
              '&:hover': {
                borderColor: '#3B82F6',
                background: 'rgba(59, 130, 246, 0.1)'
              }
            }}
          >
            {option}
            </Button>
          ))}
        </Box>
      </Box>

      <Button
        fullWidth
        variant="contained"
        onClick={onSubmit}
        disabled={!selectedAnswer}
        aria-label="Submit selected answer"
        sx={{
          py: 1.5,
          background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
          '&:disabled': { opacity: 0.5 }
        }}
      >
        <Send size={20} style={{ marginRight: 8 }} />
        Submit Answer
      </Button>
    </Box>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================
const AdaptiveExam= ({ onBack }) => {
  const [state, dispatch] = useReducer(interviewReducer, initialState);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const modelRef = useRef(null);

  // ============================================================================
  // MEMOIZED VALUES
  // ============================================================================
  const emotionStats = useMemo(() => {
    if (state.emotions.length === 0) return [];
    
    const emotionCounts = state.emotions.reduce((acc, curr) => {
      acc[curr.emotion] = (acc[curr.emotion] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(emotionCounts).map(([emotion, count]) => ({
      emotion,
      percentage: ((count / state.emotions.length) * 100).toFixed(1)
    }));
  }, [state.emotions]);

  const totalSuspicious = useMemo(() => 
    Object.values(state.cheatDetection).reduce((sum, val) => 
      typeof val === 'number' ? sum + val : sum, 0
    ), [state.cheatDetection]
  );

  // ============================================================================
  // LOAD TENSORFLOW MODEL
  // ============================================================================
  useEffect(() => {
    const loadModel = async () => {
      try {
        const model = await cocoSsd.load();
        modelRef.current = model;
        console.log('COCO-SSD model loaded successfully');
      } catch (error) {
        console.error('Error loading model:', error);
      }
    };
    loadModel();
  }, []);

  // ============================================================================
  // CAMERA MANAGEMENT
  // ============================================================================
  useEffect(() => {
    if (state.currentScreen !== 'interview') return;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 320, height: 240 } 
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('Camera access denied:', err.message);
        dispatch({
          type: actionTypes.SHOW_NOTIFICATION,
          payload: { message: 'Camera access required for interview', severity: 'error' }
        });
      }
    };

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [state.currentScreen]);

  // ============================================================================
  // OBJECT DETECTION
  // ============================================================================
  useEffect(() => {
    if (state.currentScreen !== 'interview' || !modelRef.current) return;

    const detectObjects = async () => {
      if (videoRef.current && videoRef.current.readyState === 4) {
        try {
          const predictions = await modelRef.current.detect(videoRef.current);
          
          const suspiciousObjects = [];
          let personCount = 0;

          predictions.forEach(prediction => {
            const objectName = prediction.class.toLowerCase();
            
            if (objectName.includes('cell phone') || objectName.includes('phone')) {
              suspiciousObjects.push('Phone');
              dispatch({
                type: actionTypes.ADD_CHEAT_DETECTION,
                payload: {
                  type: 'phoneDetected',
                  activity: {
                    type: 'Mobile phone detected',
                    timestamp: new Date().toISOString(),
                    severity: 'high',
                    confidence: prediction.score
                  }
                }
              });
            }
            
            if (objectName.includes('book')) {
              suspiciousObjects.push('Book');
              dispatch({
                type: actionTypes.ADD_CHEAT_DETECTION,
                payload: {
                  type: 'bookDetected',
                  activity: {
                    type: 'Book/notes detected',
                    timestamp: new Date().toISOString(),
                    severity: 'high',
                    confidence: prediction.score
                  }
                }
              });
            }

            if (objectName.includes('laptop')) {
              suspiciousObjects.push('Laptop');
              dispatch({
                type: actionTypes.ADD_CHEAT_DETECTION,
                payload: {
                  type: 'laptopDetected',
                  activity: {
                    type: 'Laptop detected',
                    timestamp: new Date().toISOString(),
                    severity: 'medium',
                    confidence: prediction.score
                  }
                }
              });
            }

            if (objectName === 'person') {
              personCount++;
            }
          });

          if (personCount > 1) {
            suspiciousObjects.push('Multiple persons');
            dispatch({
              type: actionTypes.ADD_CHEAT_DETECTION,
              payload: {
                type: 'multiplePersons',
                activity: {
                  type: 'Multiple persons detected',
                  timestamp: new Date().toISOString(),
                  severity: 'high',
                  count: personCount
                }
              }
            });
          }

          dispatch({
            type: actionTypes.SET_DETECTED_OBJECTS,
            payload: [...new Set(suspiciousObjects)]
          });

        } catch (error) {
          console.error('Error detecting objects:', error);
        }
      }
    };

    const objectInterval = setInterval(detectObjects, OBJECT_DETECTION_INTERVAL);

    return () => {
      clearInterval(objectInterval);
    };
  }, [state.currentScreen]);

  // ============================================================================
  // EMOTION & TAB MONITORING
  // ============================================================================
  useEffect(() => {
    if (state.currentScreen !== 'interview') return;

    // Emotion detection simulation
    const emotionInterval = setInterval(() => {
      const randomEmotion = EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)];
      dispatch({ type: actionTypes.SET_EMOTION, payload: randomEmotion });
      dispatch({
        type: actionTypes.ADD_EMOTION,
        payload: {
          timestamp: new Date().toISOString(),
          emotion: randomEmotion,
          questionNumber: state.questionNumber
        }
      });
    }, EMOTION_DETECTION_INTERVAL);

    // Tab switch detection
    const handleVisibilityChange = () => {
      if (document.hidden) {
        dispatch({
          type: actionTypes.ADD_CHEAT_DETECTION,
          payload: {
            type: 'tabSwitches',
            activity: {
              type: 'Tab switch detected',
              timestamp: new Date().toISOString(),
              severity: 'high'
            }
          }
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(emotionInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [state.currentScreen, state.questionNumber]);

  // ============================================================================
  // GEMINI AI QUESTION GENERATION
  // ============================================================================
  const generateQuestionWithGemini = useCallback(async () => {
    dispatch({ type: actionTypes.SET_PROCESSING, payload: true });

    try {
      const response = await axios.post(
        'http://localhost:8000/generate-exam-question',
        {
          language: state.selectedLanguage,
          difficulty: state.difficulty
        }
      );
      
      const questionData = response.data;
      
      dispatch({ 
        type: actionTypes.SET_QUESTION, 
        payload: {
          ...questionData,
          difficulty: state.difficulty
        }
      });

    } catch (error) {
      console.error('Error with Gemini AI:', error);
      dispatch({
        type: actionTypes.SHOW_NOTIFICATION,
        payload: { message: 'AI generation failed. Using fallback question.', severity: 'warning' }
      });
      
      // Fallback question
      dispatch({
        type: actionTypes.SET_QUESTION,
        payload: {
          question: `What is a key feature of ${state.selectedLanguage}?`,
          options: [
            'A) Dynamic typing and flexibility',
            'B) Only static typing',
            'C) No functions support',
            'D) Cannot use variables'
          ],
          correctAnswer: 'A',
          explanation: 'This is a fundamental feature.',
          difficulty: state.difficulty
        }
      });
    } finally {
      dispatch({ type: actionTypes.SET_PROCESSING, payload: false });
    }
  }, [state.selectedLanguage, state.difficulty]);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================
  const handleStartInterview = useCallback(() => {
    if (!state.selectedLanguage) {
      dispatch({
        type: actionTypes.SHOW_NOTIFICATION,
        payload: { message: 'Please select a programming language', severity: 'error' }
      });
      return;
    }
    dispatch({ type: actionTypes.SET_SCREEN, payload: 'interview' });
    generateQuestionWithGemini();
  }, [state.selectedLanguage, generateQuestionWithGemini]);

  const handleAnswerSubmit = useCallback(async () => {
    if (!state.selectedAnswer) {
      dispatch({
        type: actionTypes.SHOW_NOTIFICATION,
        payload: { message: 'Please select an answer', severity: 'warning' }
      });
      return;
    }

    const isCorrect = state.selectedAnswer === state.currentQuestion.correctAnswer;
    if (isCorrect) {
      dispatch({ type: actionTypes.INCREMENT_SCORE });
    }

    // Adaptive difficulty
    let newDifficulty = state.difficulty;
    if (isCorrect && state.difficulty === 'easy') newDifficulty = 'medium';
    else if (isCorrect && state.difficulty === 'medium') newDifficulty = 'hard';
    else if (!isCorrect && state.difficulty === 'hard') newDifficulty = 'medium';
    else if (!isCorrect && state.difficulty === 'medium') newDifficulty = 'easy';
    
    dispatch({ type: actionTypes.SET_DIFFICULTY, payload: newDifficulty });

    if (state.questionNumber >= TOTAL_QUESTIONS) {
      dispatch({ type: actionTypes.SET_SCREEN, payload: 'report' });
    } else {
      dispatch({ type: actionTypes.INCREMENT_QUESTION });
      dispatch({ type: actionTypes.SET_ANSWER, payload: null });
      await generateQuestionWithGemini();
    }
  }, [state.selectedAnswer, state.currentQuestion, state.difficulty, state.questionNumber, generateQuestionWithGemini]);

  const handleCloseNotification = useCallback(() => {
    dispatch({ type: actionTypes.HIDE_NOTIFICATION });
  }, []);

  // ============================================================================
  // RENDER: SETUP SCREEN
  // ============================================================================
  if (state.currentScreen === 'setup') {
    return (
      <Box sx={{ p: 3 }}>
        <GlobalStyles />
        <Button 
          startIcon={<ArrowLeft />} 
          onClick={onBack}
          aria-label="Go back to exams list"
          sx={{ mb: 3, color: '#60A5FA' }}
        >
          Back to Exams
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card sx={{ 
            maxWidth: 600, 
            mx: 'auto',
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 4
          }}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ textAlign: 'center', mb: 4 }}>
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
                  <Brain size={40} color="#fff" />
                </Box>
                <Typography variant="h4" sx={{ color: '#60A5FA', fontWeight: 600, mb: 1 }}>
                  AI-Powered Adaptive Interview
                </Typography>
                <Typography sx={{ color: '#CBD5E1' }}>
                  Questions powered by Gemini AI
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <TextField
                  fullWidth
                  select
                  label="Programming Language"
                  value={state.selectedLanguage}
                  onChange={(e) => dispatch({ type: actionTypes.SET_LANGUAGE, payload: e.target.value })}
                  SelectProps={{ native: true }}
                  inputProps={{ 'aria-label': 'Select programming language' }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      color: '#fff',
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: '#3B82F6' },
                      '&.Mui-focused fieldset': { borderColor: '#3B82F6' },
                    },
                    '& .MuiInputLabel-root': { 
                      color: '#CBD5E1',
                      '&.Mui-focused': { color: '#60A5FA' },
                      '&.MuiInputLabel-shrink': { 
                        transform: 'translate(14px, -9px) scale(0.75)',
                        backgroundColor: 'rgba(15, 23, 42, 1)',
                        padding: '0 4px',
                      }
                    },
                    '& select': {
                      color: '#fff',
                      backgroundColor: 'transparent',
                    },
                    '& option': {
                      backgroundColor: '#1E293B',
                      color: '#fff',
                      padding: '12px',
                    },
                  }}
                >
                  <option value="" style={{ backgroundColor: '#1E293B', color: '#94A3B8' }}>Select a language</option>
                  {LANGUAGES.map(lang => (
                    <option key={lang} value={lang} style={{ backgroundColor: '#1E293B', color: '#fff' }}>{lang}</option>
                  ))}
                </TextField>

                <Box>
                  <Typography sx={{ mb: 1, color: '#CBD5E1' }}>Starting Difficulty Level</Typography>
                  <Box sx={{ display: 'flex', gap: 1 }} role="group" aria-label="Difficulty level selection">
                    {DIFFICULTY_LEVELS.map((level) => (
                      <Button
                        key={level}
                        onClick={() => dispatch({ type: actionTypes.SET_DIFFICULTY, payload: level })}
                        variant={state.difficulty === level ? 'contained' : 'outlined'}
                        aria-pressed={state.difficulty === level}
                        sx={{
                          flex: 1,
                          textTransform: 'capitalize',
                          background: state.difficulty === level 
                            ? 'linear-gradient(90deg, #3B82F6, #06B6D4)'
                            : 'transparent',
                          borderColor: 'rgba(255,255,255,0.2)',
                          color: '#fff'
                        }}
                      >
                        {level}
                      </Button>
                    ))}
                  </Box>
                </Box>

                <Card sx={{ p: 2, background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Shield size={24} color="#60A5FA" />
                    <Box>
                      <Typography sx={{ color: '#60A5FA', fontWeight: 600, mb: 1 }}>
                        Advanced Security Features:
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#CBD5E1' }}>
                        • AI-generated questions via Gemini<br />
                        • Real-time object detection (TensorFlow)<br />
                        • Phone, book, laptop detection<br />
                        • Tab switches & multiple person detection<br />
                        • Live emotion analysis
                      </Typography>
                    </Box>
                  </Box>
                </Card>

                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleStartInterview}
                  aria-label="Start the interview session"
                  sx={{
                    py: 1.5,
                    background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
                    fontSize: '1.1rem',
                    fontWeight: 600
                  }}
                >
                  <Camera size={20} style={{ marginRight: 8 }} />
                  Start Interview
                </Button>
              </Box>
            </CardContent>
          </Card>
        </motion.div>

        <Snackbar
          open={state.notification.open}
          autoHideDuration={4000}
          onClose={handleCloseNotification}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert onClose={handleCloseNotification} severity={state.notification.severity} sx={{ width: '100%' }}>
            {state.notification.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  // ============================================================================
  // RENDER: INTERVIEW SCREEN
  // ============================================================================
  if (state.currentScreen === 'interview') {
    return (
      <Box sx={{ minHeight: '100vh', p: 3, position: 'relative' }}>
        <GlobalStyles />
        
        {/* Fixed Camera at Top Right */}
        <LiveCamera videoRef={videoRef} detectedObjects={state.detectedObjects} isFixed={true} />
        
        <Card sx={{ 
          mb: 3, 
          p: 2, 
          background: 'rgba(255,255,255,0.05)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mr: { md: '220px' } // Make room for fixed camera
        }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Box sx={{ 
              px: 2, 
              py: 1, 
              background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
              borderRadius: 2
            }}>
              <Typography sx={{ fontWeight: 600 }}>
                Question {state.questionNumber}/{TOTAL_QUESTIONS}
              </Typography>
            </Box>
            <Typography>
              {state.selectedLanguage}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Eye size={20} color="#06B6D4" />
            <Typography sx={{ color: '#06B6D4', textTransform: 'capitalize' }} aria-live="polite">
              {state.currentEmotion}
            </Typography>
            <Box sx={{ 
              px: 2, 
              py: 0.5, 
              borderRadius: 2,
              background: state.difficulty === 'easy' ? 'rgba(34, 197, 94, 0.2)' :
                         state.difficulty === 'medium' ? 'rgba(251, 191, 36, 0.2)' :
                         'rgba(239, 68, 68, 0.2)',
              color: state.difficulty === 'easy' ? '#22C55E' :
                     state.difficulty === 'medium' ? '#FBBF24' : '#EF4444'
            }}>
              {state.difficulty.toUpperCase()}
            </Box>
            <Button
              variant="outlined"
              size="small"
              onClick={() => dispatch({ type: actionTypes.SET_SCREEN, payload: 'report' })}
              sx={{ 
                ml: 1, 
                borderColor: 'rgba(239, 68, 68, 0.5)', 
                color: '#EF4444', 
                '&:hover': { background: 'rgba(239, 68, 68, 0.1)', borderColor: '#EF4444' } 
              }}
            >
              End Test
            </Button>
          </Box>
        </Card>

        <Grid container spacing={3} alignItems="flex-start">
          <Grid item xs={12} md={8}>
            <Card sx={{ 
              p: 3, 
              background: 'rgba(255,255,255,0.05)', 
              minHeight: 550, 
              display: 'flex', 
              flexDirection: 'column',
              overflow: 'hidden'
            }}>
              <QuestionCard
                question={state.currentQuestion}
                selectedAnswer={state.selectedAnswer}
                onAnswerSelect={(answer) => dispatch({ type: actionTypes.SET_ANSWER, payload: answer })}
                onSubmit={handleAnswerSubmit}
                isProcessing={state.isProcessing}
              />
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, position: 'sticky', top: 200 }}>
              <SecurityMonitor cheatDetection={state.cheatDetection} />
              <ProgressTracker questionNumber={state.questionNumber} />
            </Box>
          </Grid>
        </Grid>

        <Snackbar
          open={state.notification.open}
          autoHideDuration={4000}
          onClose={handleCloseNotification}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert onClose={handleCloseNotification} severity={state.notification.severity} sx={{ width: '100%' }}>
            {state.notification.message}
          </Alert>
        </Snackbar>
      </Box>
    );
  }

  // ============================================================================
  // RENDER: REPORT SCREEN - Enhanced with Charts
  // ============================================================================
  if (state.currentScreen === 'report') {
    const accuracyPercentage = ((state.score / TOTAL_QUESTIONS) * 100).toFixed(0);
    const confidenceScore = Math.max(20, Math.min(95, 50 + (state.score * 5) - (totalSuspicious * 10)));
    
    // Prepare data for pie chart (accuracy breakdown)
    const accuracyData = [
      { name: 'Correct', value: state.score, color: '#22C55E' },
      { name: 'Incorrect', value: TOTAL_QUESTIONS - state.score, color: '#EF4444' },
    ];

    // Prepare data for emotion pie chart
    const emotionPieData = emotionStats.map((stat, idx) => ({
      name: stat.emotion.charAt(0).toUpperCase() + stat.emotion.slice(1),
      value: parseFloat(stat.percentage),
      color: ['#3B82F6', '#06B6D4', '#22C55E', '#FBBF24', '#EF4444'][idx % 5],
    }));

    // Prepare data for performance radar
    const performanceData = [
      { subject: 'Accuracy', A: parseInt(accuracyPercentage), fullMark: 100 },
      { subject: 'Confidence', A: confidenceScore, fullMark: 100 },
      { subject: 'Focus', A: Math.max(30, 100 - (state.cheatDetection.tabSwitches * 15)), fullMark: 100 },
      { subject: 'Integrity', A: Math.max(20, 100 - (totalSuspicious * 10)), fullMark: 100 },
      { subject: 'Engagement', A: emotionStats.find(e => e.emotion === 'focused')?.percentage || 60, fullMark: 100 },
    ];

    // Strengths and weaknesses analysis
    const strengths = [];
    const weaknesses = [];
    const improvements = [];

    if (parseInt(accuracyPercentage) >= 70) {
      strengths.push('Strong technical knowledge in ' + state.selectedLanguage);
    } else {
      weaknesses.push('Need more practice in ' + state.selectedLanguage + ' concepts');
      improvements.push('Review core concepts and practice more MCQs');
    }

    if (confidenceScore >= 70) {
      strengths.push('High confidence during the exam');
    } else {
      weaknesses.push('Lower confidence observed during responses');
      improvements.push('Practice under timed conditions to build confidence');
    }

    if (totalSuspicious === 0) {
      strengths.push('Excellent exam integrity maintained');
    } else {
      weaknesses.push('Security concerns detected during exam');
      improvements.push('Ensure distraction-free environment for future exams');
    }

    if (state.cheatDetection.tabSwitches <= 1) {
      strengths.push('Good focus and attention throughout');
    } else {
      weaknesses.push('Frequent tab switching detected');
      improvements.push('Stay focused on the exam window');
    }

    return (
      <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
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
              <CheckCircle size={40} color="#fff" />
            </Box>
            <Typography variant="h4" sx={{ color: '#60A5FA', fontWeight: 600, mb: 1 }}>
              Exam Completed - Performance Analysis
            </Typography>
            <Typography sx={{ color: '#CBD5E1' }}>
              Comprehensive insights powered by AI analytics
            </Typography>
          </Box>

          {/* Main Stats Row */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={3}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', textAlign: 'center', height: '100%' }}>
                <Typography sx={{ color: '#CBD5E1', mb: 1 }}>Accuracy Score</Typography>
                <Typography variant="h2" sx={{ fontWeight: 700, color: parseInt(accuracyPercentage) >= 70 ? '#22C55E' : parseInt(accuracyPercentage) >= 50 ? '#FBBF24' : '#EF4444' }}>
                  {accuracyPercentage}%
                </Typography>
                <Typography variant="body2" sx={{ color: '#94A3B8' }}>
                  {state.score}/{TOTAL_QUESTIONS} correct
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', textAlign: 'center', height: '100%' }}>
                <Typography sx={{ color: '#CBD5E1', mb: 1 }}>Confidence Score</Typography>
                <Typography variant="h2" sx={{ fontWeight: 700, color: confidenceScore >= 70 ? '#22C55E' : confidenceScore >= 50 ? '#FBBF24' : '#EF4444' }}>
                  {confidenceScore}%
                </Typography>
                <Typography variant="body2" sx={{ color: '#94A3B8' }}>
                  Based on behavior analysis
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', textAlign: 'center', height: '100%' }}>
                <Typography sx={{ color: '#CBD5E1', mb: 1 }}>Language</Typography>
                <Typography variant="h4" sx={{ fontWeight: 600, color: '#3B82F6' }}>
                  {state.selectedLanguage}
                </Typography>
                <Typography variant="body2" sx={{ color: '#94A3B8' }}>
                  Programming language
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', textAlign: 'center', height: '100%' }}>
                <Typography sx={{ color: '#CBD5E1', mb: 1 }}>Integrity Score</Typography>
                <Typography variant="h2" sx={{ fontWeight: 700, color: totalSuspicious === 0 ? '#22C55E' : totalSuspicious <= 3 ? '#FBBF24' : '#EF4444' }}>
                  {Math.max(0, 100 - (totalSuspicious * 10))}%
                </Typography>
                <Typography variant="body2" sx={{ color: '#94A3B8' }}>
                  {totalSuspicious === 0 ? 'No issues detected' : `${totalSuspicious} flags detected`}
                </Typography>
              </Card>
            </Grid>
          </Grid>

          {/* Charts Row */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            {/* Accuracy Pie Chart */}
            <Grid item xs={12} md={4}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', height: 350 }}>
                <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, textAlign: 'center' }}>
                  Accuracy Breakdown
                </Typography>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={accuracyData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {accuracyData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: 8 }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </Grid>

            {/* Performance Radar Chart */}
            <Grid item xs={12} md={4}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', height: 350 }}>
                <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, textAlign: 'center' }}>
                  Overall Performance
                </Typography>
                <ResponsiveContainer width="100%" height={250}>
                  <RadarChart data={performanceData}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94A3B8' }} />
                    <Radar name="Score" dataKey="A" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.5} />
                    <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: 8 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </Card>
            </Grid>

            {/* Emotion Distribution Pie Chart */}
            <Grid item xs={12} md={4}>
              <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', height: 350 }}>
                <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, textAlign: 'center' }}>
                  Emotion Distribution
                </Typography>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={emotionPieData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value.toFixed(0)}%`}
                    >
                      {emotionPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: 8 }} formatter={(value) => `${value.toFixed(1)}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </Grid>
          </Grid>

          {/* Strengths & Weaknesses */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ p: 3, background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', height: '100%' }}>
                <Typography variant="h6" sx={{ color: '#22C55E', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircle size={20} /> Strengths
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {strengths.length > 0 ? strengths.map((item, idx) => (
                    <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E' }} />
                      <Typography sx={{ color: '#E2E8F0' }}>{item}</Typography>
                    </Box>
                  )) : (
                    <Typography sx={{ color: '#94A3B8' }}>Keep practicing to build strengths!</Typography>
                  )}
                </Box>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card sx={{ p: 3, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', height: '100%' }}>
                <Typography variant="h6" sx={{ color: '#EF4444', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AlertTriangle size={20} /> Areas for Improvement
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {weaknesses.length > 0 ? weaknesses.map((item, idx) => (
                    <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444' }} />
                      <Typography sx={{ color: '#E2E8F0' }}>{item}</Typography>
                    </Box>
                  )) : (
                    <Typography sx={{ color: '#94A3B8' }}>Great job! No major areas of concern.</Typography>
                  )}
                </Box>
              </Card>
            </Grid>
          </Grid>

          {/* Actionable Suggestions */}
          <Card sx={{ p: 3, mb: 3, background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
            <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Brain size={20} /> Actionable Suggestions
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {improvements.length > 0 ? improvements.map((item, idx) => (
                <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  <Typography sx={{ color: '#3B82F6', fontWeight: 600, minWidth: 24 }}>{idx + 1}.</Typography>
                  <Typography sx={{ color: '#E2E8F0' }}>{item}</Typography>
                </Box>
              )) : (
                <Typography sx={{ color: '#E2E8F0' }}>Excellent performance! Continue practicing to maintain your skills.</Typography>
              )}
            </Box>
          </Card>

          {/* Security Report */}
          <Card sx={{ 
            p: 3, 
            mb: 3,
            background: totalSuspicious > 0 
              ? 'rgba(239, 68, 68, 0.1)' 
              : 'rgba(34, 197, 94, 0.1)',
            border: totalSuspicious > 0
              ? '2px solid rgba(239, 68, 68, 0.3)'
              : '2px solid rgba(34, 197, 94, 0.3)'
          }}>
            <Typography variant="h6" sx={{ 
              color: totalSuspicious > 0 ? '#EF4444' : '#22C55E',
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}>
              <Shield size={24} />
              Security Report
            </Typography>
            <Grid container spacing={2}>
              {[
                { label: 'Tab Switches', value: state.cheatDetection.tabSwitches },
                { label: 'Phone Detected', value: state.cheatDetection.phoneDetected },
                { label: 'Books/Notes', value: state.cheatDetection.bookDetected },
                { label: 'Laptop Detected', value: state.cheatDetection.laptopDetected },
              ].map((item, idx) => (
                <Grid item xs={6} sm={3} key={idx}>
                  <Card sx={{ p: 2, textAlign: 'center', background: 'rgba(0,0,0,0.2)' }}>
                    <Typography variant="h4" sx={{ 
                      fontWeight: 700,
                      color: item.value > 0 ? '#EF4444' : '#22C55E'
                    }}>
                      {item.value}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#CBD5E1' }}>
                      {item.label}
                    </Typography>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Card>

          <Button
            fullWidth
            variant="contained"
            onClick={onBack}
            aria-label="Return to dashboard"
            sx={{
              py: 1.5,
              background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
              fontSize: '1.1rem',
              fontWeight: 600
            }}
          >
            Back to Dashboard
          </Button>
        </motion.div>
      </Box>
    );
  }

  return null;
};

export default AdaptiveExam;
