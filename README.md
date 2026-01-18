# 🌍 Lat Long Distance Calculator

A modern, web-based geodesy calculator for computing distances, bearings, midpoints, and more between latitude/longitude coordinates.

**[Live Demo](https://sounny.github.io/latlongdist)** · **[Learn Geodesy](https://sounny.github.io/latlongdist/learn.html)**

---

## ✨ Features

### 📐 Calculators

| Calculator       | Description                                           |
| ---------------- | ----------------------------------------------------- |
| **Distance**     | Great-circle distance using the Haversine formula     |
| **Bearing**      | Initial and final bearings with compass visualization |
| **Destination**  | Find endpoint given start, bearing, and distance      |
| **Midpoint**     | Intermediate points along a great circle path         |
| **Intersection** | Where two great circle paths cross                    |
| **Rhumb Line**   | Constant-bearing (loxodrome) calculations             |

### 🎯 Key Features

- **Multiple Input Formats**: Accepts both decimal degrees (51.5072) and DMS (51°30′26″N)
- **Unit Conversion**: Kilometers, miles, nautical miles, meters
- **Dark/Light Theme**: Automatic theme toggle with persistence
- **State Persistence**: Inputs and preferences saved across sessions
- **Use My Location**: Geolocation API integration for quick input
- **Copy to Clipboard**: One-click copy of calculation results
- **Mobile Responsive**: Fully functional on phones and tablets

### 📚 Educational Content

The **Learn** page provides comprehensive explanations of:

- Spherical Earth model and its limitations
- Great Circle vs Rhumb Line navigation
- Haversine formula with JavaScript implementation
- Spherical Law of Cosines
- Equirectangular approximation for performance
- Understanding bearings and compass directions

---

## 🚀 Quick Start

### Option 1: Open Directly

Simply open `index.html` in your browser.

### Option 2: Local Server

```bash
# Using Python
python -m http.server 8080

# Using Node.js
npx -y http-server . -p 8080 -o

# Using PHP
php -S localhost:8080
```

Then visit `http://localhost:8080`

---

## 📁 Project Structure

```
latlongdist/
├── index.html      # Main calculator application
├── learn.html      # Educational content page
├── styles.css      # Main stylesheet
├── learn.css       # Learn page styles
├── app.js          # Application controller
├── geodesy.js      # Core geodesy calculations
├── ROADMAP.md      # Future development plans
└── README.md       # This file
```

---

## 🧮 Accuracy

This calculator uses a **spherical Earth model** with mean radius R = 6,371 km.

| Scenario                   | Typical Error |
| -------------------------- | ------------- |
| Short distances (<100 km)  | < 0.1%        |
| Medium distances           | ~0.3%         |
| Cross-equator/polar routes | Up to 0.5%    |

For surveying-grade precision, use ellipsoidal formulas (Vincenty's).

---

## 🔧 Technology

- **Pure HTML/CSS/JavaScript** – No build tools required
- **No Dependencies** – Self-contained, works offline
- **Modern CSS** – Custom properties, Grid, Flexbox
- **LocalStorage** – Persistent user preferences

---

## 📖 Credits & Attribution

### Core Algorithms

Based on formulas from [Movable Type Scripts](https://www.movable-type.co.uk/scripts/latlong.html) by **Chris Veness**, licensed under MIT.

### References

- [Aviation Formulary](https://www.edwilliams.org/avform.htm) by Ed Williams
- [Wikipedia: Haversine Formula](https://en.wikipedia.org/wiki/Haversine_formula)
- [Wikipedia: Rhumb Line](https://en.wikipedia.org/wiki/Rhumb_line)

---

## 👨‍🏫 Author

**Dr. Sounny**  
[sounny.github.io](https://sounny.github.io)

---

## 📄 License

MIT License – See [LICENSE](LICENSE) for details.

---

## 🗺️ Roadmap

Future improvements are tracked in [ROADMAP.md](ROADMAP.md).  
_Next review: June 2026_
