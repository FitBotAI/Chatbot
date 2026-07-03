#!/bin/bash

# Fungsi untuk mematikan proses saat script dihentikan (CTRL+C)
cleanup() {
    echo "Mematikan server..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 0
}

# Tangkap sinyal interrupt (CTRL+C)
trap cleanup SIGINT SIGTERM

echo "🚀 Menjalankan FitBotAI Backend (Port 8000)..."
source /home/mikasa/Chatbot/.venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

echo "🚀 Menjalankan FitBotAI Frontend (Port 3000)..."
cd /home/mikasa/Chatbot/frontend
npm run dev &
FRONTEND_PID=$!

echo "✅ FitBotAI sedang berjalan!"
echo "👉 Buka browser dan akses: http://localhost:3000"
echo "Untuk mematikan sistem, tekan CTRL+C"

# Tunggu proses selesai
wait $BACKEND_PID $FRONTEND_PID
