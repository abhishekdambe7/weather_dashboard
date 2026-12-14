import { NextRequest, NextResponse } from "next/server";

type GeocodingResponse = {
  results?: Array<{
    name: string;
    country?: string;
    country_code?: string;
    latitude: number;
    longitude: number;
    timezone: string;
  }>;
};

type ForecastResponse = {
  utc_offset_seconds: number;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
  };
};

type ApiError = { message: string; code: string };

function errorResponse(message: string, code: string, status: number) {
  return NextResponse.json<ApiError>({ message, code }, { status });
}

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });

  if (!response.ok) {
    const error = new Error(`Open-Meteo request failed: ${response.status}`);
    Object.assign(error, { status: response.status });
    throw error;
  }

  return (await response.json()) as T;
}

function describeWeather(code: number): { condition: string; description: string } {
  if (code === 0) return { condition: "Clear", description: "clear sky" };
  if (code === 1) return { condition: "Clear", description: "mainly clear" };
  if (code === 2) return { condition: "Clouds", description: "partly cloudy" };
  if (code === 3) return { condition: "Clouds", description: "overcast" };
  if (code === 45 || code === 48) return { condition: "Fog", description: "foggy" };
  if ([51, 53, 55, 56, 57].includes(code)) return { condition: "Drizzle", description: "drizzle" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { condition: "Rain", description: "rainy" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { condition: "Snow", description: "snowy" };
  if ([95, 96, 99].includes(code)) return { condition: "Thunderstorm", description: "thunderstorms" };
  return { condition: "Clouds", description: "cloudy" };
}

function localTimeToUnixSeconds(localTime: string, utcOffsetSeconds: number) {
  return Math.floor(Date.parse(`${localTime}Z`) / 1000) - utcOffsetSeconds;
}

export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city")?.trim();
  if (!city) {
    return errorResponse("Enter a city to see its weather.", "INVALID_CITY", 400);
  }
  if (city.length > 100) {
    return errorResponse("That city name is too long. Try a shorter search.", "INVALID_CITY", 400);
  }

  try {
    const geocodingUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geocodingUrl.searchParams.set("name", city);
    geocodingUrl.searchParams.set("count", "1");
    geocodingUrl.searchParams.set("language", "en");
    geocodingUrl.searchParams.set("format", "json");

    const geocoding = await fetchJson<GeocodingResponse>(geocodingUrl);
    const location = geocoding.results?.[0];
    if (!location) {
      return errorResponse("We couldn’t find that city. Check the spelling and try again.", "CITY_NOT_FOUND", 404);
    }

    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.searchParams.set("latitude", String(location.latitude));
    forecastUrl.searchParams.set("longitude", String(location.longitude));
    forecastUrl.searchParams.set("current", [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "weather_code",
      "wind_speed_10m",
    ].join(","));
    forecastUrl.searchParams.set("daily", [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "sunrise",
      "sunset",
    ].join(","));
    forecastUrl.searchParams.set("temperature_unit", "celsius");
    forecastUrl.searchParams.set("wind_speed_unit", "ms");
    forecastUrl.searchParams.set("timezone", "auto");
    forecastUrl.searchParams.set("forecast_days", "5");

    const forecast = await fetchJson<ForecastResponse>(forecastUrl);
    const currentWeather = describeWeather(forecast.current.weather_code);
    const days = forecast.daily.time.map((date, index) => {
      const dailyWeather = describeWeather(forecast.daily.weather_code[index]);
      return {
        date,
        temp: Math.round((forecast.daily.temperature_2m_max[index] + forecast.daily.temperature_2m_min[index]) / 2),
        high: Math.round(forecast.daily.temperature_2m_max[index]),
        low: Math.round(forecast.daily.temperature_2m_min[index]),
        condition: dailyWeather.condition,
        description: dailyWeather.description,
        icon: "",
      };
    });

    return NextResponse.json({
      city: location.name,
      country: location.country_code ?? location.country ?? "",
      timezone: forecast.utc_offset_seconds,
      updatedAt: localTimeToUnixSeconds(forecast.current.time, forecast.utc_offset_seconds),
      current: {
        temp: Math.round(forecast.current.temperature_2m),
        feelsLike: Math.round(forecast.current.apparent_temperature),
        high: days[0]?.high ?? Math.round(forecast.current.temperature_2m),
        low: days[0]?.low ?? Math.round(forecast.current.temperature_2m),
        humidity: forecast.current.relative_humidity_2m,
        windSpeed: forecast.current.wind_speed_10m,
        sunrise: localTimeToUnixSeconds(forecast.daily.sunrise[0], forecast.utc_offset_seconds),
        sunset: localTimeToUnixSeconds(forecast.daily.sunset[0], forecast.utc_offset_seconds),
        condition: currentWeather.condition,
        description: currentWeather.description,
        icon: "",
      },
      forecast: days,
    });
  } catch (error) {
    const status = (error as Error & { status?: number }).status;
    if (status === 429) {
      return errorResponse("The weather service is busy right now. Please try again in a moment.", "RATE_LIMITED", 503);
    }

    console.error("Weather request failed:", error);
    return errorResponse(
      "We couldn’t reach the weather service. Check your connection and try again.",
      "WEATHER_UNAVAILABLE",
      502,
    );
  }
}
