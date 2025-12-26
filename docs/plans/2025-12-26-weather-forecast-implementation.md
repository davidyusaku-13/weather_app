# Weather Forecast Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add 5-day daily and 48-hour hourly weather forecasts with tabbed interface to the existing weather app.

**Architecture:** Fetch forecast data in parallel with current weather using `Promise.all()`. Process 3-hour interval data into daily summaries and hourly displays. Render in tabbed, horizontally-scrollable card layout below current weather.

**Tech Stack:** Vanilla JavaScript, OpenWeatherMap Forecast API, CSS Grid/Flexbox

---

## Task 1: Add HTML Structure for Forecast Section

**Files:**
- Modify: `index.html:96` (after weather-details closing div)

**Step 1: Add forecast section HTML**

Add this markup after the `</div>` closing tag of `.weather-details` (around line 95):

```html
      <div class="forecast-section">
        <div class="forecast-tabs">
          <button type="button" class="forecast-tab active" data-tab="daily" aria-pressed="true">
            5-Day Forecast
          </button>
          <button type="button" class="forecast-tab" data-tab="hourly" aria-pressed="false">
            Hourly
          </button>
        </div>
        <div class="forecast-content">
          <div class="forecast-cards daily-forecast active" id="daily-forecast" role="region" aria-label="5-day weather forecast"></div>
          <div class="forecast-cards hourly-forecast" id="hourly-forecast" role="region" aria-label="Hourly weather forecast"></div>
        </div>
      </div>
```

**Step 2: Verify HTML structure**

Open `index.html` in browser and inspect elements. Forecast section should exist but be hidden (no `.show` class yet).

**Step 3: Commit**

```bash
git add index.html
git commit -m "feat: add HTML structure for forecast section"
```

---

## Task 2: Add CSS Styling for Forecast Section

**Files:**
- Modify: `style.css:263` (after weather-details section)

**Step 1: Add forecast section base styles**

Add after the weather-details section (around line 420):

```css
/* ==========================================
   Forecast Section
   ========================================== */
.forecast-section {
  display: none;
  padding: 0 20px 24px;
}

.forecast-section.show {
  display: block;
  animation: fadeSlideIn 0.4s ease forwards;
}

/* Tab Navigation */
.forecast-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  margin-bottom: 16px;
}

.forecast-tab {
  flex: 1;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-muted);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition);
}

.forecast-tab.active {
  background: var(--color-primary);
  color: white;
}

.forecast-tab:hover:not(.active) {
  background: var(--color-accent);
}

/* Forecast Cards Container */
.forecast-content {
  position: relative;
}

.forecast-cards {
  display: none;
  gap: 12px;
  padding: 16px 0;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
}

.forecast-cards.active {
  display: flex;
}

.forecast-cards::-webkit-scrollbar {
  display: none;
}

/* Base Card Styles */
.forecast-card {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 12px;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  scroll-snap-align: start;
  transition: all var(--transition);
  cursor: default;
}

.forecast-card:hover {
  background: var(--color-accent);
  box-shadow: var(--shadow-sm);
}

/* Daily Forecast Cards */
.daily-forecast .forecast-card {
  min-width: 120px;
}

.forecast-card .day-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.forecast-card .forecast-icon {
  width: 60px;
  height: 60px;
  object-fit: contain;
}

.forecast-card .temp-range {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
}

.forecast-card .temp-high {
  color: var(--color-text);
}

.forecast-card .temp-low {
  color: var(--color-text-muted);
  font-weight: 500;
}

.forecast-card .precipitation {
  font-size: 12px;
  color: var(--color-secondary);
  display: flex;
  align-items: center;
  gap: 4px;
}

/* Hourly Forecast Cards */
.hourly-forecast .forecast-card {
  min-width: 100px;
}

.forecast-card .hour-time {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}

.forecast-card .hour-temp {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text);
}
```

**Step 2: Add responsive styles**

Add to the responsive section (around line 490):

```css
  .forecast-section.show {
    padding: 0 16px 20px;
  }

  .forecast-tabs {
    margin-bottom: 12px;
  }

  .forecast-tab {
    padding: 8px 12px;
    font-size: 13px;
  }

  .daily-forecast .forecast-card {
    min-width: 110px;
  }

  .hourly-forecast .forecast-card {
    min-width: 90px;
  }
```

**Step 3: Verify styles in browser**

Open browser DevTools, add `.show` class to `.forecast-section` manually, verify layout appears correctly.

**Step 4: Commit**

```bash
git add style.css
git commit -m "feat: add CSS styling for forecast section"
```

---

## Task 3: Add Daily Forecast Processing Function

