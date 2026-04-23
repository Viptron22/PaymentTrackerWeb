# 💰 PayTrack — Freelancer Payment Tracker (Web App)

A modern, full-featured web application for freelancers to track work hours, calculate earnings, view analytics, export reports, and sync data with Google Drive.

---

## ✨ Features

| Feature | Details |
|---------|---------|
| ⏱ **Time Tracking** | Log sessions with date, start/end times, project, notes |
| 💵 **Earnings Calc** | Auto: `earnings = hours × rate` with live preview |
| 📊 **Rich Dashboard** | Bar + area charts, period selector, recent sessions |
| 📈 **Reports** | Filters (week/month/custom), pie by project, data table |
| 📤 **Excel Export** | 5-sheet XLSX: Summary, Work Log, Weekly, Monthly, By Project |
| ☁️ **Google Drive** | Sign in → back up JSON → restore on any device |
| 🌙 **Dark Theme** | Designed for dark mode with deep blue palette |
| 📱 **Responsive** | Full mobile layout with slide-out sidebar |
| 💾 **Works Offline** | All data in localStorage — no server needed |

---

## 🖼️ App Structure

```
Login Page          Dashboard              Log Time            Reports
┌────────────┐      ┌────────────────────┐  ┌────────────────┐  ┌──────────────────┐
│            │      │ Hey, John 👋        │  │ ← Log Time     │  │ Reports          │
│  PayTrack  │      │ Wednesday Apr 22   │  │                │  │ [Wk][Mo][3M][✎]  │
│            │      │                    │  │ ┌──────────── ┐ │  │                  │
│ Track Time.│      │ [Today][Wk][Mo][∞] │  │ │ Work Date   │ │  │ 84h $2,100  18   │
│ Get Paid.  │      │                    │  │ │ 22 Apr 2025 │ │  │                  │
│            │      │ 8h30m  $212  $25   │  │ └─────────────┘ │  │ [Area Chart]     │
│ [Google]   │      │ Total all-time     │  │                │  │ [Bar Chart]      │
│ [Guest]    │      │                    │  │ 09:00 → 05:00  │  │ [Pie by project] │
│            │      │ [Bar Chart]        │  │ [Set] [Now]    │  │                  │
│ ✓ Free     │      │ [Area Chart]       │  │                │  │ Sessions table   │
│ ✓ Drive    │      │                    │  │ ◆ 8h · $200    │  │ with edit/delete │
│ ✓ Export   │      │ Recent Sessions    │  │                │  │                  │
│            │      │ • Today · 3h · $75 │  │ [Save Session] │  │ [Export XLSX]    │
└────────────┘      └────────────────────┘  └────────────────┘  └──────────────────┘
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js 18+** ([nodejs.org](https://nodejs.org))
- **npm 9+** (bundled with Node)

### 1 — Install & Run

```bash
# Clone or unzip the project
cd payment-tracker-web

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

The app works immediately with **Guest mode** — no Google setup needed for local testing.

---

## ☁️ Google Drive Integration Setup

Google Drive sync lets users back up and restore their data from any device.

### Step 1 — Create a Google Cloud Project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **"New Project"** → name it `PayTrack`
3. Select the project

### Step 2 — Enable APIs

1. **APIs & Services → Library**
2. Search and enable:
   - **Google Drive API**
   - **Google Identity Services** (already enabled by default)

### Step 3 — Create OAuth Credentials

1. **APIs & Services → Credentials → Create Credentials → OAuth Client ID**
2. Application type: **Web application**
3. Name: `PayTrack Web`
4. Authorized JavaScript origins:
   ```
   http://localhost:5173
   https://your-domain.com
   ```
5. Click **Create** — copy the **Client ID**

### Step 4 — Create API Key

1. **Credentials → Create Credentials → API Key**
2. Copy the key
3. Click **Restrict Key**:
   - API restrictions → Restrict → select **Google Drive API**
   - Add your domain to HTTP referrers

### Step 5 — Configure the App

```bash
# Copy the example env file
cp .env.example .env.local

# Edit .env.local
VITE_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=AIzaSy...
```

### Step 6 — Configure OAuth Consent Screen

1. **APIs & Services → OAuth Consent Screen**
2. User Type: **External**
3. Fill in app name (`PayTrack`), support email, developer email
4. Scopes: add `drive.file` and `userinfo.email`
5. Test users: add your email(s)
6. Status: **Testing** (for personal use) or publish for public use

---

## 🌐 Deployment

