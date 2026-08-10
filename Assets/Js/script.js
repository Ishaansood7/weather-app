
const API_KEY = 'YOUR_API_KEY_HERE'; // Replace with your OpenWeatherMap API key
let isCelsius = false;
let is24Hour = false;
let currentWeatherData = null;

function getWeatherIcon(code) {
    try {
        const iconMap = {
            '01d': '☀️', '01n': '🌙',
            '02d': '⛅', '02n': '☁️',
            '03d': '☁️', '03n': '☁️',
            '04d': '☁️', '04n': '☁️',
            '09d': '🌧️', '09n': '🌧️',
            '10d': '🌦️', '10n': '🌧️',
            '11d': '⛈️', '11n': '⛈️',
            '13d': '❄️', '13n': '❄️',
            '50d': '🌫️', '50n': '🌫️'
        };
        return iconMap[code] || '🌤️';
    } catch (error) {
        console.error('Error getting weather icon:', error);
        return '🌤️';
    }
}

function convertTemp(kelvin) {
    try {
        if (isNaN(kelvin) || kelvin === null || kelvin === undefined) {
            return 0;
        }
        if (isCelsius) {
            return Math.round(kelvin - 273.15);
        }
        return Math.round((kelvin - 273.15) * 9 / 5 + 32);
    } catch (error) {
        console.error('Error converting temperature:', error);
        return 0;
    }
}

function formatTime(timestamp, timezone) {
    try {
        if (!timestamp || isNaN(timestamp)) {
            return '--:--';
        }
        const date = new Date((timestamp + (timezone || 0)) * 1000);
        const hours = date.getUTCHours();
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');

        if (is24Hour) {
            return `${hours.toString().padStart(2, '0')}:${minutes}`;
        } else {
            const hour12 = hours % 12 || 12;
            const ampm = hours >= 12 ? 'PM' : 'AM';
            return `${hour12}:${minutes} ${ampm}`;
        }
    } catch (error) {
        console.error('Error formatting time:', error);
        return '--:--';
    }
}

function updateDateTime() {
    try {
        const now = new Date();
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

        const dayName = days[now.getDay()];
        const month = months[now.getMonth()];
        const date = now.getDate();
        const suffix = date === 1 || date === 21 || date === 31 ? 'st' : date === 2 || date === 22 ? 'nd' : date === 3 || date === 23 ? 'rd' : 'th';

        const dateElement = document.getElementById('date');
        if (dateElement) {
            dateElement.textContent = `${dayName}, ${month} ${date}${suffix}`;
        }

        const hours = now.getHours();
        const minutes = now.getMinutes().toString().padStart(2, '0');

        const timeElement = document.getElementById('time');
        if (timeElement) {
            if (is24Hour) {
                timeElement.textContent = `${hours.toString().padStart(2, '0')}:${minutes}`;
            } else {
                const hour12 = hours % 12 || 12;
                const ampm = hours >= 12 ? 'PM' : 'AM';
                timeElement.textContent = `${hour12}:${minutes} ${ampm}`;
            }
        }
    } catch (error) {
        console.error('Error updating date/time:', error);
    }
}

function toggleTempUnit() {
    try {
        isCelsius = !isCelsius;
        const btn = document.getElementById('tempToggle');
        if (btn) {
            btn.textContent = isCelsius ? '°C' : '°F';
            btn.classList.toggle('active');
        }

        if (currentWeatherData) {
            displayWeatherData(currentWeatherData);
        }
    } catch (error) {
        console.error('Error toggling temperature unit:', error);
        showError('Failed to toggle temperature unit');
    }
}

function toggleTimeFormat() {
    try {
        is24Hour = !is24Hour;
        const btn = document.getElementById('timeToggle');
        if (btn) {
            btn.textContent = is24Hour ? '24H' : '12H';
            btn.classList.toggle('active');
        }

        updateDateTime();
        if (currentWeatherData) {
            displayWeatherData(currentWeatherData);
        }
    } catch (error) {
        console.error('Error toggling time format:', error);
        showError('Failed to toggle time format');
    }
}

function showError(message) {
    const weatherContent = document.getElementById('weatherContent');
    if (weatherContent) {
        weatherContent.innerHTML = `<div class="error">${message}</div>`;
    }
}

function showLoading() {
    const weatherContent = document.getElementById('weatherContent');
    if (weatherContent) {
        weatherContent.innerHTML = '<div class="loading">Loading weather data...</div>';
    }
}

async function fetchWeatherData(city) {
    if (!city || city.trim() === '') {
        showError('Please enter a valid city name');
        return;
    }

    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
        showError('API key not configured. Please add your OpenWeatherMap API key in the code.');
        return;
    }

    showLoading();

    try {
        const currentResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}`
        );

        if (!currentResponse.ok) {
            if (currentResponse.status === 404) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (currentResponse.status === 401) {
                throw new Error('Invalid API key. Please check your OpenWeatherMap API key.');
            } else if (currentResponse.status === 429) {
                throw new Error('Too many requests. Please wait a moment and try again.');
            } else {
                throw new Error(`Error: ${currentResponse.status}. Please try again later.`);
            }
        }

        const currentData = await currentResponse.json();

        if (!currentData || !currentData.main || !currentData.weather) {
            throw new Error('Invalid weather data received from API');
        }

        const forecastResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}`
        );

        if (!forecastResponse.ok) {
            throw new Error('Unable to fetch forecast data');
        }

        const forecastData = await forecastResponse.json();

        if (!forecastData || !forecastData.list) {
            throw new Error('Invalid forecast data received from API');
        }

        currentWeatherData = { current: currentData, forecast: forecastData };
        displayWeatherData(currentWeatherData);

    } catch (error) {
        console.error('Error fetching weather data:', error);

        if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
            showError('Network error. Please check your internet connection and try again.');
        } else {
            showError(error.message || 'An unexpected error occurred. Please try again.');
        }
    }
}