**Files:**
- Modify: `index.js:190` (after fetchWeather function)

**Step 1: Add processDailyForecast function**

Add after the `fetchWeather()` function (around line 190):

```javascript
/**
 * Processes forecast data into daily summaries
 * @param {Array} forecastList - Array of forecast items from API
 * @returns {Array} Array of daily forecast objects
 */
function processDailyForecast(forecastList) {
  const dailyMap = new Map();

  // Group forecast items by date
  forecastList.forEach((item) => {
    const date = new Date(item.dt * 1000);
    const dateKey = date.toLocaleDateString("en-US");

    if (!dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, {
        date: date,
        temps: [],
        conditions: [],
        precipChances: [],
      });
    }

    const dayData = dailyMap.get(dateKey);
    dayData.temps.push(item.main.temp);
    dayData.conditions.push(item.weather[0].main);
    dayData.precipChances.push(item.pop || 0);
  });

  // Process each day's data
  const dailyForecasts = [];
  dailyMap.forEach((dayData, dateKey) => {
    const maxTemp = Math.round(Math.max(...dayData.temps));
    const minTemp = Math.round(Math.min(...dayData.temps));

    // Find most frequent weather condition
    const conditionCounts = {};
    dayData.conditions.forEach((condition) => {
      conditionCounts[condition] = (conditionCounts[condition] || 0) + 1;
    });
    const dominantCondition = Object.keys(conditionCounts).reduce((a, b) =>
      conditionCounts[a] > conditionCounts[b] ? a : b
    );

    // Calculate average precipitation chance
    const avgPrecip = Math.round(
      (dayData.precipChances.reduce((a, b) => a + b, 0) /
        dayData.precipChances.length) *
        100
    );

    // Format day name
    const today = new Date().toLocaleDateString("en-US");
    const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString(
      "en-US"
    );
    let dayName;
    if (dateKey === today) {
      dayName = "Today";
    } else if (dateKey === tomorrow) {
      dayName = "Tomorrow";
    } else {
      dayName = dayData.date.toLocaleDateString("en-US", { weekday: "short" });
    }

    dailyForecasts.push({
      date: dayData.date,
      dayName: dayName,
      maxTemp: maxTemp,
      minTemp: minTemp,
      condition: dominantCondition,
      icon: weatherImages[dominantCondition] || "",
      precipChance: avgPrecip,
    });
  });

  return dailyForecasts.slice(0, 5); // Return max 5 days
}
```

**Step 2: Test function in console**

Open browser console and test with mock data:

```javascript
const mockData = [
  { dt: Date.now() / 1000, main: { temp: 25 }, weather: [{ main: "Clear" }], pop: 0.1 },
  { dt: (Date.now() / 1000) + 10800, main: { temp: 28 }, weather: [{ main: "Clear" }], pop: 0.2 }
];
console.log(processDailyForecast(mockData));
```

Expected: Array with daily forecast object containing dayName, temps, condition, etc.

**Step 3: Commit**

```bash
git add index.js
git commit -m "feat: add daily forecast processing function"
```

---

## Task 4: Add Hourly Forecast Processing Function

**Files:**
- Modify: `index.js` (after processDailyForecast function)

**Step 1: Add processHourlyForecast function**

Add after `processDailyForecast()`:

```javascript
/**
 * Processes forecast data into hourly intervals
 * @param {Array} forecastList - Array of forecast items from API
 * @returns {Array} Array of hourly forecast objects (next 48 hours)
 */
function processHourlyForecast(forecastList) {
  // Take first 16 items (48 hours in 3-hour intervals)
  const hourlyData = forecastList.slice(0, 16);

  return hourlyData.map((item) => {
    const date = new Date(item.dt * 1000);
    const hour = date.getHours();
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return {
      time: `${displayHour} ${ampm}`,
      temp: Math.round(item.main.temp),
      condition: item.weather[0].main,
      icon: weatherImages[item.weather[0].main] || "",
      precipChance: Math.round((item.pop || 0) * 100),
    };
  });
}
```

**Step 2: Test function in console**

```javascript
const mockData = [
  { dt: Date.now() / 1000, main: { temp: 22 }, weather: [{ main: "Rain" }], pop: 0.6 }
];
console.log(processHourlyForecast(mockData));
```

Expected: Array with hourly forecast object containing time, temp, icon, precipChance.

**Step 3: Commit**

```bash
git add index.js
git commit -m "feat: add hourly forecast processing function"
```

---

## Task 5: Modify fetchWeather to Call Forecast API

**Files:**
- Modify: `index.js:126-190` (fetchWeather function)

**Step 1: Add forecast API call with Promise.all**

