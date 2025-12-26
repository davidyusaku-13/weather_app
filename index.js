// DOM Elements - cached for performance
const container = document.querySelector(".container");
const searchForm = document.querySelector(".search-box");
const inputField = document.querySelector("#city-input");
const weatherBox = document.querySelector(".weather-box");
const weatherDetails = document.querySelector(".weather-details");
const error404 = document.querySelector(".not-found");
const loadingEl = document.querySelector(".loading");
const autocompleteList = document.querySelector("#autocomplete-list");

// Weather display elements - cached outside fetch function
const weatherImage = document.querySelector(".weather-box img");
const temperatureEl = document.querySelector(".weather-box .temperature");
const descriptionEl = document.querySelector(".weather-box .description");
const humidityEl = document.querySelector(".weather-details .humidity span");
const windEl = document.querySelector(".weather-details .wind span");
const locationNameEl = document.querySelector(".weather-box .location-name");
const forecastSection = document.querySelector(".forecast-section");
const dailyForecastContainer = document.querySelector("#daily-forecast");
const hourlyForecastContainer = document.querySelector("#hourly-forecast");
const forecastTabs = document.querySelectorAll(".forecast-tab");
const forecastCardsContainers = document.querySelectorAll(".forecast-cards");

// Weather condition to image mapping
const weatherImages = {
  Clear: "images/clear.png",
  Rain: "images/rain.png",
  Snow: "images/snow.png",
  Clouds: "images/cloud.png",
  Haze: "images/mist.png",
  Mist: "images/mist.png",
  Fog: "images/mist.png",
  Drizzle: "images/rain.png",
  Thunderstorm: "images/rain.png",
};

// Country code to flag emoji converter
function getCountryFlag(countryCode) {
  if (!countryCode) return "🌍";
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

// API Configuration
// ⚠️ WARNING: API keys should not be in client-side code!
// In production, use a backend proxy or serverless function.
// For demo purposes only:
const API_KEY = "242e15ebf8386a76ab84fd470a8a1551";
const API_BASE_URL = "https://api.openweathermap.org/data/2.5/weather";
const GEO_API_URL = "https://api.openweathermap.org/geo/1.0/direct";
const FORECAST_API_URL = "https://api.openweathermap.org/data/2.5/forecast";

// State management
let isLoading = false;
let lastFetchTime = 0;
const DEBOUNCE_DELAY = 300; // Prevent rapid API calls

// Autocomplete state
let autocompleteTimeout = null;
let currentSuggestions = [];
let highlightedIndex = -1;
const AUTOCOMPLETE_DEBOUNCE = 300;

/**
 * Shows the loading state
 */
function showLoading() {
  isLoading = true;
  loadingEl.classList.add("active");
  loadingEl.setAttribute("aria-busy", "true");
  weatherBox.classList.remove("show");
  weatherDetails.classList.remove("show");
  error404.classList.remove("show");
}

/**
 * Hides the loading state
 */
function hideLoading() {
  isLoading = false;
  loadingEl.classList.remove("active");
  loadingEl.setAttribute("aria-busy", "false");
}

/**
 * Shows the error state for invalid locations
 */
function showError() {
  hideLoading();
  weatherBox.classList.remove("show");
  weatherDetails.classList.remove("show");
  error404.classList.add("show");
}

/**
 * Shows the weather data
 * @param {Object} data - Weather data from API
 * @param {Object} forecastData - Optional forecast data with daily and hourly arrays
 */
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

/**
 * Fetches weather data for a given city
 * @param {string} city - City name to fetch weather for
 * @param {number} lat - Optional latitude for precise location
 * @param {number} lon - Optional longitude for precise location
 */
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
      forecastUrl = `${FORECAST_API_URL}?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
    } else {
      const encodedCity = encodeURIComponent(trimmedCity);
      weatherUrl = `${API_BASE_URL}?q=${encodedCity}&units=metric&appid=${API_KEY}`;
      forecastUrl = `${FORECAST_API_URL}?q=${encodedCity}&units=metric&appid=${API_KEY}`;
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
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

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
    const conditionKeys = Object.keys(conditionCounts);
    const dominantCondition = conditionKeys.length > 0
      ? conditionKeys.reduce((a, b) => conditionCounts[a] > conditionCounts[b] ? a : b)
      : 'Clear'; // default fallback

    // Calculate average precipitation chance
    const avgPrecip = Math.round(
      (dayData.precipChances.reduce((a, b) => a + b, 0) /
        dayData.precipChances.length) *
        100
    );

    // Format day name
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const tomorrowDate = new Date(Date.now() + 86400000);
    const tomorrow = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;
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

/**
 * Handles form submission
 * @param {Event} event - Form submit event
 */
function handleSubmit(event) {
  event.preventDefault();
  fetchWeather(inputField.value);
}

// Event Listeners
searchForm.addEventListener("submit", handleSubmit);

// ==========================================
// AUTOCOMPLETE FUNCTIONALITY
// ==========================================

/**
 * Fetches city suggestions from Geocoding API
 * @param {string} query - Search query
 */
async function fetchCitySuggestions(query) {
  const trimmedQuery = query.trim();
  if (trimmedQuery.length < 2) {
    hideAutocomplete();
    return;
  }

  try {
    const encodedQuery = encodeURIComponent(trimmedQuery);
    const url = `${GEO_API_URL}?q=${encodedQuery}&limit=5&appid=${API_KEY}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    currentSuggestions = data;
    displaySuggestions(data);
  } catch (error) {
    console.error("Error fetching city suggestions:", error);
    hideAutocomplete();
  }
}

