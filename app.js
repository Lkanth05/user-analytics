// Global variables
let userData = [];
let filteredData = [];
let charts = {};
let currentPage = 1;
const itemsPerPage = 50;

// Chart colors from design system
const chartColors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B'];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    showLoading();
    loadUserData();
});

// Load user data from CSV
async function loadUserData() {
    try {
        const response = await fetch('https://ppl-ai-code-interpreter-files.s3.amazonaws.com/web/direct-files/bafac2d4fd9f211c5cc90309fec3165e/e92063a5-19aa-460e-bb05-be88994abc53/b0a719fc.csv');
        const csvText = await response.text();
        userData = parseCSV(csvText);
        filteredData = [...userData];
        
        initializeCharts();
        updateAllVisualizations();
        updateDataTable();
        setupEventListeners(); // Move this after data is loaded
        hideLoading();
    } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to sample data if CSV fails
        userData = generateSampleData();
        filteredData = [...userData];
        initializeCharts();
        updateAllVisualizations();
        updateDataTable();
        setupEventListeners();
        hideLoading();
    }
}

// Parse CSV data
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        const row = {};
        headers.forEach((header, index) => {
            const value = values[index]?.trim();
            if (header === 'user_id' || header === 'Total_Events' || header === 'Sessions') {
                row[header] = parseInt(value) || 0;
            } else if (['Total_Spent', 'Avg_Event_Value', 'Events_per_Session', 'Avg_Spent_per_Session'].includes(header)) {
                row[header] = parseFloat(value) || 0;
            } else {
                row[header] = value || '';
            }
        });
        data.push(row);
    }
    
    return data;
}

// Generate sample data if CSV fails
function generateSampleData() {
    const segments = ['Low Spender', 'Medium Spender', 'High Spender', 'Premium Spender', 'VIP Spender'];
    const engagement = ['Low Engagement', 'Medium Engagement', 'High Engagement', 'Super Engaged'];
    const frequency = ['Infrequent', 'Regular', 'Active', 'Very Active'];
    
    const data = [];
    for (let i = 1; i <= 1000; i++) {
        const events = Math.floor(Math.random() * 24) + 1;
        const sessions = Math.floor(Math.random() * 16) + 1;
        const spent = Math.random() * 15000 + 43;
        
        data.push({
            user_id: i,
            Total_Events: events,
            Sessions: sessions,
            Total_Spent: spent,
            Avg_Event_Value: spent / events,
            Events_per_Session: events / sessions,
            Avg_Spent_per_Session: spent / sessions,
            Spending_Segment: segments[Math.floor(Math.random() * segments.length)],
            Engagement_Level: engagement[Math.floor(Math.random() * engagement.length)],
            Session_Frequency: frequency[Math.floor(Math.random() * frequency.length)]
        });
    }
    
    return data;
}

// Setup event listeners
function setupEventListeners() {
    // Filter checkboxes - add event listeners to all checkboxes
    document.querySelectorAll('#spending-segment-filters input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            console.log('Spending segment filter changed:', this.value, this.checked);
            applyFilters();
        });
    });
    
    document.querySelectorAll('#engagement-level-filters input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            console.log('Engagement level filter changed:', this.value, this.checked);
            applyFilters();
        });
    });
    
    document.querySelectorAll('#session-frequency-filters input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            console.log('Session frequency filter changed:', this.value, this.checked);
            applyFilters();
        });
    });
    
    // Range sliders - listen to both input and change events for real-time updates
    document.querySelectorAll('input[type="range"]').forEach(slider => {
        slider.addEventListener('input', function() {
            updateRangeDisplay(this);
            applyFilters(); // Apply filters in real-time
        });
        slider.addEventListener('change', function() {
            updateRangeDisplay(this);
            applyFilters();
        });
    });
    
    // Initialize range displays
    document.querySelectorAll('input[type="range"]').forEach(slider => {
        updateRangeDisplay(slider);
    });
    
    // Reset filters button
    const resetButton = document.getElementById('reset-filters');
    if (resetButton) {
        resetButton.addEventListener('click', function() {
            console.log('Reset button clicked');
            resetFilters();
        });
    }
    
    // Search input
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
    
    // Pagination
    const prevButton = document.getElementById('prev-page');
    const nextButton = document.getElementById('next-page');
    if (prevButton) prevButton.addEventListener('click', () => changePage(-1));
    if (nextButton) nextButton.addEventListener('click', () => changePage(1));
}

