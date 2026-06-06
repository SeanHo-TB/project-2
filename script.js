// ==========================================
// W3.5 Project 02: Data Dashboard

// ==========================================
//
// claude-template-fix: codeblock-v2
// claude-template-fix: leaks-v1
// Learning Objectives:
// - Integrate multiple APIs into a single dashboard
// - Implement data caching with localStorage
// - Create dynamic Chart.js visualizations
// - Build user preference systems
// - Handle API errors gracefully with fallback data
//
// Your Tasks: Complete 6 TODOs to build a professional dashboard
// ==========================================

// ==========================================
// GLOBAL STATE (✅ Pre-built)
// ==========================================
let dashboardState = {
    location: 'London',
    newsCategory: 'general',
    preferences: { autoRefresh: false, refreshInterval: 5, showCharts: true, darkMode: false },
    stats: { totalCalls: 0, successfulCalls: 0, cacheHits: 0 },
    cache: {}
};

// ==========================================
// API CONFIGURATION (✅ Pre-built)
// ==========================================
const API_CONFIG = {
    weather: {
        base: 'https://api.openweathermap.org/data/2.5',
        key: 'DEMO_KEY' // Students can add real key for bonus
    },
    news: {
        base: 'https://newsapi.org/v2',
        key: 'DEMO_KEY'
    },
    crypto: {
        base: 'https://api.coingecko.com/api/v3'
        // No API key required for CoinGecko!
    }
};

// Cache configuration
const CACHE_CONFIG = {
    weather: 10 * 60 * 1000,  // 10 minutes
    news: 30 * 60 * 1000,     // 30 minutes
    crypto: 2 * 60 * 1000     // 2 minutes (prices change fast!)
};

// ==========================================
// FALLBACK DATA (✅ Pre-built)
// Use this when APIs are unavailable
// ==========================================
const FALLBACK_DATA = {
    weather: {
        name: 'London',
        main: { temp: 15, feels_like: 13, humidity: 72, pressure: 1013 },
        weather: [{ description: 'partly cloudy', icon: '02d' }],
        wind: { speed: 5.2 }
    },
    news: {
        articles: [
            { title: 'Tech Giants Report Strong Q4 Results', description: 'Major tech companies exceed analyst expectations', source: { name: 'Tech Daily' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Climate Summit Announces New Goals', description: 'World leaders commit to reducing emissions', source: { name: 'World News' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Stock Markets Reach Record Highs', description: 'Investors optimistic about economic recovery', source: { name: 'Finance Today' }, url: '#', publishedAt: new Date().toISOString() }
        ]
    },
    crypto: {
        bitcoin: { usd: 43250, usd_24h_change: 2.5 },
        ethereum: { usd: 2280, usd_24h_change: -1.2 },
        dogecoin: { usd: 0.085, usd_24h_change: 5.3 }
    }
};

// ==========================================
// INITIALIZATION (✅ Pre-built)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Dashboard initializing...');
    loadPreferences();
    updateLastUpdated();
    initializeChart();
    refreshAllData();
    refreshFacts();
    setupAutoRefresh();
    console.log('✅ Dashboard ready!');
});

// ==========================================
// CORE FUNCTIONS (✅ Pre-built)
// ==========================================
function updateLocation() {
    const input = document.getElementById('locationInput');
    dashboardState.location = input.value.trim() || 'London';
    localStorage.setItem('dashboard_location', dashboardState.location);
    fetchWeatherData();
}

function updateNewsCategory() {
    const select = document.getElementById('categorySelect');
    dashboardState.newsCategory = select.value;
    fetchNewsData();
}

function refreshAllData() {
    fetchWeatherData();
    fetchNewsData();
    fetchCryptoData();
    refreshFacts();
    updateLastUpdated();
    updateStats();
}

// ==========================================
// API FUNCTIONS (⚠️ STUDENT TODOs)
// ==========================================

