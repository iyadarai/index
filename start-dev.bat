echo Starting Discord Clone Full Stack Environment...

echo Starting Database...
docker-compose up -d

start cmd /k "cd server && npm run dev"
start cmd /k "cd client && npm run dev"

echo Backend running on http://localhost:4000
echo Frontend running on http://localhost:3000
