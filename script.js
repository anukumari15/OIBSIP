/**
 * Temperature Converter – Vanilla JavaScript (ES6+)
 * Handles input validation, mathematical conversions across Celsius,
 * Fahrenheit, and Kelvin, floating-point precision formatting, and accessible UI state.
 */

'use strict';

/**
 * Unit metadata and physical absolute zero lower bounds.
 */
export const UNIT_CONFIG = Object.freeze({
  celsius: {
    name: 'Celsius',
    symbol: '°C',
    min: -273.15,
    belowMinError: 'Temperature cannot be below absolute zero (-273.15 °C).',
  },
  fahrenheit: {
    name: 'Fahrenheit',
    symbol: '°F',
    min: -459.67,
    belowMinError: 'Temperature cannot be below absolute zero (-459.67 °F).',
  },
  kelvin: {
    name: 'Kelvin',
    symbol: 'K',
    min: 0,
    belowMinError: 'Kelvin temperature cannot be below absolute zero (0 K).',
  },
});

/**
 * Strict decimal numeric pattern:
 * Accepts optional +/- sign, integers, and decimal numbers (e.g. "25", "-40", "273.15", ".5").
 * Rejects alphabetic text, spaces inside numbers, multiple dots, hex, scientific notation, NaN, Infinity.
 */
const NUMERIC_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

/**
 * Validates raw user temperature input against the selected unit.
 *
 * @param {string} rawInput - The raw string entered by the user.
 * @param {'celsius' | 'fahrenheit' | 'kelvin'} unit - The selected input unit.
 * @returns {{ valid: true, value: number } | { valid: false, error: string }}
 */
export function validateTemperature(rawInput, unit) {
  const trimmed = typeof rawInput === 'string' ? rawInput.trim() : '';

  if (trimmed === '') {
    return {
      valid: false,
      error: 'Please enter a temperature value.',
    };
  }

  if (!NUMERIC_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Please enter a valid numeric temperature.',
    };
  }

  const parsedValue = Number(trimmed);

  if (!Number.isFinite(parsedValue)) {
    return {
      valid: false,
      error: 'Please enter a valid numeric temperature.',
    };
  }

  const unitInfo = UNIT_CONFIG[unit] || UNIT_CONFIG.celsius;

  if (parsedValue < unitInfo.min) {
    return {
      valid: false,
      error: unitInfo.belowMinError,
    };
  }

  return {
    valid: true,
    value: parsedValue,
  };
}

/**
 * Converts a validated temperature value into Celsius, Fahrenheit, and Kelvin
 * using exact thermodynamic conversion formulas.
 *
 * @param {number} value - Validated numeric temperature.
 * @param {'celsius' | 'fahrenheit' | 'kelvin'} unit - Original input unit.
 * @returns {{ celsius: number, fahrenheit: number, kelvin: number }}
 */
export function convertTemperature(value, unit) {
  let celsius;
  let fahrenheit;
  let kelvin;

  switch (unit) {
    case 'celsius':
      celsius = value;
      fahrenheit = (value * 9) / 5 + 32;
      kelvin = value + 273.15;
      break;

    case 'fahrenheit':
      celsius = ((value - 32) * 5) / 9;
      fahrenheit = value;
      kelvin = ((value - 32) * 5) / 9 + 273.15;
      break;

    case 'kelvin':
      celsius = value - 273.15;
      fahrenheit = ((value - 273.15) * 9) / 5 + 32;
      kelvin = value;
      break;

    default:
      throw new Error(`Unsupported temperature unit: ${unit}`);
  }

  return { celsius, fahrenheit, kelvin };
}

/**
 * Formats a numeric temperature to up to two decimal places, handling floating-point
 * precision artifacts, eliminating negative zero (-0), and stripping unnecessary trailing zeros.
 *
 * @param {number} value - Temperature value to format.
 * @returns {string}
 */
export function formatTemperature(value) {
  if (!Number.isFinite(value)) {
    return '0';
  }

  // Symmetric rounding to 2 decimal places avoids floating-point bias
  const sign = value < 0 ? -1 : 1;
  const rounded = (sign * Math.round((Math.abs(value) + Number.EPSILON) * 100)) / 100;

  // Normalize negative zero or near-zero floating point artifacts
  const normalized = Math.abs(rounded) < 1e-10 ? 0 : rounded;

  if (Math.abs(normalized) >= 1e15) {
    return normalized.toPrecision(6);
  }

  // Strip unnecessary trailing zeros (e.g., 77.00 -> "77", 98.60 -> "98.6", 298.15 -> "298.15")
  return Number(normalized.toFixed(2)).toString();
}

/**
 * Initializes all DOM event listeners and interactive behaviors.
 */