// Initialize all charts
function initializeCharts() {
    initSpendingChart();
    initScatterChart();
    initHistogramChart();
    initEngagementChart();
    initSessionsChart();
}

// Initialize spending segment chart
function initSpendingChart() {
    const ctx = document.getElementById('spending-chart').getContext('2d');
    charts.spending = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Users',
                data: [],
                backgroundColor: chartColors[0],
                borderColor: chartColors[0],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: true,
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${context.parsed.y.toLocaleString()} users`;
                        }
                    }
                }
            },
            scales: {
                y: { 
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Users'
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Initialize scatter chart
function initScatterChart() {
    const ctx = document.getElementById('scatter-chart').getContext('2d');
    charts.scatter = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Users',
                data: [],
                backgroundColor: chartColors[1],
                borderColor: chartColors[1],
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: true,
                    callbacks: {
                        title: function() { return 'User Data'; },
                        label: function(context) {
                            return `Events: ${context.parsed.x}, Spent: $${context.parsed.y.toFixed(2)}`;
                        }
                    }
                }
            },
            scales: {
                x: { 
                    title: { display: true, text: 'Total Events' },
                    beginAtZero: true
                },
                y: { 
                    title: { display: true, text: 'Total Spent ($)' },
                    beginAtZero: true
                }
            },
            interaction: {
                intersect: false
            }
        }
    });
}

// Initialize histogram chart
function initHistogramChart() {
    const ctx = document.getElementById('histogram-chart').getContext('2d');
    charts.histogram = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Users',
                data: [],
                backgroundColor: chartColors[2],
                borderColor: chartColors[2],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: true,
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${context.parsed.y} users`;
                        }
                    }
                }
            },
            scales: {
                y: { 
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Users'
                    }
                },
                x: { title: { display: true, text: 'Avg Event Value ($)' } }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Initialize engagement chart
function initEngagementChart() {
    const ctx = document.getElementById('engagement-chart').getContext('2d');
    charts.engagement = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: chartColors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 20 }
                },
                tooltip: {
                    enabled: true,
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((sum, value) => sum + value, 0);
                            const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : '0.0';
                            return `${context.label}: ${context.parsed} users (${percentage}%)`;
                        }
                    }
                }
            },
            interaction: {
                intersect: false
            }
        }
    });
}

// Initialize sessions chart
function initSessionsChart() {
    const ctx = document.getElementById('sessions-chart').getContext('2d');
    charts.sessions = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Avg Spent per Session',
                data: [],
                borderColor: chartColors[4],
                backgroundColor: chartColors[4] + '20',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: true,
                    callbacks: {
                        title: function(context) {
                            return `${context[0].label} Sessions`;
                        },
                        label: function(context) {
                            return `Avg Spent per Session: $${context.parsed.y.toFixed(2)}`;
                        }
                    }
                }
            },
            scales: {
                x: { title: { display: true, text: 'Number of Sessions' } },
                y: { 
                    title: { display: true, text: 'Avg Spent per Session ($)' },
                    beginAtZero: true
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Apply all filters
function applyFilters() {
    console.log('Applying filters...');
    
    const spendingSegments = getSelectedCheckboxValues('#spending-segment-filters');
    const engagementLevels = getSelectedCheckboxValues('#engagement-level-filters');
    const sessionFrequencies = getSelectedCheckboxValues('#session-frequency-filters');
    
    const eventsMin = parseInt(document.getElementById('events-min').value);
    const eventsMax = parseInt(document.getElementById('events-max').value);
    const spentMin = parseFloat(document.getElementById('spent-min').value);
    const spentMax = parseFloat(document.getElementById('spent-max').value);
    const sessionsMin = parseInt(document.getElementById('sessions-min').value);
    const sessionsMax = parseInt(document.getElementById('sessions-max').value);
    
    console.log('Filter criteria:', {
        spendingSegments,
        engagementLevels,
        sessionFrequencies,
        eventsRange: [eventsMin, eventsMax],
        spentRange: [spentMin, spentMax],
        sessionsRange: [sessionsMin, sessionsMax]
    });
    
    filteredData = userData.filter(user => {
        return spendingSegments.includes(user.Spending_Segment) &&
               engagementLevels.includes(user.Engagement_Level) &&
               sessionFrequencies.includes(user.Session_Frequency) &&
               user.Total_Events >= eventsMin && user.Total_Events <= eventsMax &&
               user.Total_Spent >= spentMin && user.Total_Spent <= spentMax &&
               user.Sessions >= sessionsMin && user.Sessions <= sessionsMax;
    });
    
    console.log('Filtered data count:', filteredData.length);
    
    updateAllVisualizations();
    updateDataTable();
    currentPage = 1;
}

// Get selected checkbox values
function getSelectedCheckboxValues(selector) {
    return Array.from(document.querySelectorAll(`${selector} input[type="checkbox"]:checked`))
        .map(checkbox => checkbox.value);
}

// Update range display
function updateRangeDisplay(slider) {
    const id = slider.id;
    const value = slider.value;
    
    if (id.includes('spent')) {
        document.getElementById(id + '-val').textContent = parseInt(value).toLocaleString();
    } else {
        document.getElementById(id + '-val').textContent = value;
    }
}

// Reset all filters
function resetFilters() {
    console.log('Resetting all filters...');
    
    // Reset checkboxes
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = true;
    });
    
    // Reset range sliders
    document.getElementById('events-min').value = 1;
    document.getElementById('events-max').value = 25;
    document.getElementById('spent-min').value = 43;
    document.getElementById('spent-max').value = 15307;
    document.getElementById('sessions-min').value = 1;
    document.getElementById('sessions-max').value = 17;
    
    // Update displays
    document.querySelectorAll('input[type="range"]').forEach(slider => {
        updateRangeDisplay(slider);
    });
    
    // Clear search
    document.getElementById('search-input').value = '';
    
    // Apply filters
    applyFilters();
}