/**
 * Displays autocomplete suggestions
 * @param {Array} suggestions - Array of city data from Geocoding API
 */
function displaySuggestions(suggestions) {
  autocompleteList.innerHTML = "";
  highlightedIndex = -1;

  if (suggestions.length === 0) {
    autocompleteList.innerHTML = `
      <li class="no-results">
        <i class="fa-solid fa-magnifying-glass"></i>
        <span>No cities found</span>
      </li>
    `;
    showAutocomplete();
    return;
  }

  suggestions.forEach((city, index) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", "false");
    li.setAttribute("data-index", index);

    // Build location string with state and country
    const locationParts = [];
    if (city.state) locationParts.push(city.state);
    if (city.country) locationParts.push(city.country);

    // Get country flag emoji
    const flag = getCountryFlag(city.country);

    li.innerHTML = `
      <span class="city-flag">${flag}</span>
      <div class="city-info">
        <div class="city-name">${city.name}</div>
        <div class="city-details"><i class="fa-solid fa-location-dot"></i>${locationParts.join(
          ", "
        )}</div>
      </div>
    `;

    li.addEventListener("click", () => selectSuggestion(index));
    li.addEventListener("mouseenter", () => highlightSuggestion(index));

    autocompleteList.appendChild(li);
  });

  showAutocomplete();
}

/**
 * Shows the autocomplete dropdown
 */
function showAutocomplete() {
  autocompleteList.classList.add("active");
  inputField.setAttribute("aria-expanded", "true");
}

/**
 * Hides the autocomplete dropdown
 */
function hideAutocomplete() {
  autocompleteList.classList.remove("active");
  inputField.setAttribute("aria-expanded", "false");
  highlightedIndex = -1;
  currentSuggestions = [];
}

/**
 * Highlights a suggestion at the given index
 * @param {number} index - Index to highlight
 */
function highlightSuggestion(index) {
  const items = autocompleteList.querySelectorAll("li[role='option']");

  items.forEach((item, i) => {
    if (i === index) {
      item.classList.add("highlighted");
      item.setAttribute("aria-selected", "true");
    } else {
      item.classList.remove("highlighted");
      item.setAttribute("aria-selected", "false");
    }
  });

  highlightedIndex = index;
}

/**
 * Selects a suggestion and fetches weather
 * @param {number} index - Index of selected suggestion
 */
function selectSuggestion(index) {
  const city = currentSuggestions[index];
  if (!city) return;

  // Build display name
  const displayParts = [city.name];
  if (city.state) displayParts.push(city.state);
  if (city.country) displayParts.push(city.country);

  inputField.value = displayParts.join(", ");
  hideAutocomplete();

  // Fetch weather using coordinates for accuracy
  fetchWeather(city.name, city.lat, city.lon);
}

/**
 * Handles keyboard navigation in autocomplete
 * @param {KeyboardEvent} event
 */
function handleAutocompleteKeydown(event) {
  const items = autocompleteList.querySelectorAll("li[role='option']");
  const isOpen = autocompleteList.classList.contains("active");

  if (!isOpen || items.length === 0) return;

  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      highlightSuggestion(
        highlightedIndex < items.length - 1 ? highlightedIndex + 1 : 0
      );
      break;

    case "ArrowUp":
      event.preventDefault();
      highlightSuggestion(
        highlightedIndex > 0 ? highlightedIndex - 1 : items.length - 1
      );
      break;

    case "Enter":
      if (highlightedIndex >= 0) {
        event.preventDefault();
        selectSuggestion(highlightedIndex);
      }
      break;

    case "Escape":
      hideAutocomplete();
      break;
  }
}

/**
 * Handles input changes with debounce
 */
function handleInput() {
  // Clear previous timeout
  if (autocompleteTimeout) {
    clearTimeout(autocompleteTimeout);
  }

  // Debounce the API call
  autocompleteTimeout = setTimeout(() => {
    fetchCitySuggestions(inputField.value);
  }, AUTOCOMPLETE_DEBOUNCE);
}

// Autocomplete Event Listeners
inputField.addEventListener("input", handleInput);
inputField.addEventListener("keydown", handleAutocompleteKeydown);

// Close autocomplete when clicking outside
document.addEventListener("click", (event) => {
  if (!searchForm.contains(event.target)) {
    hideAutocomplete();
  }
});

// Close autocomplete on blur (with delay to allow click on suggestions)
inputField.addEventListener("blur", () => {
  setTimeout(hideAutocomplete, 200);
});

// ==========================================
// FORECAST TAB SWITCHING
// ==========================================

/**
 * Handles forecast tab switching
 * @param {string} tabName - Name of tab to switch to ('daily' or 'hourly')
 */
function switchForecastTab(tabName) {
  // Validate input
  if (!tabName || (tabName !== 'daily' && tabName !== 'hourly')) {
    console.warn(`Invalid tab name: ${tabName}. Expected 'daily' or 'hourly'.`);
    return;
  }

  forecastTabs.forEach((tab) => {
    const isActive = tab.dataset.tab === tabName;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-pressed", isActive.toString());
  });

  forecastCardsContainers.forEach((cards) => {
    const isActive = cards.id === `${tabName}-forecast`;
    cards.classList.toggle("active", isActive);
  });
}

// Add click event listeners to forecast tabs
// Using event delegation for efficiency and future-proofing
document.addEventListener("click", (event) => {
  if (event.target.classList.contains("forecast-tab")) {
    const tabName = event.target.dataset.tab;
    if (tabName) {
      switchForecastTab(tabName);
    }
  }
});
