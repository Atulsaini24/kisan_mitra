import type { WeatherData, WeatherForecast, WeatherAlert, FarmingInsight } from '@/types';
import { syncService } from './sync.service';

const WEATHER_API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5';

export class WeatherService {
    private apiKey: string;

    constructor(apiKey?: string) {
        this.apiKey = apiKey || WEATHER_API_KEY || '';
    }

    /**
     * Get weather data for location
     */
    async getWeatherData(lat: number, lng: number): Promise<WeatherData> {
        const cacheKey = `weather_${lat.toFixed(2)}_${lng.toFixed(2)}`;

        // Try to get cached data first
        const cached = await syncService.getCachedData(cacheKey);
        if (cached && navigator.onLine === false) {
            return cached;
        }

        try {
            if (!this.apiKey) {
                return this.getMockWeatherData();
            }

            // Fetch current weather
            const currentResponse = await fetch(
                `${WEATHER_API_URL}/weather?lat=${lat}&lon=${lng}&appid=${this.apiKey}&units=metric`
            );

            if (!currentResponse.ok) {
                throw new Error('Weather API error');
            }

            const currentData = await currentResponse.json();

            // Fetch forecast
            const forecastResponse = await fetch(
                `${WEATHER_API_URL}/forecast?lat=${lat}&lon=${lng}&appid=${this.apiKey}&units=metric`
            );

            const forecastData = await forecastResponse.json();

            const weatherData = this.parseWeatherData(currentData, forecastData);

            // Cache the data
            await syncService.cacheData(cacheKey, weatherData, 30 * 60 * 1000); // 30 minutes

            return weatherData;
        } catch (error) {
            console.error('Weather fetch error:', error);

            // Return cached data if available
            if (cached) {
                return cached;
            }

            // Fallback to mock data
            return this.getMockWeatherData();
        }
    }

    /**
     * Parse API response into our format
     */
    private parseWeatherData(current: any, forecast: any): WeatherData {
        const currentWeather = {
            temp: Math.round(current.main.temp),
            feelsLike: Math.round(current.main.feels_like),
            humidity: current.main.humidity,
            windSpeed: Math.round(current.wind.speed * 3.6), // Convert m/s to km/h
            rainfall: current.rain?.['1h'] || 0,
            condition: current.weather[0].main,
            icon: this.getWeatherIcon(current.weather[0].id),
        };

        // Group forecast by day
        const dailyForecasts = this.groupForecastByDay(forecast.list);

        // Generate farming insights
        const farmingInsights = this.generateFarmingInsights(currentWeather, dailyForecasts);

        // Generate alerts
        const alerts = this.generateAlerts(currentWeather, dailyForecasts);

        return {
            current: currentWeather,
            forecast: dailyForecasts,
            alerts,
            farmingInsights,
        };
    }

