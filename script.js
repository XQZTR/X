// DOM elementlerini seç
const wakeTimesGrid = document.getElementById('wake-times');
const locationInfo = document.getElementById('location-info');
const locationRefreshBtn = document.getElementById('location-refresh-btn');

// Kullanıcı konumu (varsayılan olarak İstanbul)
let userLocation = {
    lat: 41.0082,
    lon: 28.9784,
    city: 'İstanbul'
};

// Hava durumu API anahtarı - WeatherAPI.com
const WEATHER_API_KEY = '16609266b83942719fb122106252606';

// Konum bilgisi görünürlük durumu
let isLocationInfoVisible = false;

// Sayfa yüklendiğinde konum izni iste ve uyku periyotlarını hesapla
document.addEventListener('DOMContentLoaded', function() {
    // localStorage'dan konum bilgisi görünürlük tercihini al
    loadLocationInfoPreference();
    
    getUserLocation();
});

// Konum bilgisi görünürlüğünü toggle etme fonksiyonu
function toggleLocationInfo() {
    isLocationInfoVisible = !isLocationInfoVisible;
    
    if (isLocationInfoVisible) {
        locationInfo.style.display = 'block';
        locationRefreshBtn.style.display = 'inline-block';
    } else {
        locationInfo.style.display = 'none';
        locationRefreshBtn.style.display = 'none';
    }
    
    // Tercihi localStorage'a kaydet
    saveLocationInfoPreference();
}

// Konum bilgisi görünürlük tercihini localStorage'a kaydetme
function saveLocationInfoPreference() {
    localStorage.setItem('locationInfoVisible', JSON.stringify(isLocationInfoVisible));
}

// Konum bilgisi görünürlük tercihini localStorage'dan yükleme
function loadLocationInfoPreference() {
    const savedPreference = localStorage.getItem('locationInfoVisible');
    if (savedPreference !== null) {
        isLocationInfoVisible = JSON.parse(savedPreference);
        
        if (isLocationInfoVisible) {
            locationInfo.style.display = 'block';
            locationRefreshBtn.style.display = 'inline-block';
        } else {
            locationInfo.style.display = 'none';
            locationRefreshBtn.style.display = 'none';
        }
    }
}

// Kullanıcı konumunu alma fonksiyonu
function getUserLocation() {
    if (navigator.geolocation) {
        console.log('Konum izni isteniyor...');
        
        navigator.geolocation.getCurrentPosition(
            // Başarılı konum alma
            function(position) {
                userLocation.lat = position.coords.latitude;
                userLocation.lon = position.coords.longitude;
                
                console.log('Kullanıcı konumu alındı:', userLocation);
                
                // Şehir adını al
                getCityName(userLocation.lat, userLocation.lon);
            },
            // Konum alma hatası
            function(error) {
                console.log('Konum alınamadı, varsayılan konum kullanılıyor:', error.message);
                // Varsayılan konum ile devam et
                calculateWakeTimes();
            },
            // Konum alma seçenekleri
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    } else {
        console.log('Geolocation desteklenmiyor, varsayılan konum kullanılıyor');
        calculateWakeTimes();
    }
}

// Koordinatlardan şehir adını alma fonksiyonu
async function getCityName(lat, lon) {
    try {
        const response = await fetch(
            `https://api.weatherapi.com/v1/current.json?key=${WEATHER_API_KEY}&q=${lat},${lon}&aqi=no`
        );
        
        if (response.ok) {
            const data = await response.json();
            userLocation.city = data.location.name;
            console.log('Şehir adı alındı:', userLocation.city);
            
            // HTML'de şehir adını güncelle
            updateLocationDisplay();
        }
    } catch (error) {
        console.error('Şehir adı alınamadı:', error);
    }
    
    // Uyku periyotlarını hesapla
    calculateWakeTimes();
}

// HTML'de konum bilgisini güncelleme
function updateLocationDisplay() {
    const locationElement = document.querySelector('.location');
    if (locationElement) {
        locationElement.textContent = `📍 ${userLocation.city}`;
    }
}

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

    // Hava durumu bilgilerini al ve sonuçları göster
    getWeatherInfo(wakeTimes);
}