// TODO 1: fetchWeatherData — check the cache first, fetch from
// OpenWeatherMap on miss, cache the response, render with displayWeather.
// statusEl should reflect Cached / Live / Fallback as appropriate.
// Verify: first load shows Live + bumps stats.successfulCalls; second load
// within TTL shows Cached + bumps stats.cacheHits.
async function fetchWeatherData() {
    const statusEl = document.getElementById('weatherStatus');
    const contentEl = document.getElementById('weatherContent');

    statusEl.textContent = 'Loading...';
    contentEl.textContent = '';
    const spinner = document.createElement('div');
    spinner.className = 'loading-spinner';
    contentEl.appendChild(spinner);

    const cacheKey = `weather_${dashboardState.location}`;
    const cachedData = getCachedData(cacheKey, CACHE_CONFIG.weather);

    if (cachedData) {
        dashboardState.stats.cacheHits++;
        displayWeather(cachedData);
        if (cachedData.forecast) {
            updateChart(cachedData.forecast.labels, cachedData.forecast.data);
        }
        statusEl.textContent = 'Cached';
        updateStats();
        return;
    }

    try {
        dashboardState.stats.totalCalls++;

        if (API_CONFIG.weather.key === 'DEMO_KEY') {
            throw new Error('Using DEMO_KEY, falling back to mock data');
        }

        const weatherUrl = `${API_CONFIG.weather.base}/weather?q=${encodeURIComponent(dashboardState.location)}&appid=${API_CONFIG.weather.key}&units=metric`;
        const forecastUrl = `${API_CONFIG.weather.base}/forecast?q=${encodeURIComponent(dashboardState.location)}&appid=${API_CONFIG.weather.key}&units=metric`;

        const [weatherRes, forecastRes] = await Promise.all([
            fetch(weatherUrl),
            fetch(forecastUrl)
        ]);

        if (!weatherRes.ok || !forecastRes.ok) {
            throw new Error(`Weather API returned status: ${weatherRes.status} / ${forecastRes.status}`);
        }

        const weatherData = await weatherRes.json();
        const forecastData = await forecastRes.json();

        // Extract 5 forecast data points
        const labels = [];
        const tempData = [];
        for (let i = 0; i < forecastData.list.length; i += 8) {
            const item = forecastData.list[i];
            const date = new Date(item.dt * 1000);
            labels.push(date.toLocaleDateString(undefined, { weekday: 'short' }));
            tempData.push(Math.round(item.main.temp));
            if (labels.length >= 5) break;
        }

        weatherData.forecast = { labels, data: tempData };

        dashboardState.stats.successfulCalls++;
        setCachedData(cacheKey, weatherData);
        displayWeather(weatherData);
        updateChart(labels, tempData);
        statusEl.textContent = 'Live';
    } catch (error) {
        console.error('Weather fetch error:', error);
        
        displayWeather(FALLBACK_DATA.weather);
        
        const fallbackLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
        const fallbackTemps = [12, 15, 14, 17, 16];
        updateChart(fallbackLabels, fallbackTemps);
        
        statusEl.textContent = 'Fallback';
    }

    updateStats();
}