Replace the existing `fetchWeather()` function (lines 126-190) with:

```javascript
async function fetchWeather(city, lat = null, lon = null) {
  // Debounce check
  const now = Date.now();
  if (now - lastFetchTime < DEBOUNCE_DELAY) {
    return;
  }
  lastFetchTime = now;

  // Input validation
  const trimmedCity = city.trim();
  if (!trimmedCity && !lat) {
    return;
  }

  // Prevent duplicate requests
  if (isLoading) {
    return;
  }

  // Hide autocomplete when fetching
  hideAutocomplete();

  showLoading();

  try {
    // Build URLs for both current weather and forecast
    let weatherUrl, forecastUrl;
    if (lat !== null && lon !== null) {
      weatherUrl = `${API_BASE_URL}?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
      forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
    } else {
      const encodedCity = encodeURIComponent(trimmedCity);
      weatherUrl = `${API_BASE_URL}?q=${encodedCity}&units=metric&appid=${API_KEY}`;
      forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodedCity}&units=metric&appid=${API_KEY}`;
    }

    // Fetch both current weather and forecast in parallel
    const [weatherResponse, forecastResponse] = await Promise.all([
      fetch(weatherUrl),
      fetch(forecastUrl),
    ]);

    // Check for network errors
    if (!weatherResponse.ok && weatherResponse.status !== 404) {
      throw new Error(`HTTP error! status: ${weatherResponse.status}`);
    }

    const weatherData = await weatherResponse.json();

    // Handle city not found
    if (weatherData.cod === "404" || weatherData.cod === 404) {
      showError();
      return;
    }

    // Process forecast data (gracefully handle failure)
    let forecastData = null;
    if (forecastResponse.ok) {
      const forecastJson = await forecastResponse.json();
      if (forecastJson.list && forecastJson.list.length > 0) {
        forecastData = {
          daily: processDailyForecast(forecastJson.list),
          hourly: processHourlyForecast(forecastJson.list),
        };
      }
    }

    showWeather(weatherData, forecastData);
  } catch (error) {
    console.error("Error fetching weather data:", error);
    hideLoading();

    // Show user-friendly error message
    error404.querySelector("p").textContent =
      "Unable to fetch weather. Please try again.";
    showError();

    // Reset error message after showing
    setTimeout(() => {
      error404.querySelector("p").textContent = "Oops! Invalid location :/";
    }, 3000);
  }
}
```

**Step 2: Verify no syntax errors**

Open browser console, check for JavaScript errors. Function should be defined without errors.

**Step 3: Commit**

```bash
git add index.js
git commit -m "feat: add parallel forecast API call to fetchWeather"
```

---

## Task 6: Add showForecast Function and Update showWeather

**Files:**
- Modify: `index.js:96-118` (showWeather function)
- Modify: `index.js` (add showForecast function after showWeather)

**Step 1: Add forecast section element reference**

Add to the DOM element cache at the top (around line 17):

```javascript
const forecastSection = document.querySelector(".forecast-section");
const dailyForecastContainer = document.querySelector("#daily-forecast");
const hourlyForecastContainer = document.querySelector("#hourly-forecast");
```

**Step 2: Update showWeather to accept and display forecast**

Modify the `showWeather()` function signature and add forecast call at the end (around line 96):

```javascript
function showWeather(data, forecastData = null) {
  hideLoading();
  error404.classList.remove("show");

  // Get weather image from map, fallback to empty string
  const weatherCondition = data.weather[0].main;
  weatherImage.src = weatherImages[weatherCondition] || "";
  weatherImage.alt = `Weather: ${weatherCondition}`;

  // Update location name with flag
  const flag = getCountryFlag(data.sys.country);
  locationNameEl.innerHTML = `<i class="fa-solid fa-location-dot"></i> ${data.name}, ${data.sys.country} ${flag}`;

  // Update weather information
  temperatureEl.innerHTML = `${Math.round(data.main.temp)}<span>°C</span>`;
  descriptionEl.textContent = data.weather[0].description;
  humidityEl.textContent = `${data.main.humidity}%`;
  windEl.textContent = `${Math.round(data.wind.speed)} Km/h`;

  // Show weather elements with animation
  weatherBox.classList.add("show");
  weatherDetails.classList.add("show");

  // Show forecast if available
  if (forecastData) {
    showForecast(forecastData);
  } else {
    forecastSection.classList.remove("show");
  }
}
```

**Step 3: Add showForecast function**

Add after `showWeather()`:

