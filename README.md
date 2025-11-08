To Run Frontend First install the following Packages inside the Frontend directory Before starting NPM:
Install Material UI packages if not done yet:
npm install @mui/material @emotion/react @emotion/styled

To Install React Router :
npm install react-router-dom

Then to Run Frontend --->> /-Your_Directory_Here/ npm start


To RUN Backend Install the following in an Virtual Environment
install the Necessary Packages From the Requirements.txt (present inside the backend folder) by [pip install -r requirements.txt] 


      Also create an [.env] file with the following:
        # Gemini AI
      GEMINI_API_KEY=  Replace-your_actual_gemini_api_key_here
      
      # SMTP Email Configuration
      SMTP_SERVER=smtp.gmail.com
      SMTP_PORT=587
      SMTP_USERNAME=arjunaai0322@gmail.com
      SMTP_PASSWORD=ralquhdotfamjajz
      
      # JWT Secret
      SECRET_KEY=Replace-your_super_secret_jwt_key_here

Then (To start Backend Server) --->> C:\Users\Desktop\-Repalce-With-Your-File-Path\backend>python -m uvicorn backend:app --reload


#Examination

Frontend
#After deleting any feature
rmdir /s /q node_modules
del package-lock.json
npm install

npm install @mui/material @emotion/react @emotion/styled
npm install react-router-dom
Exam
# Navigate to frontend folder
cd frontend

# Install required packages
npm install lucide-react @tensorflow/tfjs @tensorflow-models/coco-ssd axios

# Verify Tailwind CSS is installed
npm list tailwindcss
# If not installed:
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

npm install @babel/core @babel/preset-env @babel/preset-react babel-loader --save-dev

Backend
pip install python-jose
pip install pydub
pip install bcrypt==4.1.2
pip install passlib==1.7.4
pip install piper-tts
pip install -r requirements.txt
pip install torch


