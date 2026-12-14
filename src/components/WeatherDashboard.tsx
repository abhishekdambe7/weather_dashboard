"use client";

import {
  Activity,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Droplets,
  MapPin,
  Search,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type WeatherDay = {
  date: string;
  temp: number;
  high: number;
  low: number;
  condition: string;
  description: string;
  icon: string;
};

type WeatherData = {
  city: string;
  country: string;
  timezone: number;
  updatedAt: number;
  current: {
    temp: number;
    feelsLike: number;
    high: number;
    low: number;
    humidity: number;
    windSpeed: number;
    sunrise: number;
    sunset: number;
    condition: string;
    description: string;
    icon: string;
  };
  forecast: WeatherDay[];
};

type ApiError = { message?: string; code?: string };
type Unit = "C" | "F";

const RECENT_SEARCHES_KEY = "skycast-recent-searches";
const MAX_RECENT_SEARCHES = 5;

function weatherIcon(condition: string, className = "h-6 w-6") {
  const main = condition.toLowerCase();
  if (main.includes("thunder")) return <CloudLightning className={className} />;
  if (main.includes("snow")) return <CloudSnow className={className} />;
  if (main.includes("rain")) return <CloudRain className={className} />;
  if (main.includes("drizzle")) return <CloudDrizzle className={className} />;
  if (main.includes("mist") || main.includes("fog") || main.includes("haze")) return <CloudFog className={className} />;
  if (main.includes("cloud")) return <Cloud className={className} />;
  return <Sun className={className} />;
}

function formatTemperature(value: number, unit: Unit) {
  const temperature = unit === "C" ? value : (value * 9) / 5 + 32;
  return `${Math.round(temperature)}°`;
}

function formatClock(timestamp: number, timezone: number) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date((timestamp + timezone) * 1000));
}

function formatDay(date: string, index: number) {
  if (index === 0) return "Today";
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}

function WeatherSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading weather" role="status">
      <span className="sr-only">Loading weather information</span>
      <div className="skeleton h-[300px] rounded-[30px]" />
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="skeleton h-[280px] rounded-[26px]" />
        <div className="skeleton h-[280px] rounded-[26px]" />
      </div>
    </div>
  );
}