### Option A — Vercel (Recommended, Free)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables when prompted, or via dashboard:
# Settings → Environment Variables
# VITE_GOOGLE_CLIENT_ID = your_client_id
# VITE_GOOGLE_API_KEY   = your_api_key
```

Then add your Vercel URL to Google OAuth authorized origins.

### Option B — Netlify (Free)

```bash
# Install Netlify CLI
npm i -g netlify-cli

# Build first
npm run build

# Deploy
netlify deploy --prod --dir=dist
```

Set env vars in Netlify: **Site Settings → Environment Variables**

### Option C — Docker (Self-hosted / VPS)

```bash
# Build and run
docker-compose up -d --build

# App runs on http://localhost:3000
```

Or build manually:
```bash
docker build \
  --build-arg VITE_GOOGLE_CLIENT_ID=your_id \
  --build-arg VITE_GOOGLE_API_KEY=your_key \
  -t paytrack .

docker run -p 3000:80 paytrack
```

### Option D — Static Hosting (GitHub Pages, S3, Cloudflare Pages)

```bash
npm run build
# Upload the /dist folder to any static host
```

For Cloudflare Pages:
1. Connect your GitHub repo
2. Build command: `npm run build`
3. Output directory: `dist`
4. Add env vars in dashboard

---

## 📁 Project Structure

```
payment-tracker-web/
├── src/
│   ├── pages/
│   │   ├── Login.jsx          # Landing / sign-in page
│   │   ├── Dashboard.jsx      # Main overview with charts
│   │   ├── AddEntry.jsx       # Log / edit work session
│   │   ├── Reports.jsx        # Filtered reports + export
│   │   └── Settings.jsx       # Rates, currency, Drive, account
│   ├── utils/
│   │   ├── store.js           # localStorage CRUD + Drive sync
│   │   ├── googleDrive.js     # Google OAuth2 + Drive API
│   │   └── excelExport.js     # 5-sheet XLSX via SheetJS
│   ├── styles/
│   │   └── globals.css        # Design tokens + component classes
│   ├── App.jsx                # Router, context, sidebar, layout
│   └── main.jsx               # Entry point
├── public/
│   └── favicon.svg
├── index.html                 # HTML shell + Google API scripts
├── vite.config.js
├── tailwind.config.js
├── vercel.json                # Vercel deploy config
├── netlify.toml               # Netlify deploy config
├── Dockerfile                 # Docker multi-stage build
├── docker-compose.yml         # Docker Compose
├── nginx.conf                 # Nginx config for Docker
├── .env.example               # Environment variable template
└── .github/workflows/
    └── deploy.yml             # GitHub Actions CI/CD
```

---

## 📊 Excel Export — 5 Sheets

| Sheet | Contents |
|-------|---------|
| **Summary** | Total hours, earnings, avg rate, date range |
| **Work Log** | All sessions: date, day, start/end, hours, rate, earnings, project, notes |
| **Weekly** | Hours + earnings grouped by ISO week |
| **Monthly** | Hours + earnings grouped by month |
| **By Project** | Hours + earnings per project/client |

---

## 🎨 Design System

| Token | Value |
|-------|-------|
| Primary font | Syne (display) + DM Sans (body) |
| Mono font | JetBrains Mono |
| Background | `#0a1929` (deep navy) |
| Card | `#0f2744` |
| Accent | `#10b981` (emerald) |
| Secondary | `#3b82f6` (blue) |
| Amber | `#f59e0b` |
| Rose | `#f43f5e` |

---

## 🔧 Customisation

### Add a currency
In `src/utils/store.js`, add to the `CURRENCIES` array:
```js
{ code: 'THB', symbol: '฿', name: 'Thai Baht' },
```

### Change default hourly rate
Settings page → Hourly Rates → Add Rate → toggle "Set as default"

### Disable Google Drive (self-hosted without Google)
In `src/App.jsx`, remove the `initGoogleServices` call and the Drive-related UI in the sidebar.

---

## 🐛 Troubleshooting

| Issue | Fix |
|-------|-----|
| Google Sign-In popup blocked | Allow popups for localhost in browser settings |
| `redirect_uri_mismatch` | Add `http://localhost:5173` to OAuth authorized origins |
| Drive save fails `403` | Ensure Drive API is enabled and API key is restricted correctly |
| Charts not rendering | Data needed — log at least one work session |
| Build fails | Run `npm install --legacy-peer-deps` then `npm run build` |
| Env vars not working | Ensure file is named `.env.local` (not `.env`) |

---

## 📄 License

MIT — free for personal and commercial use.

---

*Built with React 18 · Vite · Tailwind CSS · Recharts · SheetJS · Google Identity Services*