    /**
     * Group 3-hour forecast data into daily forecasts
     */
    private groupForecastByDay(forecastList: any[]): WeatherForecast[] {
        const dailyMap = new Map<string, any[]>();

        forecastList.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dateKey = date.toISOString().split('T')[0];

            if (!dailyMap.has(dateKey)) {
                dailyMap.set(dateKey, []);
            }
            dailyMap.get(dateKey)!.push(item);
        });

        const forecasts: WeatherForecast[] = [];

        dailyMap.forEach((items, dateKey) => {
            const temps = items.map(i => i.main.temp);
            const tempMin = Math.round(Math.min(...temps));
            const tempMax = Math.round(Math.max(...temps));

            // Get most common weather condition
            const conditions = items.map(i => i.weather[0]);
            const mainCondition = conditions[Math.floor(conditions.length / 2)];

            // Calculate rain probability and amount
            const rainItems = items.filter(i => i.pop > 0);
            const rainProbability = rainItems.length > 0
                ? Math.round((rainItems.reduce((sum, i) => sum + i.pop, 0) / items.length) * 100)
                : 0;

            const rainfall = items.reduce((sum, i) => sum + (i.rain?.['3h'] || 0), 0);

            const avgHumidity = Math.round(
                items.reduce((sum, i) => sum + i.main.humidity, 0) / items.length
            );

            const avgWindSpeed = Math.round(
                items.reduce((sum, i) => sum + i.wind.speed, 0) / items.length * 3.6
            );

            forecasts.push({
                date: new Date(dateKey),
                tempMin,
                tempMax,
                condition: mainCondition.main,
                icon: this.getWeatherIcon(mainCondition.id),
                rainProbability,
                rainfall,
                humidity: avgHumidity,
                windSpeed: avgWindSpeed,
            });
        });

        return forecasts.slice(0, 7); // Return 7 days
    }

    /**
     * Generate farming insights based on weather
     */
    private generateFarmingInsights(
        current: any,
        forecast: WeatherForecast[]
    ): FarmingInsight[] {
        const insights: FarmingInsight[] = [];

        // Best planting days
        const goodPlantingDays = forecast.filter(
            f => f.rainProbability < 30 && f.tempMax < 35 && f.tempMin > 15
        );

        if (goodPlantingDays.length > 0) {
            insights.push({
                type: 'planting',
                title: 'Best Days for Planting',
                description: `${goodPlantingDays.length} days with ideal conditions for planting in the next week`,
                priority: 'medium',
                actionable: true,
                recommendedAction: 'Plan your planting activities for these days',
                bestDays: goodPlantingDays.map(f => f.date),
            });
        }

        // Irrigation recommendations
        const rainyDays = forecast.filter(f => f.rainProbability > 60);
        if (rainyDays.length >= 2) {
            insights.push({
                type: 'irrigation',
                title: 'Irrigation Alert',
                description: `Heavy rain expected for ${rainyDays.length} days. Skip irrigation to avoid waterlogging`,
                priority: 'high',
                actionable: true,
                recommendedAction: 'Reduce or skip irrigation for the next few days',
            });
        } else if (rainyDays.length === 0 && current.humidity < 50) {
            insights.push({
                type: 'irrigation',
                title: 'Irrigation Needed',
                description: 'No rain expected and low humidity. Ensure adequate irrigation',
                priority: 'high',
                actionable: true,
                recommendedAction: 'Increase irrigation frequency',
            });
        }

        // Pest risk
        if (current.humidity > 70 && current.temp > 25) {
            insights.push({
                type: 'pest_risk',
                title: 'High Pest & Disease Risk',
                description: 'High humidity and temperature increase fungal disease and pest activity',
                priority: 'high',
                actionable: true,
                recommendedAction: 'Monitor crops closely and apply preventive treatments',
            });
        }

        // Harvest recommendations
        const dryDays = forecast.filter(f => f.rainProbability < 20);
        if (dryDays.length >= 3) {
            insights.push({
                type: 'harvest',
                title: 'Good Harvest Window',
                description: `${dryDays.length} consecutive dry days ideal for harvesting`,
                priority: 'medium',
                actionable: true,
                recommendedAction: 'Plan harvest activities during dry weather',
                bestDays: dryDays.map(f => f.date),
            });
        }

        return insights;
    }

    /**
     * Generate weather alerts
     */
    private generateAlerts(current: any, forecast: WeatherForecast[]): WeatherAlert[] {
        const alerts: WeatherAlert[] = [];

        // Extreme temperature alert
        const hotDays = forecast.filter(f => f.tempMax > 40);
        if (hotDays.length > 0) {
            alerts.push({
                id: 'extreme_heat',
                severity: 'severe',
                title: 'Extreme Heat Warning',
                description: `Temperature expected to exceed 40°C for ${hotDays.length} days. Protect crops from heat stress.`,
                startTime: hotDays[0].date,
                endTime: hotDays[hotDays.length - 1].date,
                affectedCrops: ['vegetables', 'leafy greens'],
            });
        }

        // Heavy rain alert
        const heavyRainDays = forecast.filter(f => f.rainfall > 50);
        if (heavyRainDays.length > 0) {
            alerts.push({
                id: 'heavy_rain',
                severity: 'warning',
                title: 'Heavy Rainfall Expected',
                description: `Heavy rain (>50mm) expected. Ensure proper drainage and secure loose equipment.`,
                startTime: heavyRainDays[0].date,
                endTime: heavyRainDays[heavyRainDays.length - 1].date,
            });
        }

        // Strong wind alert
        const windyDays = forecast.filter(f => f.windSpeed > 40);
        if (windyDays.length > 0) {
            alerts.push({
                id: 'strong_wind',
                severity: 'warning',
                title: 'Strong Wind Alert',
                description: 'Wind speeds expected to exceed 40 km/h. Secure structures and delay spraying operations.',
                startTime: windyDays[0].date,
                endTime: windyDays[windyDays.length - 1].date,
            });
        }

        return alerts;
    }

    /**
     * Get weather icon emoji
     */
    private getWeatherIcon(weatherCode: number): string {
        if (weatherCode >= 200 && weatherCode < 300) return '⛈️'; // Thunderstorm
        if (weatherCode >= 300 && weatherCode < 400) return '🌦️'; // Drizzle
        if (weatherCode >= 500 && weatherCode < 600) return '🌧️'; // Rain
        if (weatherCode >= 600 && weatherCode < 700) return '🌨️'; // Snow
        if (weatherCode >= 700 && weatherCode < 800) return '🌫️'; // Atmosphere
        if (weatherCode === 800) return '☀️'; // Clear
        if (weatherCode === 801) return '🌤️'; // Few clouds
        if (weatherCode === 802) return '⛅'; // Scattered clouds
        if (weatherCode >= 803) return '☁️'; // Cloudy
        return '🌤️';
    }

    /**
     * Mock weather data for development/fallback
     */
    private getMockWeatherData(): WeatherData {
        const today = new Date();

        return {
            current: {
                temp: 28,
                feelsLike: 30,
                humidity: 65,
                windSpeed: 12,
                rainfall: 2.5,
                condition: 'Partly Cloudy',
                icon: '🌤️',
            },
            forecast: [
                {
                    date: new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000),
                    tempMin: 24,
                    tempMax: 32,
                    condition: 'Partly Cloudy',
                    icon: '🌤️',
                    rainProbability: 20,
                    rainfall: 0,
                    humidity: 60,
                    windSpeed: 15,
                },
                {
                    date: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000),
                    tempMin: 23,
                    tempMax: 29,
                    condition: 'Rain',
                    icon: '🌧️',
                    rainProbability: 80,
                    rainfall: 25,
                    humidity: 75,
                    windSpeed: 20,
                },
                {
                    date: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
                    tempMin: 22,
                    tempMax: 27,
                    condition: 'Thunderstorm',
                    icon: '⛈️',
                    rainProbability: 90,
                    rainfall: 45,
                    humidity: 80,
                    windSpeed: 25,
                },
                {
                    date: new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000),
                    tempMin: 23,
                    tempMax: 28,
                    condition: 'Light Rain',
                    icon: '🌦️',
                    rainProbability: 60,
                    rainfall: 10,
                    humidity: 70,
                    windSpeed: 18,
                },
                {
                    date: new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000),
                    tempMin: 25,
                    tempMax: 31,
                    condition: 'Sunny',
                    icon: '☀️',
                    rainProbability: 10,
                    rainfall: 0,
                    humidity: 55,
                    windSpeed: 12,
                },
                {
                    date: new Date(today.getTime() + 6 * 24 * 60 * 60 * 1000),
                    tempMin: 24,
                    tempMax: 30,
                    condition: 'Partly Cloudy',
                    icon: '🌤️',
                    rainProbability: 30,
                    rainfall: 2,
                    humidity: 58,
                    windSpeed: 14,
                },
                {
                    date: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000),
                    tempMin: 25,
                    tempMax: 32,
                    condition: 'Sunny',
                    icon: '☀️',
                    rainProbability: 5,
                    rainfall: 0,
                    humidity: 50,
                    windSpeed: 10,
                },
            ],
            alerts: [
                {
                    id: 'heavy_rain_alert',
                    severity: 'warning',
                    title: 'Heavy Rain Alert',
                    description: 'Thunderstorms expected on Wednesday. Secure loose equipment and delay spraying operations.',
                    startTime: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
                    endTime: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000),
                },
            ],
            farmingInsights: [
                {
                    type: 'planting',
                    title: 'Best Day for Planting',
                    description: 'Friday looks ideal with sunny weather and low rainfall',
                    priority: 'medium',
                    actionable: true,
                    recommendedAction: 'Plan planting activities for Friday',
                    bestDays: [new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000)],
                },
                {
                    type: 'irrigation',
                    title: 'Irrigation Alert',
                    description: 'Heavy rain expected Wed-Thu. Skip irrigation for 3 days',
                    priority: 'high',
                    actionable: true,
                    recommendedAction: 'Reduce irrigation until Friday',
                },
                {
                    type: 'pest_risk',
                    title: 'Pest Risk',
                    description: 'High humidity may increase fungal disease risk',
                    priority: 'medium',
                    actionable: true,
                    recommendedAction: 'Monitor crops and apply preventive fungicides',
                },
            ],
        };
    }
}

// Export singleton instance
export const weatherService = new WeatherService();
