// EMA Lojistik - Gerçek Zamanlı Ekonomik Veri Yedekleme Sistemi
// Bu dosya API'lar çalışmadığında kullanılacak yedek veri kaynaklarını içerir

// Manuel güncelleme sistemi (günlük kontrol edilmesi önerilir)
const backupEconomicData = {
    // Yakıt fiyatları - günlük güncellenmeli
    fuel: {
        diesel: 32.85, // ₺/L (manüel güncelle)
        lastManualUpdate: '2024-12-15',
        sources: [
            'https://www.opet.com.tr/akaryakit-fiyatlari',
            'https://www.po.com.tr/akaryakit-fiyatlari',
            'https://www.shell.com.tr/akaryakit-fiyatlari'
        ]
    },

    // Enflasyon oranları - aylık güncellenmeli
    inflation: {
        annual: 64.8, // % yıllık (TCMB/TÜİK verisi)
        monthly: 3.2, // % aylık
        lastOfficialUpdate: '2024-12-01',
        source: 'TCMB/TÜİK'
    },

    // Döviz kurları - günlük güncellenmeli
    exchange: {
        usd: 29.25, // ₺/USD
        eur: 31.80, // ₺/EUR
        lastUpdate: '2024-12-15',
        source: 'TCMB'
    },

    // İşçilik maliyetleri - çeyrek yıl güncellenmeli
    labor: {
        hourlyRate: 78, // ₺/saat
        minimumWage: 17002, // ₺/ay (2024 asgari ücret)
        socialSecurityMultiplier: 1.35, // Sosyal güvenlik + vergi çarpanı
        lastUpdate: '2024-12-01'
    }
};

// API çalışmazsa yedek verileri kullan
function getBackupData() {
    const now = new Date();
    const lastUpdate = new Date(backupEconomicData.fuel.lastManualUpdate);
    const daysDifference = (now - lastUpdate) / (1000 * 60 * 60 * 24);

    // Eğer veriler 3 günden eskiyse uyarı ver
    if (daysDifference > 3) {
        console.warn('⚠️ Yedek ekonomik veriler güncel değil! Manuel güncelleme gerekli.');
        console.warn(`Son güncelleme: ${backupEconomicData.fuel.lastManualUpdate}`);
    }

    return {
        fuelPricePerLiter: backupEconomicData.fuel.diesel,
        inflationRate: backupEconomicData.inflation.annual / 100,
        exchangeRate: backupEconomicData.exchange.usd,
        laborCost: backupEconomicData.labor.hourlyRate,
        lastUpdated: backupEconomicData.fuel.lastManualUpdate,
        dataSource: 'BACKUP'
    };
}

// Manuel veri güncelleme rehberi
const updateInstructions = {
    daily: [
        '1. Yakıt fiyatlarını kontrol et: opet.com.tr, po.com.tr',
        '2. Döviz kurlarını güncelle: tcmb.gov.tr',
        '3. api-backup-system.js dosyasındaki değerleri güncelle'
    ],

    monthly: [
        '1. TCMB enflasyon verilerini kontrol et',
        '2. TÜİK aylık fiyat endekslerini incele',
        '3. Enflasyon oranlarını güncelle'
    ],

    quarterly: [
        '1. Asgari ücret değişikliklerini kontrol et',
        '2. Sosyal güvenlik primlerindeki değişiklikleri incele',
        '3. İşçilik maliyetlerini güncelle'
    ]
};

console.log('📋 Manuel güncelleme rehberi:', updateInstructions);

export { backupEconomicData, getBackupData, updateInstructions };