// Hava durumu bilgilerini alma fonksiyonu
async function getWeatherInfo(wakeTimes) {
    try {
        console.log('Hava durumu bilgileri alınıyor...');
        console.log('Kullanılan konum:', userLocation);
        
        // WeatherAPI.com ile güneş doğuşu/batışı ve hava durumu bilgilerini al
        const weatherResponse = await fetch(
            `https://api.weatherapi.com/v1/forecast.json?key=${WEATHER_API_KEY}&q=${userLocation.lat},${userLocation.lon}&days=1&aqi=no`
        );
        
        console.log('API yanıtı:', weatherResponse.status);
        
        if (!weatherResponse.ok) {
            throw new Error(`HTTP ${weatherResponse.status}: ${weatherResponse.statusText}`);
        }
        
        const weatherData = await weatherResponse.json();
        console.log('Hava durumu verisi:', weatherData);
        
        // API verisini detaylı kontrol et
        if (!weatherData.forecast || !weatherData.forecast.forecastday || !weatherData.forecast.forecastday[0]) {
            throw new Error('API veri formatı beklenenden farklı');
        }
        
        const forecastDay = weatherData.forecast.forecastday[0];
        console.log('Forecast gün verisi:', forecastDay);
        
        if (!forecastDay.astro || !forecastDay.astro.sunrise || !forecastDay.astro.sunset) {
            throw new Error('Güneş doğuşu/batışı verisi bulunamadı');
        }
        
        // Güneş doğuşu ve batışı saatlerini al ve parse et
        const sunriseTime = forecastDay.astro.sunrise; // "06:45 AM" formatında
        const sunsetTime = forecastDay.astro.sunset;   // "07:30 PM" formatında
        
        console.log('Ham güneş doğuşu:', sunriseTime);
        console.log('Ham güneş batışı:', sunsetTime);
        
        // Tarih formatını parse et
        const sunrise = parseTimeString(sunriseTime);
        const sunset = parseTimeString(sunsetTime);
        
        if (!sunrise || !sunset) {
            throw new Error('Tarih formatı parse edilemedi');
        }
        
        console.log('Parse edilen güneş doğuşu:', sunrise.toLocaleTimeString('tr-TR'));
        console.log('Parse edilen güneş batışı:', sunset.toLocaleTimeString('tr-TR'));
        
        // Günün genel hava durumunu al
        const dayCondition = forecastDay.day.condition.text.toLowerCase();
        const isCloudy = dayCondition.includes('cloudy') || dayCondition.includes('overcast') || dayCondition.includes('partly cloudy');
        const isRainy = dayCondition.includes('rain') || dayCondition.includes('drizzle') || dayCondition.includes('shower');
        const isStormy = dayCondition.includes('thunder') || dayCondition.includes('storm');
        
        console.log('Günlük hava durumu:', dayCondition);
        console.log('Bulutlu mu:', isCloudy);
        console.log('Yağmurlu mu:', isRainy);
        console.log('Fırtınalı mı:', isStormy);
        
        // Her uyanma saati için gün/gece bilgisini belirle
        wakeTimes.forEach(wakeTime => {
            wakeTime.weatherInfo = determineTimeOfDay(wakeTime.time, sunrise, sunset, isCloudy, isRainy, isStormy);
            console.log(`Periyot ${wakeTime.cycles}: ${wakeTime.time.toLocaleTimeString('tr-TR')} - ${wakeTime.weatherInfo}`);
        });
        
        // Sonuçları göster
        displayWakeTimes(wakeTimes);
        
    } catch (error) {
        console.error('Hava durumu hatası:', error);
        
        // Hata durumunda varsayılan gün/gece hesaplaması yap
        console.log('Varsayılan hesaplama yapılıyor...');
        wakeTimes.forEach(wakeTime => {
            wakeTime.weatherInfo = determineTimeOfDayDefault(wakeTime.time);
        });
        
        displayWakeTimes(wakeTimes);
    }
}

// Tarih string'ini parse etme fonksiyonu
function parseTimeString(timeString) {
    try {
        // "06:45 AM" veya "07:30 PM" formatını parse et
        const timeRegex = /(\d{1,2}):(\d{2})\s*(AM|PM)/i;
        const match = timeString.match(timeRegex);
        
        if (!match) {
            console.error('Tarih formatı eşleşmedi:', timeString);
            return null;
        }
        
        let hours = parseInt(match[1]);
        const minutes = parseInt(match[2]);
        const period = match[3].toUpperCase();
        
        // PM ise 12 ekle (12 PM hariç)
        if (period === 'PM' && hours !== 12) {
            hours += 12;
        }
        
        // AM ve 12 ise 0 yap
        if (period === 'AM' && hours === 12) {
            hours = 0;
        }
        
        // Bugünün tarihini al ve saat bilgisini ekle
        const today = new Date();
        const parsedTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes);
        
        console.log(`Parse edilen: ${hours}:${minutes} ${period} -> ${parsedTime.toLocaleTimeString('tr-TR')}`);
        
        return parsedTime;
        
    } catch (error) {
        console.error('Tarih parse hatası:', error);
        return null;
    }
}

