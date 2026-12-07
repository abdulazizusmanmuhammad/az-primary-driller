# AZ Primary Drill

**AZ Primary Drill** is a free, frontend-only interactive educational platform designed for Nigerian primary school pupils from **Primary 1 to Primary 5**, with dedicated portals for **Students**, **Parents**, **Teachers**, and **Administrators**.

## Tech Stack

- HTML5 & CSS3 (custom hybrid design system — no Tailwind or Bootstrap)
- JavaScript (ES6+)
- React.js & React Router DOM
- Vite
- Lucide React (icons)
- Recharts (analytics charts)
- Browser `localStorage` for prototype data persistence

## Getting Started

```bash
npm install
npm run dev
```

## Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Build production assets into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint across `src/`

## Project Structure

```text
az-primary-driller/
├── public/
│   ├── images/
│   └── icons/
├── src/
│   ├── assets/
│   ├── components/
│   ├── layouts/
│   ├── pages/
│   │   ├── public/
│   │   ├── student/
│   │   ├── parent/
│   │   ├── teacher/
│   │   └── admin/
│   ├── data/
│   ├── context/
│   ├── hooks/
│   ├── utils/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
└── README.md
```
# az-primary-driller