// Update all visualizations
function updateAllVisualizations() {
    updateKPIs();
    updateSpendingChart();
    updateScatterChart();
    updateHistogramChart();
    updateEngagementChart();
    updateSessionsChart();
}

// Update KPIs
function updateKPIs() {
    const totalUsers = filteredData.length;
    const totalRevenue = filteredData.reduce((sum, user) => sum + user.Total_Spent, 0);
    const totalEvents = filteredData.reduce((sum, user) => sum + user.Total_Events, 0);
    const avgSpent = totalUsers > 0 ? totalRevenue / totalUsers : 0;
    const avgEventValue = totalEvents > 0 ? totalRevenue / totalEvents : 0;
    const avgSessions = totalUsers > 0 ? filteredData.reduce((sum, user) => sum + user.Sessions, 0) / totalUsers : 0;
    
    document.getElementById('kpi-total-users').textContent = totalUsers.toLocaleString();
    document.getElementById('kpi-total-revenue').textContent = '$' + (totalRevenue / 1000000).toFixed(2) + 'M';
    document.getElementById('kpi-avg-spent').textContent = '$' + avgSpent.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    document.getElementById('kpi-avg-event-value').textContent = '$' + avgEventValue.toFixed(0);
    document.getElementById('kpi-total-events').textContent = (totalEvents / 1000).toFixed(0) + 'K';
    document.getElementById('kpi-avg-sessions').textContent = avgSessions.toFixed(1);
}

// Update spending chart
function updateSpendingChart() {
    const segmentCounts = {};
    const segments = ['Low Spender', 'Medium Spender', 'High Spender', 'Premium Spender', 'VIP Spender'];
    
    segments.forEach(segment => segmentCounts[segment] = 0);
    filteredData.forEach(user => {
        if (segmentCounts.hasOwnProperty(user.Spending_Segment)) {
            segmentCounts[user.Spending_Segment]++;
        }
    });
    
    charts.spending.data.labels = segments;
    charts.spending.data.datasets[0].data = segments.map(segment => segmentCounts[segment]);
    charts.spending.update('none'); // Use 'none' for faster updates
}

// Update scatter chart
function updateScatterChart() {
    const scatterData = filteredData.slice(0, 500).map(user => ({
        x: user.Total_Events,
        y: user.Total_Spent
    }));
    
    charts.scatter.data.datasets[0].data = scatterData;
    charts.scatter.update('none');
}

// Update histogram chart
function updateHistogramChart() {
    const values = filteredData.map(user => user.Avg_Event_Value).filter(val => !isNaN(val));
    if (values.length === 0) {
        charts.histogram.data.labels = [];
        charts.histogram.data.datasets[0].data = [];
        charts.histogram.update('none');
        return;
    }
    
    const bins = createHistogramBins(values, 10);
    
    charts.histogram.data.labels = bins.map(bin => `$${bin.min.toFixed(0)}-$${bin.max.toFixed(0)}`);
    charts.histogram.data.datasets[0].data = bins.map(bin => bin.count);
    charts.histogram.update('none');
}

