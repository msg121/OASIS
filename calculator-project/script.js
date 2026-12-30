"use strict";

/* ==========================================================================
   DOM References
   ========================================================================== */

const previousOperandElement = document.getElementById("previous-operand");
const currentOperandElement = document.getElementById("current-operand");
const keypadElement = document.querySelector(".keypad");
const operatorButtons = Array.from(document.querySelectorAll("[data-operator]"));
const keyButtons = Array.from(document.querySelectorAll("[data-key]"));

/* ==========================================================================
   Constants & Calculator State
   ========================================================================== */

const MAX_INPUT_DIGITS = 16;
const OPERATOR_SYMBOLS = Object.freeze({
  "+": "+",
  "-": "\u2212",
  "*": "\u00d7",
  "/": "\u00f7"
});

const ERROR_MESSAGES = Object.freeze({
  divideByZero: "Cannot divide by zero",
  overflow: "Number too large",
  invalid: "Invalid calculation"
});

const state = {
  currentOperand: "0",
  previousOperand: "",
  operator: null,
  shouldResetCurrent: false,
  justEvaluated: false,
  lastOperator: null,
  lastRightOperand: "",
  expressionPreview: "",
  errorMessage: ""
};

/* ==========================================================================
   Safe Arithmetic & Formatting Helpers
   ========================================================================== */

/**
 * Perform arithmetic safely without eval() or Function().
 * Returns either { value: number } or { error: string }.
 */
function calculateResult(leftOperand, rightOperand, operator) {
  const left = Number(leftOperand);
  const right = Number(rightOperand);

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return { error: ERROR_MESSAGES.invalid };
  }

  let rawResult;

  switch (operator) {
    case "+":
      rawResult = left + right;
      break;
    case "-":
      rawResult = left - right;
      break;
    case "*":
      rawResult = left * right;
      break;
    case "/":
      if (right === 0) {
        return { error: ERROR_MESSAGES.divideByZero };
      }
      rawResult = left / right;
      break;
    default:
      return { error: ERROR_MESSAGES.invalid };
  }

  if (!Number.isFinite(rawResult)) {
    return { error: ERROR_MESSAGES.overflow };
  }

  // Mitigate binary floating-point artifacts (e.g., 0.1 + 0.2 -> 0.3).
  const normalized = Number.parseFloat(rawResult.toPrecision(12));
  const cleanResult = Object.is(normalized, -0) ? 0 : normalized;

  if (!Number.isFinite(cleanResult)) {
    return { error: ERROR_MESSAGES.overflow };
  }

  return { value: cleanResult };
}

/**
 * Convert a numeric value into a plain, canonical string representation
 * suitable for calculator state and display formatting.
 */
function numberToStateString(value) {
  if (!Number.isFinite(value)) {
    return "0";
  }

  if (value === 0) {
    return "0";
  }

  const absValue = Math.abs(value);
  if (absValue >= 1e12 || absValue < 1e-7) {
    return value.toExponential(8).replace(/(?:\.0+|(\.\d+?)0+)e/, "$1e");
  }

  return String(value);
}

/**
 * Format an operand string for display while preserving trailing decimals
 * and trailing fractional zeros during active user input.
 */
function formatNumberForDisplay(rawValue) {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return "";
  }

  // Already in scientific notation: leave exponent intact.
  if (/[eE]/.test(rawValue)) {
    return rawValue;
  }

  const isNegative = rawValue.startsWith("-");
  const unsigned = isNegative ? rawValue.slice(1) : rawValue;
  const [integerPart = "0", decimalPart] = unsigned.split(".");

  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const sign = isNegative ? "\u2212" : "";

  if (decimalPart !== undefined) {
    return `${sign}${formattedInteger}.${decimalPart}`;
  }

  return `${sign}${formattedInteger}`;
}

/**
 * Count the numeric digits in an input string (ignoring sign and decimal point).
 */
function countDigits(rawValue) {
  return rawValue.replace(/[^0-9]/g, "").length;
}

/* ==========================================================================
   State Actions
   ========================================================================== */

function clearAll() {
  state.currentOperand = "0";
  state.previousOperand = "";
  state.operator = null;
  state.shouldResetCurrent = false;
  state.justEvaluated = false;
  state.lastOperator = null;
  state.lastRightOperand = "";
  state.expressionPreview = "";
  state.errorMessage = "";
  updateDisplay();
}

