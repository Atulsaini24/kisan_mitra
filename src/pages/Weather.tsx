import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Droplets, Wind, Thermometer, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { weatherService } from '@/services/weather.service';
import type { WeatherData } from '@/types';

const Weather = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    getLocationAndWeather();
  }, []);

  const getLocationAndWeather = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Get user's location
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            setLocation({ lat: latitude, lng: longitude });
            await fetchWeather(latitude, longitude);
          },
          (error) => {
            console.error('Location error:', error);
            // Fallback to default location (Delhi)
            setLocation({ lat: 28.6139, lng: 77.2090 });
            fetchWeather(28.6139, 77.2090);
          }
        );
      } else {
        // Fallback to default location
        setLocation({ lat: 28.6139, lng: 77.2090 });
        await fetchWeather(28.6139, 77.2090);
      }
    } catch (err) {
      setError('Failed to load weather data');
      setIsLoading(false);
    }
  };

  const fetchWeather = async (lat: number, lng: number) => {
    try {
      const data = await weatherService.getWeatherData(lat, lng);
      setWeatherData(data);
    } catch (err) {
      console.error('Weather fetch error:', err);
      setError('Failed to load weather data. Showing cached data if available.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'info': return 'bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200';
      case 'warning': return 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200';
      case 'severe': return 'bg-orange-100 dark:bg-orange-900/30 border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-200';
      case 'extreme': return 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200';
      default: return 'bg-gray-100 dark:bg-gray-900/30 border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 dark:text-red-400';
      case 'medium': return 'text-yellow-600 dark:text-yellow-400';
      case 'low': return 'text-green-600 dark:text-green-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-blue-950 dark:via-gray-900 dark:to-blue-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading weather data...</p>
        </div>
      </div>
    );
  }

  if (error && !weatherData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-blue-950 dark:via-gray-900 dark:to-blue-950 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Failed to Load Weather</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <Button onClick={getLocationAndWeather} className="bg-blue-600 hover:bg-blue-700">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-blue-950 dark:via-gray-900 dark:to-blue-950">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-blue-200 dark:border-blue-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="hover:bg-blue-100 dark:hover:bg-blue-900"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t('weather') || 'Weather'}
              </h1>
              <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                <MapPin className="h-3 w-3" />
                <span>Your Location</span>
              </div>
            </div>
          </div>
          {!navigator.onLine && (
            <span className="text-xs px-2 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full">
              Cached Data
            </span>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Weather Alerts */}
        {weatherData?.alerts && weatherData.alerts.length > 0 && (
          <div className="space-y-3">
            {weatherData.alerts.map((alert) => (
              <div key={alert.id} className={`rounded-lg border p-4 ${getSeverityColor(alert.severity)}`}>
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">{alert.title}</h3>
                    <p className="text-sm mb-2">{alert.description}</p>
                    <p className="text-xs opacity-75">
                      {formatDate(alert.startTime)} - {formatDate(alert.endTime)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Current Weather */}
        {weatherData && (
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-700 dark:to-blue-800 rounded-2xl p-8 text-white shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-4xl font-bold mb-2">{weatherData.current.temp}°C</h2>
                <p className="text-blue-100 text-lg">{weatherData.current.condition}</p>
                <p className="text-blue-200 text-sm">Feels like {weatherData.current.feelsLike}°C</p>
              </div>
              <div className="text-6xl">{weatherData.current.icon}</div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Droplets className="h-4 w-4" />
                  <span className="text-xs text-blue-100">Humidity</span>
                </div>
                <p className="text-xl font-semibold">{weatherData.current.humidity}%</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Wind className="h-4 w-4" />
                  <span className="text-xs text-blue-100">Wind</span>
                </div>
                <p className="text-xl font-semibold">{weatherData.current.windSpeed} km/h</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Thermometer className="h-4 w-4" />
                  <span className="text-xs text-blue-100">Rainfall</span>
                </div>
                <p className="text-xl font-semibold">{weatherData.current.rainfall} mm</p>
              </div>
            </div>
          </div>
        )}

        {/* 7-Day Forecast */}
        {weatherData && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              7-Day Forecast
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              {weatherData.forecast.map((day, index) => (
                <div key={index} className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 text-center">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                    {formatDate(day.date)}
                  </p>
                  <div className="text-3xl mb-2">{day.icon}</div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{day.condition}</p>
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <span className="font-semibold text-gray-900 dark:text-white">{day.tempMax}°</span>
                    <span className="text-gray-400">{day.tempMin}°</span>
                  </div>
                  {day.rainProbability > 0 && (
                    <div className="mt-2 flex items-center justify-center gap-1 text-xs text-blue-600 dark:text-blue-400">
                      <Droplets className="h-3 w-3" />
                      <span>{day.rainProbability}%</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Farming Insights */}
        {weatherData && weatherData.farmingInsights.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              🌾 Farming Insights
            </h3>
            <div className="space-y-3">
              {weatherData.farmingInsights.map((insight, index) => (
                <div key={index} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-gray-900 dark:text-white">{insight.title}</h4>
                    <span className={`text-xs font-medium ${getPriorityColor(insight.priority)}`}>
                      {insight.priority.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{insight.description}</p>
                  {insight.recommendedAction && (
                    <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                      💡 {insight.recommendedAction}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Weather;
