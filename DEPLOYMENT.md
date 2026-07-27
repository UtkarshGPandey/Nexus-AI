# 🚀 NexusAI Complete Deployment Guide

This guide covers step-by-step instructions for deploying **NexusAI** (Frontend, API Gateway, 4 Microservices, and Redis) across multiple target environments.

---

## 🛠️ System Overview & Architecture

NexusAI consists of:
1. **Frontend**: React + Vite SPA (served via Nginx container)
2. **API Gateway**: Express reverse proxy & session guard (Port `8000`)
3. **Auth Service**: User sessions, Firebase Admin, billing credits sync (Port `8001`)
4. **Chat Service**: Conversation state & MongoDB message history (Port `8002`)
5. **Agent Service**: LangGraph multi-agent orchestrator, RAG pipeline, S3 integration (Port `8003`)
6. **Billing Service**: Razorpay order & payment HMAC verification (Port `8004`)
7. **Redis**: Cache, session store & per-agent rate limiter (Port `6379`)

---

## 🚀 Option A: Single-Command Docker Deployment (Recommended for VPS / Cloud Server)

Ideal for **AWS EC2, DigitalOcean Droplet, Hetzner, GCP Compute Engine, Linode**.

### Prerequisites
- Docker (v24.0+)
- Docker Compose (v2.0+)
- Domain name with A records pointing to your server IP.

### Step 1: Clone Repository & Create `.env`
```bash
git clone https://github.com/Vedant1521/Nexus-AI.git
cd Nexus-AI

cp .env.example .env
```

### Step 2: Configure Environment Variables
Edit `.env` and fill in your keys:
- `MONGODB_URL`: MongoDB Atlas Connection String
- `GOOGLE_API_KEY`, `GROQ_API_KEY`, `TAVILY_API_KEY`, `OPENROUTER_API_KEY`
- `QDRANT_URL`, `QDRANT_API_KEY`
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET_NAME`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- `INTERNAL_API_KEY` (Any secure random string for zero-trust service communication)
- `VITE_FIREBASE_API_KEY`, `VITE_SERVER_URL` (e.g. `http://yourdomain.com:8000`)

### Step 3: Spin Up Entire Stack
```bash
docker compose up --build -d
```

### Step 4: Verify Deployment
- **Frontend**: `http://<your-server-ip>`
- **API Gateway**: `http://<your-server-ip>:8000/`
- **Interactive API Docs**: `http://<your-server-ip>:8000/api/docs`

---

## ☁️ Option B: Serverless & Managed PaaS Deployment

If you prefer managed platforms (Render, Railway, Vercel, Upstash, MongoDB Atlas):

### 1. Redis Cache
- Provision a free managed Redis instance on **Upstash** or **Redis Cloud**.
- Note down your connection string: `rediss://default:xxx@xxx.upstash.io:6379`.

### 2. Backend Microservices & API Gateway (Render / Railway)
Deploy 5 web services on **Render** or **Railway** using their respective Dockerfiles:
- **Gateway**: Context `./backend`, Dockerfile `gateway/Dockerfile`
- **Auth**: Context `./backend`, Dockerfile `services/auth/Dockerfile`
- **Chat**: Context `./backend`, Dockerfile `services/chat/Dockerfile`
- **Agent**: Context `./backend`, Dockerfile `services/agent/Dockerfile`
- **Billing**: Context `./backend`, Dockerfile `services/billing/Dockerfile`

Set internal environment URLs:
- `AUTH_SERVICE` = `https://nexus-auth.onrender.com`
- `CHAT_SERVICE` = `https://nexus-chat.onrender.com`
- `AGENT_SERVICE` = `https://nexus-agent.onrender.com`
- `BILLING_SERVICE` = `https://nexus-billing.onrender.com`

### 3. Frontend (Vercel / Netlify)
- Import `frontend/` directory into **Vercel** or **Netlify**.
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables:
  - `VITE_SERVER_URL`: `https://nexus-gateway.onrender.com`
  - `VITE_FIREBASE_API_KEY`: Your Firebase Client API Key
  - `VITE_RAZORPAY_KEY`: Your Razorpay Key ID

---

## 🔒 SSL & Reverse Proxy (Production Domain Setup)

To secure with free Let's Encrypt SSL certificates using Nginx & Certbot on VPS:

```bash
sudo apt update && sudo apt install nginx certbot python3-certbot-nginx -y

# Obtain SSL Certificate
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
```

Configure Nginx site `/etc/nginx/sites-available/nexus-ai`:
```nginx
server {
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 📊 Post-Deployment Checklist

- [ ] Firebase Authorized Domains updated with your production domain
- [ ] CORS origin updated in `backend/gateway/index.js` to match production frontend URL
- [ ] Razorpay webhook endpoint updated in Razorpay Dashboard
- [ ] S3 bucket CORS configured for pre-signed upload URLs