function setError(message, previewText) {
  state.errorMessage = message;
  state.expressionPreview = previewText;
  state.previousOperand = "";
  state.operator = null;
  state.shouldResetCurrent = true;
  state.justEvaluated = false;
  state.lastOperator = null;
  state.lastRightOperand = "";
  updateDisplay();
}

function appendDigit(digit) {
  if (!/^[0-9]$/.test(digit)) {
    return;
  }

  if (state.errorMessage) {
    clearAll();
  }

  if (state.justEvaluated) {
    state.currentOperand = digit;
    state.expressionPreview = "";
    state.justEvaluated = false;
    state.lastOperator = null;
    state.lastRightOperand = "";
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  if (state.shouldResetCurrent) {
    state.currentOperand = digit;
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  if (state.currentOperand === "0") {
    state.currentOperand = digit;
    updateDisplay();
    return;
  }

  if (state.currentOperand === "-0") {
    state.currentOperand = `-${digit}`;
    updateDisplay();
    return;
  }

  if (countDigits(state.currentOperand) >= MAX_INPUT_DIGITS) {
    return;
  }

  state.currentOperand += digit;
  updateDisplay();
}

function appendDecimal() {
  if (state.errorMessage) {
    clearAll();
  }

  if (state.justEvaluated) {
    state.currentOperand = "0.";
    state.expressionPreview = "";
    state.justEvaluated = false;
    state.lastOperator = null;
    state.lastRightOperand = "";
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  if (state.shouldResetCurrent) {
    state.currentOperand = "0.";
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  // Prevent multiple decimal points in the same number.
  if (state.currentOperand.includes(".") || /[eE]/.test(state.currentOperand)) {
    return;
  }

  state.currentOperand += ".";
  updateDisplay();
}

function deleteLastCharacter() {
  if (state.errorMessage) {
    clearAll();
    return;
  }

  // Do not edit the previous operand while waiting for the next number.
  if (state.shouldResetCurrent && state.operator !== null) {
    return;
  }

  if (state.justEvaluated) {
    state.expressionPreview = "";
    state.justEvaluated = false;
    state.lastOperator = null;
    state.lastRightOperand = "";
  }

  if (/[eE]/.test(state.currentOperand)) {
    state.currentOperand = "0";
    updateDisplay();
    return;
  }

  const trimmed = state.currentOperand.slice(0, -1);
  if (trimmed === "" || trimmed === "-") {
    state.currentOperand = "0";
  } else {
    state.currentOperand = trimmed;
  }

  updateDisplay();
}

function selectOperator(nextOperator) {
  if (!Object.prototype.hasOwnProperty.call(OPERATOR_SYMBOLS, nextOperator)) {
    return;
  }

  // Ignore operator input until an error is cleared or replaced by a number.
  if (state.errorMessage) {
    return;
  }

  // Normalize trailing decimal point (e.g., "12." -> "12").
  const normalizedCurrent = state.currentOperand.replace(/\.$/, "") || "0";

  // Prevent invalid consecutive operators by replacing the pending operator.
  if (state.operator !== null && state.shouldResetCurrent) {
    state.operator = nextOperator;
    updateDisplay();
    return;
  }

  // Chained calculation (immediate execution left-to-right): e.g., 10 + 5 * 2.
  if (state.operator !== null && !state.shouldResetCurrent) {
    const result = calculateResult(state.previousOperand, normalizedCurrent, state.operator);
    const preview = `${formatNumberForDisplay(state.previousOperand)} ${OPERATOR_SYMBOLS[state.operator]} ${formatNumberForDisplay(normalizedCurrent)} =`;

    if (result.error) {
      setError(result.error, preview);
      return;
    }

    const resultString = numberToStateString(result.value);
    state.currentOperand = resultString;
    state.previousOperand = resultString;
  } else {
    state.previousOperand = normalizedCurrent;
    state.currentOperand = normalizedCurrent;
  }

  state.operator = nextOperator;
  state.shouldResetCurrent = true;
  state.justEvaluated = false;
  state.expressionPreview = "";
  updateDisplay();
}

function evaluate() {
  if (state.errorMessage) {
    return;
  }

  let leftOperand;
  let rightOperand;
  let activeOperator;

  if (state.operator !== null) {
    leftOperand = state.previousOperand;
    rightOperand = state.shouldResetCurrent
      ? state.previousOperand
      : (state.currentOperand.replace(/\.$/, "") || "0");
    activeOperator = state.operator;
  } else if (state.justEvaluated && state.lastOperator !== null) {
    // Allow repeated "=" presses to repeat the most recent operation.
    leftOperand = state.currentOperand;
    rightOperand = state.lastRightOperand;
    activeOperator = state.lastOperator;
  } else {
    return;
  }

  const symbol = OPERATOR_SYMBOLS[activeOperator];
  const preview = `${formatNumberForDisplay(leftOperand)} ${symbol} ${formatNumberForDisplay(rightOperand)} =`;
  const result = calculateResult(leftOperand, rightOperand, activeOperator);

  if (result.error) {
    setError(result.error, preview);
    return;
  }

  state.currentOperand = numberToStateString(result.value);
  state.previousOperand = "";
  state.operator = null;
  state.shouldResetCurrent = false;
  state.justEvaluated = true;
  state.lastOperator = activeOperator;
  state.lastRightOperand = rightOperand;
  state.expressionPreview = preview;
  updateDisplay();
}

/* ==========================================================================
   Display Rendering & Visual Feedback
   ========================================================================== */

function applyResponsiveFontClass(displayText, isError) {
  currentOperandElement.classList.remove("is-compact", "is-small", "is-tiny", "is-error");

  if (isError) {
    currentOperandElement.classList.add("is-error");
    return;
  }

  const length = displayText.length;
  if (length > 18) {
    currentOperandElement.classList.add("is-tiny");
  } else if (length > 13) {
    currentOperandElement.classList.add("is-small");
  } else if (length > 9) {
    currentOperandElement.classList.add("is-compact");
  }
}

function updateActiveOperatorButtons() {
  for (const button of operatorButtons) {
    const isActive =
      button.dataset.operator === state.operator &&
      state.shouldResetCurrent &&
      !state.errorMessage;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  }
}

function updateDisplay() {
  if (state.errorMessage) {
    previousOperandElement.textContent = state.expressionPreview;
    currentOperandElement.textContent = state.errorMessage;
    applyResponsiveFontClass(state.errorMessage, true);
    updateActiveOperatorButtons();
    return;
  }

  if (state.operator !== null) {
    previousOperandElement.textContent = `${formatNumberForDisplay(state.previousOperand)} ${OPERATOR_SYMBOLS[state.operator]}`;
  } else {
    previousOperandElement.textContent = state.expressionPreview;
  }

  const formattedCurrent = formatNumberForDisplay(state.currentOperand);
  currentOperandElement.textContent = formattedCurrent;
  applyResponsiveFontClass(formattedCurrent, false);
  updateActiveOperatorButtons();
}

function flashKeyButton(keyValue) {
  const normalizedKey = keyValue === "=" ? "Enter" : keyValue;
  const matchingButton = keyButtons.find((button) => button.dataset.key === normalizedKey);
  if (!matchingButton) {
    return;
  }

  matchingButton.classList.add("is-pressed");
  window.setTimeout(() => {
    matchingButton.classList.remove("is-pressed");
  }, 110);
}

/* ==========================================================================
   Event Listeners
   ========================================================================== */

keypadElement.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || !keypadElement.contains(button)) {
    return;
  }

  const { number, operator, action } = button.dataset;

  if (number !== undefined) {
    appendDigit(number);
  } else if (operator !== undefined) {
    selectOperator(operator);
  } else if (action === "decimal") {
    appendDecimal();
  } else if (action === "clear") {
    clearAll();
  } else if (action === "delete") {
    deleteLastCharacter();
  } else if (action === "equals") {
    evaluate();
  }
});

document.addEventListener("keydown", (event) => {
  // Ignore browser/system shortcuts such as Ctrl+C or Alt+Tab.
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  const { key } = event;

  if (/^[0-9]$/.test(key)) {
    appendDigit(key);
    flashKeyButton(key);
  } else if (key === ".") {
    appendDecimal();
    flashKeyButton(key);
  } else if (key === "+" || key === "-" || key === "*" || key === "/") {
    event.preventDefault();
    selectOperator(key);
    flashKeyButton(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    evaluate();
    flashKeyButton(key);
  } else if (key === "Backspace") {
    event.preventDefault();
    deleteLastCharacter();
    flashKeyButton(key);
  } else if (key === "Escape") {
    event.preventDefault();
    clearAll();
    flashKeyButton(key);
  }
});

// Initialize screen state on load.
updateDisplay();
