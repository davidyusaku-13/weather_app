# Weather Forecast Feature Design

**Date**: 2025-12-26
**Feature**: Multi-day and hourly weather forecast display

## Overview

This feature adds comprehensive weather forecasting to the existing weather app. The app will display 5-day daily forecasts and 48-hour hourly forecasts using OpenWeatherMap's free 5-day/3-hour forecast API.

## Architecture & API Integration

### API Strategy

The implementation uses OpenWeatherMap's free `/data/2.5/forecast` endpoint, which returns 40 data points in 3-hour intervals covering 5 days.

**API Call Integration**:
- Modify `fetchWeather()` to make parallel API calls with `Promise.all()`
- Fetch current weather and forecast data simultaneously
- Endpoint: `/data/2.5/forecast?q=${city}&units=metric&appid=${API_KEY}`

### Data Processing

**Daily Forecast Processing** (`processDailyForecast()`):
- Groups 3-hour intervals by date using `new Date(item.dt * 1000).toLocaleDateString()`
- Calculates for each day:
  - High/low temperatures (max/min from all intervals)
  - Dominant weather condition (most frequent condition)
  - Average precipitation probability
  - Weather icon from dominant condition
- Returns array of 5 daily forecast objects

**Hourly Forecast Processing** (`processHourlyForecast()`):
- Extracts first 16 items (48 hours of 3-hour intervals)
- Maps to simplified objects with: time, temp, icon, precipitation chance
- Formats time using `new Date(item.dt * 1000).toLocaleTimeString()`

### State Management

New state variables:
- `forecastData = null` - stores processed forecast
- `activeTab = 'daily'` - tracks active view (daily/hourly)

## Component Structure & Layout

### Forecast Container

Place `.forecast-section` below existing `.weather-details`:
- Tab navigation bar with "5-Day Forecast" and "Hourly" buttons
- Scrollable container for forecast cards

### Daily Forecast Cards

Each card (120px wide) displays:
- Day name ("Mon" or "Today")
- Weather icon (using existing image mapping)
- High/low temps ("24° / 18°")
- Precipitation chance if > 0% ("60% rain")
- Hover effect matching current `.weather-details` cards

### Hourly Forecast Cards

Each card (100px wide) displays:
- Time ("3 PM" or "15:00")
- Weather icon (smaller, ~60px)
- Temperature ("22°")
- Precipitation chance if > 0%

### Scrolling Behavior

- `display: flex` with `overflow-x: auto`
- `scroll-snap-type: x mandatory` for smooth scrolling
- Subtle fade gradients on edges when content overflows
- Hidden scrollbar on desktop for cleaner appearance

### Responsive Design

On mobile (<440px):
- Reduce card widths slightly
- Ensure touch-friendly scrolling
- Stack tab buttons if needed

## Error Handling & Edge Cases

### API Failures

- Hide forecast section if forecast API fails but current weather succeeds
- Display subtle "Forecast unavailable" message only after weather data appears
- Current weather display continues regardless of forecast errors

### Data Validation

Edge cases:
- Missing precipitation data defaults to 0%
- Incomplete days (last day may have fewer intervals)
- Invalid timestamps trigger item skip
- Empty forecast data displays "Forecast data unavailable" message

### Loading States

- Existing spinner displays for both API calls
- Loading hides when both complete or one fails
- Forecast section fades in after current weather (progressive loading)

## CSS Styling & Visual Design

### Forecast Section Container (`.forecast-section`)

- Padding: `0 20px 24px` (matches `.weather-details`)
- Margin-top: `12px`
- Animation: `fadeSlideIn` (matches existing animations)

### Tab Navigation (`.forecast-tabs`)

- Flexbox layout with 2 equal-width buttons
- Background: `var(--color-surface)`
- Border-radius: `var(--radius-md)`
- Padding: `4px` (pill-style container)
- Active tab: `background: var(--color-primary)`, `color: white`
- Inactive tabs: `color: var(--color-text-muted)`
- Transition: `var(--transition)`

### Forecast Cards Container (`.forecast-cards`)

- `display: flex`, `gap: 12px`
- `overflow-x: auto`, `scroll-snap-type: x mandatory`
- Hide scrollbar: `::-webkit-scrollbar { display: none }`
- Padding: `16px 0`

### Card Styling (`.forecast-card`)

Base styles for both daily and hourly cards:
- Background: `var(--color-surface)`
- Border-radius: `var(--radius-md)`
- Padding: `16px 12px`
- Hover: `background: var(--color-accent)` (matches weather-details)
- Box-shadow: `var(--shadow-sm)` on hover
- `scroll-snap-align: start`

## Implementation Functions

### Core Functions

1. `processDailyForecast(forecastData)` - Groups and calculates daily forecasts
2. `processHourlyForecast(forecastData)` - Extracts and formats hourly data
3. `showForecast(dailyData, hourlyData)` - Renders forecast UI
4. `switchForecastTab(tabName)` - Handles tab switching without re-fetching

### Modified Functions

- `fetchWeather()` - Adds parallel forecast API call with `Promise.all()`
- `showWeather()` - Calls `showForecast()` after displaying current weather

## Success Criteria

- Users view 5-day daily forecast with high/low temps and conditions
- Users view 48-hour forecast in 3-hour intervals
- Tab switching occurs instantly without additional API calls
- Forecast section degrades gracefully if API fails
- Design matches existing visual style and animations
- Mobile devices display responsive, touch-friendly scrolling
