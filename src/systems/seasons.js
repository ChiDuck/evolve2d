// Pure JS canonical Seasons, Calendar, Weather, and Lunar Cycle system.
// Ported from pmotschmann/Evolve (src/seasons.js & src/main.js). Zero DOM/Preact imports.
import { hasTrait, getTraitVars } from './traits.js';

const SEASON_KEYS = ['season_spring', 'season_summer', 'season_autumn', 'season_winter'];
const TEMP_KEYS = ['cold', 'moderate', 'hot'];

function rollInt(rng, max) {
    return Math.floor(rng() * max);
}

/**
 * Advances `state.city.calendar` by one day (day, year, season, moon, and 1/5 weather roll).
 * Does nothing while `calendar.day === 0` (pre-Sundial).
 */
export function advanceCalendarDay(state, rng = Math.random) {
    const calendar = state?.city?.calendar;
    if (!calendar || !(calendar.day > 0)) return calendar;

    calendar.day += 1;
    if (state.stats) {
        state.stats.days = (state.stats.days || 0) + 1;
    }

    const orbit = calendar.orbit || 365;
    if (calendar.day > orbit) {
        calendar.day = 1;
        calendar.year = (calendar.year || 0) + 1;
    }

    const seasonLength = Math.round(orbit / 4);
    if (calendar.day <= seasonLength) {
        calendar.season = 0;
    } else if (calendar.day <= seasonLength * 2) {
        calendar.season = 1;
    } else if (calendar.day <= seasonLength * 3) {
        calendar.season = 2;
    } else {
        calendar.season = 3;
    }

    const isRetrograde = Boolean(state.city?.ptrait?.includes('retrograde'));
    if (isRetrograde) {
        calendar.moon = (calendar.moon ?? 0) - 1;
        if (calendar.moon < 0) calendar.moon = 27;
    } else {
        calendar.moon = (calendar.moon ?? 0) + 1;
        if (calendar.moon > 27) calendar.moon = 0;
    }

    // 1/5 daily chance of weather shift
    if (rollInt(rng, 5) === 0) {
        let tempRoll = rollInt(rng, 3); // 0 cold, 1 moderate, 2 hot
        let skyRoll = rollInt(rng, 5); // 0 precip, 1..2 cloudy, 3..4 sunny
        let windRoll = rollInt(rng, 3); // 0 windy, 1..2 calm

        // Season biases (1/3 chance when applicable)
        if (calendar.season === 0 && skyRoll > 0 && rollInt(rng, 3) === 0) {
            skyRoll -= 1;
        } else if (calendar.season === 1 && tempRoll < 2 && rollInt(rng, 3) === 0) {
            tempRoll += 1;
        } else if (calendar.season === 2 && windRoll > 0 && rollInt(rng, 3) === 0) {
            windRoll -= 1;
        } else if (calendar.season === 3 && tempRoll > 0 && rollInt(rng, 3) === 0) {
            tempRoll -= 1;
        }

        // Clamp temperature by season
        let temp = Math.max(0, Math.min(2, tempRoll));
        if (calendar.season === 1 && temp < 1) temp = 1;
        if (calendar.season === 3 && temp > 1) temp = 1;

        calendar.temp = temp;
        calendar.weather = skyRoll === 0 ? 0 : skyRoll <= 2 ? 1 : 2;
        calendar.wind = windRoll === 0 ? 1 : 0;
    }

    return calendar;
}

/**
 * Returns canonical seasonal food and morale modifiers for the current calendar and species traits.
 */
export function getSeasonModifiers(state) {
    const calendar = state?.city?.calendar || {};
    const season = calendar.season ?? 0;
    const weather = calendar.weather ?? 2;
    const temp = calendar.temp ?? 1;
    const wind = calendar.wind ?? 0;
    const moon = calendar.moon ?? 0;
    const year = calendar.year ?? 0;

    let foodMultiplier = 1.0;
    if (temp === 0 && weather === 0) {
        foodMultiplier = 0.7;
    } else if (temp === 0 && weather !== 0) {
        foodMultiplier = 0.85;
    } else if (weather === 2) {
        foodMultiplier = 1.1;
    }

    let seasonMorale = 0;
    if (season === 0 && year > 0) {
        seasonMorale = 5;
    } else if (season === 3) {
        seasonMorale = hasTrait(state, 'leathery') ? -getTraitVars(state, 'leathery')[0] : -5;
    }

    let weatherMorale = 0;
    if (weather === 0 && temp > 0) {
        if (wind === 1) {
            if (hasTrait(state, 'skittish')) {
                weatherMorale = -getTraitVars(state, 'skittish')[0];
            } else if (hasTrait(state, 'leathery')) {
                weatherMorale = -getTraitVars(state, 'leathery')[0];
            } else {
                weatherMorale = -5;
            }
        } else {
            weatherMorale = hasTrait(state, 'leathery') ? 0 : -2;
        }
    } else if (weather === 2) {
        if (hasTrait(state, 'nyctophilia')) {
            weatherMorale = -getTraitVars(state, 'nyctophilia')[0];
        } else if ((wind === 0 && temp < 2) || (wind === 1 && temp === 2)) {
            weatherMorale = 2;
        }
    } else if (weather === 1 && hasTrait(state, 'nyctophilia')) {
        weatherMorale = getTraitVars(state, 'nyctophilia')[1];
    }

    return {
        foodMultiplier,
        weatherMorale,
        seasonMorale,
        temp,
        weather,
        wind,
        season,
        moon,
    };
}

export function getSeasonNameKey(season) {
    return SEASON_KEYS[season] || SEASON_KEYS[0];
}

export function getTempNameKey(calendar) {
    const temp = calendar?.temp ?? 1;
    return TEMP_KEYS[temp] || 'moderate';
}

export function getWeatherNameKey(calendar) {
    const weather = calendar?.weather ?? 2;
    const temp = calendar?.temp ?? 1;
    const wind = calendar?.wind ?? 0;

    if (weather === 0) {
        if (temp === 0) {
            return wind === 1 ? 'snowstorm' : 'snow';
        }
        return wind === 1 ? 'thunderstorm' : 'rain';
    }
    if (weather === 1) {
        return wind === 1 ? 'cloudy_windy' : 'cloudy';
    }
    return wind === 1 ? 'sunny_windy' : 'sunny';
}

export function getMoonNameKey(calendar) {
    const moon = calendar?.moon ?? 0;
    if (moon === 0) return 'moon1';
    if (moon >= 1 && moon <= 6) return 'moon2';
    if (moon === 7) return 'moon3';
    if (moon >= 8 && moon <= 13) return 'moon4';
    if (moon === 14) return 'moon5';
    if (moon >= 15 && moon <= 20) return 'moon6';
    if (moon === 21) return 'moon7';
    if (moon >= 22 && moon <= 27) return 'moon8';
    return 'moon1';
}
