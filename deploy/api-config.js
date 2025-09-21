// EMA Lojistik - API Yapılandırma Dosyası
// Bu dosya API key'leri ve endpoint'leri içerir

// API Key yapılandırması - GÜVENLİ ŞEKILDE SAKLANMALI!
// Üretimde bu değerler environment variable'lardan alınmalı
const API_CONFIG = {
    // TCMB EVDS API
    tcmb: {
        apiKey: '', // TCMB EVDS API key buraya girilmeli
        baseUrl: 'https://evds2.tcmb.gov.tr/service/evds/',
        endpoints: {
            inflation: 'series=TP.FE.OKTG01&type=json&frequency=5&aggregationTypes=avg',
            exchange: 'series=TP.DK.USD.S.YTL&type=json'
        },
        // TCMB API kayıt linki: https://evds2.tcmb.gov.tr/
        registrationInfo: {
            url: 'https://evds2.tcmb.gov.tr/',
            note: '2024 Nisan sonrası authentication zorunlu'
        }
    },

    // CollectAPI
    collect: {
        apiKey: '', // CollectAPI key buraya girilmeli
        baseUrl: 'https://api.collectapi.com/',
        endpoints: {
            fuel: 'gasPrice/turkiye',
            inflation: 'economy/inflationOfTurkey',
            exchange: 'economy/exchange'
        },
        // CollectAPI kayıt linki: https://collectapi.com/
        registrationInfo: {
            url: 'https://collectapi.com/',
            note: 'Aylık 1000 ücretsiz çağrı'
        }
    },

    // Yedek API servisleri
    alternatives: {
        // Benzinlitre.com (eğer public API varsa)
        benzinlitre: {
            baseUrl: 'https://api.benzinlitre.com/',
            endpoint: 'gasoline'
        },
        // Diğer potansiyel kaynaklar
        exchangeRateApi: {
            baseUrl: 'https://api.exchangerate-api.com/v4/latest/',
            endpoint: 'TRY'
        }
    },

    // Rate limiting ve cache ayarları
    settings: {
        requestTimeout: 10000, // 10 saniye
        retryAttempts: 3,
        cacheExpiration: 1800000, // 30 dakika (milliseconds)
        updateInterval: 1800000 // 30 dakika
    }
};

// API Key kontrol fonksiyonu
function validateApiKeys() {
    const issues = [];

    if (!API_CONFIG.tcmb.apiKey) {
        issues.push('❌ TCMB EVDS API key eksik');
    }

    if (!API_CONFIG.collect.apiKey) {
        issues.push('❌ CollectAPI key eksik');
    }

    if (issues.length > 0) {
        console.warn('⚠️ API Yapılandırma Uyarıları:');
        issues.forEach(issue => console.warn(issue));
        console.warn('📝 API key'leri api-config.js dosyasından güncelleyin');

        return false;
    }

    console.log('✅ Tüm API key'leri yapılandırılmış');
    return true;
}

// URL builder fonksiyonları
function buildTCMBUrl(endpoint, startDate, endDate) {
    const today = new Date().toISOString().split('T')[0];
    const actualStartDate = startDate || today;
    const actualEndDate = endDate || today;

    return `${API_CONFIG.tcmb.baseUrl}${endpoint}&startDate=${actualStartDate}&endDate=${actualEndDate}`;
}

function buildCollectUrl(endpoint) {
    return `${API_CONFIG.collect.baseUrl}${endpoint}`;
}

// Request header builder
function buildHeaders(apiType) {
    const headers = {
        'Content-Type': 'application/json'
    };

    switch (apiType) {
        case 'tcmb':
            if (API_CONFIG.tcmb.apiKey) {
                headers['key'] = API_CONFIG.tcmb.apiKey;
            }
            break;
        case 'collect':
            if (API_CONFIG.collect.apiKey) {
                headers['authorization'] = `apikey ${API_CONFIG.collect.apiKey}`;
            }
            break;
    }

    return headers;
}

// API Setup talimatları
const SETUP_INSTRUCTIONS = {
    tcmb: [
        '1. https://evds2.tcmb.gov.tr/ adresine gidin',
        '2. "Kullanıcı Kaydı" ile hesap oluşturun',
        '3. Email doğrulaması yapın',
        '4. "API Key" bölümünden key alın',
        '5. api-config.js dosyasında tcmb.apiKey alanına yapıştırın'
    ],
    collect: [
        '1. https://collectapi.com/ adresine gidin',
        '2. "Sign Up" ile ücretsiz hesap oluşturun',
        '3. Dashboard\'dan API key kopyalayın',
        '4. api-config.js dosyasında collect.apiKey alanına yapıştırın',
        '5. Fuel Price ve Economy paketlerini aktif edin'
    ]
};

console.log('📋 API Kurulum Talimatları:');
console.log('TCMB EVDS API:', SETUP_INSTRUCTIONS.tcmb);
console.log('CollectAPI:', SETUP_INSTRUCTIONS.collect);

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { API_CONFIG, validateApiKeys, buildTCMBUrl, buildCollectUrl, buildHeaders, SETUP_INSTRUCTIONS };
} else {
    window.API_CONFIG = API_CONFIG;
    window.validateApiKeys = validateApiKeys;
    window.buildTCMBUrl = buildTCMBUrl;
    window.buildCollectUrl = buildCollectUrl;
    window.buildHeaders = buildHeaders;
    window.SETUP_INSTRUCTIONS = SETUP_INSTRUCTIONS;
}