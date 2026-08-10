// api/weather.js
export default async function handler(req, res) {
    const { city } = req.query;
    const apiKey = process.env.OPENWEATHER_API_KEY;

    if (!city) {
        return res.status(400).json({ error: 'City query parameter is required.' });
    }

    if (!apiKey) {
        return res.status(500).json({ error: 'API key not configured on server.' });
    }

    try {
        // Fetch current weather
        const currentRes = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}`
        );

        if (!currentRes.ok) {
            const status = currentRes.status;
            if (status === 404) return res.status(404).json({ error: 'City not found. Please check spelling.' });
            if (status === 401) return res.status(401).json({ error: 'Invalid API key on server.' });
            return res.status(status).json({ error: `Weather service error (${status})` });
        }

        const currentData = await currentRes.json();

        // Fetch 5-day forecast
        const forecastRes = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${apiKey}`
        );

        if (!forecastRes.ok) {
            return res.status(forecastRes.status).json({ error: 'Unable to fetch forecast data.' });
        }

        const forecastData = await forecastRes.json();

        // Return combined results
        return res.status(200).json({
            current: currentData,
            forecast: forecastData
        });

    } catch (error) {
        console.error('Server error fetching weather:', error);
        return res.status(500).json({ error: 'Network error communicating with weather API.' });
    }
}