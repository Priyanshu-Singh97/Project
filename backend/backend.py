
import sys
import types
import os

# ==================== PYTHON 3.13 COMPATIBILITY FIXES ====================
try:
    import audioop
except ImportError:
    class MockAudioop:
        @staticmethod
        def getsample(fragment, width, index): return 0
        @staticmethod
        def max(fragment, width): return 0
        @staticmethod
        def minmax(fragment, width): return (0, 0)
        @staticmethod
        def avg(fragment, width): return 0
        @staticmethod
        def rms(fragment, width): return 0
        @staticmethod
        def cross(fragment, width): return 0
        @staticmethod
        def add(fragment1, fragment2, width): return fragment1
        @staticmethod
        def bias(fragment, width, bias): return fragment
        @staticmethod
        def ulaw2lin(fragment, width): return fragment
        @staticmethod
        def lin2ulaw(fragment, width): return fragment
        @staticmethod
        def ratecv(fragment, width, nchannels, inrate, outrate, state, weightA=1, weightB=0): return (fragment, state)
        @staticmethod 
        def tomono(fragment, width, lfactor, rfactor): return fragment
        @staticmethod
        def tostereo(fragment, width, lfactor, rfactor): return fragment + fragment
        @staticmethod
        def findmax(fragment, length): return 0
        @staticmethod
        def findfit(fragment, reference): return (0, 0)
        error = Exception

    audioop_module = types.ModuleType('audioop')
    for method_name in dir(MockAudioop):
        if not method_name.startswith('_'):
            setattr(audioop_module, method_name, getattr(MockAudioop, method_name))
    sys.modules['audioop'] = audioop_module

try:
    import aifc
except ImportError:
    class MockAifc:
        class Error(Exception): pass
        @staticmethod
        def open(file, mode=None):
            class MockAifcFile:
                def __init__(self):
                    self._nframes, self._sampwidth, self._framerate = 0, 2, 16000
                    self._nchannels, self._comptype, self._compname = 1, 'NONE', 'not compressed'
                def getnframes(self): return self._nframes
                def getsampwidth(self): return self._sampwidth
                def getframerate(self): return self._framerate
                def getnchannels(self): return self._nchannels
                def getcomptype(self): return self._comptype
                def getcompname(self): return self._compname
                def readframes(self, nframes): return b''
                def close(self): pass
            return MockAifcFile()

    aifc_module = types.ModuleType('aifc')
    aifc_module.Error = MockAifc.Error
    aifc_module.open = MockAifc.open
    sys.modules['aifc'] = aifc_module

print("✅ Python 3.13 compatibility fixes applied successfully!")

# ==================== NORMAL IMPORTS ====================
import subprocess 
import whisper
import random
import io
import base64
import json
import tempfile
import asyncio
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, BackgroundTasks, status
from pydantic import BaseModel, EmailStr
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import jwt, JWTError
from passlib.context import CryptContext
import google.generativeai as genai
from gtts import gTTS
from typing import List, Dict, Any, Optional
import logging
from pydub import AudioSegment
import re
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import sqlite3
from contextlib import contextmanager
import uuid
import shutil
from dotenv import load_dotenv
import time


# ==================== CONFIGURATION ====================
load_dotenv()  # Load environment variables

SECRET_KEY = "9f3d7c5a2b8e4f106d3a7e8b4c2f5d9a7e1c3b6d8f4a9e2b5c7d1f0a6e8b3c2d"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
UPLOAD_DIR = "uploads/resumes"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ==================== LOGGING ====================
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger("backend")