// TODO 2: fetchCryptoData — hit CoinGecko's `simple/price` endpoint for at
// least 3 coins, including 24h change. Cache the response and render via
// displayCrypto, which expects the CoinGecko shape.
// Verify: prices match coingecko.com within seconds; positive change rows
// render green, negative rows render red.
async function fetchCryptoData() {
    const statusEl = document.getElementById('cryptoStatus');
    const contentEl = document.getElementById('cryptoContent');

    if (statusEl) statusEl.textContent = 'Loading...';
    contentEl.textContent = '';
    const spinner = document.createElement('div');
    spinner.className = 'loading-spinner';
    contentEl.appendChild(spinner);

    const cacheKey = 'crypto_prices';
    const cachedData = getCachedData(cacheKey, CACHE_CONFIG.crypto);

    if (cachedData) {
        dashboardState.stats.cacheHits++;
        displayCrypto(cachedData);
        if (statusEl) statusEl.textContent = 'Cached';
        updateStats();
        return;
    }

    try {
        dashboardState.stats.totalCalls++;

        const url = `${API_CONFIG.crypto.base}/simple/price?ids=bitcoin,ethereum,dogecoin&vs_currencies=usd&include_24hr_change=true`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`CoinGecko API returned status: ${response.status}`);
        }

        const data = await response.json();
        
        dashboardState.stats.successfulCalls++;
        setCachedData(cacheKey, data);
        displayCrypto(data);
        if (statusEl) statusEl.textContent = 'Live';
    } catch (error) {
        console.error('Crypto fetch error:', error);
        displayCrypto(FALLBACK_DATA.crypto);
        if (statusEl) statusEl.textContent = 'Fallback';
    }

    updateStats();
}

