/**
 * Geodesy Library - Latitude/Longitude Spherical Calculations
 * Based on formulas from https://www.movable-type.co.uk/scripts/latlong.html
 * Enhanced and modernized implementation
 */

const Geodesy = (function () {
  "use strict";

  const π = Math.PI;
  const R = 6371e3; // Earth's mean radius in meters

  // Conversion factors
  const METERS_TO_KM = 1 / 1000;
  const METERS_TO_MILES = 1 / 1609.344;
  const METERS_TO_NM = 1 / 1852;

  /**
   * Convert degrees to radians
   */
  function toRadians(degrees) {
    return (degrees * π) / 180;
  }

  /**
   * Convert radians to degrees
   */
  function toDegrees(radians) {
    return (radians * 180) / π;
  }

  /**
   * Wrap angle to -90...+90 (for latitude)
   */
  function wrap90(degrees) {
    if (-90 <= degrees && degrees <= 90) return degrees;
    const x = degrees,
      a = 90,
      p = 360;
    return ((4 * a) / p) * Math.abs(((((x - p / 4) % p) + p) % p) - p / 2) - a;
  }

  /**
   * Wrap angle to -180...+180 (for longitude)
   */
  function wrap180(degrees) {
    if (-180 <= degrees && degrees <= 180) return degrees;
    const x = degrees,
      a = 180,
      p = 360;
    return (((((2 * a * x) / p - p / 2) % p) + p) % p) - a;
  }

  /**
   * Wrap angle to 0...360 (for bearings)
   */
  function wrap360(degrees) {
    if (0 <= degrees && degrees < 360) return degrees;
    return ((degrees % 360) + 360) % 360;
  }

  /**
   * Parse DMS string to decimal degrees
   * Accepts various formats: "51°30′26″N", "51 30 26 N", "51.5072", "-51.5072"
   */
  function parseDMS(dms) {
    if (typeof dms === "number") return dms;
    if (!isNaN(parseFloat(dms)) && isFinite(dms)) return parseFloat(dms);

    dms = String(dms).trim();

    // Check for signed decimal
    if (/^-?\d+\.?\d*$/.test(dms)) return parseFloat(dms);

    // Extract parts
    const parts = dms
      .replace(/^-/, "")
      .replace(/[NSEW]$/i, "")
      .split(/[^0-9.,]+/)
      .filter((p) => p);

    let deg = 0;
    if (parts.length === 3) {
      deg =
        parseFloat(parts[0]) +
        parseFloat(parts[1]) / 60 +
        parseFloat(parts[2]) / 3600;
    } else if (parts.length === 2) {
      deg = parseFloat(parts[0]) + parseFloat(parts[1]) / 60;
    } else if (parts.length === 1) {
      deg = parseFloat(parts[0]);
    }

    if (/^-|[WS]$/i.test(dms)) deg = -deg;

    return deg;
  }

  /**
   * Format decimal degrees to DMS string
   */
  function toDMS(deg, format = "dms", dp = null) {
    if (isNaN(deg) || deg === null) return "—";

    const sign = deg < 0 ? -1 : 1;
    deg = Math.abs(deg);

    if (dp === null) {
      dp = format === "d" ? 4 : format === "dm" ? 2 : 0;
    }

    let result;
    if (format === "d") {
      result = deg.toFixed(dp) + "°";
    } else if (format === "dm") {
      const d = Math.floor(deg);
      const m = ((deg * 60) % 60).toFixed(dp);
      result = d + "°" + String(m).padStart(dp + 3, "0") + "′";
    } else {
      const d = Math.floor(deg);
      const m = Math.floor((deg * 3600) / 60) % 60;
      const s = ((deg * 3600) % 60).toFixed(dp);
      result =
        d +
        "°" +
        String(m).padStart(2, "0") +
        "′" +
        String(s).padStart(dp + 3, "0") +
        "″";
    }

    return sign < 0 ? "-" + result : result;
  }

  /**
   * Format latitude with N/S suffix
   */
  function toLat(deg, format = "dms", dp = null) {
    const dms = toDMS(Math.abs(wrap90(deg)), format, dp);
    return dms + (deg < 0 ? " S" : " N");
  }

  /**
   * Format longitude with E/W suffix
   */
  function toLon(deg, format = "dms", dp = null) {
    const dms = toDMS(Math.abs(wrap180(deg)), format, dp);
    return dms + (deg < 0 ? " W" : " E");
  }

  /**
   * Format bearing (0-360)
   */
  function toBrng(deg, format = "dms", dp = null) {
    return toDMS(wrap360(deg), format, dp);
  }

  /**
   * Get compass point for bearing
   */
  function compassPoint(bearing, precision = 3) {
    bearing = wrap360(bearing);
    const cardinals = [
      "N",
      "NNE",
      "NE",
      "ENE",
      "E",
      "ESE",
      "SE",
      "SSE",
      "S",
      "SSW",
      "SW",
      "WSW",
      "W",
      "WNW",
      "NW",
      "NNW",
    ];
    const n = 4 * Math.pow(2, precision - 1);
    const cardinal =
      cardinals[((Math.round((bearing * n) / 360) % n) * 16) / n];
    return cardinal;
  }

  /**
   * Calculate great-circle distance using Haversine formula
   */
  function distance(lat1, lon1, lat2, lon2, radius = R) {
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    const Δφ = toRadians(lat2 - lat1);
    const Δλ = toRadians(lon2 - lon1);

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return radius * c;
  }

  /**
   * Calculate initial bearing from point 1 to point 2
   */
  function initialBearing(lat1, lon1, lat2, lon2) {
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    const Δλ = toRadians(lon2 - lon1);

    const x =
      Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    const y = Math.sin(Δλ) * Math.cos(φ2);
    const θ = Math.atan2(y, x);

    return wrap360(toDegrees(θ));
  }

  /**
   * Calculate final bearing from point 1 to point 2
   */
  function finalBearing(lat1, lon1, lat2, lon2) {
    return wrap360(initialBearing(lat2, lon2, lat1, lon1) + 180);
  }

  /**
   * Calculate midpoint between two points
   */
  function midpoint(lat1, lon1, lat2, lon2) {
    const φ1 = toRadians(lat1);
    const λ1 = toRadians(lon1);
    const φ2 = toRadians(lat2);
    const Δλ = toRadians(lon2 - lon1);

    const Bx = Math.cos(φ2) * Math.cos(Δλ);
    const By = Math.cos(φ2) * Math.sin(Δλ);

    const φ3 = Math.atan2(
      Math.sin(φ1) + Math.sin(φ2),
      Math.sqrt((Math.cos(φ1) + Bx) * (Math.cos(φ1) + Bx) + By * By),
    );
    const λ3 = λ1 + Math.atan2(By, Math.cos(φ1) + Bx);

    return {
      lat: toDegrees(φ3),
      lon: wrap180(toDegrees(λ3)),
    };
  }

  /**
   * Calculate intermediate point at fraction f between two points
   */
  function intermediatePoint(lat1, lon1, lat2, lon2, fraction) {
    const φ1 = toRadians(lat1);
    const λ1 = toRadians(lon1);
    const φ2 = toRadians(lat2);
    const λ2 = toRadians(lon2);

    const Δφ = φ2 - φ1;
    const Δλ = λ2 - λ1;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const δ = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const A = Math.sin((1 - fraction) * δ) / Math.sin(δ);
    const B = Math.sin(fraction * δ) / Math.sin(δ);

    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);

    const φ3 = Math.atan2(z, Math.sqrt(x * x + y * y));
    const λ3 = Math.atan2(y, x);

    return {
      lat: toDegrees(φ3),
      lon: wrap180(toDegrees(λ3)),
    };
  }

  /**
   * Calculate destination point given start, bearing and distance
   */
  function destinationPoint(lat, lon, bearing, distanceMeters, radius = R) {
    const δ = distanceMeters / radius;
    const θ = toRadians(bearing);
    const φ1 = toRadians(lat);
    const λ1 = toRadians(lon);

    const sinφ2 =
      Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ);
    const φ2 = Math.asin(sinφ2);
    const y = Math.sin(θ) * Math.sin(δ) * Math.cos(φ1);
    const x = Math.cos(δ) - Math.sin(φ1) * sinφ2;
    const λ2 = λ1 + Math.atan2(y, x);

    return {
      lat: toDegrees(φ2),
      lon: wrap180(toDegrees(λ2)),
    };
  }

  /**
   * Calculate intersection of two paths
   */
  function intersection(lat1, lon1, brng1, lat2, lon2, brng2) {
    const φ1 = toRadians(lat1);
    const λ1 = toRadians(lon1);
    const φ2 = toRadians(lat2);
    const λ2 = toRadians(lon2);
    const θ13 = toRadians(brng1);
    const θ23 = toRadians(brng2);
    const Δφ = φ2 - φ1;
    const Δλ = λ2 - λ1;

    // Angular distance p1-p2
    const δ12 =
      2 *
      Math.asin(
        Math.sqrt(
          Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2),
        ),
      );

    if (Math.abs(δ12) < Number.EPSILON) {
      return { lat: lat1, lon: lon1 }; // Coincident points
    }

    // Initial/final bearings between points
    const cosθa =
      (Math.sin(φ2) - Math.sin(φ1) * Math.cos(δ12)) /
      (Math.sin(δ12) * Math.cos(φ1));
    const cosθb =
      (Math.sin(φ1) - Math.sin(φ2) * Math.cos(δ12)) /
      (Math.sin(δ12) * Math.cos(φ2));
    const θa = Math.acos(Math.min(Math.max(cosθa, -1), 1));
    const θb = Math.acos(Math.min(Math.max(cosθb, -1), 1));

    const θ12 = Math.sin(λ2 - λ1) > 0 ? θa : 2 * π - θa;
    const θ21 = Math.sin(λ2 - λ1) > 0 ? 2 * π - θb : θb;

    const α1 = θ13 - θ12;
    const α2 = θ21 - θ23;

    if (Math.sin(α1) === 0 && Math.sin(α2) === 0) return null; // Infinite solutions
    if (Math.sin(α1) * Math.sin(α2) < 0) return null; // Ambiguous

    const cosα3 =
      -Math.cos(α1) * Math.cos(α2) +
      Math.sin(α1) * Math.sin(α2) * Math.cos(δ12);
    const δ13 = Math.atan2(
      Math.sin(δ12) * Math.sin(α1) * Math.sin(α2),
      Math.cos(α2) + Math.cos(α1) * cosα3,
    );

    const φ3 = Math.asin(
      Math.min(
        Math.max(
          Math.sin(φ1) * Math.cos(δ13) +
            Math.cos(φ1) * Math.sin(δ13) * Math.cos(θ13),
          -1,
        ),
        1,
      ),
    );

    const Δλ13 = Math.atan2(
      Math.sin(θ13) * Math.sin(δ13) * Math.cos(φ1),
      Math.cos(δ13) - Math.sin(φ1) * Math.sin(φ3),
    );
    const λ3 = λ1 + Δλ13;

    return {
      lat: toDegrees(φ3),
      lon: wrap180(toDegrees(λ3)),
    };
  }

  /**
   * Calculate rhumb line distance
   */
  function rhumbDistance(lat1, lon1, lat2, lon2, radius = R) {
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    const Δφ = φ2 - φ1;
    let Δλ = toRadians(Math.abs(lon2 - lon1));

    if (Math.abs(Δλ) > π) Δλ = Δλ > 0 ? -(2 * π - Δλ) : 2 * π + Δλ;

    const Δψ = Math.log(Math.tan(φ2 / 2 + π / 4) / Math.tan(φ1 / 2 + π / 4));
    const q = Math.abs(Δψ) > 10e-12 ? Δφ / Δψ : Math.cos(φ1);

    const δ = Math.sqrt(Δφ * Δφ + q * q * Δλ * Δλ);

    return δ * radius;
  }

  /**
   * Calculate rhumb line bearing
   */
  function rhumbBearing(lat1, lon1, lat2, lon2) {
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    let Δλ = toRadians(lon2 - lon1);

    if (Math.abs(Δλ) > π) Δλ = Δλ > 0 ? -(2 * π - Δλ) : 2 * π + Δλ;

    const Δψ = Math.log(Math.tan(φ2 / 2 + π / 4) / Math.tan(φ1 / 2 + π / 4));
    const θ = Math.atan2(Δλ, Δψ);

    return wrap360(toDegrees(θ));
  }

  /**
   * Calculate rhumb midpoint
   */
  function rhumbMidpoint(lat1, lon1, lat2, lon2) {
    let λ1 = toRadians(lon1);
    const φ1 = toRadians(lat1);
    const φ2 = toRadians(lat2);
    let λ2 = toRadians(lon2);

    if (Math.abs(λ2 - λ1) > π) λ1 += 2 * π;

    const φ3 = (φ1 + φ2) / 2;
    const f1 = Math.tan(π / 4 + φ1 / 2);
    const f2 = Math.tan(π / 4 + φ2 / 2);
    const f3 = Math.tan(π / 4 + φ3 / 2);
    let λ3 =
      ((λ2 - λ1) * Math.log(f3) + λ1 * Math.log(f2) - λ2 * Math.log(f1)) /
      Math.log(f2 / f1);

    if (!isFinite(λ3)) λ3 = (λ1 + λ2) / 2;

    return {
      lat: toDegrees(φ3),
      lon: wrap180(toDegrees(λ3)),
    };
  }

  /**
   * Format distance with unit
   */
  function formatDistance(meters, unit = "km", precision = 2) {
    let value, suffix;
    switch (unit) {
      case "mi":
        value = meters * METERS_TO_MILES;
        suffix = " mi";
        break;
      case "nm":
        value = meters * METERS_TO_NM;
        suffix = " nm";
        break;
      case "m":
        value = meters;
        suffix = " m";
        precision = 0;
        break;
      default:
        value = meters * METERS_TO_KM;
        suffix = " km";
    }
    return value.toFixed(precision) + suffix;
  }

  /**
   * Convert distance to meters
   */
  function toMeters(value, unit) {
    switch (unit) {
      case "mi":
        return value * 1609.344;
      case "nm":
        return value * 1852;
      case "m":
        return value;
      default:
        return value * 1000;
    }
  }

  // Public API
  return {
    R,
    toRadians,
    toDegrees,
    wrap90,
    wrap180,
    wrap360,
    parseDMS,
    toDMS,
    toLat,
    toLon,
    toBrng,
    compassPoint,
    distance,
    initialBearing,
    finalBearing,
    midpoint,
    intermediatePoint,
    destinationPoint,
    intersection,
    rhumbDistance,
    rhumbBearing,
    rhumbMidpoint,
    formatDistance,
    toMeters,
  };
})();

// Ensure global access
if (typeof window !== 'undefined') {
    window.Geodesy = Geodesy;
}

// Export for use
if (typeof module !== "undefined" && module.exports) {
  module.exports = Geodesy;
}