# ==================== FASTAPI APP ====================
app = FastAPI(title="Arjuna AI - Complete Backend", version="4.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== DATABASE SETUP ====================
DB_PATH = "arjuna_interviews.db"

def init_database():
    """Initialize SQLite database with proper schema"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            hashed_password TEXT NOT NULL,
            is_verified BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP,
            qualifications TEXT,
            experience TEXT,
            skills TEXT,
            resume_path TEXT
        )
    ''')
    
    # Migration: Check if new columns exist
    columns = [row[1] for row in cursor.execute("PRAGMA table_info(users)").fetchall()]
    new_columns = {
        'qualifications': 'TEXT',
        'experience': 'TEXT',
        'skills': 'TEXT',
        'resume_path': 'TEXT'
    }
    
    for col_name, col_type in new_columns.items():
        if col_name not in columns:
            logger.info(f"🚀 Migrating: Adding {col_name} to users table")
            cursor.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}")
    
    
    # Analytics table (simplified - no individual interviews)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS analytics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            session_id TEXT NOT NULL,
            total_questions INTEGER DEFAULT 0,
            total_duration INTEGER DEFAULT 0,
            avg_answer_length INTEGER DEFAULT 0,
            strengths TEXT,
            areas_for_improvement TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Session tracking table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS user_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            session_id TEXT NOT NULL,
            start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            end_time TIMESTAMP,
            is_active BOOLEAN DEFAULT TRUE,
            conversation_history TEXT DEFAULT '[]',
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Conversation history table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS conversation_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            session_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    conn.commit()
    conn.close()
    logger.info("✅ Database initialized successfully with proper schema")
    
    
@contextmanager
def get_db_connection():
    """Database connection context manager"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def verify_database_tables():
    """Verify all required database tables exist and are accessible"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            required_tables = ['users', 'user_sessions', 'analytics', 'conversation_history']
            
            for table in required_tables:
                cursor.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name=?", (table,))
                if not cursor.fetchone():
                    logger.warning(f"⚠️ Required table missing: {table}")
                else:
                    logger.info(f"✅ Table verified: {table}")
                    
            # Test basic operations
            cursor.execute("SELECT COUNT(*) FROM users")
            user_count = cursor.fetchone()[0]
            logger.info(f"📊 Database contains {user_count} users")
            
    except Exception as e:
        logger.error(f"❌ Database verification failed: {e}")

# ==================== SERVICES ====================
executor = ThreadPoolExecutor(max_workers=4)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# AI Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    GEMINI_AVAILABLE = True
    logger.info("✅ Gemini API configured")
else:
    GEMINI_AVAILABLE = False
    logger.warning("⚠️ Gemini API key not found")

# ==================== MODELS ====================
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class InterviewResponse(BaseModel):
    transcript: str
    question: str
    audio: str
    visemes: List[Dict[str, Any]]
    animation: Dict[str, Any] = None  # To support the new nested structure
    session_id: str
    timestamp: str

class ResetConversationRequest(BaseModel):
    session_id: str = "default"

class AnalyticsResponse(BaseModel):
    session_id: str
    total_questions: int
    total_duration: int
    avg_answer_length: int
    strengths: List[str]
    areas_for_improvement: List[str]
    feedback: str

class UserProfile(BaseModel):
    name: str
    email: str
    total_interviews: int
    total_duration: int
    avg_questions_per_session: float

class MockUser:
    def __init__(self, email, name, hashed_password, is_verified=False, user_id=None):
        self.email = email
        self.name = name
        self.hashed_password = hashed_password
        self.is_verified = is_verified
        self.id = user_id
        
class InterviewRequest(BaseModel):
    user: str
    session: str = "default"

class AvatarBehaviorRequest(BaseModel):
    duration_ms: int = 10000
    session_id: str = "default"

class ProfileUpdate(BaseModel):
    name: str = None
    qualifications: str = None
    experience: str = None
    skills: str = None

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

class ConversationReset(BaseModel):
    user: str
    session: str = "default"

class ExamQuestionRequest(BaseModel):
    language: str
    difficulty: str

# ==================== AUTONOMOUS BEHAVIOR SERVICE ====================

class AutonomousBehaviorService:
    def __init__(self):
        # Blinking system
        self.next_blink_time = 0
        self.is_blinking = False
        self.blink_end_time = 0
        self.blink_interval_min = 2.0
        self.blink_interval_max = 5.0
        self.blink_duration = 0.2
        
        # Nodding system
        self.next_nod_time = 0
        self.is_nodding = False
        self.nod_progress = 0.0
        self.nod_duration = 1.5
        self.nod_interval_min = 10.0
        self.nod_interval_max = 20.0
        
        # Listening expression
        self.smile_intensity = 0.4
        self.listening_smile_active = False

    def generate_listening_behaviors(self, duration_ms: int = 10000) -> List[Dict[str, Any]]:
        """Generate behaviors for when avatar is listening to user"""
        behaviors = []
        current_time = 0
        
        # Constant listening smile
        behaviors.append({
            "offset": 0,
            "type": "gesture", 
            "gesture": "mouthSmile",
            "duration": duration_ms,
            "intensity": self.smile_intensity
        })
        
        # Generate blinks for the listening duration
        while current_time < duration_ms:
            blink_duration = self.blink_duration * 1000  # Convert to ms
            behaviors.append({
                "offset": int(current_time),
                "type": "blink",
                "gesture": "eyesClosed",
                "duration": int(blink_duration)
            })
            
            # Next blink in 2-5 seconds
            current_time += random.randint(2000, 5000)
        
        # Occasional subtle nods during listening
        nod_time = random.randint(3000, 8000)
        if nod_time < duration_ms:
            behaviors.append({
                "offset": nod_time,
                "type": "gesture",
                "gesture": "head_nod",
                "duration": 800,
                "intensity": 0.4
            })
        
        logger.info(f"🎭 Generated {len(behaviors)} listening behaviors for {duration_ms}ms")
        return behaviors

    def generate_processing_behaviors(self, duration_ms: int = 5000) -> List[Dict[str, Any]]:
        """Generate behaviors for when avatar is processing/thinking"""
        behaviors = []
        current_time = 0
        
        # Thinking expression - slight smile
        behaviors.append({
            "offset": 0,
            "type": "gesture", 
            "gesture": "mouthSmile",
            "duration": duration_ms,
            "intensity": self.smile_intensity * 0.7
        })
        
        # Thinking gesture - looking up
        behaviors.append({
            "offset": 1000,
            "type": "gesture",
            "gesture": "eyesLookUp", 
            "duration": 2000,
            "intensity": 0.6
        })
        
        # Generate blinks
        while current_time < duration_ms:
            blink_duration = self.blink_duration * 1000
            behaviors.append({
                "offset": int(current_time),
                "type": "blink",
                "gesture": "eyesClosed",
                "duration": int(blink_duration)
            })
            current_time += random.randint(1500, 4000)
        
        # Subtle head tilt while thinking
        behaviors.append({
            "offset": 2000,
            "type": "gesture",
            "gesture": "head_tilt",
            "duration": 1500,
            "intensity": 0.5
        })
        
        logger.info(f"🎭 Generated {len(behaviors)} processing behaviors for {duration_ms}ms")
        return behaviors

    def generate_idle_behaviors(self, duration_ms: int = 15000) -> List[Dict[str, Any]]:
        """Generate behaviors for when avatar is completely idle"""
        behaviors = []
        current_time = 0
        
        # Neutral expression
        behaviors.append({
            "offset": 0,
            "type": "gesture", 
            "gesture": "mouthSmile", 
            "duration": duration_ms,
            "intensity": 0.1  # Very subtle
        })
        
        # Slower blinks for idle state
        while current_time < duration_ms:
            blink_duration = self.blink_duration * 1000
            behaviors.append({
                "offset": int(current_time),
                "type": "blink",
                "gesture": "eyesClosed",
                "duration": int(blink_duration)
            })
            current_time += random.randint(4000, 8000)  # Slower blinking
        
        # Occasional idle movements
        if random.random() > 0.7:  # 30% chance
            behaviors.append({
                "offset": random.randint(5000, 10000),
                "type": "gesture",
                "gesture": "head_nod",
                "duration": 600,
                "intensity": 0.3
            })
        
        return behaviors

# Initialize autonomous behavior service
autonomous_behavior = AutonomousBehaviorService()

# ==================== PIPER TTS SERVICE ====================

class PiperTTS:
    def __init__(self):
        self.voice_model_path = "voices/en_US-ryan-medium.onnx"
        self.voice = None
        self.using_piper = False
        self._load_voice()
    
    def _load_voice(self):
        """Load Piper voice model using your working method"""
        try:
            from piper import PiperVoice
            
            if not os.path.exists(self.voice_model_path):
                logger.warning(f"⚠️ Piper voice model not found: {self.voice_model_path}")
                return
            
            self.voice = PiperVoice.load(self.voice_model_path)
            self.using_piper = True
            logger.info("✅ Piper TTS loaded successfully with synthesize_wav method")
            
        except Exception as e:
            logger.error(f"❌ Failed to load Piper voice: {e}")
            self.using_piper = False
    
    async def synthesize(self, text: str) -> Dict[str, Any]:
        """Generate speech using your proven synthesize_wav method"""
        if self.voice is None:
            logger.warning("🔄 Piper not available, using gTTS")
            return await self._fallback_gtts(text)
        
        try:
            def generate_audio():
                import wave
                import tempfile
                
                # Create temporary WAV file - YOUR WORKING METHOD
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_wav_file:
                    wav_path = tmp_wav_file.name
                
                try:
                    # YOUR PROVEN METHOD - synthesize_wav directly to file
                    with wave.open(wav_path, "wb") as wav_file:
                        self.voice.synthesize_wav(text, wav_file)
                    
                    # Read the generated WAV file
                    with open(wav_path, "rb") as f:
                        audio_bytes = f.read()
                    
                    # Get audio duration for lip sync
                    with wave.open(wav_path, "rb") as wav_file:
                        duration_ms = int(wav_file.getnframes() / wav_file.getframerate() * 1000)
                    
                    return audio_bytes, duration_ms
                    
                finally:
                    # Clean up temp file
                    if os.path.exists(wav_path):
                        os.unlink(wav_path)
            
            loop = asyncio.get_event_loop()
            audio_bytes, duration_ms = await loop.run_in_executor(executor, generate_audio)
            
            logger.info(f"✅ Piper TTS generated: {len(audio_bytes)} bytes, {duration_ms}ms duration")
            
            # Generate lip sync with the actual duration
            visemes = await generate_lip_sync_for_audio(audio_bytes, text)
            
            return {
                "audio_bytes": audio_bytes,
                "visemes": visemes,
                "format": "wav",
                "duration_ms": duration_ms
            }
            
        except Exception as e:
            logger.error(f"❌ Piper TTS failed: {e}")
            return await self._fallback_gtts(text)
    
    async def _fallback_gtts(self, text: str) -> Dict[str, Any]:
        """Fallback to gTTS"""
        def generate_audio():
            tts = gTTS(text=text, lang='en', slow=False)
            audio_buffer = io.BytesIO()
            tts.write_to_fp(audio_buffer)
            return audio_buffer.getvalue()
        
        loop = asyncio.get_event_loop()
        mp3_audio = await loop.run_in_executor(executor, generate_audio)
        
        # Generate basic visemes
        estimated_duration = len(text.split()) * 300
        visemes = generate_fixed_visemes(estimated_duration)
        
        logger.info("🔄 Using gTTS fallback")
        
        return {
            "audio_bytes": mp3_audio,
            "visemes": visemes,
            "format": "mp3"
        }

piper_tts = PiperTTS()

# ==================== AUTH UTILS ====================
def get_password_hash(password):
    return pwd_context.hash(password)

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None

async def get_current_user(token: str = Depends(oauth2_scheme)):
    email = verify_token(token)
    if email is None:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
        user_data = cursor.fetchone()
    
    if user_data is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    if not user_data['is_verified']:
        raise HTTPException(status_code=400, detail="Email not verified")
    
    return MockUser(
        email=user_data['email'],
        name=user_data['name'],
        hashed_password=user_data['hashed_password'],
        is_verified=user_data['is_verified'],
        user_id=user_data['id']
    )

## ==================== EMAIL VERIFICATION ====================
async def send_verification_email_async(email: str, verification_link: str):
    """Send verification email asynchronously."""
    
    def sync_send_email():
        """Synchronous email sending function to run in thread."""
        smtp_server = os.getenv("SMTP_SERVER")
        smtp_port = int(os.getenv("SMTP_PORT", 587))
        smtp_username = os.getenv("SMTP_USERNAME")
        smtp_password = os.getenv("SMTP_PASSWORD")
        
        if not all([smtp_server, smtp_port, smtp_username, smtp_password]):
            raise ValueError("Missing SMTP environment variables")
        
        msg = MIMEMultipart()
        msg['From'] = smtp_username
        msg['To'] = email
        msg['Subject'] = "Verify Your Email - AI Interview Platform"
        
        html_content = f"""
        <html>
            <body>
                <h2>Welcome to Arjuna_Ai!</h2>
                <p>Please verify your email address by clicking the link below:</p>
                <p><a href="{verification_link}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a></p>
               
            </body>
        </html>
        """
        
        msg.attach(MIMEText(html_content, 'html'))
        
        # SMTP connection
        server = smtplib.SMTP(smtp_server, smtp_port, timeout=30)
        server.starttls()
        server.login(smtp_username, smtp_password)
        server.send_message(msg)
        server.quit()
    
    try:
        # Run the synchronous email sending in a thread pool
        await asyncio.get_event_loop().run_in_executor(None, sync_send_email)
        logger.info(f"✅ Verification email sent to {email}")
    except Exception as e:
        logger.error(f"❌ Failed to send email to {email}: {e}")
        logger.info(f"📧 Verification link for {email}: {verification_link}")

# ==================== INTERVIEW MANAGER ====================
class InterviewManager:
    def __init__(self):
        self.conversations = {}
        self.fallback_questions = [
            "Tell me about a time you dealt with team conflict.",
            "Describe how you handle tight deadlines.", 
            "Give an example of demonstrating leadership.",
            "Tell me about a mistake you made and how you handled it.",
            "Describe how you persuade others.",
            "How do you work under pressure?",
            "Tell me about adapting to changes at work.", 
            "Describe your team experience.",
            "How do you prioritize multiple tasks?",
            "Tell me about going above and beyond."
        ]
        self.current_question_index = {}
        self.last_cleanup = datetime.now()
        
        # 🎯 SINGLE CONSISTENT GREETING FOR EVERY NEW SESSION
        self.welcome_message = "Welcome! to AI Mock Interview . I'm excited to know more about you. Let's begin with a simple introduction."

    def cleanup_old_sessions(self):
        """Auto-cleanup sessions older than 1 hour"""
        if (datetime.now() - self.last_cleanup).seconds < 300:
            return

        self.last_cleanup = datetime.now()
        cutoff_time = datetime.now() - timedelta(hours=1)
        sessions_to_remove = []

        for session_id, data in self.conversations.items():
            if 'last_activity' in data and data['last_activity'] < cutoff_time:
                sessions_to_remove.append(session_id)

        for session_id in sessions_to_remove:
            del self.conversations[session_id]
            if session_id in self.current_question_index:
                del self.current_question_index[session_id]

        if sessions_to_remove:
            logger.info(f"🧹 Cleaned up {len(sessions_to_remove)} inactive sessions")

    def initialize_conversation(self, session_id: str):
        conv_id = f"session_{session_id}"
        # 🎯 ALWAYS CREATE NEW CONVERSATION FOR NEW SESSION
        self.conversations[conv_id] = {
            'messages': [
                {"role": "system", "content": "You are a professional AI interview coach."}
            ],
            'last_activity': datetime.now(),
            'has_greeted': False  # 🎯 TRACK IF GREETING HAS BEEN SPOKEN
        }
        self.current_question_index[session_id] = 0

    def get_fallback_question(self, session_id: str):
        if session_id not in self.current_question_index:
            self.current_question_index[session_id] = 0
        
        if self.current_question_index[session_id] < len(self.fallback_questions):
            question = self.fallback_questions[self.current_question_index[session_id]]
            self.current_question_index[session_id] += 1
            return question
        return "That covers our questions. Anything else you'd like to add?"

    def add_to_conversation(self, session_id: str, role: str, content: str):
        conv_id = f"session_{session_id}"
        if conv_id not in self.conversations:
            self.initialize_conversation(session_id)
        self.conversations[conv_id]['messages'].append({"role": role, "content": content})
        self.conversations[conv_id]['last_activity'] = datetime.now()

    def get_conversation_history(self, session_id: str):
        conv_id = f"session_{session_id}"
        return self.conversations[conv_id]['messages'] if conv_id in self.conversations else []

    def reset_conversation(self, session_id: str):
        conv_id = f"session_{session_id}"
        if conv_id in self.conversations:
            del self.conversations[conv_id]
        if session_id in self.current_question_index:
            del self.current_question_index[session_id]

    def mark_greeted(self, session_id: str):
        """Mark that welcome greeting has been spoken for this session"""
        conv_id = f"session_{session_id}"
        if conv_id in self.conversations:
            self.conversations[conv_id]['has_greeted'] = True

    def should_greet(self, session_id: str) -> bool:
        """Check if we should send welcome greeting for this session"""
        conv_id = f"session_{session_id}"
        if conv_id not in self.conversations:
            return True
        return not self.conversations[conv_id].get('has_greeted', False)

    async def generate_interview_question(self, user_answer: str, session_id: str = "default"):
        if not GEMINI_AVAILABLE:
            return self.get_fallback_question(session_id)

        try:
            conversation_history = self.get_conversation_history(session_id)
            context = "\n".join([
                f"{'Interviewer' if msg['role'] == 'assistant' else 'Candidate'}: {msg['content']}" 
                for msg in conversation_history[-4:]
            ])

            prompt = f"""You are a professional interviewer conducting a behavioral interview. 
Based on the conversation context and the candidate's latest response, ask ONE clear, relevant follow-up question (max 2 sentences).

Context:
{context}

Candidate's response: "{user_answer}"

Your follow-up interview question:"""

            loop = asyncio.get_event_loop()
            model = genai.GenerativeModel('gemini-2.5-flash')
            
            response = await asyncio.wait_for(
                loop.run_in_executor(executor, lambda: model.generate_content(prompt)),
                timeout=15.0
            )

            if response and response.text:
                question = response.text.strip()
                # Clean up the response
                question = re.sub(r'^["\']+|["\']+$', '', question)
                question = re.sub(r'^\d+\.\s*', '', question)
                question = re.sub(r'^Question:\s*', '', question, flags=re.IGNORECASE)

                # Validate the question
                if (question and len(question) > 10 and len(question.split()) <= 50):
                    logger.info(f"✅ Gemini generated question: {question}")
                    return question

            logger.warning("❌ Empty or invalid response from Gemini")
            return self.get_fallback_question(session_id)

        except asyncio.TimeoutError:
            logger.warning("⚠️ Gemini timeout - using fallback")
            return self.get_fallback_question(session_id)
        except Exception as e:
            logger.error(f"❌ Gemini API error: {str(e)}")
            return self.get_fallback_question(session_id)
    
interview_manager = InterviewManager()

# ==================== ANALYTICS SERVICE ====================

class AnalyticsService:
    def __init__(self):
        self.session_data = {}  # Temporary in-memory storage for session analytics
    
    def track_session_question(self, session_id: str, user_answer: str, question: str):
        """Track questions and answers for analytics (in-memory only)"""
        if session_id not in self.session_data:
            self.session_data[session_id] = {
                'questions': [],
                'answers': [],
                'start_time': datetime.now()
            }
        
        self.session_data[session_id]['questions'].append(question)
        self.session_data[session_id]['answers'].append(user_answer)
    
    async def save_session_analytics(self, user_id: int, session_id: str):
        """Save final analytics when session ends"""
        if session_id not in self.session_data:
            return None
        
        session_info = self.session_data[session_id]
        
        total_questions = len(session_info['questions'])
        total_duration = (datetime.now() - session_info['start_time']).seconds
        answer_lengths = [len(answer) for answer in session_info['answers']]
        avg_answer_length = sum(answer_lengths) // len(answer_lengths) if answer_lengths else 0
        
        # Analyze content using Gemini
        analysis_result = await self._analyze_content_with_ai(session_info['questions'], session_info['answers'])
        
        # Save to analytics database
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO analytics 
                (user_id, session_id, total_questions, total_duration, avg_answer_length, strengths, areas_for_improvement)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                user_id, session_id, total_questions, total_duration, 
                avg_answer_length,
                json.dumps(analysis_result.get('strengths', [])),
                json.dumps(analysis_result.get('areas_for_improvement', []))
            ))
            conn.commit()
        
        # Clear session data
        del self.session_data[session_id]
        
        logger.info(f"📊 Analytics saved for session {session_id}: {total_questions} questions, {total_duration}s duration")
        
        return {
            "session_id": session_id,
            "total_questions": total_questions,
            "total_duration": total_duration,
            "avg_answer_length": avg_answer_length,
            "strengths": analysis_result.get('strengths', []),
            "areas_for_improvement": analysis_result.get('areas_for_improvement', []),
            "feedback": analysis_result.get('feedback', 'Good session!')
        }
    
    async def _analyze_content_with_ai(self, questions: List[str], answers: List[str]) -> Dict[str, Any]:
        """Use Gemini to analyze interview content"""
        if not GEMINI_AVAILABLE or not questions or not answers:
            return self._get_default_analysis()
        
        try:
            # Prepare conversation context
            conversation_text = ""
            for i, (question, answer) in enumerate(zip(questions[:5], answers[:5])):  # Analyze first 5 Q&A
                conversation_text += f"Q: {question}\nA: {answer}\n\n"
            
            prompt = f"""Analyze this interview conversation and provide:
            1. 2-3 key strengths demonstrated
            2. 2-3 areas for improvement  
            3. Brief overall feedback (1 sentence)

            Conversation:
            {conversation_text}

            Format as JSON: {{"strengths": [], "areas_for_improvement": [], "feedback": ""}}"""
            
            loop = asyncio.get_event_loop()
            model = genai.GenerativeModel('gemini-2.5-flash')
            
            response = await asyncio.wait_for(
                loop.run_in_executor(executor, lambda: model.generate_content(prompt)),
                timeout=15.0
            )
            
            if response and response.text:
                import re
                json_match = re.search(r'\{.*\}', response.text, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group())
            
            return self._get_default_analysis()
            
        except Exception as e:
            logger.error(f"❌ AI analysis failed: {e}")
            return self._get_default_analysis()
    
    def _get_default_analysis(self) -> Dict[str, Any]:
        return {
            "strengths": ["Good communication", "Clear examples"],
            "areas_for_improvement": ["Could provide more specific details", "Work on conciseness"],
            "feedback": "Good session with room for improvement in detail orientation."
        }


analytics_service = AnalyticsService()

# ==================== GESTURE & LIP SYNC UTILS ====================
def generate_enhanced_gestures(mouth_cues: List, audio_duration_ms: int, text: str = "") -> List[Dict]:
    """Generate natural gestures for avatar with better detection."""
    gestures = []
    if not mouth_cues or audio_duration_ms < 1000:
        return gestures

    text_lower = text.lower()
    
    # 🎯 BETTER QUESTION DETECTION
    question_words = ['?', 'what', 'how', 'why', 'when', 'where', 'can you', 'could you', 'tell me', 'describe']
    if any(q_word in text_lower for q_word in question_words):
        gestures.append({
            "offset": 500, "type": "gesture", "gesture": "head_tilt",
            "duration": 1200, "intensity": 0.8
        })
        logger.info(f"🎭 Added head_tilt gesture for question: {text}")
    
    # 🎯 THINKING GESTURES - More sensitive detection
    word_count = len(text.split())
    if word_count > 8:  # Reduced threshold
        thinking_time = audio_duration_ms // 3
        gestures.append({
            "offset": thinking_time, "type": "gesture", "gesture": "eyesLookUp",
            "duration": 1000, "intensity": 0.7
        })
        logger.info(f"🎭 Added eyesLookUp gesture for complex sentence ({word_count} words)")
    
    # 🎯 POSITIVE GESTURES - Expanded word list
    positive_words = ['good', 'great', 'excellent', 'well done', 'perfect', 'awesome', 'nice', 'fantastic', 'impressive']
    if any(pos_word in text_lower for pos_word in positive_words):
        smile_time = max(800, audio_duration_ms - 1800)
        gestures.append({
            "offset": smile_time, "type": "gesture", "gesture": "mouthSmile",
            "duration": 2000, "intensity": 0.9
        })
        logger.info(f"🎭 Added mouthSmile gesture for positive feedback")
    
    # 🎯 EMPHASIS GESTURES
    emphasis_words = ['important', 'key', 'critical', 'essential', 'must', 'crucial']
    if any(emphasis_word in text_lower for emphasis_word in emphasis_words):
        gestures.append({
            "offset": audio_duration_ms // 2, "type": "gesture", "gesture": "head_nod",
            "duration": 600, "intensity": 0.6
        })
        logger.info(f"🎭 Added head_nod gesture for emphasis")
    
    return gestures

def generate_fixed_visemes(duration_ms):
    """Fallback visemes when lip sync fails."""
    viseme_sequence = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'X']
    visemes = []
    segment_ms = max(duration_ms // len(viseme_sequence), 50)
    
    for i, viseme_id in enumerate(viseme_sequence):
        offset = segment_ms * i
        if offset >= duration_ms:
            break
        visemes.append({
            "offset": offset, 
            "viseme_id": viseme_id,
            "duration": segment_ms,
            "type": "viseme"
        })
    
    return visemes

async def generate_lip_sync_for_audio(audio_bytes: bytes, text: str = "") -> List[Dict[str, Any]]:
    """Generate lip sync with gestures only (no fixed blinks - handled by autonomous behaviors)"""
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as audio_file:
            audio_file.write(audio_bytes)
            audio_path = audio_file.name
        
        output_path = f"lip_sync_{datetime.now().timestamp()}.json"
        
        result = await asyncio.get_event_loop().run_in_executor(
            executor,
            lambda: subprocess.run([
                "rhubarb.exe", "-f", "json", "-o", output_path, audio_path
            ], capture_output=True, text=True, timeout=30)
        )
        
        if result.returncode != 0:
            logger.error(f"❌ Rhubarb failed: {result.stderr}")
            raise Exception("Lip sync generation failed")
        
        with open(output_path, 'r') as f:
            lip_data = json.load(f)
        
        visemes = []
        for cue in lip_data.get("mouthCues", []):
            visemes.append({
                "offset": int(cue["start"] * 1000),
                "viseme_id": cue["value"],
                "duration": int((cue["end"] - cue["start"]) * 1000),
                "type": "viseme"
            })
        
        # 🎯 GESTURES BASED ON TEXT CONTENT ONLY (blinks handled by autonomous behaviors)
        audio_duration = lip_data.get("duration", 0) * 1000
        gestures = generate_enhanced_gestures(lip_data.get("mouthCues", []), audio_duration, text)
        
        # Combine only visemes and gestures (no fixed blinks)
        visemes.extend(gestures)
        visemes.sort(key=lambda x: x["offset"])
        
        # Cleanup
        for path in [audio_path, output_path]:
            if os.path.exists(path):
                os.unlink(path)
        
        logger.info(f"🎭 Animation Summary: {len([v for v in visemes if v['type']=='viseme'])} visemes, {len(gestures)} gestures")
        return visemes
        
    except Exception as e:
        logger.error(f"❌ Lip sync failed: {e}")
        # Even if lip sync fails, generate gestures only
        gestures = generate_enhanced_gestures([], 0, text)
        
        fallback_visemes = gestures
        fallback_visemes.sort(key=lambda x: x["offset"])
        
        logger.info(f"🔄 Using fallback animations: {len(gestures)} gestures")
        return fallback_visemes

async def convert_mp3_to_wav(mp3_bytes: bytes) -> bytes:
    """Convert MP3 to proper WAV format that Rhubarb can read."""
    try:
        def convert_audio():
            # Load MP3 from bytes
            audio = AudioSegment.from_mp3(io.BytesIO(mp3_bytes))
            
            # Convert to exact format Rhubarb expects
            audio = audio.set_frame_rate(16000)  # 16kHz
            audio = audio.set_channels(1)        # Mono
            audio = audio.set_sample_width(2)    # 16-bit
            
            # Export to WAV with explicit parameters
            wav_buffer = io.BytesIO()
            audio.export(wav_buffer, format="wav")
            
            # Verify the WAV file is valid
            wav_data = wav_buffer.getvalue()
            if len(wav_data) < 44:  # WAV header is 44 bytes
                raise Exception("Generated WAV file is too small")
                
            return wav_data
        
        return await asyncio.get_event_loop().run_in_executor(executor, convert_audio)
        
    except Exception as e:
        logger.error(f"❌ MP3 to WAV conversion failed: {e}")
        # Create a minimal valid WAV file as last resort
        def create_minimal_wav():
            import wave
            import io as bytes_io
            
            wav_buffer = bytes_io.BytesIO()
            with wave.open(wav_buffer, 'wb') as wav_file:
                wav_file.setnchannels(1)
                wav_file.setsampwidth(2)
                wav_file.setframerate(16000)
                wav_file.writeframes(b'\x00' * 32000)  # 1 second of silence
            
            return wav_buffer.getvalue()
        
        return await asyncio.get_event_loop().run_in_executor(executor, create_minimal_wav)

# ==================== SPEECH TO TEXT (WHISPER ONLY) ====================
whisper_model = None

async def load_whisper_model():
    global whisper_model
    if whisper_model is None:
        logger.info("🧠 Loading Whisper model...")
        loop = asyncio.get_event_loop()
        whisper_model = await loop.run_in_executor(executor, lambda: whisper.load_model("base"))
        logger.info("✅ Whisper model loaded")

async def speech_to_text(audio_data: bytes, session_id: str = "default") -> str:
    """Convert speech to text using Whisper only (no speech_recognition)"""
    await load_whisper_model()
    
    def transcribe():
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_file:
            tmp_file.write(audio_data)
            tmp_path = tmp_file.name
        
        try:
            result = whisper_model.transcribe(tmp_path)
            transcript = result["text"].strip()
            os.unlink(tmp_path)
            
            if not transcript:
                raise Exception("No speech detected")
            
            logger.info(f"✅ Whisper transcription for session {session_id}: '{transcript}'")
            return transcript
        except Exception as e:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
            raise e
    
    return await asyncio.get_event_loop().run_in_executor(executor, transcribe)

# ==================== DATABASE UTILS ====================
def create_user_session(user_id: int, session_id: str):
    """Enhanced user session creation with proper error handling"""
    try:
        logger.info(f"🔄 Attempting to create session: user_id={user_id}, session_id={session_id}")
        
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            cursor.execute('''
                INSERT OR REPLACE INTO user_sessions 
                (user_id, session_id, is_active, start_time, conversation_history)
                VALUES (?, ?, TRUE, CURRENT_TIMESTAMP, '[]')
            ''', (user_id, session_id))
            
            conn.commit()
            logger.info(f"✅ User session created/updated: {session_id} for user {user_id}")
            
    except Exception as e:
        logger.error(f"❌ User session creation failed: {e}")
        logger.info(f"🔄 Using in-memory session only for: {session_id}")

def end_user_session(session_id: str):
    """Enhanced session termination with proper cleanup"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            cursor.execute('''
                UPDATE user_sessions 
                SET end_time = CURRENT_TIMESTAMP, is_active = FALSE 
                WHERE session_id = ?
            ''', (session_id,))
            
            if cursor.rowcount > 0:
                conn.commit()
                logger.info(f"✅ User session ended: {session_id}")
            else:
                logger.warning(f"⚠️ No active session found to end: {session_id}")
                
    except Exception as e:
        logger.error(f"❌ Session termination failed: {e}")

def create_silent_audio(duration_ms: int) -> bytes:
    """Create a silent WAV audio file of specified duration"""
    try:
        def generate_silent_wav():
            import wave
            import io as bytes_io
            
            # Calculate frames needed for the duration
            frame_rate = 16000
            num_frames = int((duration_ms / 1000.0) * frame_rate)
            
            wav_buffer = bytes_io.BytesIO()
            with wave.open(wav_buffer, 'wb') as wav_file:
                wav_file.setnchannels(1)
                wav_file.setsampwidth(2)
                wav_file.setframerate(frame_rate)
                wav_file.writeframes(b'\x00' * (num_frames * 2))  # 2 bytes per sample
            
            return wav_buffer.getvalue()
        
        return generate_silent_wav()
        
    except Exception as e:
        logger.error(f"❌ Silent audio generation failed: {e}")
        # Return minimal WAV as fallback
        return b'\x52\x49\x46\x46\x24\x00\x00\x00\x57\x41\x56\x45\x66\x6d\x74\x20\x10\x00\x00\x00\x01\x00\x01\x00\x80\x3e\x00\x00\x00\x7d\x00\x00\x02\x00\x10\x00\x64\x61\x74\x61\x00\x00\x00\x00'

# ==================== API ENDPOINTS ====================
@app.get("/")
async def root():
    return {
        "message": "Arjuna AI - Complete Backend", 
        "version": "4.0",
        "status": "running",
        "features": ["Database", "Piper TTS", "Analytics", "Whisper STT", "Autonomous Behaviors"]
    }

@app.post("/register")
async def register(user: UserRegister, background_tasks: BackgroundTasks):
    """Register new user with email verification"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE email = ?", (user.email,))
            existing_user = cursor.fetchone()
            
            if existing_user:
                raise HTTPException(status_code=400, detail="Email already registered")
            
            hashed_password = get_password_hash(user.password)
            cursor.execute('''
                INSERT INTO users (email, name, hashed_password, is_verified)
                VALUES (?, ?, ?, FALSE)
            ''', (user.email, user.name, hashed_password))
            conn.commit()
            
            user_id = cursor.lastrowid
            logger.info(f"✅ User registered: {user.email} (ID: {user_id})")
        
        # Create verification token
        token = create_access_token(
            {"sub": user.email},
            expires_delta=timedelta(hours=24)
        )
        verification_link = f"http://localhost:3000/verify-landing?token={token}"
        
        # Send verification email
        background_tasks.add_task(send_verification_email_async, user.email, verification_link)
        
        return {
            "msg": "User registered successfully! Please check your email to verify your account.",
            "email_sent": True
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Registration error: {e}")
        raise HTTPException(status_code=500, detail="Registration failed")

@app.get("/verify-email")
async def verify_email(token: str):
    """Verify user email"""
    try:
        email = verify_token(token)
        if email is None:
            raise HTTPException(status_code=400, detail="Invalid or expired token")
        
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
            user = cursor.fetchone()
            
            if user is None:
                raise HTTPException(status_code=400, detail="User not found")
            
            if user['is_verified']:
                return {"msg": "Email already verified! You can now log in."}
            
            cursor.execute("UPDATE users SET is_verified = TRUE WHERE email = ?", (email,))
            conn.commit()
        
        logger.info(f"✅ Email verified: {email}")
        return {"msg": "Email verified successfully! You can now log in."}
        
    except Exception as e:
        logger.error(f"❌ Email verification error: {e}")
        raise HTTPException(status_code=400, detail="Verification failed")

@app.post("/token")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    """Login endpoint"""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email = ?", (form_data.username,))
        user_data = cursor.fetchone()
    
    if not user_data:
        # Prevent timing attacks
        _ = get_password_hash("dummy_password")
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(form_data.password, user_data['hashed_password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user_data['is_verified']:
        raise HTTPException(status_code=403, detail="Email not verified")
    
    # Update last login
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE email = ?", (form_data.username,))
        conn.commit()
    
    access_token = create_access_token(data={"sub": user_data['email']})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {"name": user_data['name'], "email": user_data['email']},
    }

@app.get("/welcome")
async def welcome_user(current_user: MockUser = Depends(get_current_user)):
    return {"msg": f"Welcome {current_user.name}!"}

@app.post("/interview/", response_model=InterviewResponse)
async def process_interview_audio(
    file: UploadFile = File(...),
    session_id: str = Form("default"),
    current_user: MockUser = Depends(get_current_user)
):
    try:
        logger.info(f"🎯 Processing interview for user {current_user.email}, session {session_id}")
        
        # Read and validate audio
        audio_data = await file.read()
        
        # 🚨 CRITICAL: Reject empty audio immediately
        if len(audio_data) == 0:
            logger.warning("❌ Empty audio received - rejecting request")
            raise HTTPException(status_code=400, detail="Empty audio recording. Please speak your response.")
        
        # Create/update user session
        create_user_session(current_user.id, session_id)
        
        # 🎯 ONLY process actual user speech
        # Transcribe user speech
        user_text = await speech_to_text(audio_data, session_id)
        if not user_text or len(user_text) < 2:
            raise HTTPException(status_code=400, detail="No speech detected")
        
        # Add user message to conversation
        interview_manager.add_to_conversation(session_id, "user", user_text)
        
        # Generate AI response
        ai_response = await interview_manager.generate_interview_question(user_text, session_id)
        interview_manager.add_to_conversation(session_id, "assistant", ai_response)
        
        # Track for analytics
        analytics_service.track_session_question(session_id, user_text, ai_response)
        
        # Generate TTS for AI response
        tts_result = await piper_tts.synthesize(ai_response)
        ai_audio = tts_result["audio_bytes"]
        visemes = tts_result["visemes"]
        
        logger.info(f"✅ Interview response: '{ai_response}'")
        
        return {
            "transcript": user_text,
            "question": ai_response,
            "audio": base64.b64encode(ai_audio).decode('utf-8'),
            "visemes": visemes,
            "animation": {"visemes": visemes},
            "session_id": session_id,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Interview error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/start-interview/", response_model=Dict[str, Any])
async def start_interview(request: ResetConversationRequest, current_user: MockUser = Depends(get_current_user)):
    """Initialize a new interview session and get first question"""
    try:
        session_id = request.session_id
        logger.info(f"🎯 Starting new interview: user={current_user.email}, session={session_id}")
        
        # Reset conversation
        interview_manager.initialize_conversation(session_id)
        
        # Use initial welcome message
        greeting = interview_manager.welcome_message
        interview_manager.add_to_conversation(session_id, "assistant", greeting)
        interview_manager.mark_greeted(session_id)
        
        # Generate TTS for greeting
        tts_result = await piper_tts.synthesize(greeting)
        
        return {
            "question": greeting,
            "audio": base64.b64encode(tts_result["audio_bytes"]).decode('utf-8'),
            "animation": {"visemes": tts_result["visemes"]},
            "session_id": session_id,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"❌ Failed to start interview: {e}")
        raise HTTPException(status_code=500, detail="Failed to start interview")

@app.post("/avatar/{behavior_type}")
async def get_avatar_behavior(
    behavior_type: str, 
    request: AvatarBehaviorRequest,
    current_user: MockUser = Depends(get_current_user)
):
    """Generate autonomous behaviors for the avatar"""
    try:
        if behavior_type == "listening":
            behaviors = autonomous_behavior.generate_listening_behaviors(request.duration_ms)
        elif behavior_type == "processing":
            behaviors = autonomous_behavior.generate_processing_behaviors(request.duration_ms)
        else:
            behaviors = autonomous_behavior.generate_idle_behaviors(request.duration_ms)
            
        return {"visemes": behaviors}
    except Exception as e:
        logger.error(f"❌ Behavior generation failed: {e}")
        return {"visemes": []}

# ==================== AUTO-GREETING ENDPOINT ====================
@app.post("/api/auto-greeting")
async def auto_greeting(request: dict):
    try:
        logger.info("🎯 Auto-greeting endpoint called")
        
        session_id = request.get("session", "default")
        user_email = request.get("user", "")
        
        # Generate unique session ID if default
        if session_id == "default":
            session_id = f"session_{uuid.uuid4().hex}_{int(datetime.now().timestamp())}"
        
        # Create user session
        create_user_session(1, session_id)  # Using user_id=1 for now
        
        # Get welcome message
        interview_manager.initialize_conversation(session_id)
        welcome_message = interview_manager.welcome_message
        
        # Generate TTS with lip sync
        tts_result = await piper_tts.synthesize(welcome_message)
        ai_audio = tts_result["audio_bytes"]
        visemes = tts_result["visemes"]
        
        interview_manager.mark_greeted(session_id)
        interview_manager.add_to_conversation(session_id, "assistant", welcome_message)
        
        logger.info(f"✅ Auto-greeting sent: {welcome_message}")
        
        # ✅ FIXED: Return the exact structure frontend expects
        return {
            "text": welcome_message,
            "audio": base64.b64encode(ai_audio).decode('utf-8'),
            "animation": {  # ✅ Wrap visemes in "animation" object
                "visemes": visemes
            },
            "session_id": session_id
        }
        
    except Exception as e:
        logger.error(f"❌ Auto-greeting error: {e}")
        return {"error": str(e)}
# ==================== AUTONOMOUS BEHAVIOR ENDPOINTS ====================
@app.post("/avatar/listening")
async def avatar_listening(
    duration_ms: int = Form(10000),  # Default 10 seconds
    session_id: str = Form("default"),
    current_user: MockUser = Depends(get_current_user)
):
    """Trigger avatar listening behaviors (when user is speaking)"""
    try:
        behaviors = autonomous_behavior.generate_listening_behaviors(duration_ms)
        
        # Create a silent audio (minimal WAV file) since we need audio for the response format
        silent_audio = create_silent_audio(duration_ms)
        
        return InterviewResponse(
            transcript="",  # No transcript for listening state
            question="",    # No question
            audio=base64.b64encode(silent_audio).decode('utf-8'),
            visemes=behaviors,
            session_id=session_id,
            timestamp=datetime.now().isoformat()
        )
        
    except Exception as e:
        logger.error(f"❌ Listening behavior error: {e}")
        raise HTTPException(status_code=500, detail="Error generating listening behaviors")

@app.post("/avatar/processing")
async def avatar_processing(
    duration_ms: int = Form(5000),  # Default 5 seconds for processing
    session_id: str = Form("default"), 
    current_user: MockUser = Depends(get_current_user)
):
    """Trigger avatar processing behaviors (when AI is generating response)"""
    try:
        behaviors = autonomous_behavior.generate_processing_behaviors(duration_ms)
        
        # Create silent audio
        silent_audio = create_silent_audio(duration_ms)
        
        return InterviewResponse(
            transcript="",
            question="",
            audio=base64.b64encode(silent_audio).decode('utf-8'),
            visemes=behaviors, 
            session_id=session_id,
            timestamp=datetime.now().isoformat()
        )
        
    except Exception as e:
        logger.error(f"❌ Processing behavior error: {e}")
        raise HTTPException(status_code=500, detail="Error generating processing behaviors")

@app.post("/avatar/idle")
async def avatar_idle(
    duration_ms: int = Form(15000),  # Default 15 seconds for idle
    session_id: str = Form("default"),
    current_user: MockUser = Depends(get_current_user)
):
    """Trigger avatar idle behaviors (when waiting for user to start)"""
    try:
        behaviors = autonomous_behavior.generate_idle_behaviors(duration_ms)
        
        silent_audio = create_silent_audio(duration_ms)
        
        return InterviewResponse(
            transcript="",
            question="", 
            audio=base64.b64encode(silent_audio).decode('utf-8'),
            visemes=behaviors,
            session_id=session_id,
            timestamp=datetime.now().isoformat()
        )
        
    except Exception as e:
        logger.error(f"❌ Idle behavior error: {e}")
        raise HTTPException(status_code=500, detail="Error generating idle behaviors")

@app.post("/reset-conversation/")
async def reset_conversation(
    request: ResetConversationRequest,
    current_user: MockUser = Depends(get_current_user)
):
    """Reset conversation for session - this will trigger new greeting next time"""
    interview_manager.reset_conversation(request.session_id)
    end_user_session(request.session_id)
    logger.info(f"🔄 Conversation reset for {current_user.email}, session: {request.session_id}")
    return {"status": "success", "message": "Conversation reset - avatar will greet you again next time!"}

@app.post("/end-session/")
async def end_interview_session(
    session_id: str = "default",
    current_user: MockUser = Depends(get_current_user)
):
    """End interview session and save analytics"""
    try:
        analytics = await analytics_service.save_session_analytics(current_user.id, session_id)
        end_user_session(session_id)
        interview_manager.reset_conversation(session_id)
        
        if analytics:
            return {
                "status": "success", 
                "message": "Session ended and analytics saved",
                "analytics": analytics
            }
        else:
            return {
                "status": "success", 
                "message": "Session ended (no analytics data)"
            }
            
    except Exception as e:
        logger.error(f"❌ Error ending session: {e}")
        raise HTTPException(status_code=500, detail="Error ending session")

@app.get("/interview/health/")
async def health_check():
    return {
        "status": "healthy", 
        "gemini_available": GEMINI_AVAILABLE,
        "active_sessions": len(interview_manager.conversations),
        "database": "connected"
    }
    

@app.get("/analytics/{session_id}")
async def get_session_analytics(
    session_id: str,
    current_user: MockUser = Depends(get_current_user)
):
    """Get analytics for a specific session"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT * FROM analytics WHERE session_id = ? AND user_id = ?
            ''', (session_id, current_user.id))
            analytics_data = cursor.fetchone()
            
        if analytics_data:
            return AnalyticsResponse(
                session_id=analytics_data['session_id'],
                total_questions=analytics_data['total_questions'],
                total_duration=analytics_data['total_duration'],
                avg_answer_length=analytics_data['avg_answer_length'],
                strengths=json.loads(analytics_data['strengths'] or '[]'),
                areas_for_improvement=json.loads(analytics_data['areas_for_improvement'] or '[]'),
                feedback="Session analysis completed"
            )
        else:
            raise HTTPException(status_code=404, detail="Analytics not found for this session")
            
    except Exception as e:
        logger.error(f"❌ Analytics error: {e}")
        raise HTTPException(status_code=500, detail="Error fetching analytics")

