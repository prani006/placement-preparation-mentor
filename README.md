# AI Placement Mentor

A self-contained full-stack placement preparation app. It includes student authentication, profile setup, resume analysis, skill gaps, adaptive study planning, coding and aptitude assessments, communication feedback, mock interviews, readiness scoring, and a small admin report API.

## Run

```powershell
npm start
```

Open `http://localhost:3000`.

## Notes

- No external dependencies are required.
- Data is stored in `data/store.json`.
- The AI agents are deterministic local agent modules inside `server.js`, so the app works without OpenAI/Anthropic/Judge0 keys. They can be replaced later with real provider clients behind the same endpoints.
- Demo credentials can be created from the register form. Use role `admin` to access the admin console.

## API Highlights

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/dashboard`
- `POST /api/profile`
- `POST /api/resume/analyze`
- `GET /api/skill-gap`
- `POST /api/study-plan`
- `POST /api/coding/submit`
- `POST /api/aptitude/submit`
- `POST /api/communication/evaluate`
- `POST /api/interview/start`
- `POST /api/interview/respond`
- `GET /api/readiness`
- `GET /api/admin/reports/overview`
