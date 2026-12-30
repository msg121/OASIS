# Oasis Infobyte — Web Development Internship

This repository contains my web development projects completed for the **Oasis Infobyte Internship**.

## Level 2 — Task 1: Calculator Web Application

A modern, responsive, and accessible standard calculator built with pure **HTML5**, **CSS3**, and **Vanilla JavaScript** — with zero external libraries or frameworks.

### Project Structure

```text
OASIS/
├── README.md
└── calculator-project/
    ├── index.html      # Semantic HTML5 markup and accessible keypad layout
    ├── style.css       # Responsive dark-theme styling using CSS Grid
    └── script.js       # Safe Vanilla JS calculation engine & event listeners
```

### Features

- **Core Arithmetic**: Addition (`+`), subtraction (`−`), multiplication (`×`), and division (`÷`)
- **Chained Calculations**: Standard left-to-right calculator execution flow (e.g., `10 + 5 × 2 = 30`)
- **Decimal Support**: Handles decimal math cleanly with floating-point normalization (e.g., `0.1 + 0.2 = 0.3`) and prevents multiple decimals in a single operand
- **Clear & Delete**: Full reset (`AC`) and single-character deletion (`⌫`)
- **Error Handling**: Meaningful message for division by zero (`Cannot divide by zero`), overflow/invalid inputs, and smooth recovery
- **Smart Operator Handling**: Replaces consecutive pending operators instead of producing invalid expressions, and supports repeating the last operation on repeated `=`
- **Safe Implementation**: Uses pure JavaScript functions and `addEventListener()` — no inline event handlers, no `eval()`, and no `Function()`
- **Keyboard Support**: Full keyboard controls with visual key-press feedback
- **Responsive Design**: Dark navy/charcoal UI with CSS Grid layout, tabular numerals, dynamic font scaling for long numbers, and support for mobile, tablet, and desktop screens

### Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `0` – `9` | Enter digits |
| `.` | Decimal point |
| `+`, `-`, `*`, `/` | Arithmetic operators |
| `Enter` or `=` | Calculate result |
| `Backspace` | Delete last digit |
| `Escape` | Clear all (`AC`) |

### How to Run Locally

No build step, server, or backend is required:

1. Clone this repository:
   ```bash
   git clone https://github.com/msg121/OASIS.git
   ```
2. Open `calculator-project/index.html` directly in any web browser (or open it with the **Live Server** extension in VS Code).

### Tech Stack

- **HTML5** (semantic markup & ARIA accessibility attributes)
- **CSS3** (CSS Grid, Flexbox, custom properties, responsive media queries)
- **Vanilla JavaScript (ES6+)** (DOM event delegation, state management, keyboard handling)
