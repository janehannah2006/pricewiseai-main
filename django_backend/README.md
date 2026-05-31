# PriceWise AI: Local VS Code Integration Guide (Django & React)

This directory contains the custom **Django Backend** of **PriceWise AI**, translated for pythonic execution. You can run the **React Frontend** paired with either the default **Express (TS) Backend** or the **Django (Python) Backend**.

---

## 🛠️ Step 1: Running the React + Express Frontend/Backend in VS Code

To run the complete setup with React (using Node.js):

1. **Open the project folder** in VS Code.
2. **Open a new terminal** and check that you have Node.js installed (v18+ recommended):
   ```bash
   node -v
   ```
3. **Install the Node dependencies**:
   ```bash
   npm install
   ```
4. **Copy `.env.example` as a new file named `.env`** and fill in your keys:
   ```env
   GEMINI_API_KEY="your-gemini-key"
   GROQ_API_KEY="your-groq-key"
   ANAKIN_API_KEY="your-anakin-key"
   ```
5. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   *This starts the active Node development server. You can visit the application at `http://localhost:3000`.*

---

## 🐍 Step 2: Running the Django Backend in VS Code

If you prefer to run the **Python/Django Backend** on port `8000`:

1. **Open your VS Code terminal** and change directory into the django folder:
   ```bash
   cd django_backend
   ```
2. **Create a Python Virtual Environment**:
   * On Windows:
     ```bash
     python -m venv venv
     .\venv\Scripts\activate
     ```
   * On macOS/Linux:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```
3. **Install the Python requirements**:
   ```bash
   pip install -r requirements.txt
   ```
4. **Create a `.env` file** inside `/django_backend` (or at the root) and enter your secrets:
   ```env
   GEMINI_API_KEY="your-gemini-key"
   GROQ_API_KEY="your-groq-key"
   ANAKIN_API_KEY="your-anakin-key"
   ```
5. **Run DB Migrations**:
   ```bash
   python manage.py migrate
   ```
6. **Start the Django Server**:
   ```bash
   python manage.py runserver
   ```
   *Your Django backend is now active at `http://127.0.0.1:8000`.*

---

## 🔗 Step 3: Connecting Your React Frontend to Your Django Backend

Because the React app is served by Vite, you can easily point it directly to the Django server.

### Option A: Via Vite Dev Proxy (Recommended)
Open `/vite.config.ts` and set the proxy target to port `8000` (Django's address) instead of `3000` under `server.proxy`:

```typescript
// Example configuration in vite.config.ts
server: {
  proxy: {
    '/api': 'http://127.0.0.1:8000'
  }
}
```

### Option B: Via Absolute URLs
Alternatively, you can modify the API calls in React (`/src/App.tsx`) to hit Django directly:
* Replace `/api/search` with `http://127.0.0.1:8000/api/search`
* Replace `/api/chat` with `http://127.0.0.1:8000/api/chat`

---

## 🚀 Hackathon Submission Tips
1. Keep the `requirements.txt` file updated.
2. If you deploy Django, make sure to add the deployment host of your Django instance to your frontend variables.
3. Keep CORS headers enabled on Django (`django-cors-headers`) so your React application can communicate from different ports/domains securely.