export default function WeatherDashboard() {
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [unit, setUnit] = useState<Unit>("C");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
          setRecentSearches(parsed.slice(0, MAX_RECENT_SEARCHES));
        }
      }
    } catch (storageError) {
      console.warn("Could not read recent searches:", storageError);
    }
  }, []);

  const searchCity = useCallback(async (city: string) => {
    const trimmedCity = city.trim();
    if (!trimmedCity) {
      setError("Enter a city name to get started.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/weather?city=${encodeURIComponent(trimmedCity)}`);
      const payload: WeatherData | ApiError = await response.json();
      if (!response.ok) {
        setError((payload as ApiError).message ?? "Something went wrong. Please try again.");
        setWeather(null);
        return;
      }

      const result = payload as WeatherData;
      setWeather(result);
      setQuery(result.city);
      setRecentSearches((previous) => {
        const next = [result.city, ...previous.filter((cityName) => cityName.toLowerCase() !== result.city.toLowerCase())]
          .slice(0, MAX_RECENT_SEARCHES);
        try {
          localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
        } catch (storageError) {
          console.warn("Could not save recent searches:", storageError);
        }
        return next;
      });
    } catch {
      setWeather(null);
      setError("We couldn’t connect to the weather service. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void searchCity("London");
  }, [searchCity]);

  const chartData = useMemo(
    () =>
      weather?.forecast.map((day, index) => ({
        day: formatDay(day.date, index),
        High: unit === "C" ? day.high : Math.round((day.high * 9) / 5 + 32),
        Low: unit === "C" ? day.low : Math.round((day.low * 9) / 5 + 32),
      })) ?? [],
    [unit, weather],
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void searchCity(query);
  }

  const current = weather?.current;

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1440px] px-4 pb-10 pt-5 sm:px-7 lg:px-10 lg:pt-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <a href="/" className="flex items-center gap-3" aria-label="Skycast home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-indigo-200">
            <Sun className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <span>
            <span className="block text-lg font-bold tracking-tight text-ink">skycast</span>
            <span className="block text-[11px] font-medium tracking-[0.16em] text-muted">WEATHER, AT A GLANCE</span>
          </span>
        </a>

        <form onSubmit={handleSubmit} className="flex w-full max-w-[460px] items-center gap-2 sm:w-auto sm:flex-1 sm:justify-end">
          <label className="relative block w-full sm:max-w-[350px]">
            <Search className="absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search any city..."
              aria-label="Search any city"
              className="h-12 w-full rounded-2xl border border-[#e7eaf2] bg-white pl-11 pr-4 text-sm text-ink shadow-sm outline-none transition placeholder:text-[#a3adbf] focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="h-12 shrink-0 rounded-2xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-[#4958d5] disabled:cursor-not-allowed disabled:opacity-70"
          >
            Search
          </button>
        </form>
      </header>

      {recentSearches.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Recent</span>
          {recentSearches.map((city) => (
            <button
              key={city}
              onClick={() => void searchCity(city)}
              disabled={loading}
              className="rounded-full border border-[#e7eaf2] bg-white px-3.5 py-1.5 text-xs font-medium text-[#52617d] transition hover:border-brand/30 hover:text-brand disabled:opacity-60"
            >
              {city}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-5 py-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>{error}</p>
          <button
            onClick={() => void searchCity(query || weather?.city || "London")}
            disabled={loading}
            className="w-fit font-semibold underline underline-offset-4 hover:text-rose-950"
          >
            Try again
          </button>
        </div>
      )}

      {loading && !weather ? (
        <WeatherSkeleton />
      ) : weather && current ? (
        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#5967e9] via-[#6674ef] to-[#8291f5] px-6 py-7 text-white shadow-[0_24px_70px_rgba(83,100,221,0.22)] sm:px-9 sm:py-8 lg:px-11">
            <div className="absolute -right-12 -top-32 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -right-1 top-8 h-56 w-56 rounded-full border border-white/[0.08]" />
            <div className="absolute -bottom-36 left-[38%] h-64 w-64 rounded-full bg-white/[0.05] blur-2xl" />

            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="flex-1">
                <div className="mb-7 flex items-center gap-2 text-sm font-medium text-white/85">
                  <MapPin className="h-4 w-4" />
                  <span>{weather.city}, {weather.country}</span>
                  <span className="ml-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]">
                    Live
                  </span>
                </div>
                <div className="flex items-center gap-5 sm:gap-8">
                  <div className="weather-art text-white">{weatherIcon(current.condition, "h-[76px] w-[76px] sm:h-[96px] sm:w-[96px]")}</div>
                  <div>
                    <p className="text-[76px] font-light leading-[0.92] tracking-[-0.08em] sm:text-[100px]">
                      {formatTemperature(current.temp, unit)}
                    </p>
                    <p className="mt-3 text-lg font-medium capitalize text-white/90">{current.description}</p>
                  </div>
                </div>
                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
                  <span>Feels like <strong className="font-semibold text-white">{formatTemperature(current.feelsLike, unit)}</strong></span>
                  <span className="h-1 w-1 rounded-full bg-white/55" />
                  <span>H: {formatTemperature(current.high, unit)}</span>
                  <span>L: {formatTemperature(current.low, unit)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-6 border-t border-white/20 pt-6 sm:justify-start lg:min-w-[280px] lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                <div className="text-left lg:text-right">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/65">Temperature unit</p>
                  <div className="mt-3 inline-flex rounded-full bg-[#4b59cf]/45 p-1">
                    {(["C", "F"] as const).map((value) => (
                      <button
                        key={value}
                        onClick={() => setUnit(value)}
                        aria-pressed={unit === value}
                        className={`min-w-[48px] rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                          unit === value ? "bg-white text-brand shadow-sm" : "text-white/75 hover:text-white"
                        }`}
                      >
                        °{value}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/65">Local time</p>
                  <p className="mt-2 text-lg font-semibold">{formatClock(weather.updatedAt, weather.timezone)}</p>
                  <p className="mt-1 text-xs text-white/70">Updated just now</p>
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <section className="rounded-[26px] border border-[#edf0f6] bg-white p-5 shadow-card sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-ink">Temperature forecast</h2>
                  <p className="mt-1 text-xs text-muted">Daily high and low for the next five days</p>
                </div>
                <span className="flex items-center gap-1.5 rounded-xl bg-[#f4f5ff] px-3 py-2 text-xs font-semibold text-brand">
                  <Activity className="h-3.5 w-3.5" /> °{unit}
                </span>
              </div>
              <div className="h-[220px] w-full sm:h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="highFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#727df0" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#727df0" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="lowFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#51b8d5" stopOpacity={0.13} />
                        <stop offset="100%" stopColor="#51b8d5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#edf0f6" strokeDasharray="4 5" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#8994aa", fontSize: 11 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8994aa", fontSize: 11 }} tickFormatter={(value: number) => `${value}°`} />
                    <Tooltip
                      contentStyle={{ border: "1px solid #edf0f6", borderRadius: 14, boxShadow: "0 12px 30px rgba(34,54,100,.10)", fontSize: 12 }}
                      formatter={(value) => [`${value}°`, ""]}
                    />
                    <Area type="monotone" dataKey="High" stroke="#6875e9" strokeWidth={2.5} fill="url(#highFill)" activeDot={{ r: 5 }} />
                    <Area type="monotone" dataKey="Low" stroke="#49b4d2" strokeWidth={2.5} fill="url(#lowFill)" activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1 flex justify-center gap-5 text-[11px] font-medium text-muted">
                <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#6875e9]" /> High</span>
                <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#49b4d2]" /> Low</span>
              </div>
            </section>

            <section className="rounded-[26px] border border-[#edf0f6] bg-white p-5 shadow-card sm:p-7">
              <div className="mb-5">
                <h2 className="text-base font-bold text-ink">5-day forecast</h2>
                <p className="mt-1 text-xs text-muted">A little look at what’s ahead</p>
              </div>
              <div className="divide-y divide-[#f0f2f7]">
                {weather.forecast.map((day, index) => (
                  <div key={day.date} className="flex items-center justify-between gap-3 py-[13px] first:pt-0 last:pb-0">
                    <span className="w-12 text-sm font-semibold text-[#52617d]">{formatDay(day.date, index)}</span>
                    <span className="flex flex-1 items-center gap-2 text-muted">
                      <span className="text-brand">{weatherIcon(day.condition, "h-[18px] w-[18px]")}</span>
                      <span className="truncate text-xs capitalize">{day.description}</span>
                    </span>
                    <div className="flex min-w-[78px] items-center justify-end gap-3 text-sm font-semibold">
                      <span className="text-ink">{formatTemperature(day.high, unit)}</span>
                      <span className="text-[#9ca6b7]">{formatTemperature(day.low, unit)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <WeatherDetail icon={<Droplets />} label="Humidity" value={`${current.humidity}%`} hint="Relative humidity" />
            <WeatherDetail icon={<Wind />} label="Wind speed" value={`${Math.round(current.windSpeed * 3.6)} km/h`} hint="Near the surface" />
            <WeatherDetail icon={<Sunrise />} label="Sunrise" value={formatClock(current.sunrise, weather.timezone)} hint="Local time" />
            <WeatherDetail icon={<Sunset />} label="Sunset" value={formatClock(current.sunset, weather.timezone)} hint="Local time" />
          </section>
        </div>
      ) : !loading ? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-[30px] border border-dashed border-[#dce2f0] bg-white/70 px-6 text-center">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#eef0ff] text-brand">
            <Search className="h-7 w-7" />
          </span>
          <h1 className="text-xl font-bold text-ink">Find your forecast</h1>
          <p className="mt-2 max-w-sm text-sm leading-6 text-muted">Search for a city to see the current conditions and the days ahead.</p>
        </div>
      ) : null}

      <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#e7eaf2] pt-5 text-[11px] text-muted sm:flex-row">
        <p>Weather data by Open-Meteo</p>
        <p>Plan your day, whatever the sky.</p>
      </footer>
    </main>
  );
}

function WeatherDetail({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-[22px] border border-[#edf0f6] bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f4ff] text-brand [&>svg]:h-[18px] [&>svg]:w-[18px]">
          {icon}
        </span>
      </div>
      <p className="mt-4 text-[26px] font-bold tracking-tight text-ink">{value}</p>
      <p className="mt-1 text-[11px] text-muted">{hint}</p>
    </div>
  );
}