function displayWeatherData(data) {
    try {
        if (!data || !data.current || !data.forecast) {
            throw new Error('Invalid weather data structure');
        }

        const { current, forecast } = data;

        if (!current.main || !current.weather || !current.weather[0]) {
            throw new Error('Missing weather information');
        }

        const temp = convertTemp(current.main.temp);
        const unit = isCelsius ? '°C' : '°F';

        const weatherHTML = `
                    <div class="current-temp">
                        ${temp}°
                        <span class="weather-icon-main">${getWeatherIcon(current.weather[0].icon)}</span>
                    </div>
                    <div class="weather-desc">${current.weather[0].description || 'N/A'}</div>
                    
                    <div class="weather-details">
                        <div class="detail-item">
                            <div class="detail-label">Wind:</div>
                            <div class="detail-value">${current.wind ? Math.round(current.wind.speed * 2.237) : 0} mph</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Humidity:</div>
                            <div class="detail-value">${current.main.humidity || 0}%</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Feels Like:</div>
                            <div class="detail-value">${convertTemp(current.main.feels_like)}${unit}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Visibility:</div>
                            <div class="detail-value">${current.visibility ? (current.visibility / 1000).toFixed(1) : 0} km</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Sunrise:</div>
                            <div class="detail-value">${current.sys && current.sys.sunrise ? formatTime(current.sys.sunrise, current.timezone) : '--:--'}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Sunset:</div>
                            <div class="detail-value">${current.sys && current.sys.sunset ? formatTime(current.sys.sunset, current.timezone) : '--:--'}</div>
                        </div>
                    </div>
                `;

        const weatherContent = document.getElementById('weatherContent');
        if (weatherContent) {
            weatherContent.innerHTML = weatherHTML;
        }

        const cityElement = document.getElementById('city');
        if (cityElement) {
            cityElement.textContent = current.name || 'Unknown';
        }

        displayForecast(forecast);

    } catch (error) {
        console.error('Error displaying weather data:', error);
        showError('Error displaying weather information. Please try again.');
    }
}

function displayForecast(forecast) {
    try {
        if (!forecast || !forecast.list || !Array.isArray(forecast.list)) {
            throw new Error('Invalid forecast data');
        }

        const dailyForecasts = {};

        forecast.list.forEach(item => {
            try {
                if (!item || !item.dt || !item.main || !item.weather || !item.weather[0]) {
                    return;
                }

                const date = new Date(item.dt * 1000);
                const day = date.toLocaleDateString('en-US', { weekday: 'short' });

                if (!dailyForecasts[day]) {
                    dailyForecasts[day] = {
                        temps: [],
                        icon: item.weather[0].icon,
                        date: date
                    };
                }

                dailyForecasts[day].temps.push(item.main.temp);
            } catch (error) {
                console.error('Error processing forecast item:', error);
            }
        });

        const days = Object.keys(dailyForecasts).slice(0, 5);

        if (days.length === 0) {
            document.getElementById('forecast').innerHTML = '<div class="error">No forecast data available</div>';
            return;
        }

        const unit = isCelsius ? '°' : '°';

        const forecastHTML = days.map((day, index) => {
            try {
                const temps = dailyForecasts[day].temps;
                if (!temps || temps.length === 0) {
                    return '';
                }

                const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
                const temp = convertTemp(avgTemp);
                const icon = getWeatherIcon(dailyForecasts[day].icon);
                const isToday = index === 0;

                return `
                            <div class="day ${isToday ? 'active' : ''}">
                                <div class="day-name">${day}</div>
                                <div class="day-icon">${icon}</div>
                                <div class="day-temp">${temp}${unit}</div>
                            </div>
                        `;
            } catch (error) {
                console.error('Error creating forecast day HTML:', error);
                return '';
            }
        }).filter(html => html !== '').join('');

        const forecastElement = document.getElementById('forecast');
        if (forecastElement) {
            forecastElement.innerHTML = forecastHTML || '<div class="error">Unable to display forecast</div>';
        }

    } catch (error) {
        console.error('Error displaying forecast:', error);
        const forecastElement = document.getElementById('forecast');
        if (forecastElement) {
            forecastElement.innerHTML = '<div class="error">Error loading forecast data</div>';
        }
    }
}

function searchCity() {
    try {
        const cityInput = document.getElementById('citySearch');
        if (!cityInput) {
            showError('Search input not found');
            return;
        }

        const city = cityInput.value.trim();
        if (!city) {
            showError('Please enter a city name');
            return;
        }

        if (city.length < 2) {
            showError('City name must be at least 2 characters long');
            return;
        }

        if (!/^[a-zA-Z\s\-]+$/.test(city)) {
            showError('Please enter a valid city name (letters, spaces, and hyphens only)');
            return;
        }

        fetchWeatherData(city);
    } catch (error) {
        console.error('Error in searchCity:', error);
        showError('Error searching for city. Please try again.');
    }
}

function handleKeyPress(event) {
    try {
        if (event.key === 'Enter') {
            event.preventDefault();
            searchCity();
        }
    } catch (error) {
        console.error('Error handling key press:', error);
    }
}

// Initialize
try {
    updateDateTime();
    setInterval(updateDateTime, 60000);
    fetchWeatherData('New York');
} catch (error) {
    console.error('Error during initialization:', error);
    showError('Failed to initialize weather app. Please refresh the page.');
}