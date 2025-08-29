
const wakeTimesGrid = document.getElementById('wake-times');


document.addEventListener('DOMContentLoaded', function() {
    calculateWakeTimes();
    
    // Wake Up başlığına tıklanabilirlik ekle
    const titleElement = document.querySelector('.title');
    titleElement.style.cursor = 'pointer';
    titleElement.addEventListener('click', function() {
        calculateWakeTimes();
    });
});

function calculateWakeTimes() {

    const now = new Date();
    

    const sleepCycleMinutes = 90;
    

    const fallAsleepMinutes = 15;
    

    const wakeTimes = [];
    
    for (let cycles = 1; cycles <= 6; cycles++) {
        const totalSleepMinutes = (cycles * sleepCycleMinutes) + fallAsleepMinutes;
        const wakeTime = new Date(now.getTime() + totalSleepMinutes * 60000);
        
        wakeTimes.push({
            time: wakeTime,
            cycles: cycles,
            isOptimal: cycles === 5 || cycles === 6 // 5-6 döngü optimal
        });
    }

  
    displayWakeTimes(wakeTimes);
}


function displayWakeTimes(wakeTimes) {
    wakeTimesGrid.innerHTML = '';
    
    wakeTimes.forEach((wakeTime, index) => {
        const timeElement = document.createElement('div');
        timeElement.className = `wake-time ${wakeTime.isOptimal ? 'optimal' : ''}`;
        
        const timeString = wakeTime.time.toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        
        timeElement.innerHTML = `
            <div class="time">${timeString}</div>
        `;
        
 
        timeElement.title = wakeTime.isOptimal ? 
            'Optimal uyku süresi' : 
            'Uyku zamanı';
        
        wakeTimesGrid.appendChild(timeElement);
    });
}




document.addEventListener('keydown', function(e) {
   
    if (e.key === 'r' || e.key === 'R') {
        calculateWakeTimes();
    }

    if (e.key === 'F5') {
        location.reload();
    }
});


function updateAtNextMinute() {
    const now = new Date();
    const currentSeconds = now.getSeconds();
    const currentMilliseconds = now.getMilliseconds();
    

    const delay = (60 - currentSeconds) * 1000 - currentMilliseconds;
    
    setTimeout(function() {
        calculateWakeTimes();
  
        setInterval(calculateWakeTimes, 60000);
    }, delay);
}


updateAtNextMinute();