function initTemperatureConverter() {
  const form = document.getElementById('converter-form');
  const temperatureInput = document.getElementById('temperature-input');
  const unitSelect = document.getElementById('unit-select');
  const inputUnitAffix = document.getElementById('input-unit-affix');
  const resetBtn = document.getElementById('reset-btn');
  const validationBanner = document.getElementById('validation-message');
  const validationText = document.getElementById('validation-text');
  const resultsSection = document.getElementById('results-section');
  const sourceSummary = document.getElementById('source-summary');

  const resultOutputs = {
    celsius: document.getElementById('result-celsius'),
    fahrenheit: document.getElementById('result-fahrenheit'),
    kelvin: document.getElementById('result-kelvin'),
  };

  const resultMetaLabels = {
    celsius: document.getElementById('meta-celsius'),
    fahrenheit: document.getElementById('meta-fahrenheit'),
    kelvin: document.getElementById('meta-kelvin'),
  };

  const resultCards = Array.from(document.querySelectorAll('.result-card'));

  if (!form || !temperatureInput || !unitSelect) {
    return;
  }

  /**
   * Displays a validation error and hides any stale results.
   * @param {string} message
   */
  function showError(message) {
    validationText.textContent = message;
    validationBanner.hidden = false;
    temperatureInput.setAttribute('aria-invalid', 'true');
    hideResults();
  }

  /**
   * Clears the validation error state.
   */
  function clearError() {
    validationText.textContent = '';
    validationBanner.hidden = true;
    temperatureInput.setAttribute('aria-invalid', 'false');
  }

  /**
   * Hides and clears the conversion results display.
   */
  function hideResults() {
    resultsSection.hidden = true;
    sourceSummary.textContent = '';

    for (const unit of Object.keys(resultOutputs)) {
      resultOutputs[unit].textContent = '';
      resultMetaLabels[unit].textContent = '';
    }

    for (const card of resultCards) {
      card.classList.remove('is-original', 'is-revealing');
    }
  }

  /**
   * Renders all three converted temperature values and highlights the original input unit.
   *
   * @param {number} originalValue
   * @param {'celsius' | 'fahrenheit' | 'kelvin'} selectedUnit
   * @param {{ celsius: number, fahrenheit: number, kelvin: number }} converted
   */
  function renderResults(originalValue, selectedUnit, converted) {
    const unitInfo = UNIT_CONFIG[selectedUnit];
    const formattedOriginal = formatTemperature(originalValue);

    sourceSummary.textContent = `Original input: ${formattedOriginal} ${unitInfo.symbol} (${unitInfo.name})`;

    for (const unit of ['celsius', 'fahrenheit', 'kelvin']) {
      resultOutputs[unit].textContent = formatTemperature(converted[unit]);
      resultMetaLabels[unit].textContent =
        unit === selectedUnit ? 'Original input' : 'Converted value';
    }

    resultsSection.hidden = false;

    // Trigger smooth staggered reveal transition on every conversion
    for (const card of resultCards) {
      const cardUnit = card.dataset.unit;
      card.classList.toggle('is-original', cardUnit === selectedUnit);
      card.classList.remove('is-revealing');
      // Force reflow so animation replays cleanly on consecutive conversions
      void card.offsetWidth;
      card.classList.add('is-revealing');
    }
  }

  /**
   * Synchronizes the unit symbol indicator inside the numeric input field.
   */
  function updateUnitAffix() {
    const selectedUnit = unitSelect.value;
    const unitInfo = UNIT_CONFIG[selectedUnit] || UNIT_CONFIG.celsius;
    inputUnitAffix.textContent = unitInfo.symbol;
  }

  /**
   * Handles conversion submission (Convert button click or Enter key press).
   * @param {SubmitEvent} event
   */
  function handleConvert(event) {
    event.preventDefault();

    const selectedUnit = unitSelect.value;
    const validation = validateTemperature(temperatureInput.value, selectedUnit);

    if (!validation.valid) {
      showError(validation.error);
      temperatureInput.focus();
      return;
    }

    clearError();
    const converted = convertTemperature(validation.value, selectedUnit);
    renderResults(validation.value, selectedUnit, converted);
  }

  /**
   * Handles live input updates:
   * - Automatically clears the error banner once the user corrects the input.
   * - Clears stale results immediately if the input becomes invalid.
   */
  function handleInputChange() {
    const rawValue = temperatureInput.value;
    const selectedUnit = unitSelect.value;
    const validation = validateTemperature(rawValue, selectedUnit);

    if (!validationBanner.hidden) {
      // Clear error when input becomes valid or user clears field to re-enter
      if (validation.valid || rawValue.trim() === '') {
        clearError();
      }
    }

    if (!resultsSection.hidden && !validation.valid) {
      hideResults();
    }
  }

  /**
   * Handles unit dropdown changes:
   * - Updates the input unit symbol affix.
   * - Clears error if the current input is valid under the newly chosen unit.
   * - Clears stale results if the current input is invalid under the new unit.
   */
  function handleUnitChange() {
    updateUnitAffix();

    const rawValue = temperatureInput.value;
    const selectedUnit = unitSelect.value;
    const validation = validateTemperature(rawValue, selectedUnit);

    if (!validationBanner.hidden && validation.valid) {
      clearError();
    }

    if (!resultsSection.hidden && !validation.valid) {
      hideResults();
    }
  }

  /**
   * Resets the entire converter back to its clean default state.
   */
  function handleReset() {
    temperatureInput.value = '';
    unitSelect.value = 'celsius';
    updateUnitAffix();
    clearError();
    hideResults();
    temperatureInput.focus();
  }

  // Bind event listeners (no inline HTML handlers)
  form.addEventListener('submit', handleConvert);
  temperatureInput.addEventListener('input', handleInputChange);
  unitSelect.addEventListener('change', handleUnitChange);
  resetBtn.addEventListener('click', handleReset);

  // Initialize unit indicator on load
  updateUnitAffix();
}

// Run DOM initialization only in a browser environment
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTemperatureConverter);
  } else {
    initTemperatureConverter();
  }
}