// TODO 3: fetchNewsData — cache by category, fetch real headlines if you can
// solve the CORS issue, otherwise document why you fell back to FALLBACK_DATA.
// Verify: changing the category reflects in the rendered articles list.
const CATEGORY_FALLBACK_NEWS = {
    general: {
        articles: [
            { title: 'Global Climate Summit Reaches Accord', description: 'Leaders agree on new emission reduction targets.', source: { name: 'World News' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'New Discoveries in Deep Ocean Exploration', description: 'Scientists locate previously unknown species off the Pacific coast.', source: { name: 'Science Daily' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Global Markets Stabilize After Fluctuations', description: 'Key stock indices show signs of recovery.', source: { name: 'Financial Times' }, url: '#', publishedAt: new Date().toISOString() }
        ]
    },
    technology: {
        articles: [
            { title: 'AI Breakthrough in Natural Language Understanding', description: 'New models demonstrate human-like conversation capabilities.', source: { name: 'Tech Weekly' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Next-Gen Quantum Computer Announced', description: 'Tech firm builds 1000-qubit processor showing quantum utility.', source: { name: 'Silicon Valley Insider' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Mobile Operating System Updates Roll Out', description: 'New features focus on user privacy and widgets.', source: { name: 'Gizmodo' }, url: '#', publishedAt: new Date().toISOString() }
        ]
    },
    business: {
        articles: [
            { title: 'Retail Giant Announces Expansion Into Europe', description: 'Company plans to open 50 new stores over the next two years.', source: { name: 'Business Wire' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Startup Funding Hits Record Highs this Quarter', description: 'Venture capitalists invest heavily in clean energy firms.', source: { name: 'Forbes' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Central Bank Raises Interest Rates Slightly', description: 'Adjustments aimed at stabilizing long-term economic growth.', source: { name: 'Bloomberg' }, url: '#', publishedAt: new Date().toISOString() }
        ]
    },
    sports: {
        articles: [
            { title: 'Underdog Team Wins Championship in Thrilling Final', description: 'Last-minute goal secures historic victory.', source: { name: 'Sports Illustrated' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Top Athlete Breaks 100m Sprint Record', description: 'New time set during the international athletics meet.', source: { name: 'ESPN' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Major Football League Announces Schedule Changes', description: 'Revisions introduced to accommodate extreme weather concerns.', source: { name: 'Sky Sports' }, url: '#', publishedAt: new Date().toISOString() }
        ]
    },
    entertainment: {
        articles: [
            { title: 'Indie Film Sweeps Awards at International Festival', description: 'Low-budget drama takes home Best Picture and Director.', source: { name: 'Hollywood Reporter' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Popular Streaming Series Renewed for Final Season', description: 'Creators promise satisfying conclusion to the hit drama.', source: { name: 'Variety' }, url: '#', publishedAt: new Date().toISOString() },
            { title: 'Music Festival Lineup Announced for Summer', description: 'Headliners include legendary rock band and pop sensation.', source: { name: 'Rolling Stone' }, url: '#', publishedAt: new Date().toISOString() }
        ]
    }
};

async function fetchNewsData() {
    const statusEl = document.getElementById('newsStatus');
    const contentEl = document.getElementById('newsContent');

    if (statusEl) statusEl.textContent = 'Loading...';
    contentEl.textContent = '';
    const spinner = document.createElement('div');
    spinner.className = 'loading-spinner';
    contentEl.appendChild(spinner);

    const cacheKey = `news_${dashboardState.newsCategory}`;
    const cachedData = getCachedData(cacheKey, CACHE_CONFIG.news);

    if (cachedData) {
        dashboardState.stats.cacheHits++;
        displayNews(cachedData);
        if (statusEl) statusEl.textContent = 'Cached';
        updateStats();
        return;
    }

    try {
        dashboardState.stats.totalCalls++;

        if (API_CONFIG.news.key === 'DEMO_KEY') {
            throw new Error('Using DEMO_KEY, falling back to mock data');
        }

        const url = `${API_CONFIG.news.base}/top-headlines?category=${dashboardState.newsCategory}&apiKey=${API_CONFIG.news.key}&country=us`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`News API returned status: ${response.status}`);
        }

        const data = await response.json();
        
        dashboardState.stats.successfulCalls++;
        setCachedData(cacheKey, data);
        displayNews(data);
        if (statusEl) statusEl.textContent = 'Live';
    } catch (error) {
        console.error('News fetch error:', error);
        
        // Use category specific fallback data so category filtering works even in fallback mode
        const fallbackData = CATEGORY_FALLBACK_NEWS[dashboardState.newsCategory] || FALLBACK_DATA.news;
        displayNews(fallbackData);
        if (statusEl) statusEl.textContent = 'Fallback';
    }

    updateStats();
}

const FALLBACK_FACTS = [
    "A day on Venus is longer than a year on Venus.",
    "Honey never spoils. You can theoretically eat 3,000-year-old honey.",
    "Bananas are berries, but strawberries aren't.",
    "Wombat poop is cube-shaped, which stops it from rolling away.",
    "Octopuses have three hearts and blue blood.",
    "The first computer bug was an actual real moth found in a relay in 1947."
];

async function refreshFacts() {
    const contentEl = document.getElementById('factsContent');
    if (!contentEl) return;
    
    // Clear content and show loading spinner
    contentEl.textContent = '';
    const spinner = document.createElement('div');
    spinner.className = 'loading-spinner';
    contentEl.appendChild(spinner);
    
    try {
        const res = await fetch('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en');
        if (!res.ok) throw new Error('Facts API error');
        const data = await res.json();
        
        contentEl.textContent = '';
        const item = document.createElement('div');
        item.className = 'fact-item';
        item.textContent = data.text;
        contentEl.appendChild(item);
    } catch (error) {
        console.error('Error fetching fact:', error);
        // Fallback to a random local fact
        contentEl.textContent = '';
        const item = document.createElement('div');
        item.className = 'fact-item';
        const randomIndex = Math.floor(Math.random() * FALLBACK_FACTS.length);
        item.textContent = FALLBACK_FACTS[randomIndex];
        contentEl.appendChild(item);
    }
}

// ==========================================
// CACHING FUNCTIONS (⚠️ STUDENT TODOs)
// ==========================================

// ============================================================
// TODO 4: Implement Cache Get/Set Functions (Easy - 20 min)
// ============================================================
// SUCCESS CRITERIA:
// ✓ getCachedData: Return data if exists and not expired
// ✓ getCachedData: Return null if expired or doesn't exist
// ✓ setCachedData: Store data with timestamp in localStorage
// ✓ Handle JSON parse/stringify properly
//
// CACHE STRUCTURE:
// {
//   data: <the actual data>,
//   timestamp: Date.now()
// }
//
// HINT: Use Date.now() to check if cache is expired
// ============================================================

// TODO 4: getCachedData(key, maxAge) — read localStorage[key], parse it,
// return data if it's younger than maxAge or null otherwise (and clean up
// stale entries). setCachedData(key, data) — write { data, timestamp } JSON.
// Verify: re-fetching within the TTL bumps cacheHits, not totalCalls.
function getCachedData(key, maxAge) {
    try {
        const item = localStorage.getItem(key);
        if (!item) return null;
        
        const cached = JSON.parse(item);
        if (!cached || typeof cached !== 'object' || !cached.timestamp || !cached.hasOwnProperty('data')) {
            localStorage.removeItem(key);
            return null;
        }

        const age = Date.now() - cached.timestamp;
        if (age < maxAge) {
            return cached.data;
        } else {
            localStorage.removeItem(key);
            return null;
        }
    } catch (e) {
        console.error('Error parsing cache for key:', key, e);
        localStorage.removeItem(key);
        return null;
    }
}

function setCachedData(key, data) {
    try {
        const cacheEntry = {
            data: data,
            timestamp: Date.now()
        };
        localStorage.setItem(key, JSON.stringify(cacheEntry));
    } catch (e) {
        console.error('Error setting cache for key:', key, e);
    }
}

/**
 * Clear all dashboard cache
 */
function clearCache() {
    const keys = Object.keys(localStorage).filter(k =>
        k.startsWith('weather_') ||
        k.startsWith('news_') ||
        k.startsWith('crypto_')
    );
    keys.forEach(k => localStorage.removeItem(k));
    dashboardState.stats.cacheHits = 0;
    console.log('Cache cleared');
}

// ==========================================
// DISPLAY FUNCTIONS (✅ Pre-built)
// ==========================================

function displayWeather(data) {
    const contentEl = document.getElementById('weatherContent');
    contentEl.textContent = '';

    const div = document.createElement('div');
    div.className = 'weather-display';

    const name = document.createElement('h3');
    name.textContent = data.name;
    div.appendChild(name);

    const temp = document.createElement('div');
    temp.className = 'temperature';
    temp.textContent = Math.round(data.main.temp) + '°C';
    div.appendChild(temp);

    const details = document.createElement('div');
    details.className = 'weather-details';

    // 1. Humidity
    const humidityDetail = document.createElement('div');
    humidityDetail.className = 'weather-detail';
    const humidityLabel = document.createElement('span');
    humidityLabel.className = 'label';
    humidityLabel.textContent = 'Humidity';
    const humidityValue = document.createElement('span');
    humidityValue.className = 'value';
    humidityValue.textContent = `💧 ${data.main.humidity}%`;
    humidityDetail.appendChild(humidityLabel);
    humidityDetail.appendChild(humidityValue);
    details.appendChild(humidityDetail);

    // 2. Wind Speed
    const windDetail = document.createElement('div');
    windDetail.className = 'weather-detail';
    const windLabel = document.createElement('span');
    windLabel.className = 'label';
    windLabel.textContent = 'Wind Speed';
    const windValue = document.createElement('span');
    windValue.className = 'value';
    windValue.textContent = `💨 ${data.wind.speed} m/s`;
    windDetail.appendChild(windLabel);
    windDetail.appendChild(windValue);
    details.appendChild(windDetail);

    // 3. Feels Like
    const feelsDetail = document.createElement('div');
    feelsDetail.className = 'weather-detail';
    const feelsLabel = document.createElement('span');
    feelsLabel.className = 'label';
    feelsLabel.textContent = 'Feels Like';
    const feelsValue = document.createElement('span');
    feelsValue.className = 'value';
    feelsValue.textContent = `🌡️ ${Math.round(data.main.feels_like)}°C`;
    feelsDetail.appendChild(feelsLabel);
    feelsDetail.appendChild(feelsValue);
    details.appendChild(feelsDetail);

    // 4. Pressure
    const pressureDetail = document.createElement('div');
    pressureDetail.className = 'weather-detail';
    const pressureLabel = document.createElement('span');
    pressureLabel.className = 'label';
    pressureLabel.textContent = 'Pressure';
    const pressureValue = document.createElement('span');
    pressureValue.className = 'value';
    pressureValue.textContent = `⏲️ ${data.main.pressure} hPa`;
    pressureDetail.appendChild(pressureLabel);
    pressureDetail.appendChild(pressureValue);
    details.appendChild(pressureDetail);

    div.appendChild(details);

    if (data.weather && data.weather[0]) {
        const desc = document.createElement('p');
        desc.className = 'weather-description';
        desc.textContent = data.weather[0].description;
        desc.style.marginTop = '1rem';
        desc.style.fontWeight = '600';
        desc.style.textTransform = 'capitalize';
        div.appendChild(desc);
    }

    contentEl.appendChild(div);
}

function displayNews(data) {
    const contentEl = document.getElementById('newsContent');
    contentEl.textContent = '';

    if (!data.articles || data.articles.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'No news available';
        contentEl.appendChild(empty);
        return;
    }

    const list = document.createElement('div');
    list.className = 'news-list';

    data.articles.slice(0, 5).forEach(article => {
        const item = document.createElement('div');
        item.className = 'news-item';

        const title = document.createElement('h4');
        title.textContent = article.title;
        item.appendChild(title);

        const meta = document.createElement('div');
        meta.className = 'news-meta';

        const source = document.createElement('span');
        source.textContent = article.source?.name || 'Unknown';
        meta.appendChild(source);

        if (article.publishedAt) {
            const date = document.createElement('span');
            date.textContent = ' • ' + new Date(article.publishedAt).toLocaleDateString();
            meta.appendChild(date);
        }

        item.appendChild(meta);

        if (article.url && article.url !== '#') {
            item.style.cursor = 'pointer';
            item.onclick = () => window.open(article.url, '_blank');
        }

        list.appendChild(item);
    });

    contentEl.appendChild(list);
}

function displayCrypto(data) {
    const contentEl = document.getElementById('cryptoContent');
    contentEl.textContent = '';

    const list = document.createElement('div');
    list.className = 'crypto-list';

    const coins = [
        { id: 'bitcoin', name: 'Bitcoin', symbol: '₿' },
        { id: 'ethereum', name: 'Ethereum', symbol: 'Ξ' },
        { id: 'dogecoin', name: 'Dogecoin', symbol: 'Ð' }
    ];

    coins.forEach(coin => {
        const coinData = data[coin.id];
        if (!coinData) return;

        const item = document.createElement('div');
        item.className = 'crypto-item';

        const nameEl = document.createElement('span');
        nameEl.className = 'crypto-name';
        nameEl.textContent = `${coin.symbol} ${coin.name}`;
        item.appendChild(nameEl);

        const priceEl = document.createElement('span');
        priceEl.className = 'crypto-price';
        priceEl.textContent = '$' + coinData.usd.toLocaleString();
        item.appendChild(priceEl);

        const changeEl = document.createElement('span');
        const change = coinData.usd_24h_change;
        changeEl.className = `price-change ${change >= 0 ? 'positive' : 'negative'}`;
        changeEl.textContent = `${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%`;
        item.appendChild(changeEl);

        list.appendChild(item);
    });

    contentEl.appendChild(list);
}

// ==========================================
// CHART FUNCTIONS (⚠️ STUDENT TODO)
// ==========================================

let tempChart = null;

// TODO 6: build a Chart.js line chart in #tempChart, then call updateChart
// from your weather fetch with real label/value arrays. The current placeholder
// renders a static 5-day mock — replace it.
// Verify: refreshing weather changes the chart's points.
function initializeChart() {
    const ctx = document.getElementById('tempChart');
    if (!ctx) return;

    // Use default font family matching modern layout
    Chart.defaults.font.family = "'Outfit', 'Inter', system-ui, -apple-system, sans-serif";

    tempChart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
            datasets: [{
                label: 'Temperature (°C)',
                data: [12, 15, 14, 17, 16],
                borderColor: '#4f46e5',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#4f46e5',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
                backgroundColor: 'rgba(79, 70, 229, 0.1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)',
                        borderDash: [5, 5]
                    },
                    ticks: {
                        color: '#475569'
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)',
                        borderDash: [5, 5]
                    },
                    ticks: {
                        color: '#475569',
                        callback: function(value) {
                            return value + '°C';
                        }
                    }
                }
            }
        }
    });
}

function updateChart(labels, data) {
    if (!tempChart) return;
    
    const isDarkMode = dashboardState.preferences.darkMode;
    const textColor = isDarkMode ? '#e2e8f0' : '#475569';
    const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
    
    // Update chart data
    tempChart.data.labels = labels;
    tempChart.data.datasets[0].data = data;
    
    // Update scale options
    tempChart.options.scales.x.ticks.color = textColor;
    tempChart.options.scales.y.ticks.color = textColor;
    tempChart.options.scales.x.grid.color = gridColor;
    tempChart.options.scales.y.grid.color = gridColor;
    
    // Update gradient background color dynamically
    const ctx = document.getElementById('tempChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    if (isDarkMode) {
        gradient.addColorStop(0, 'rgba(129, 140, 248, 0.4)');
        gradient.addColorStop(1, 'rgba(129, 140, 248, 0.0)');
        tempChart.data.datasets[0].borderColor = '#818cf8';
        tempChart.data.datasets[0].pointBackgroundColor = '#818cf8';
    } else {
        gradient.addColorStop(0, 'rgba(79, 70, 229, 0.3)');
        gradient.addColorStop(1, 'rgba(79, 70, 229, 0.0)');
        tempChart.data.datasets[0].borderColor = '#4f46e5';
        tempChart.data.datasets[0].pointBackgroundColor = '#4f46e5';
    }
    tempChart.data.datasets[0].backgroundColor = gradient;
    
    tempChart.update();
}

// ==========================================
// PREFERENCES FUNCTIONS (⚠️ STUDENT TODO)
// ==========================================

function loadPreferences() {
    const savedLocation = localStorage.getItem('dashboard_location');
    if (savedLocation) {
        dashboardState.location = savedLocation;
        const input = document.getElementById('locationInput');
        if (input) input.value = savedLocation;
    }

    const saved = localStorage.getItem('dashboard_preferences');
    if (saved) {
        dashboardState.preferences = JSON.parse(saved);
        applyPreferences();
    }
}

function savePreferences() {
    dashboardState.preferences.autoRefresh = document.getElementById('autoRefresh').checked;
    dashboardState.preferences.refreshInterval = parseInt(document.getElementById('refreshIntervalSelect')?.value || '5', 10);
    dashboardState.preferences.showCharts = document.getElementById('showCharts').checked;
    localStorage.setItem('dashboard_preferences', JSON.stringify(dashboardState.preferences));
    applyPreferences();
}

function applyPreferences() {
    // Apply checkbox states
    const autoRefreshEl = document.getElementById('autoRefresh');
    const refreshIntervalEl = document.getElementById('refreshIntervalSelect');
    const showChartsEl = document.getElementById('showCharts');
    const darkModeEl = document.getElementById('darkMode');

    if (autoRefreshEl) autoRefreshEl.checked = dashboardState.preferences.autoRefresh;
    if (refreshIntervalEl) refreshIntervalEl.value = dashboardState.preferences.refreshInterval || 5;
    if (showChartsEl) showChartsEl.checked = dashboardState.preferences.showCharts;
    if (darkModeEl) darkModeEl.checked = dashboardState.preferences.darkMode;

    // Apply dark mode
    if (dashboardState.preferences.darkMode) {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }

    // Apply show/hide charts
    const chartSection = document.getElementById('chartSection');
    if (chartSection) {
        chartSection.style.display = dashboardState.preferences.showCharts ? 'block' : 'none';
    }

    // Update chart theme colors dynamically if chart exists
    if (tempChart && tempChart.data.labels.length > 0) {
        updateChart(tempChart.data.labels, tempChart.data.datasets[0].data);
    }

    // Setup auto-refresh
    setupAutoRefresh();
}

function resetPreferences() {
    localStorage.removeItem('dashboard_preferences');
    localStorage.removeItem('dashboard_location');
    dashboardState.location = 'London';
    const input = document.getElementById('locationInput');
    if (input) input.value = 'London';
    dashboardState.preferences = { autoRefresh: false, refreshInterval: 5, showCharts: true, darkMode: false };
    applyPreferences();
    console.log('Preferences reset to defaults');
}

function toggleDarkMode() {
    const darkMode = document.getElementById('darkMode').checked;
    dashboardState.preferences.darkMode = darkMode;

    if (darkMode) {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }

    savePreferences();
}

// ==========================================
// AUTO-REFRESH (✅ Pre-built)
// ==========================================
let refreshInterval = null;

function setupAutoRefresh() {
    if (refreshInterval) clearInterval(refreshInterval);

    if (dashboardState.preferences.autoRefresh) {
        const intervalMins = dashboardState.preferences.refreshInterval || 5;
        refreshInterval = setInterval(refreshAllData, intervalMins * 60 * 1000);
        console.log(`Auto-refresh enabled (${intervalMins} min interval)`);
    } else {
        console.log('Auto-refresh disabled');
    }
}

// ==========================================
// STATS FUNCTIONS (✅ Pre-built)
// ==========================================
function updateStats() {
    const totalEl = document.getElementById('totalCalls');
    const cacheEl = document.getElementById('cacheHits');
    const rateEl = document.getElementById('successRate');

    if (totalEl) totalEl.textContent = dashboardState.stats.totalCalls;
    if (cacheEl) cacheEl.textContent = dashboardState.stats.cacheHits;

    const successRate = dashboardState.stats.totalCalls > 0
        ? Math.round((dashboardState.stats.successfulCalls / dashboardState.stats.totalCalls) * 100)
        : 100;
    if (rateEl) rateEl.textContent = successRate + '%';
}

function updateLastUpdated() {
    const el = document.getElementById('lastUpdated');
    if (el) {
        el.textContent = new Date().toLocaleTimeString();
    }
}

// ==========================================
// STUDENT INSTRUCTIONS
// ==========================================
/*
🎯 YOUR MISSION: Complete 6 TODOs to build a professional data dashboard!

📝 RECOMMENDED ORDER:
1. TODO 4: Cache functions - Build the foundation first
2. TODO 2: Crypto API - Easiest real API (no key needed!)
3. TODO 1: Weather fetch - Uses your cache functions
4. TODO 3: News fetch - Similar pattern to weather
5. TODO 5: Chart setup - Visual enhancement
6. TODO 6: Preferences - Polish and persistence

🧪 TESTING YOUR CODE:
- Click "Refresh All" to test all data fetching
- Check browser console for debug messages
- Watch the Stats panel for cache hits
- Toggle dark mode to test preferences

📚 APIS USED:
- Weather: OpenWeatherMap (demo mode or add your key)
- Crypto: CoinGecko (FREE, no key required!)
- News: NewsAPI (requires backend for production)

🔍 DEBUGGING TIPS:
- Console shows cache hits and API calls
- Network tab shows actual API requests
- Application tab shows localStorage data
- Use fallback data to test UI without API

💡 BONUS CHALLENGES:
1. Add a fourth API source (jokes, quotes, etc.)
2. Implement chart animations
3. Add keyboard shortcuts for refresh
4. Create a widget reordering feature
*/