@app.get("/profile")
async def get_user_profile(current_user: MockUser = Depends(get_current_user)):
    """Get user profile and statistics"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            # Get user info
            cursor.execute("SELECT name, email FROM users WHERE id = ?", (current_user.id,))
            user_data = cursor.fetchone()
            
            # Get analytics stats
            cursor.execute('''
                SELECT COUNT(*) as total_sessions, 
                       SUM(total_questions) as total_questions,
                       SUM(total_duration) as total_duration
                FROM analytics 
                WHERE user_id = ?
            ''', (current_user.id,))
            stats = cursor.fetchone()
            
        return UserProfile(
            name=user_data['name'],
            email=user_data['email'],
            total_interviews=stats['total_sessions'] or 0,
            total_duration=stats['total_duration'] or 0,
            avg_questions_per_session=stats['total_questions'] / max(stats['total_sessions'], 1) if stats else 0
        )
    except Exception as e:
        logger.error(f"❌ Profile error: {e}")
        raise HTTPException(status_code=500, detail="Error fetching profile")

@app.get("/stats")
async def get_server_stats(current_user: MockUser = Depends(get_current_user)):
    """Get server statistics"""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT COUNT(*) as total_users FROM users")
        total_users = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) as verified_users FROM users WHERE is_verified = TRUE")
        verified_users = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) as total_sessions FROM analytics")
        total_interviews = cursor.fetchone()[0]
    
    return {
        "active_sessions": len(interview_manager.conversations),
        "registered_users": total_users,
        "verified_users": verified_users,
        "total_interviews": total_interviews,
        "gemini_available": GEMINI_AVAILABLE
    }

@app.post("/cleanup-sessions")
async def manual_session_cleanup(current_user: MockUser = Depends(get_current_user)):
    """Manually trigger session cleanup"""
    before = len(interview_manager.conversations)
    interview_manager.cleanup_old_sessions()
    after = len(interview_manager.conversations)
    
    return {
        "message": "Session cleanup completed",
        "sessions_removed": before - after,
        "active_sessions": after
    }
    
@app.post("/start-interview/")
async def start_interview(
    session_id: str = "default", 
    current_user: MockUser = Depends(get_current_user)
):
    """Simple endpoint to start interview without requiring audio"""
    try:
        logger.info(f"🎯 Starting interview for {current_user.email}, session {session_id}")
        
        # Create user session
        create_user_session(current_user.id, session_id)
        
        # Get welcome message
        interview_manager.initialize_conversation(session_id)
        welcome_message = interview_manager.welcome_message
        
        # Generate TTS with lip sync
        tts_result = await piper_tts.synthesize(welcome_message)
        ai_audio = tts_result["audio_bytes"]
        visemes = tts_result["visemes"]
        
        interview_manager.mark_greeted(session_id)
        interview_manager.add_to_conversation(session_id, "assistant", welcome_message)
        
        logger.info(f"✅ Interview started: {welcome_message}")
        
        return {
            "question": welcome_message,
            "audio": base64.b64encode(ai_audio).decode('utf-8'),
            "animation": {"visemes": visemes},
            "session_id": session_id,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Start interview error: {e}")
        raise HTTPException(status_code=500, detail="Error starting interview")

@app.post("/generate-exam-question")
async def generate_exam_question(request: ExamQuestionRequest):
    if not GEMINI_AVAILABLE:
        raise HTTPException(status_code=500, detail="Gemini API not configured")
        
    try:
        prompt = f"""Generate a {request.difficulty} level multiple choice question about {request.language} programming.

