// DOM elementlerini seç
const wakeTimesGrid = document.getElementById('wake-times');

// Sayfa yüklendiğinde uyku periyotlarını hesapla
document.addEventListener('DOMContentLoaded', function() {
    calculateWakeTimes();
});

// Uyku döngüsü hesaplama fonksiyonu
function calculateWakeTimes() {
    // Şu anki saati al
    const now = new Date();
    
    // 90 dakikalık uyku döngüleri (1.5 saat)
    const sleepCycleMinutes = 90;
    
    // 15 dakika uykuya dalma süresi
    const fallAsleepMinutes = 15;
    
    // Uyanma saatlerini hesapla (1-6 döngü)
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

    // Sonuçları göster
    displayWakeTimes(wakeTimes);
}

// Uyanma saatlerini görüntüleme fonksiyonu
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
        
        // Tıklanabilir yap ve kopyalama özelliği ekle
        timeElement.addEventListener('click', () => {
            copyToClipboard(timeString);
            showCopyFeedback(timeElement);
        });
        
        // Hover tooltip ekle
        timeElement.title = wakeTime.isOptimal ? 
            'Optimal uyku süresi - Tıklayarak kopyalayın' : 
            'Tıklayarak kopyalayın';
        
        wakeTimesGrid.appendChild(timeElement);
    });
}

// Panoya kopyalama fonksiyonu
function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).catch(err => {
            console.error('Kopyalama başarısız:', err);
            fallbackCopyToClipboard(text);
        });
    } else {
        fallbackCopyToClipboard(text);
    }
}

// Fallback kopyalama (eski tarayıcılar için)
function fallbackCopyToClipboard(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
    } catch (err) {
        console.error('Fallback kopyalama başarısız:', err);
    }
    
    document.body.removeChild(textArea);
}

// Kopyalama geri bildirimi
function showCopyFeedback(element) {
    const originalText = element.innerHTML;
    
    element.innerHTML = `
        <div class="time" style="font-size: 1.5rem; margin-bottom: 15px;">✓ Kopyalandı!</div>
    `;
    
    element.style.background = '#1a1a1a';
    element.style.color = '#ffffff';
    element.style.borderColor = '#333333';
    
    setTimeout(() => {
        element.innerHTML = originalText;
        element.style.background = element.classList.contains('optimal') ? '#1a1a1a' : '#0a0a0a';
        element.style.color = '#ffffff';
        element.style.borderColor = element.classList.contains('optimal') ? '#333333' : '#1a1a1a';
    }, 2000);
}

// Klavye kısayolları
document.addEventListener('keydown', function(e) {
    // R tuşu ile yeniden hesapla
    if (e.key === 'r' || e.key === 'R') {
        calculateWakeTimes();
    }
    
    // F5 ile sayfayı yenile
    if (e.key === 'F5') {
        location.reload();
    }
});

// Her dakika güncelle (opsiyonel)
setInterval(function() {
    // Sadece saat değiştiyse güncelle
    const currentMinute = new Date().getMinutes();
    if (currentMinute === 0) {
        calculateWakeTimes();
    }
}, 60000); // 1 dakika
