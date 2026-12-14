# Skycast Weather Dashboard

A responsive weather dashboard built with Next.js, TypeScript, Tailwind CSS, and Recharts. Look up cities worldwide to see current conditions, a five-day forecast, daily high/low trends, and local weather details. Switch between Celsius and Fahrenheit, and revisit recent searches saved in your browser. Weather data is provided by Open-Meteo’s free geocoding and forecast APIs; no API key is required.

## Screenshots

> Add screenshots of the dashboard here:
>
> - Desktop: `![Skycast desktop dashboard](./screenshots/dashboard-desktop.png)`
> - Mobile: `![Skycast mobile dashboard](./screenshots/dashboard-mobile.png)`

## Getting started

### Requirements

- Node.js 20.9 or newer
- npm
### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

No account, API key, or `.env.local` file is needed. The Next.js API route calls Open-Meteo from the server.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js in development mode |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |

## Project structure

```text
.
├── src/
│   ├── app/
│   │   ├── api/weather/route.ts   # Server-side Open-Meteo geocoding and forecast mapping
│   │   ├── globals.css            # Tailwind layers and global styles
│   │   ├── layout.tsx             # Root layout and metadata
│   │   └── page.tsx               # Dashboard route
│   └── components/
│       └── WeatherDashboard.tsx   # Search, current conditions, forecast and chart
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

## Features

- Search by city name with friendly validation and not-found messages.
- Current conditions and five-day forecast through a server-only Next.js API route using Open-Meteo.
- Responsive temperature trend chart and daily forecast cards.
- Celsius/Fahrenheit display toggle.
- Five most recent successful searches stored in `localStorage`.
- Loading skeletons and friendly city-not-found and network error messages.