Requirements:
- Return ONLY valid JSON, no markdown or extra text
- Format: {{"question": "text", "options": ["A) option1", "B) option2", "C) option3", "D) option4"], "correctAnswer": "A", "explanation": "text"}}
- Make it practical and relevant to real programming scenarios
- Ensure one clear correct answer"""

        loop = asyncio.get_event_loop()
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        response = await asyncio.wait_for(
            loop.run_in_executor(executor, lambda: model.generate_content(prompt)),
            timeout=15.0
        )
        
        if response and response.text:
            text = response.text.strip()
            # Clean up potential markdown blocks
            if text.startswith('```json'):
                text = text.replace('```json', '').replace('```', '').strip()
            elif text.startswith('```'):
                text = text.replace('```', '').strip()
                
            question_data = json.loads(text)
            return question_data
            
        raise Exception("Empty response from AI")
        
    except Exception as e:
        logger.error(f"❌ Error generating exam question: {e}")
        raise HTTPException(status_code=500, detail="Error generating exam question")

# ==================== PROFILE ENDPOINTS ====================

@app.get("/user/profile")
async def get_profile(current_user: MockUser = Depends(get_current_user)):
    """Fetch user profile with all details"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT name, email, qualifications, experience, skills, resume_path FROM users WHERE id = ?", (current_user.id,))
            user_data = cursor.fetchone()
            
        return {
            "name": user_data['name'],
            "email": user_data['email'],
            "qualifications": user_data['qualifications'] or "",
            "experience": user_data['experience'] or "",
            "skills": user_data['skills'] or "",
            "resume_path": user_data['resume_path'] or ""
        }
    except Exception as e:
        logger.error(f"❌ Error fetching profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profile")

