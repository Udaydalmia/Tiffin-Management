// script.js - Full JavaScript for Tiffin Manager Website

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const datePicker = document.getElementById('date-picker');
    const countInput = document.getElementById('count-input');
    const saveBtn = document.getElementById('save-btn');
    const feedback = document.getElementById('feedback');
    const historyList = document.getElementById('history-list');
    const monthlyTotal = document.getElementById('monthly-total');
    const allTimeTotal = document.getElementById('all-time-total');
    const weeklyAverage = document.getElementById('weekly-average');
    const monthlyPeak = document.getElementById('monthly-peak');
    const weekComparison = document.getElementById('week-comparison');
    const exportBtn = document.getElementById('export-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const dailyChartCanvas = document.getElementById('daily-chart');
    const monthlyChartCanvas = document.getElementById('monthly-chart');
    const calendarEl = document.getElementById('calendar');

    // Load data from localStorage (key: date string, value: count number)
    let tiffinData = JSON.parse(localStorage.getItem('tiffinData')) || {};

    // Utility: Show feedback messages
    function showFeedback(message, type = 'success') {
        feedback.textContent = message;
        feedback.className = `feedback ${type}`;
        setTimeout(() => { feedback.textContent = ''; feedback.className = 'feedback'; }, 3000);
    }

    // Utility: Validate inputs
    function validateInputs(date, count) {
        if (!date) return 'Please select a date.';
        if (count < 0 || isNaN(count)) return 'Please enter a valid positive number.';
        if (tiffinData[date] !== undefined) return 'Date already exists. Use edit instead.';
        return null;
    }

    // Save data to localStorage and update UI
    saveBtn.addEventListener('click', () => {
        const date = datePicker.value;
        const count = parseInt(countInput.value);
        const error = validateInputs(date, count);
        if (error) {
            showFeedback(error, 'error');
            return;
        }
        tiffinData[date] = count;
        localStorage.setItem('tiffinData', JSON.stringify(tiffinData));
        countInput.value = '';
        showFeedback('Count saved successfully!');
        loadHistory();
        calculateTotals();
    });

    // Load and display history
    function loadHistory() {
        historyList.innerHTML = '';
        const sortedDates = Object.keys(tiffinData).sort((a, b) => new Date(b) - new Date(a));
        sortedDates.forEach(date => {
            const li = document.createElement('li');
            li.classList.add('animate__fadeIn');
            li.innerHTML = `
                <span>${date}: <span class="count">${tiffinData[date]}</span> tiffins</span>
                <div>
                    <button class="edit-btn">Edit</button>
                    <button class="delete-btn">Delete</button>
                </div>
            `;
            historyList.appendChild(li);

            // Swipe to delete for mobile
            let startX = 0;
            li.addEventListener('touchstart', (e) => {
                startX = e.touches[0].clientX;
            });
            li.addEventListener('touchend', (e) => {
                const endX = e.changedTouches[0].clientX;
                if (startX - endX > 100) {
                    li.classList.add('animate__slideOutLeft');
                    setTimeout(() => {
                        if (confirm(`Delete entry for ${date}?`)) {
                            delete tiffinData[date];
                            localStorage.setItem('tiffinData', JSON.stringify(tiffinData));
                            loadHistory();
                            calculateTotals();
                            showFeedback('Entry deleted!');
                        } else {
                            li.classList.remove('animate__slideOutLeft');
                        }
                    }, 500);
                }
            });

            // Edit functionality
            li.querySelector('.edit-btn').addEventListener('click', () => {
                const newCount = prompt(`Edit count for ${date}:`, tiffinData[date]);
                if (newCount !== null && !isNaN(parseInt(newCount)) && parseInt(newCount) >= 0) {
                    tiffinData[date] = parseInt(newCount);
                    localStorage.setItem('tiffinData', JSON.stringify(tiffinData));
                    loadHistory();
                    calculateTotals();
                    showFeedback('Entry updated!');
                } else if (newCount !== null) {
                    showFeedback('Invalid count.', 'error');
                }
            });

            // Delete functionality
            li.querySelector('.delete-btn').addEventListener('click', () => {
                li.classList.add('animate__slideOutLeft');
                setTimeout(() => {
                    if (confirm(`Delete entry for ${date}?`)) {
                        delete tiffinData[date];
                        localStorage.setItem('tiffinData', JSON.stringify(tiffinData));
                        loadHistory();
                        calculateTotals();
                        showFeedback('Entry deleted!');
                    } else {
                        li.classList.remove('animate__slideOutLeft');
                    }
                }, 500);
            });
        });
    }

    // Calculate and display totals
    function calculateTotals() {
        const now = new Date();
        const currentMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
        const currentYear = now.getFullYear();
        let monthlySum = 0;
        let allTimeSum = 0;
        let monthlyPeak = 0;
        let weeklySum = 0;
        let lastWeekSum = 0;
        let weekCount = 0;

        // Get current week start (Monday)
        const currentWeekStart = new Date(now);
        currentWeekStart.setDate(now.getDate() - now.getDay() + 1);
        const currentWeekStr = currentWeekStart.toISOString().split('T')[0];

        // Get last week start
        const lastWeekStart = new Date(currentWeekStart);
        lastWeekStart.setDate(currentWeekStart.getDate() - 7);
        const lastWeekStr = lastWeekStart.toISOString().split('T')[0];

        Object.keys(tiffinData).forEach(date => {
            const count = tiffinData[date];
            allTimeSum += count;
            if (date.startsWith(currentMonth)) {
                monthlySum += count;
                if (count > monthlyPeak) monthlyPeak = count;
            }
            if (date >= currentWeekStr && date < new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]) {
                weeklySum += count;
                weekCount++;
            }
            if (date >= lastWeekStr && date < currentWeekStr) {
                lastWeekSum += count;
            }
        });

        monthlyTotal.textContent = monthlySum;
        allTimeTotal.textContent = allTimeSum;
        weeklyAverage.textContent = weekCount > 0 ? (weeklySum / weekCount).toFixed(1) : 0;
        monthlyPeak.textContent = monthlyPeak;
        weekComparison.textContent = weeklySum - lastWeekSum;
    }

    // Export history
    exportBtn.addEventListener('click', () => {
        if (Object.keys(tiffinData).length === 0) {
            showFeedback('No data to export.', 'error');
            return;
        }
        const exportType = prompt('Choose export type: csv, pdf, json', 'csv');
        if (exportType === 'csv') {
            let csv = 'Date,Count\n';
            Object.keys(tiffinData).sort((a, b) => new Date(a) - new Date(b)).forEach(date => {
                csv += `${date},${tiffinData[date]}\n`;
            });
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'tiffin-history.csv';
            a.click();
            URL.revokeObjectURL(url);
            showFeedback('History exported to CSV!');
        } else if (exportType === 'pdf') {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            doc.text('Tiffin History', 10, 10);
            let y = 20;
            Object.keys(tiffinData).sort((a, b) => new Date(a) - new Date(b)).forEach(date => {
                doc.text(`${date}: ${tiffinData[date]}`, 10, y);
                y += 10;
            });
            doc.save('tiffin-history.pdf');
            showFeedback('History exported to PDF!');
        } else if (exportType === 'json') {
            const dataStr = JSON.stringify(tiffinData, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'tiffin-history.json';
            a.click();
            URL.revokeObjectURL(url);
            showFeedback('History exported to JSON!');
        } else {
            showFeedback('Invalid export type.', 'error');
        }
    });

    // Toggle dark mode
    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
    });

    // Load theme on page load
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
    }

    // Initialize charts
    function initCharts() {
        const dates = Object.keys(tiffinData).sort((a, b) => new Date(a) - new Date(b));
        const counts = dates.map(date => tiffinData[date]);

        // Daily chart
        new Chart(dailyChartCanvas, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Daily Tiffins',
                    data: counts,
                    borderColor: 'rgba(75, 192, 192, 1)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        // Monthly chart
        const monthlyData = {};
        dates.forEach(date => {
            const month = date.substring(0, 7);
            monthlyData[month] = (monthlyData[month] || 0) + tiffinData[date];
        });
        const months = Object.keys(monthlyData);
        const monthlyCounts = months.map(month => monthlyData[month]);

        new Chart(monthlyChartCanvas, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [{
                    label: 'Monthly Tiffins',
                    data: monthlyCounts,
                    backgroundColor: 'rgba(153, 102, 255, 0.2)',
                    borderColor: 'rgba(153, 102, 255, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Initialize calendar
    function initCalendar() {
        const calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            events: Object.keys(tiffinData).map(date => ({
                title: `${tiffinData[date]} tiffins`,
                start: date,
                allDay: true
            })),
            dateClick: function(info) {
                const count = prompt(`Add count for ${info.dateStr}:`, tiffinData[info.dateStr] || '');
                if (count !== null && !isNaN(parseInt(count)) && parseInt(count) >= 0) {
                    tiffinData[info.dateStr] = parseInt(count);
                    localStorage.setItem('tiffinData', JSON.stringify(tiffinData));
                    loadHistory();
                    calculateTotals();
                    initCharts();
                    calendar.refetchEvents();
                    showFeedback('Count added!');
                }
            }
        });
        calendar.render();
    }

    // Request notification permission and set up reminders
    if ('Notification' in window) {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                // Set daily reminder at 8 PM
                const now = new Date();
                const reminderTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0, 0);
                if (now > reminderTime) reminderTime.setDate(reminderTime.getDate() + 1);
                const timeUntilReminder = reminderTime - now;
                setTimeout(() => {
                    new Notification('Tiffin Reminder', {
                        body: 'Don\'t forget to log your tiffin count!',
                        icon: 'favicon.ico'
                    });
                    // Repeat daily
                    setInterval(() => {
                        new Notification('Tiffin Reminder', {
                            body: 'Don\'t forget to log your tiffin count!',
                            icon: 'favicon.ico'
                        });
                    }, 24 * 60 * 60 * 1000);
                }, timeUntilReminder);
            }
        });
    }

    // Initial load
    loadHistory();
    calculateTotals();
    initCharts();
    initCalendar();
});