// Update engagement chart
function updateEngagementChart() {
    const engagementCounts = {};
    const levels = ['Low Engagement', 'Medium Engagement', 'High Engagement', 'Super Engaged'];
    
    levels.forEach(level => engagementCounts[level] = 0);
    filteredData.forEach(user => {
        if (engagementCounts.hasOwnProperty(user.Engagement_Level)) {
            engagementCounts[user.Engagement_Level]++;
        }
    });
    
    charts.engagement.data.labels = levels;
    charts.engagement.data.datasets[0].data = levels.map(level => engagementCounts[level]);
    charts.engagement.update('none');
}

// Update sessions chart
function updateSessionsChart() {
    const sessionData = {};
    
    filteredData.forEach(user => {
        const sessions = user.Sessions;
        if (!sessionData[sessions]) {
            sessionData[sessions] = { total: 0, count: 0 };
        }
        sessionData[sessions].total += user.Avg_Spent_per_Session || 0;
        sessionData[sessions].count++;
    });
    
    const sortedSessions = Object.keys(sessionData).sort((a, b) => parseInt(a) - parseInt(b));
    const avgSpentPerSession = sortedSessions.map(sessions => 
        sessionData[sessions].count > 0 ? sessionData[sessions].total / sessionData[sessions].count : 0
    );
    
    charts.sessions.data.labels = sortedSessions;
    charts.sessions.data.datasets[0].data = avgSpentPerSession;
    charts.sessions.update('none');
}

// Create histogram bins
function createHistogramBins(data, numBins) {
    if (data.length === 0) return [];
    
    const min = Math.min(...data);
    const max = Math.max(...data);
    const binSize = (max - min) / numBins;
    
    const bins = [];
    for (let i = 0; i < numBins; i++) {
        bins.push({
            min: min + i * binSize,
            max: min + (i + 1) * binSize,
            count: 0
        });
    }
    
    data.forEach(value => {
        const binIndex = Math.min(Math.floor((value - min) / binSize), numBins - 1);
        if (binIndex >= 0) {
            bins[binIndex].count++;
        }
    });
    
    return bins;
}

// Handle search
function handleSearch() {
    currentPage = 1;
    updateDataTable();
}

// Update data table
function updateDataTable() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    let displayData = filteredData;
    
    if (searchTerm) {
        displayData = filteredData.filter(user => 
            user.user_id.toString().includes(searchTerm) ||
            user.Spending_Segment.toLowerCase().includes(searchTerm) ||
            user.Engagement_Level.toLowerCase().includes(searchTerm)
        );
    }
    
    const totalPages = Math.ceil(displayData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageData = displayData.slice(startIndex, endIndex);
    
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = '';
    
    pageData.forEach(user => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${user.user_id}</td>
            <td>${user.Total_Events}</td>
            <td>${user.Sessions}</td>
            <td>$${user.Total_Spent.toFixed(2)}</td>
            <td>$${user.Avg_Event_Value.toFixed(2)}</td>
            <td><span class="status-badge ${getSegmentClass(user.Spending_Segment)}">${user.Spending_Segment}</span></td>
            <td><span class="status-badge ${getEngagementClass(user.Engagement_Level)}">${user.Engagement_Level}</span></td>
        `;
    });
    
    // Update pagination
    document.getElementById('filtered-count').textContent = displayData.length.toLocaleString();
    document.getElementById('page-info').textContent = `Page ${currentPage} of ${Math.max(totalPages, 1)}`;
    document.getElementById('prev-page').disabled = currentPage <= 1;
    document.getElementById('next-page').disabled = currentPage >= totalPages;
}

// Get segment class for styling
function getSegmentClass(segment) {
    const classMap = {
        'Low Spender': 'status-badge--low',
        'Medium Spender': 'status-badge--medium',
        'High Spender': 'status-badge--high',
        'Premium Spender': 'status-badge--premium',
        'VIP Spender': 'status-badge--vip'
    };
    return classMap[segment] || '';
}

// Get engagement class for styling
function getEngagementClass(level) {
    const classMap = {
        'Low Engagement': 'status-badge--low',
        'Medium Engagement': 'status-badge--medium',
        'High Engagement': 'status-badge--high',
        'Super Engaged': 'status-badge--vip'
    };
    return classMap[level] || '';
}

// Change page
function changePage(direction) {
    currentPage += direction;
    updateDataTable();
}

// Loading functions
function showLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.classList.remove('hidden');
    }
}

function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.classList.add('hidden');
    }
}