// Varsayılan gün/gece hesaplama (API çalışmazsa)
function determineTimeOfDayDefault(wakeTime) {
    const hour = wakeTime.getHours();
    
    if (hour >= 6 && hour < 18) {
        return 'day'; // 06:00-18:00 arası gündüz
    } else if (hour >= 5 && hour < 6) {
        return 'dawn'; // 05:00-06:00 arası şafak
    } else if (hour >= 18 && hour < 19) {
        return 'dusk'; // 18:00-19:00 arası alacakaranlık
    } else {
        return 'night'; // 19:00-05:00 arası gece
    }
}

// Gelişmiş gün/gece bilgisini belirleme fonksiyonu
function determineTimeOfDay(wakeTime, sunrise, sunset, isCloudy, isRainy, isStormy) {
    const wakeHour = wakeTime.getHours();
    const wakeMinutes = wakeTime.getMinutes();
    const wakeTimeInMinutes = wakeHour * 60 + wakeMinutes;
    
    const sunriseHour = sunrise.getHours();
    const sunriseMinutes = sunrise.getMinutes();
    const sunriseInMinutes = sunriseHour * 60 + sunriseMinutes;
    
    const sunsetHour = sunset.getHours();
    const sunsetMinutes = sunset.getMinutes();
    const sunsetInMinutes = sunsetHour * 60 + sunsetMinutes;
    
    // Gün doğuşu öncesi 1 saat (şafak)
    const dawnStart = sunriseInMinutes - 60;
    // Gün doğuşu sonrası 1 saat
    const dawnEnd = sunriseInMinutes + 60;
    // Gün batımı öncesi 1 saat (alacakaranlık)
    const duskStart = sunsetInMinutes - 60;
    // Gün batımı sonrası 1 saat
    const duskEnd = sunsetInMinutes + 60;
    
    console.log(`Uyanma saati: ${wakeHour}:${wakeMinutes} (${wakeTimeInMinutes} dakika)`);
    console.log(`Güneş doğuşu: ${sunriseHour}:${sunriseMinutes} (${sunriseInMinutes} dakika)`);
    console.log(`Güneş batışı: ${sunsetHour}:${sunsetMinutes} (${sunsetInMinutes} dakika)`);
    
    let baseCondition;
    
    if (wakeTimeInMinutes >= dawnStart && wakeTimeInMinutes <= dawnEnd) {
        baseCondition = 'dawn'; // Şafak
    } else if (wakeTimeInMinutes >= sunriseInMinutes && wakeTimeInMinutes < sunsetInMinutes) {
        baseCondition = 'day'; // Gündüz
    } else if (wakeTimeInMinutes >= duskStart && wakeTimeInMinutes <= duskEnd) {
        baseCondition = 'dusk'; // Alacakaranlık
    } else {
        baseCondition = 'night'; // Gece
    }
    
    // Hava durumuna göre detaylandır
    if (baseCondition === 'day') {
        if (isStormy) {
            return 'stormy-day'; // Fırtınalı gündüz
        } else if (isRainy) {
            return 'rainy-day'; // Yağmurlu gündüz
        } else if (isCloudy) {
            return 'cloudy-day'; // Bulutlu gündüz
        } else {
            return 'sunny-day'; // Güneşli gündüz
        }
    } else if (baseCondition === 'night') {
        if (isRainy) {
            return 'rainy-night'; // Yağmurlu gece
        } else if (isStormy) {
            return 'stormy-night'; // Fırtınalı gece
        } else {
            return 'clear-night'; // Açık gece
        }
    } else if (baseCondition === 'dawn') {
        if (isCloudy) {
            return 'cloudy-dawn'; // Bulutlu şafak
        } else {
            return 'clear-dawn'; // Açık şafak
        }
    } else if (baseCondition === 'dusk') {
        if (isCloudy) {
            return 'cloudy-dusk'; // Bulutlu alacakaranlık
        } else {
            return 'clear-dusk'; // Açık alacakaranlık
        }
    }
    
    return baseCondition;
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
        
        const cyclesText = wakeTime.cycles === 1 ? 'periyot' : 'periyot';
        
        // Hava durumu bilgisi için CSS sınıfı
        const weatherClass = wakeTime.weatherInfo || 'unknown';
        const weatherText = getWeatherText(wakeTime.weatherInfo);
        
        timeElement.innerHTML = `
            <div class="time">${timeString}</div>
            <div class="cycles">${wakeTime.cycles}. ${cyclesText}</div>
            <div class="weather-info ${weatherClass}">${weatherText}</div>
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

// Gelişmiş hava durumu metni alma fonksiyonu
function getWeatherText(weatherInfo) {
    switch(weatherInfo) {
        case 'clear-dawn':
            return '<span class="weather-icon">🌅</span><span class="weather-text">Açık Şafak</span><span class="weather-detail">Güneş doğuşu öncesi</span>';
        case 'cloudy-dawn':
            return '<span class="weather-icon">🌅</span><span class="weather-text">Bulutlu Şafak</span><span class="weather-detail">Bulutlu gün doğuşu</span>';
        case 'sunny-day':
            return '<span class="weather-icon">☀️</span><span class="weather-text">Güneşli Gündüz</span><span class="weather-detail">Açık gökyüzü</span>';
        case 'cloudy-day':
            return '<span class="weather-icon">⛅</span><span class="weather-text">Bulutlu Gündüz</span><span class="weather-detail">Bulutlu hava</span>';
        case 'rainy-day':
            return '<span class="weather-icon">🌧️</span><span class="weather-text">Yağmurlu Gündüz</span><span class="weather-detail">Yağmur yağıyor</span>';
        case 'stormy-day':
            return '<span class="weather-icon">⛈️</span><span class="weather-text">Fırtınalı Gündüz</span><span class="weather-detail">Gök gürültülü</span>';
        case 'clear-dusk':
            return '<span class="weather-icon">🌆</span><span class="weather-text">Açık Alacakaranlık</span><span class="weather-detail">Güneş batımı</span>';
        case 'cloudy-dusk':
            return '<span class="weather-icon">🌆</span><span class="weather-text">Bulutlu Alacakaranlık</span><span class="weather-detail">Bulutlu gün batımı</span>';
        case 'clear-night':
            return '<span class="weather-icon">🌙</span><span class="weather-text">Açık Gece</span><span class="weather-detail">Yıldızlı gökyüzü</span>';
        case 'rainy-night':
            return '<span class="weather-icon">🌧️</span><span class="weather-icon">Yağmurlu Gece</span><span class="weather-detail">Gece yağmuru</span>';
        case 'stormy-night':
            return '<span class="weather-icon">⛈️</span><span class="weather-text">Fırtınalı Gece</span><span class="weather-detail">Gece fırtınası</span>';
        case 'dawn':
            return '<span class="weather-icon">🌅</span><span class="weather-text">Şafak</span><span class="weather-detail">Gün doğuşu</span>';
        case 'day':
            return '<span class="weather-icon">☀️</span><span class="weather-text">Gündüz</span><span class="weather-detail">Güneşli saatler</span>';
        case 'dusk':
            return '<span class="weather-icon">🌆</span><span class="weather-text">Alacakaranlık</span><span class="weather-detail">Gün batımı</span>';
        case 'night':
            return '<span class="weather-icon">🌙</span><span class="weather-text">Gece</span><span class="weather-detail">Karanlık saatler</span>';
        default:
            return '<span class="weather-icon">❓</span><span class="weather-text">Bilinmiyor</span><span class="weather-detail">Veri yok</span>';
    }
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
        <div class="cycles">${originalText.split('cycles">')[1] ? originalText.split('cycles">')[1].replace('</div>', '') : ''}</div>
        <div class="weather-info">${originalText.split('weather-info')[1] ? originalText.split('weather-info')[1].replace('</div>', '') : ''}</div>
    `;
    
    element.style.background = '#ffffff';
    element.style.color = '#000000';
    element.style.borderColor = '#ffffff';
    
    setTimeout(() => {
        element.innerHTML = originalText;
        element.style.background = element.classList.contains('optimal') ? '#ffffff' : '#111111';
        element.style.color = element.classList.contains('optimal') ? '#000000' : '#ffffff';
        element.style.borderColor = element.classList.contains('optimal') ? '#ffffff' : '#333333';
    }, 2000);
}

// Konum yenileme butonu ekleme
function addLocationRefreshButton() {
    const header = document.querySelector('.header');
    const refreshButton = document.createElement('button');
    refreshButton.className = 'location-refresh-btn';
    refreshButton.innerHTML = '🔄 Konumu Yenile';
    refreshButton.title = 'Konumu yeniden al';
    
    refreshButton.addEventListener('click', function() {
        getUserLocation();
    });
    
    header.appendChild(refreshButton);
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
    
    // L tuşu ile konumu yenile
    if (e.key === 'l' || e.key === 'L') {
        getUserLocation();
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
