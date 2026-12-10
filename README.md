# DeadlineHub

**Plan smarter. Study better. Stay ahead.**

DeadlineHub is a student productivity platform designed to help students organize academic responsibilities, manage deadlines, track study sessions, and monitor their productivity in one place.

## Live Demo

**[Visit DeadlineHub](https://deadlinehub-clean.pages.dev/)**

---

## Features

### 1. Personalized Dashboard
- Overview of tasks and upcoming deadlines.
- Quick access to important academic activities.
- Organized view of productivity information.

### 2. Smart Task Management
- Create, edit, and manage tasks.
- Organize tasks by category and priority.
- Set deadlines and track task completion.
- Add submission links to tasks.

### 3. Study Timer
- Dedicated timer for focused study sessions.
- Multiple timer environments: Minimal, Ambient, and Anime.
- Customizable backgrounds for Ambient and Anime environments.
- Focus mode to minimize distractions.
- Track completed study sessions.

### 4. Productivity Tracking
- Monitor study time and completed sessions.
- View study history and productivity statistics.
- Track activity through a productivity heatmap.
- Review study patterns over time.

### 5. Personalization
- Five available themes: Light, Dark, Ocean, Forest, and Rose.
- Collapsible sidebar for a customizable workspace.
- Interface designed to support different study preferences.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| Authentication | Firebase Authentication |
| Icons | Lucide React |

## Project Structure

```text
DeadlineHub/
├── deadlinehub-web/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── assets/
│       ├── App.jsx
│       └── main.jsx
├── backend/
│   ├── main.py
│   └── ...
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- Python
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/MIC-Development-Org/DeadlineHub-clean.git
cd DeadlineHub-clean
```

### 2. Set Up the Frontend

```bash
cd deadlinehub-web
npm install
npm run dev
```

The frontend development server will provide a local URL, usually `http://localhost:5173`.

### 3. Set Up the Backend

Open a separate terminal from the project root:

```bash
cd backend
py -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the backend dependencies using the project's dependency file, then start the server:

```bash
python -m uvicorn main:app --reload
```

The backend API will be available at:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### 4. Environment Configuration

Configure the required Firebase credentials and backend/frontend API connection settings using the environment variables expected by the project.

Do not commit API keys, credentials, or other sensitive configuration files to the repository.

## Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Submit a pull request.

## Developed By

Developed as a project under the  
**Microsoft Innovation Club (MIC)**  
VIT Chennai

---

*DeadlineHub aims to make student life more organized by bringing task management, focused study sessions, and productivity tracking together in one platform.*
