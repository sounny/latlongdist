/**
 * Lat Long Distance Calculator - Application Controller
 * Handles UI interactions, tab switching, and calculator operations
 */

(function() {
    'use strict';
    
    // State
    let currentTab = localStorage.getItem('activeTab') || 'distance';
    let currentUnit = localStorage.getItem('unit') || 'km';
    let coordFormat = localStorage.getItem('coordFormat') || 'dms';
    let lastResults = {};
    
    // DOM Ready
    document.addEventListener('DOMContentLoaded', init);
    
    function init() {
        setupTabs();
        setupTheme();
        setupSettings();
        setupFormulaPanel();
        
        // Only run calculator logic if we're on the main page
        const main = document.getElementById('mainContent');
        if (main) {
            // Validate currentTab
            const validTabs = ['distance', 'bearing', 'destination', 'midpoint', 'intersection', 'rhumb'];
            if (!validTabs.includes(currentTab)) {
                currentTab = 'distance';
            }
            
            renderTab(currentTab);
            
            // Initial calculation
            setTimeout(() => {
                document.querySelector('.calculate-btn')?.click();
            }, 500);
        }
    }
    
    // Tab Navigation
    function setupTabs() {
        // Only select elements that are actual tabs (have data-tab attribute)
        const tabs = document.querySelectorAll('.nav-tab[data-tab]');
        tabs.forEach(tab => {
            if (tab.dataset.tab === currentTab) tab.classList.add('active');
            else tab.classList.remove('active');
            
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentTab = tab.dataset.tab;
                try {
                    localStorage.setItem('activeTab', currentTab);
                } catch (e) {
                    // Ignore localStorage errors
                }
                renderTab(currentTab);
            });
        });
    }
    
    // Theme Toggle
    function setupTheme() {
        const toggle = document.getElementById('themeToggle');
        const saved = localStorage.getItem('theme') || 'dark';
        document.documentElement.dataset.theme = saved;
        if (toggle) toggle.textContent = saved === 'dark' ? '🌙' : '☀️';
        
        toggle?.addEventListener('click', () => {
            const current = document.documentElement.dataset.theme;
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.dataset.theme = next;
            localStorage.setItem('theme', next);
            if (toggle) toggle.textContent = next === 'dark' ? '🌙' : '☀️';
        });
    }

    // Settings Management
    function setupSettings() {
        const toggle = document.getElementById('settingsToggle');
        const menu = document.getElementById('settingsMenu');
        const formatSelect = document.getElementById('coordFormat');

        if (formatSelect) {
            formatSelect.value = coordFormat;
            formatSelect.addEventListener('change', (e) => {
                coordFormat = e.target.value;
                localStorage.setItem('coordFormat', coordFormat);
                calculate(currentTab); // Recalculate with new format
            });
        }

        toggle?.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.classList.toggle('show');
        });

        document.addEventListener('click', () => menu?.classList.remove('show'));
        menu?.addEventListener('click', (e) => e.stopPropagation());
    }
    
    // Formula Panel Toggle
    function setupFormulaPanel() {
        const panel = document.getElementById('formulaPanel');
        const toggle = document.getElementById('toggleFormula');
        
        toggle?.addEventListener('click', () => {
            panel.classList.toggle('collapsed');
            toggle.textContent = panel.classList.contains('collapsed') ? '▶' : '◀';
        });
    }
    
    // Render Tab Content
    function renderTab(tab) {
        const main = document.getElementById('mainContent');
        const formulas = document.getElementById('formulaContent');
        
        // Main Content
        const tmpl = document.getElementById(`tmpl-${tab}`);
        if (tmpl) {
            main.innerHTML = '';
            main.appendChild(tmpl.content.cloneNode(true));
        }

        // Formulas
        const formulaTmpl = document.getElementById(`tmpl-formula-${tab}`);
        if (formulas) {
            formulas.innerHTML = '';
            if (formulaTmpl) {
                formulas.appendChild(formulaTmpl.content.cloneNode(true));
            }
        }
        
        attachEventListeners(tab);
    }
    
    // Attach Event Listeners
    function attachEventListeners(tab) {
        loadInputs(tab);

        // Location button
        document.querySelectorAll('.loc-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!navigator.geolocation) return showToast('Geolocation not supported');
                
                const originalText = btn.textContent;
                btn.textContent = '⏳';
                
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        const lat = document.getElementById('lat1');
                        const lon = document.getElementById('lon1');
                        if (lat && lon) {
                            lat.value = pos.coords.latitude.toFixed(6);
                            lon.value = pos.coords.longitude.toFixed(6);
                            saveInputs(tab);
                            calculate(tab);
                            validateInput(lat);
                            validateInput(lon);
                        }
                        btn.textContent = originalText;
                    },
                    (err) => {
                        console.error(err);
                        showToast('Location access denied');
                        btn.textContent = originalText;
                    }
                );
            });
        });

        // Calculate button
        document.querySelector('.calculate-btn')?.addEventListener('click', () => calculate(tab));
        
        // Swap button
        document.querySelector('.swap-btn')?.addEventListener('click', () => {
            swapPoints();
            saveInputs(tab);
            calculate(tab);
        });
        
        // Clear button
        document.querySelector('.clear-btn')?.addEventListener('click', () => {
            clearInputs();
            saveInputs(tab);
            // Clear validation states
            document.querySelectorAll('input').forEach(i => i.classList.remove('invalid'));
        });
        
        // Copy button
        document.querySelector('.copy-btn')?.addEventListener('click', copyResults);
        
        // Unit toggles
        document.querySelectorAll('.unit-btn').forEach(btn => {
            if (btn.dataset.unit === currentUnit) btn.classList.add('active');
            else btn.classList.remove('active');

            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                currentUnit = e.target.dataset.unit;
                localStorage.setItem('unit', currentUnit);
                updateDistanceDisplay();
            });
        });
        
        // Input changes
        document.querySelectorAll('input, select').forEach(input => {
            input.addEventListener('input', (e) => {
                saveInputs(tab);
                validateInput(e.target);
            });
            input.addEventListener('change', (e) => {
                validateInput(e.target);
                calculate(tab);
            });
        });

        // Fraction slider
        const slider = document.getElementById('fraction');
        if (slider) {
            slider.addEventListener('input', (e) => {
                document.getElementById('frac-val').textContent = parseFloat(e.target.value).toFixed(2);
                saveInputs(tab);
                calculate(tab);
            });
        }
        
        // Enter key to calculate
        document.querySelectorAll('input').forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') calculate(tab);
            });
        });
    }

    function validateInput(input) {
        if (input.type === 'text' && (input.id.includes('lat') || input.id.includes('lon'))) {
            const val = Geodesy.parseDMS(input.value);
            if (isNaN(val)) {
                input.classList.add('invalid');
                input.title = "Invalid coordinate format";
            } else {
                input.classList.remove('invalid');
                input.title = "";
            }
        }
    }
    
    // Persistence
    function saveInputs(tab) {
        const inputs = {};
        document.querySelectorAll('#mainContent input, #mainContent select').forEach(input => {
            inputs[input.id] = input.value;
        });
        localStorage.setItem(`inputs_${tab}`, JSON.stringify(inputs));
    }

    function loadInputs(tab) {
        const saved = localStorage.getItem(`inputs_${tab}`);
        if (!saved) return;
        const inputs = JSON.parse(saved);
        Object.entries(inputs).forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (el) el.value = val;
        });
    }

    // Calculate Functions
    function calculate(tab) {
        try {
            const calculators = {
                distance: calcDistance,
                bearing: calcBearing,
                destination: calcDestination,
                midpoint: calcMidpoint,
                intersection: calcIntersection,
                rhumb: calcRhumb
            };
            
            if (calculators[tab]) calculators[tab]();
            
            // Subtle validation visual feedback
            document.querySelectorAll('input').forEach(input => input.style.borderColor = '');
        } catch (err) {
            console.warn('Calculation error:', err);
            // Optionally highlight failing input if we can identify it
        }
    }

    function formatCoord(lat, lon) {
        if (coordFormat === 'dec') {
            return lat.toFixed(5) + ', ' + lon.toFixed(5);
        }
        return Geodesy.toLat(lat, 'dms', 0) + ', ' + Geodesy.toLon(lon, 'dms', 0);
    }

    function formatBearing(brng) {
        if (coordFormat === 'dec') return brng.toFixed(2) + '°';
        return Geodesy.toBrng(brng, 'dms', 0);
    }
    
    function calcDistance() {
        const lat1 = Geodesy.parseDMS(document.getElementById('lat1').value);
        const lon1 = Geodesy.parseDMS(document.getElementById('lon1').value);
        const lat2 = Geodesy.parseDMS(document.getElementById('lat2').value);
        const lon2 = Geodesy.parseDMS(document.getElementById('lon2').value);
        
        const dist = Geodesy.distance(lat1, lon1, lat2, lon2);
        const initBrng = Geodesy.initialBearing(lat1, lon1, lat2, lon2);
        const finalBrng = Geodesy.finalBearing(lat1, lon1, lat2, lon2);
        const mid = Geodesy.midpoint(lat1, lon1, lat2, lon2);
        
        lastResults = { distance: dist, initBearing: initBrng, finalBearing: finalBrng, midpoint: mid };
        
        document.getElementById('r-dist').textContent = Geodesy.formatDistance(dist, currentUnit);
        document.getElementById('r-init').textContent = formatBearing(initBrng);
        document.getElementById('r-final').textContent = formatBearing(finalBrng);
        document.getElementById('r-mid').textContent = formatCoord(mid.lat, mid.lon);
    }
    
    function calcBearing() {
        const lat1 = Geodesy.parseDMS(document.getElementById('lat1').value);
        const lon1 = Geodesy.parseDMS(document.getElementById('lon1').value);
        const lat2 = Geodesy.parseDMS(document.getElementById('lat2').value);
        const lon2 = Geodesy.parseDMS(document.getElementById('lon2').value);
        
        const initBrng = Geodesy.initialBearing(lat1, lon1, lat2, lon2);
        const finalBrng = Geodesy.finalBearing(lat1, lon1, lat2, lon2);
        const compass = Geodesy.compassPoint(initBrng);
        
        document.getElementById('r-init').textContent = formatBearing(initBrng);
        document.getElementById('r-final').textContent = formatBearing(finalBrng);
        document.getElementById('r-compass').textContent = compass;
        
        // Animate compass needle
        const needle = document.getElementById('needle');
        if (needle) needle.style.transform = `rotate(${initBrng}deg)`;
    }
    
    function calcDestination() {
        const lat = Geodesy.parseDMS(document.getElementById('lat1').value);
        const lon = Geodesy.parseDMS(document.getElementById('lon1').value);
        const bearing = parseFloat(document.getElementById('bearing').value);
        const dist = parseFloat(document.getElementById('distance').value);
        const unit = document.getElementById('unit').value;
        
        if (isNaN(lat) || isNaN(lon) || isNaN(bearing) || isNaN(dist)) return;

        const distMeters = Geodesy.toMeters(dist, unit);
        const dest = Geodesy.destinationPoint(lat, lon, bearing, distMeters);
        const finalBrng = Geodesy.initialBearing(dest.lat, dest.lon, lat, lon);
        
        document.getElementById('r-dest').textContent = formatCoord(dest.lat, dest.lon);
        document.getElementById('r-final').textContent = formatBearing(Geodesy.wrap360(finalBrng + 180));
    }
    
    function calcMidpoint() {
        const lat1 = Geodesy.parseDMS(document.getElementById('lat1').value);
        const lon1 = Geodesy.parseDMS(document.getElementById('lon1').value);
        const lat2 = Geodesy.parseDMS(document.getElementById('lat2').value);
        const lon2 = Geodesy.parseDMS(document.getElementById('lon2').value);
        const fraction = parseFloat(document.getElementById('fraction').value);
        
        if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return;

        const point = Geodesy.intermediatePoint(lat1, lon1, lat2, lon2, fraction);
        const d1 = Geodesy.distance(lat1, lon1, point.lat, point.lon);
        const d2 = Geodesy.distance(point.lat, point.lon, lat2, lon2);
        
        document.getElementById('r-mid').textContent = formatCoord(point.lat, point.lon);
        document.getElementById('r-d1').textContent = Geodesy.formatDistance(d1, 'km');
        document.getElementById('r-d2').textContent = Geodesy.formatDistance(d2, 'km');
    }
    
    function calcIntersection() {
        const lat1 = Geodesy.parseDMS(document.getElementById('lat1').value);
        const lon1 = Geodesy.parseDMS(document.getElementById('lon1').value);
        const brng1 = parseFloat(document.getElementById('brng1').value);
        const lat2 = Geodesy.parseDMS(document.getElementById('lat2').value);
        const lon2 = Geodesy.parseDMS(document.getElementById('lon2').value);
        const brng2 = parseFloat(document.getElementById('brng2').value);
        
        if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return;

        const int = Geodesy.intersection(lat1, lon1, brng1, lat2, lon2, brng2);
        
        if (int) {
            const d1 = Geodesy.distance(lat1, lon1, int.lat, int.lon);
            const d2 = Geodesy.distance(lat2, lon2, int.lat, int.lon);
            
            document.getElementById('r-int').textContent = formatCoord(int.lat, int.lon);
            document.getElementById('r-d1').textContent = Geodesy.formatDistance(d1, 'km');
            document.getElementById('r-d2').textContent = Geodesy.formatDistance(d2, 'km');
        } else {
            document.getElementById('r-int').textContent = 'No unique intersection';
            document.getElementById('r-d1').textContent = '—';
            document.getElementById('r-d2').textContent = '—';
        }
    }
    
    function calcRhumb() {
        const lat1 = Geodesy.parseDMS(document.getElementById('lat1').value);
        const lon1 = Geodesy.parseDMS(document.getElementById('lon1').value);
        const lat2 = Geodesy.parseDMS(document.getElementById('lat2').value);
        const lon2 = Geodesy.parseDMS(document.getElementById('lon2').value);
        
        if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return;

        const rhumbDist = Geodesy.rhumbDistance(lat1, lon1, lat2, lon2);
        const rhumbBrng = Geodesy.rhumbBearing(lat1, lon1, lat2, lon2);
        const rhumbMid = Geodesy.rhumbMidpoint(lat1, lon1, lat2, lon2);
        const gcDist = Geodesy.distance(lat1, lon1, lat2, lon2);
        
        const diff = ((rhumbDist - gcDist) / gcDist * 100).toFixed(2);
        
        document.getElementById('r-dist').textContent = Geodesy.formatDistance(rhumbDist, 'km');
        document.getElementById('r-brng').textContent = formatBearing(rhumbBrng);
        document.getElementById('r-mid').textContent = formatCoord(rhumbMid.lat, rhumbMid.lon);
        document.getElementById('r-gc').textContent = Geodesy.formatDistance(gcDist, 'km');
        document.getElementById('r-diff').textContent = diff + '%';
    }
    
    // Helper Functions
    function swapPoints() {
        const lat1 = document.getElementById('lat1');
        const lon1 = document.getElementById('lon1');
        const lat2 = document.getElementById('lat2');
        const lon2 = document.getElementById('lon2');
        
        [lat1.value, lat2.value] = [lat2.value, lat1.value];
        [lon1.value, lon2.value] = [lon2.value, lon1.value];
    }
    
    function clearInputs() {
        document.querySelectorAll('input[type="text"], input[type="number"]').forEach(input => input.value = '');
    }
    
    function updateDistanceDisplay() {
        if (lastResults.distance) {
            document.getElementById('r-dist').textContent = Geodesy.formatDistance(lastResults.distance, currentUnit);
        }
    }
    
    function copyResults() {
        const results = document.querySelector('.results-grid');
        if (results) {
            const text = Array.from(results.querySelectorAll('.result-item'))
                .map(item => `${item.querySelector('.result-label').textContent}: ${item.querySelector('.result-value').textContent}`)
                .join('\n');
            navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!'));
        }
    }
    
    function showToast(message) {
        const toast = document.getElementById('toast');
        toast.querySelector('.toast-message').textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }
})();