```javascript
/**
 * Displays forecast data in the UI
 * @param {Object} forecastData - Object with daily and hourly forecast arrays
 */
function showForecast(forecastData) {
  // Clear existing forecast cards
  dailyForecastContainer.innerHTML = "";
  hourlyForecastContainer.innerHTML = "";

  // Render daily forecast cards
  forecastData.daily.forEach((day) => {
    const card = document.createElement("div");
    card.className = "forecast-card";

    const precipHtml =
      day.precipChance > 0
        ? `<div class="precipitation"><i class="fa-solid fa-droplet"></i>${day.precipChance}%</div>`
        : "";

    card.innerHTML = `
      <div class="day-name">${day.dayName}</div>
      <img src="${day.icon}" alt="${day.condition}" class="forecast-icon" loading="lazy" />
      <div class="temp-range">
        <span class="temp-high">${day.maxTemp}°</span> / <span class="temp-low">${day.minTemp}°</span>
      </div>
      ${precipHtml}
    `;

    dailyForecastContainer.appendChild(card);
  });

  // Render hourly forecast cards
  forecastData.hourly.forEach((hour) => {
    const card = document.createElement("div");
    card.className = "forecast-card";

    const precipHtml =
      hour.precipChance > 0
        ? `<div class="precipitation"><i class="fa-solid fa-droplet"></i>${hour.precipChance}%</div>`
        : "";

    card.innerHTML = `
      <div class="hour-time">${hour.time}</div>
      <img src="${hour.icon}" alt="${hour.condition}" class="forecast-icon" loading="lazy" />
      <div class="hour-temp">${hour.temp}°</div>
      ${precipHtml}
    `;

    hourlyForecastContainer.appendChild(card);
  });

  // Show forecast section
  forecastSection.classList.add("show");
}
```

**Step 4: Test in browser**

Search for a city, verify forecast section appears with daily and hourly cards populated.

**Step 5: Commit**

```bash
git add index.js
git commit -m "feat: add showForecast function and integrate with showWeather"
```

---

## Task 7: Add Tab Switching Functionality

**Files:**
- Modify: `index.js` (add tab switching at end of file)

**Step 1: Add tab switching event listeners**

Add at the end of the file (after the autocomplete event listeners, around line 415):

```javascript
// ==========================================
// FORECAST TAB SWITCHING
// ==========================================

/**
 * Handles forecast tab switching
 * @param {string} tabName - Name of tab to switch to ('daily' or 'hourly')
 */
function switchForecastTab(tabName) {
  const tabs = document.querySelectorAll(".forecast-tab");
  const forecastCards = document.querySelectorAll(".forecast-cards");

  tabs.forEach((tab) => {
    const isActive = tab.dataset.tab === tabName;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-pressed", isActive.toString());
  });

  forecastCards.forEach((cards) => {
    const isActive = cards.id === `${tabName}-forecast`;
    cards.classList.toggle("active", isActive);
  });
}

// Add click event listeners to forecast tabs
document.addEventListener("click", (event) => {
  if (event.target.classList.contains("forecast-tab")) {
    const tabName = event.target.dataset.tab;
    switchForecastTab(tabName);
  }
});
```

**Step 2: Test tab switching in browser**

Search for a city, click between "5-Day Forecast" and "Hourly" tabs. Verify content switches correctly and active states update.

**Step 3: Commit**

```bash
git add index.js
git commit -m "feat: add forecast tab switching functionality"
```

---

## Task 8: Final Testing and Verification

**Files:**
- Test: All files

**Step 1: Test complete user flow**

1. Open `index.html` in browser
2. Search for "London"
3. Verify current weather displays
4. Verify 5-day forecast displays with correct data
5. Click "Hourly" tab
6. Verify hourly forecast displays
7. Click "5-Day Forecast" tab
8. Verify it switches back

**Step 2: Test error handling**

1. Search for invalid city "asdfasdfasdf"
2. Verify error message shows
3. Verify forecast section is hidden

**Step 3: Test responsive design**

1. Open DevTools responsive mode
2. Test at 375px width (mobile)
3. Verify forecast cards scroll horizontally
4. Verify tabs display correctly

**Step 4: Test accessibility**

1. Use keyboard Tab key to navigate
2. Verify forecast tabs are keyboard accessible
3. Verify ARIA attributes are correct

**Step 5: Final commit**

```bash
git add -A
git commit -m "test: verify weather forecast feature complete"
```

---

## Success Criteria

- ✅ 5-day daily forecast displays with high/low temps, icons, precipitation
- ✅ 48-hour forecast displays in 3-hour intervals
- ✅ Tab switching works without API calls
- ✅ Forecast gracefully degrades if API fails
- ✅ Design matches existing visual style
- ✅ Responsive on mobile with horizontal scrolling
- ✅ Keyboard accessible with proper ARIA attributes
