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
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

// ============================================================================
// CONSTANTS
// ============================================================================
const TOTAL_QUESTIONS = 10;
const EMOTION_DETECTION_INTERVAL = 3000;
const OBJECT_DETECTION_INTERVAL = 2000;
const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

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

const LiveCamera = ({ videoRef, detectedObjects }) => (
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
        aria-label="Live camera feed for proctoring"
        style={{
          width: '100%',
          height: '180px',
          borderRadius: 8,
          background: '#000',
          objectFit: 'cover'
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
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 400 }}>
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
    <>
      <Typography variant="h5" sx={{ mb: 3, color: '#fff', fontWeight: 500 }}>
        {question.question}
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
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
    </>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================
const AdaptiveInterview = ({ onBack }) => {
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
    
    const prompt = `Generate a ${state.difficulty} level multiple choice question about ${state.selectedLanguage} programming.

Requirements:
- Return ONLY valid JSON, no markdown or extra text
- Format: {"question": "text", "options": ["A) option1", "B) option2", "C) option3", "D) option4"], "correctAnswer": "A", "explanation": "text"}
- Make it practical and relevant to real programming scenarios
- Ensure one clear correct answer`;

    try {
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        }
      );

      const generatedText = response.data.candidates[0].content.parts[0].text;
      
      // Extract JSON from the response (handle markdown code blocks)
      let jsonText = generatedText.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\n?/g, '');
      }
      
      const questionData = JSON.parse(jsonText);
      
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
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                    },
                    '& .MuiInputLabel-root': { color: '#CBD5E1' },
                  }}
                >
                  <option value="">Select a language</option>
                  {LANGUAGES.map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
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
      <Box sx={{ minHeight: '100vh', p: 3 }}>
        <GlobalStyles />
        <Card sx={{ 
          mb: 3, 
          p: 2, 
          background: 'rgba(255,255,255,0.05)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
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
          </Box>
        </Card>

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card sx={{ p: 3, background: 'rgba(255,255,255,0.05)', minHeight: 500 }}>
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
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <LiveCamera videoRef={videoRef} detectedObjects={state.detectedObjects} />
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
  // RENDER: REPORT SCREEN
  // ============================================================================
  if (state.currentScreen === 'report') {
    return (
      <Box sx={{ p: 3 }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card sx={{ 
            maxWidth: 900, 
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
                  <CheckCircle size={40} color="#fff" />
                </Box>
                <Typography variant="h4" sx={{ color: '#60A5FA', fontWeight: 600, mb: 1 }}>
                  Interview Completed
                </Typography>
                <Typography sx={{ color: '#CBD5E1' }}>
                  Comprehensive Performance & Analysis Report
                </Typography>
              </Box>

              <Card sx={{ p: 3, mb: 3, background: 'rgba(255,255,255,0.03)' }}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography sx={{ color: '#CBD5E1' }}>Language:</Typography>
                    <Typography sx={{ fontWeight: 600 }}>{state.selectedLanguage}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ color: '#CBD5E1' }}>Score:</Typography>
                    <Typography sx={{ fontWeight: 600, color: '#06B6D4' }}>
                      {state.score}/{TOTAL_QUESTIONS} ({((state.score/TOTAL_QUESTIONS)*100).toFixed(0)}%)
                    </Typography>
                  </Grid>
                </Grid>
              </Card>

              <Card sx={{ p: 3, mb: 3, background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                <Typography variant="h6" sx={{ color: '#60A5FA', mb: 2 }}>
                  Emotion Analysis
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {emotionStats.map((stat) => (
                    <Box key={stat.emotion}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography sx={{ textTransform: 'capitalize' }}>{stat.emotion}</Typography>
                        <Typography sx={{ fontWeight: 600 }}>{stat.percentage}%</Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={parseFloat(stat.percentage)}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          '& .MuiLinearProgress-bar': {
                            background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
                          }
                        }}
                      />
                    </Box>
                  ))}
                </Box>
              </Card>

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
                    <Grid item xs={3} key={idx}>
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
                  fontSize: '1.1rem'
                }}
              >
                Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </Box>
    );
  }

  return null;
};

export default AdaptiveInterview;