@app.post("/user/profile/update")
async def update_profile(request: ProfileUpdate, current_user: MockUser = Depends(get_current_user)):
    """Update user personal information"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                UPDATE users 
                SET name = ?, qualifications = ?, experience = ?, skills = ?
                WHERE id = ?
            """, (request.name or current_user.name, request.qualifications, request.experience, request.skills, current_user.id))
            conn.commit()
            
        return {"message": "Profile updated successfully"}
    except Exception as e:
        logger.error(f"❌ Error updating profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to update profile")

@app.post("/user/profile/update-password")
async def update_password(request: PasswordUpdate, current_user: MockUser = Depends(get_current_user)):
    """Update user password with current password verification"""
    if request.new_password != request.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")

    if not verify_password(request.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")

    try:
        new_hashed = get_password_hash(request.new_password)
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE users SET hashed_password = ? WHERE id = ?", (new_hashed, current_user.id))
            conn.commit()
            
        return {"message": "Password updated successfully"}
    except Exception as e:
        logger.error(f"❌ Error updating password: {e}")
        raise HTTPException(status_code=500, detail="Failed to update password")

@app.post("/user/profile/upload-resume")
async def upload_resume(file: UploadFile = File(...), current_user: MockUser = Depends(get_current_user)):
    """Upload PDF resume and store reference in DB"""
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF resumes are supported")

    try:
        # Save file to disk with unique name
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"{current_user.id}_{uuid.uuid4().hex}{file_ext}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Update DB
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE users SET resume_path = ? WHERE id = ?", (file_path, current_user.id))
            conn.commit()
            
        return {"message": "Resume uploaded successfully", "path": file_path}
    except Exception as e:
        logger.error(f"❌ Error uploading resume: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload resume")

@app.delete("/user/profile")
async def delete_profile(current_user: MockUser = Depends(get_current_user)):
    """Delete user profile and all associated data"""
    try:
        # Get resume path to delete file later
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT resume_path FROM users WHERE id = ?", (current_user.id,))
            resume_path = cursor.fetchone()['resume_path']
            
            # Cascade deletion (manual in SQLite without strict FK but good practice)
            cursor.execute("DELETE FROM conversation_history WHERE user_id = ?", (current_user.id,))
            cursor.execute("DELETE FROM user_sessions WHERE user_id = ?", (current_user.id,))
            cursor.execute("DELETE FROM analytics WHERE user_id = ?", (current_user.id,))
            cursor.execute("DELETE FROM users WHERE id = ?", (current_user.id,))
            conn.commit()

        # Delete physical resume file if exists
        if resume_path and os.path.exists(resume_path):
            os.remove(resume_path)
            
        return {"message": "Account deleted successfully"}
    except Exception as e:
        logger.error(f"❌ Error deleting profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete account")

# ==================== STARTUP/SHUTDOWN ====================
@app.on_event("startup")
async def startup_event():
    """Comprehensive application initialization"""
    try:
        # Initialize database
        init_database()
        
        # Verify all required tables exist
        verify_database_tables()
        
        logger.info("🚀 Arjuna AI Backend Started")
        logger.info(f"🤖 Gemini: {'✅ Available' if GEMINI_AVAILABLE else '⚠️ Fallback'}")
        logger.info("🗄️ Database: SQLite initialized and verified")
        logger.info("🎭 TTS: Piper + gTTS fallback")
        logger.info("🎤 STT: Whisper only (no speech_recognition)")
        logger.info("👁️ Autonomous Behaviors: Enabled for listening/processing states")
        logger.info("🔧 Auto-greeting: Fully functional with database integration")
        
    except Exception as e:
        logger.error(f"❌ Startup initialization failed: {e}")
        # Don't crash on startup errors
        logger.info("🔄 Continuing with reduced functionality...")


# ==================== RUN SERVER ====================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info",
        workers=1
    )