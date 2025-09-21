// Global variables for step management
let currentStep = 1;
const totalSteps = 5;
let calculatorData = {
    serviceType: null,
    serviceValue: null,
    pickupCity: null,
    deliveryCity: null,
    pickupFloor: null,
    deliveryFloor: null,
    extraServices: []
};

document.addEventListener('DOMContentLoaded', function() {
    // Set current year
    const currentYearElement = document.getElementById('current-year');
    if (currentYearElement) {
        currentYearElement.textContent = new Date().getFullYear();
    }

    // Header scroll shadow
    const header = document.getElementById('header');
    function handleScroll() {
        if (window.scrollY > 10) {
            header.classList.add('header--shadow');
        } else {
            header.classList.remove('header--shadow');
        }
    }
    window.addEventListener('scroll', handleScroll);

    // Mobile navigation toggle
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navMenu.classList.toggle('nav__menu--open');
        });

        // Close menu when clicking on a link
        const navLinks = navMenu.querySelectorAll('.nav__link');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                navMenu.classList.remove('nav__menu--open');
            });
        });
    }

    // Initialize step system
    initializeStepSystem();

    // Preselect service on contact page based on URL param
    try {
        const params = new URLSearchParams(window.location.search || '');
        const serviceParam = params.get('service');
        if (serviceParam) {
            const serviceSelect = document.getElementById('service-type');
            if (serviceSelect) {
                const map = { parca: 'parca-esya', ev: 'ev', ofis: 'ofis' };
                const target = map[serviceParam] || serviceParam;
                // Only assign if option exists; otherwise inject if ev/ofis
                const hasOption = Array.from(serviceSelect.options).some(o => o.value === target);
                if (hasOption) {
                    serviceSelect.value = target;
                } else if (target === 'ev' || target === 'ofis') {
                    const labels = { ev: 'Ev Ta�Y��ma', ofis: 'Ofis Ta�Y��ma' };
                    const opt = document.createElement('option');
                    opt.value = target;
                    opt.textContent = labels[target] || target;
                    // Insert just after the placeholder option if present
                    const insertIndex = serviceSelect.options.length > 0 ? 1 : 0;
                    if (serviceSelect.options.length > insertIndex) {
                        serviceSelect.insertBefore(opt, serviceSelect.options[insertIndex]);
                    } else {
                        serviceSelect.appendChild(opt);
                    }
                    serviceSelect.value = target;
                }
            }
        }
    } catch (e) {
        console.warn('Service preselect error:', e);
    }

    // Initialize selection handlers
    initializeSelectionHandlers();

    // Enhanced Price calculator with Turkish economic factors
    const distanceInput = document.getElementById('distance');
    const floorPickupInput = document.getElementById('floor-pickup');
    const floorDeliveryInput = document.getElementById('floor-delivery');
    const volumeSelect = document.getElementById('volume');
    const packingCheckbox = document.getElementById('packing');
    const insuranceCheckbox = document.getElementById('insurance');
    const expressCheckbox = document.getElementById('express');
    const calculatedPriceElement = document.getElementById('total-price');

    // Price breakdown elements
    const basePriceElement = document.getElementById('base-price');
    const distancePriceElement = document.getElementById('distance-price');
    const floorPriceElement = document.getElementById('floor-price');
    const volumeMultiplierElement = document.getElementById('volume-multiplier');
    const extrasPriceElement = document.getElementById('extras-price');
    const fuelPriceElement = document.getElementById('fuel-price');
    const vatPriceElement = document.getElementById('vat-price');

    // Turkish economic factors - will be updated from APIs
    let economicFactors = {
        fuelPricePerLiter: 52.50, // Current diesel price in Turkey (₺/L) - KDV dahil güncel
        fuelConsumptionPer100Km: 25, // Liters per 100km for commercial vehicles
        inflationRate: 0.47, // Annual inflation rate (will be fetched from API)
        vatRate: 0.20, // 20% VAT
        laborCostPerHour: 85, // Average labor cost per hour (₺) - güncel
        baseOperatingCost: 450, // Base operating cost adjusted for inflation
        lastUpdated: new Date().toISOString().split('T')[0],
        dataSource: 'API'
    };

    // Belirli tarih için yakıt fiyatları çekme
    async function updateFuelPricesForDate(targetDate) {
        const dateStr = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD
        const apiSources = [
            {
                name: 'TCMB_EVDS',
                url: `https://evds2.tcmb.gov.tr/service/evds/series=TP.AB.A07&startDate=${dateStr}&endDate=${dateStr}&type=json`,
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.items?.[0]?.TP_AB_A07 ? parseFloat(data.items[0].TP_AB_A07) : null
            },
            {
                name: 'EPDK_API',
                url: `https://api.epdk.gov.tr/yakit/fiyat?date=${dateStr}`,
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.motorin ? parseFloat(data.motorin) : null
            },
            {
                name: 'PETDER_API',
                url: 'https://api.petder.org.tr/v1/fuel-prices',
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.diesel ? parseFloat(data.diesel) : null
            },
            {
                name: 'OPET_API',
                url: 'https://api.opet.com.tr/prices',
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.find(f => f.type === 'diesel')?.price ? parseFloat(data.find(f => f.type === 'diesel').price) : null
            },
            {
                name: 'SHELL_API',
                url: 'https://api.shell.com.tr/fuel-prices',
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.diesel ? parseFloat(data.diesel) : null
            }
        ];

        // API çağrıları şimdilik devre dışı - CORS ve DNS sorunları için
        // for (const source of apiSources) {
        //     try {
        //         const response = await fetch(source.url, {
        //             method: 'GET',
        //             headers: source.headers,
        //             timeout: 5000
        //         });

        //         if (response.ok) {
        //             const data = await response.json();
        //             const price = source.parser(data);

        //             if (price && price > 30 && price < 100) {
        //                 economicFactors.fuelPricePerLiter = price;
        //                 economicFactors.dataSource = source.name;
        //                 economicFactors.dataDate = dateStr;
        //                 return;
        //             }
        //         }
        //     } catch (error) {
        //         // Sessizce geç
        //     }
        // }

        // Alternatif API'ler şimdilik devre dışı - DNS sorunları için
        // try {
        //     const alternativeAPIs = [
        //         'https://api.benzinlitre.com/v2/fuel-prices',
        //         'https://api.yakit.com.tr/current-prices',
        //         'https://prices.petroleumturkey.com/api/current'
        //     ];

        //     for (const apiUrl of alternativeAPIs) {
        //         try {
        //             const response = await fetch(apiUrl, {
        //                 headers: { 'Accept': 'application/json' },
        //                 timeout: 3000
        //             });

        //             if (response.ok) {
        //                 const data = await response.json();
        //                 const price = data.diesel || data.motorin || data.fuel?.diesel || data.prices?.diesel;

        //                 if (price && typeof price === 'number' && price > 30 && price < 100) {
        //                     economicFactors.fuelPricePerLiter = price;
        //                     economicFactors.dataSource = 'WEB_SCRAPING';
        //                     return;
        //                 }
        //             }
        //         } catch (error) {
        //             // Sessizce geç
        //         }
        //     }
        // } catch (error) {
        //     // Sessizce geç
        // }

        // Son çare: Tarih bazlı dinamik algoritma ile tahmin
        const isToday = dateStr === new Date().toISOString().split('T')[0];
        let estimatedPrice;

        if (isToday) {
            estimatedPrice = 54.50;
        } else {
            const daysDiff = Math.floor((targetDate - new Date('2025-09-16')) / (1000 * 60 * 60 * 24));
            const dailyInflationFactor = Math.pow(1 + 0.3295, 1/365);
            estimatedPrice = 54.50 * Math.pow(dailyInflationFactor, daysDiff);
        }

        economicFactors.fuelPricePerLiter = Math.round(estimatedPrice * 100) / 100;
        economicFactors.dataSource = 'AI_ESTIMATION';
        economicFactors.dataDate = dateStr;
    }

    // Yakıt durumu görüntüleme fonksiyonu
    function updateFuelDisplay() {
        const fuelStatusElement = document.getElementById('fuel-status');
        if (fuelStatusElement) {
            const updateTime = new Date().toLocaleString('tr-TR');
            const dataSourceText = {
                'COLLECT_API': '✅ CollectAPI',
                'BENZINLITRE_API': '✅ Benzinlitre API',
                'TCMB_EVDS': '✅ TCMB EVDS',
                'BACKUP_SYSTEM': '📁 Yedek Sistem',
                'MANUAL_BACKUP': '📋 Manuel Veri'
            };

            fuelStatusElement.innerHTML = `
                <div class="fuel-status-info">
                    <strong>📊 Güncel Ekonomik Veriler</strong><br>
                    <span class="fuel-price">⛽ Motorin: <strong>₺${economicFactors.fuelPricePerLiter.toFixed(2)}/L</strong></span><br>
                    <span class="inflation-rate">📈 Enflasyon: <strong>%${(economicFactors.inflationRate * 100).toFixed(1)}</strong></span><br>
                    <span class="data-source">🔗 Kaynak: ${dataSourceText[economicFactors.dataSource] || economicFactors.dataSource}</span><br>
                    <span class="update-time">🕐 Güncelleme: ${updateTime}</span>
                </div>
            `;
        }
    }

    // Belirli tarih için enflasyon verisi çekme
    async function updateInflationRateForDate(targetDate) {
        const dateStr = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD
        const year = targetDate.getFullYear();
        const month = targetDate.getMonth() + 1;
        const inflationSources = [
            {
                name: 'TUIK_API',
                url: `https://data.tuik.gov.tr/api/GetData?indicator=TUFE_GENEL&year=${year}&month=${month}&format=json`,
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.value ? parseFloat(data.value) : null
            },
            {
                name: 'TCMB_EVDS',
                url: `https://evds2.tcmb.gov.tr/service/evds/series=TP.FE.OKTG01&startDate=${dateStr}&endDate=${dateStr}&type=json`,
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.items?.[0]?.TP_FE_OKTG01 ? parseFloat(data.items[0].TP_FE_OKTG01) : null
            },
            {
                name: 'SBB_API',
                url: 'https://www.sbb.gov.tr/api/enflasyon/guncel',
                headers: { 'Accept': 'application/json' },
                parser: (data) => data.yillik_enflasyon ? parseFloat(data.yillik_enflasyon) : null
            },
            {
                name: 'WORLD_BANK',
                url: `https://api.worldbank.org/v2/country/TR/indicator/FP.CPI.TOTL.ZG?date=${new Date().getFullYear()-1}:${new Date().getFullYear()}&format=json`,
                headers: { 'Accept': 'application/json' },
                parser: (data) => data[1]?.[0]?.value ? parseFloat(data[1][0].value) : null
            },
            {
                name: 'OECD_API',
                url: 'https://stats.oecd.org/restsdmx/sdmx.ashx/GetData/MEI_PRICES_PPI/TUR.CPALTT01.IXOB.M/all?format=json',
                headers: { 'Accept': 'application/json' },
                parser: (data) => {
                    try {
                        const observations = data.dataSets?.[0]?.observations;
                        const keys = Object.keys(observations || {});
                        const latest = keys[keys.length - 1];
                        return observations[latest]?.[0] ? parseFloat(observations[latest][0]) : null;
                    } catch { return null; }
                }
            }
        ];

        // Sadece CORS olmayan World Bank API'sini dene
        for (const source of inflationSources) {
            if (source.name === 'WORLD_BANK') {
                try {
                    const response = await fetch(source.url, {
                        method: 'GET',
                        headers: source.headers,
                        timeout: 5000
                    });

                    if (response.ok) {
                        const data = await response.json();
                        const inflationValue = source.parser(data);

                        if (inflationValue && inflationValue > 0 && inflationValue < 200) {
                            economicFactors.inflationRate = inflationValue / 100;
                            economicFactors.dataSource = source.name;
                            economicFactors.dataDate = dateStr;
                            return;
                        }
                    }
                } catch (error) {
                    // Sessizce geç
                }
            }
        }

        // Alternatif enflasyon kaynakları şimdilik devre dışı - DNS sorunları için
        // try {
        //     const alternativeSources = [
        //         'https://api.ekonomi.com.tr/inflation/turkey/current',
        //         'https://api.investing.com/api/financialdata/TR/CPI/current',
        //         'https://api.tradingeconomics.com/country/turkey/indicator/inflation-rate',
        //         'https://api.ceicdata.com/v1/data/Turkey/Inflation'
        //     ];

        //     for (const apiUrl of alternativeSources) {
        //         try {
        //             const response = await fetch(apiUrl, {
        //                 headers: { 'Accept': 'application/json' },
        //                 timeout: 3000
        //             });

        //             if (response.ok) {
        //                 const data = await response.json();
        //                 const inflation = data.inflation || data.rate || data.value || data.current || data.data?.[0]?.value;

        //                 if (inflation && typeof inflation === 'number' && inflation > 0 && inflation < 200) {
        //                     economicFactors.inflationRate = inflation / 100;
        //                     economicFactors.dataSource = 'ALTERNATIVE_FINANCIAL';
        //                     return;
        //                 }
        //             }
        //         } catch (error) {
        //             // Sessizce geç
        //         }
        //     }
        // } catch (error) {
        //     // Sessizce geç
        // }

        // Son çare: Tarih bazlı AI dinamik tahmin
        const isToday = dateStr === new Date().toISOString().split('T')[0];
        let estimatedInflation;

        if (isToday) {
            estimatedInflation = 32.95;
        } else {
            const daysDiff = Math.floor((targetDate - new Date('2025-08-01')) / (1000 * 60 * 60 * 24));
            const monthlyTrend = 0.5;
            const seasonalFactor = Math.sin((month) * Math.PI / 6) * 0.5;

            estimatedInflation = 32.95 + (monthlyTrend * (daysDiff / 30)) + seasonalFactor;
        }

        economicFactors.inflationRate = Math.max(0.1, Math.min(2.0, estimatedInflation / 100));
        economicFactors.dataSource = 'AI_ESTIMATION';
        economicFactors.dataDate = dateStr;

    }

    // Gerçek döviz kurları güncelleme
    async function updateExchangeRates() {
        try {
            // TCMB resmi döviz kuru API'si
            const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD formatı
            const tcmbExchangeResponse = await fetch(`https://evds2.tcmb.gov.tr/service/evds/series=TP.DK.USD.S.YTL&startDate=${today}&endDate=${today}&type=json`, {
                method: 'GET',
                headers: {
                    'key': 'YOUR_TCMB_API_KEY', // API key gerekli
                    'Content-Type': 'application/json'
                }
            });

            if (tcmbExchangeResponse.ok) {
                const tcmbExchangeData = await tcmbExchangeResponse.json();

                if (tcmbExchangeData && tcmbExchangeData.items && tcmbExchangeData.items.length > 0) {
                    const usdRate = parseFloat(tcmbExchangeData.items[0].TP_DK_USD_S_YTL);

                    if (usdRate > 0) {
                        // Döviz kurundaki artışı maliyetlere yansıt
                        const dollarImpact = (usdRate - 25) / 25; // 25 TL baz alınarak
                        economicFactors.baseOperatingCost *= (1 + (dollarImpact * 0.25)); // %25 dolar etkisi

                        return;
                    }
                }
            }

            throw new Error('TCMB döviz API yanıt vermedi');

        } catch (error) {

            try {
                // Alternatif: CollectAPI döviz kuru
                const collectExchangeResponse = await fetch('https://api.collectapi.com/economy/exchange', {
                    method: 'GET',
                    headers: {
                        'authorization': 'apikey YOUR_COLLECT_API_KEY',
                        'content-type': 'application/json'
                    }
                });

                if (collectExchangeResponse.ok) {
                    const collectExchangeData = await collectExchangeResponse.json();

                    if (collectExchangeData && collectExchangeData.result) {
                        const usdData = collectExchangeData.result.find(item =>
                            item.code === 'USD' || item.name === 'Dolar'
                        );

                        if (usdData && usdData.selling) {
                            const usdRate = parseFloat(usdData.selling.replace(',', '.'));
                            const dollarImpact = (usdRate - 25) / 25;
                            economicFactors.baseOperatingCost *= (1 + (dollarImpact * 0.25));

                            return;
                        }
                    }
                }
            } catch (collectError) {
            }

            // Yedek döviz kuru verisi
            const backupUsdRate = 29.25; // Manuel güncellenmeli
            const dollarImpact = (backupUsdRate - 25) / 25;
            economicFactors.baseOperatingCost *= (1 + (dollarImpact * 0.25));

        }
    }

    async function calculatePrice() {
        // Her hesaplamada o günün tarihine göre güncel verileri çek
        const today = new Date();
        const dateString = today.toLocaleDateString('tr-TR');

        // Gerçek zamanlı veri güncelleme
        await updateEconomicDataForDate(today);

        const distance = parseInt(distanceInput?.value) || 0;
        const floorPickup = parseInt(floorPickupInput?.value) || 0;
        const floorDelivery = parseInt(floorDeliveryInput?.value) || 0;
        const volumeMultiplier = parseFloat(volumeSelect?.value) || 1;

        // Gerçekçi yakıt maliyeti hesaplama (güncel verilerle)
        const fuelCostPer100Km = (economicFactors.fuelConsumptionPer100Km * economicFactors.fuelPricePerLiter);
        const totalFuelCost = (distance / 100) * fuelCostPer100Km;

        // Taşıma türü belirleme (hacim bazında)
        let serviceType = 'parca'; // varsayılan
        if (volumeMultiplier >= 1.5) serviceType = 'ev';
        else if (volumeMultiplier > 1.2) serviceType = 'ofis';

        // Tür bazlı temel fiyatlar (gerçekçi seviyede)
        const basePrices = {
            parca: 200, // Parça eşya
            ofis: 350,  // Ofis taşıma
            ev: 500     // Ev taşıma
        };

        // Temel fiyat (enflasyon dahil)
        const inflationAdjustment = (1 + economicFactors.inflationRate);
        const basePrice = Math.round(basePrices[serviceType] * inflationAdjustment);

        // Mesafe fiyatlandırması (tür bazlı)
        const kmPrices = {
            parca: 8,   // ₺8/km
            ofis: 12,   // ₺12/km
            ev: 15      // ₺15/km
        };
        const pricePerKm = Math.round(kmPrices[serviceType] * inflationAdjustment);
        const distancePrice = distance * pricePerKm;

        // Kat fiyatlandırması (gerçekçi)
        const floorPrices = {
            parca: 25,  // ₺25/kat
            ofis: 40,   // ₺40/kat
            ev: 50      // ₺50/kat
        };
        const pricePerFloor = Math.round(floorPrices[serviceType] * inflationAdjustment);
        const floorPrice = (floorPickup + floorDelivery) * pricePerFloor;

        // Özel malzemeler için zorluk çarpanı hesaplama
        let difficultyMultiplier = 1.0;
        let specialItemsCost = 0;

        if (serviceType === 'ev') {
            // Ev taşıma özel durumları
            if (document.getElementById('heavy-furniture')?.checked) {
                difficultyMultiplier += 0.20; // +%20
                specialItemsCost += Math.round(100 * inflationAdjustment);
            }
            if (document.getElementById('appliances')?.checked) {
                difficultyMultiplier += 0.30; // +%30
                specialItemsCost += Math.round(150 * inflationAdjustment);
            }
            if (document.getElementById('fragile-items')?.checked) {
                difficultyMultiplier += 0.15; // +%15
                specialItemsCost += Math.round(80 * inflationAdjustment);
            }
            if (document.getElementById('piano')?.checked) {
                difficultyMultiplier += 0.50; // +%50
                specialItemsCost += Math.round(300 * inflationAdjustment);
            }
            if (document.getElementById('disassembly')?.checked) {
                difficultyMultiplier += 0.25; // +%25
                specialItemsCost += Math.round(120 * inflationAdjustment);
            }
        } else if (serviceType === 'ofis') {
            // Ofis taşıma özel durumları
            if (document.getElementById('office-furniture')?.checked) {
                difficultyMultiplier += 0.15; // +%15
                specialItemsCost += Math.round(80 * inflationAdjustment);
            }
            if (document.getElementById('electronics')?.checked) {
                difficultyMultiplier += 0.20; // +%20
                specialItemsCost += Math.round(100 * inflationAdjustment);
            }
            if (document.getElementById('server-equipment')?.checked) {
                difficultyMultiplier += 0.40; // +%40
                specialItemsCost += Math.round(250 * inflationAdjustment);
            }
            if (document.getElementById('safe')?.checked) {
                difficultyMultiplier += 0.35; // +%35
                specialItemsCost += Math.round(200 * inflationAdjustment);
            }
            if (document.getElementById('archive')?.checked) {
                difficultyMultiplier += 0.10; // +%10
                specialItemsCost += Math.round(60 * inflationAdjustment);
            }
        }

        // Ek hizmetler (tür bazlı)
        let extrasPrice = 0;
        const extrasPricing = {
            parca: { packing: 80, insurance: 40, express: 100 },
            ofis: { packing: 120, insurance: 60, express: 150 },
            ev: { packing: 180, insurance: 90, express: 200 }
        };

        const extrasMultiplier = inflationAdjustment;
        if (packingCheckbox?.checked) extrasPrice += Math.round(extrasPricing[serviceType].packing * extrasMultiplier);
        if (insuranceCheckbox?.checked) extrasPrice += Math.round(extrasPricing[serviceType].insurance * extrasMultiplier);
        if (expressCheckbox?.checked) extrasPrice += Math.round(extrasPricing[serviceType].express * extrasMultiplier);

        // Alt toplam (zorluk çarpanı dahil)
        const subtotal = (basePrice + distancePrice + floorPrice) * difficultyMultiplier;
        const totalWithVolume = subtotal * volumeMultiplier;
        const totalWithExtras = totalWithVolume + extrasPrice + totalFuelCost + specialItemsCost;

        // KDV hesaplama (çıkabilen firmalar için opsiyonel)
        const isVatExempt = false; // Şimdilik false, daha sonra kullanıcı seçimi olabilir
        const vatAmount = isVatExempt ? 0 : totalWithExtras * economicFactors.vatRate;
        const finalTotal = totalWithExtras + vatAmount;

        // En yakın 10'a yuvarla
        const roundedPrice = Math.round(finalTotal / 10) * 10;

        // Clean breakdown display without showing economic factors
        if (basePriceElement) basePriceElement.textContent = `₺${basePrice.toLocaleString('tr-TR')}`;
        if (distancePriceElement) distancePriceElement.textContent = `₺${distancePrice.toLocaleString('tr-TR')}`;
        if (floorPriceElement) floorPriceElement.textContent = `₺${floorPrice.toLocaleString('tr-TR')}`;
        if (fuelPriceElement) fuelPriceElement.textContent = `₺${Math.round(totalFuelCost).toLocaleString('tr-TR')}`;
        if (volumeMultiplierElement) volumeMultiplierElement.textContent = `x${volumeMultiplier}`;
        if (extrasPriceElement) extrasPriceElement.textContent = `₺${extrasPrice.toLocaleString('tr-TR')}`;
        if (vatPriceElement) vatPriceElement.textContent = `₺${Math.round(vatAmount).toLocaleString('tr-TR')}`;

        // Update final price without economic indicators
        if (calculatedPriceElement) {
            calculatedPriceElement.textContent = `₺${roundedPrice.toLocaleString('tr-TR')}`;
        }
    }

    // Taşıma türüne göre detay alanlarını göster/gizle
    function toggleDetailsSection() {
        const serviceTypeRadios = document.querySelectorAll('input[name="service-type"]');
        const homeDetails = document.getElementById('home-details');
        const officeDetails = document.getElementById('office-details');

        let selectedValue = 1;
        serviceTypeRadios.forEach(radio => {
            if (radio.checked) {
                selectedValue = parseFloat(radio.value);
            }
        });

        // Tüm detay alanlarını gizle
        if (homeDetails) homeDetails.style.display = 'none';
        if (officeDetails) officeDetails.style.display = 'none';

        // Seçilen türe göre ilgili detay alanını göster
        if (selectedValue >= 1.5) {
            if (homeDetails) homeDetails.style.display = 'block';
        } else if (selectedValue > 1.2) {
            if (officeDetails) officeDetails.style.display = 'block';
        }

        // volumeSelect'i de güncelle (eski sistem uyumluluğu için)
        if (volumeSelect) {
            volumeSelect.value = selectedValue;
        }
    }

    // Add event listeners to calculator inputs
    if (distanceInput) {
        const calculatorInputs = [
            distanceInput, floorPickupInput, floorDeliveryInput, volumeSelect,
            packingCheckbox, insuranceCheckbox, expressCheckbox
        ];

        // Özel içerik checkboxları
        const specialItems = [
            'heavy-furniture', 'appliances', 'fragile-items', 'piano', 'disassembly',
            'office-furniture', 'electronics', 'server-equipment', 'safe', 'archive'
        ];

        // Service type radio buttons
        const serviceTypeRadios = document.querySelectorAll('input[name="service-type"]');
        serviceTypeRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                toggleDetailsSection();
                calculatePrice().catch(error => {
                    console.error('Hesaplama hatası:', error);
                });
            });
        });

        // Temel inputlar
        calculatorInputs.forEach(input => {
            if (input) {
                if (input.type === 'checkbox') {
                    input.addEventListener('change', () => {
                        calculatePrice().catch(error => {
                            console.error('Hesaplama hatası:', error);
                        });
                    });
                } else {
                    input.addEventListener('input', () => {
                        if (input === volumeSelect) {
                            toggleDetailsSection();
                        }
                        calculatePrice().catch(error => {
                            console.error('Hesaplama hatası:', error);
                        });
                    });
                }
            }
        });

        // Özel içerik checkboxları
        specialItems.forEach(itemId => {
            const element = document.getElementById(itemId);
            if (element) {
                element.addEventListener('change', () => {
                    calculatePrice().catch(error => {
                        console.error('Hesaplama hatası:', error);
                    });
                });
            }
        });

        // Adres alanları için event listener
        const pickupAddressInput = document.getElementById('pickup-address');
        const deliveryAddressInput = document.getElementById('delivery-address');
        const manualDistanceBtn = document.getElementById('manual-distance-btn');

        if (pickupAddressInput && deliveryAddressInput) {
            pickupAddressInput.addEventListener('input', debounceAddressChange);
            deliveryAddressInput.addEventListener('input', debounceAddressChange);

            // Enter tuşuna basıldığında hesapla
            pickupAddressInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    calculateDistanceFromAddresses();
                }
            });

            deliveryAddressInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    calculateDistanceFromAddresses();
                }
            });
        }

        // Manuel mesafe girme butonu
        if (manualDistanceBtn) {
            manualDistanceBtn.addEventListener('click', toggleManualDistance);
        }

        // İl seçimleri için event listener (yedek sistem)
        const pickupCitySelect = document.getElementById('pickup-city');
        const deliveryCitySelect = document.getElementById('delivery-city');

        if (pickupCitySelect && deliveryCitySelect) {
            pickupCitySelect.addEventListener('change', calculateDistanceFromCities);
            deliveryCitySelect.addEventListener('change', calculateDistanceFromCities);
        }

        // İlk yükleme sırasında detay alanlarını ayarla
        toggleDetailsSection();

        // Sistem başlangıcında ilk hesaplamayı yap
        initializeEconomicData();
    }

    // Debounced address change handler
    let addressChangeTimeout;
    function debounceAddressChange() {
        clearTimeout(addressChangeTimeout);
        addressChangeTimeout = setTimeout(() => {
            calculateDistanceFromAddresses();
        }, 1500); // 1.5 saniye bekle
    }

    // Adres bazlı mesafe hesaplama
    async function calculateDistanceFromAddresses() {
        const pickupAddress = document.getElementById('pickup-address')?.value?.trim();
        const deliveryAddress = document.getElementById('delivery-address')?.value?.trim();
        const distanceInput = document.getElementById('distance');
        const distanceStatus = document.getElementById('distance-status');

        if (!pickupAddress || !deliveryAddress || pickupAddress.length < 5 || deliveryAddress.length < 5) {
            return;
        }

        if (distanceStatus) {
            distanceStatus.textContent = 'Mesafe hesaplanıyor...';
            distanceStatus.style.color = 'orange';
        }

        try {
            // Önce Google Maps Distance Matrix API deneyelim
            const googleDistance = await calculateDistanceWithGoogle(pickupAddress, deliveryAddress);
            if (googleDistance) {
                distanceInput.value = googleDistance;
                if (distanceStatus) {
                    distanceStatus.textContent = `✅ Otomatik hesaplandı (${googleDistance} km)`;
                    distanceStatus.style.color = 'green';
                }
                calculatePrice().catch(error => console.error('Hesaplama hatası:', error));
                return;
            }

            // Google başarısız olursa alternatif servisler dene
            const alternativeDistance = await calculateDistanceWithAlternatives(pickupAddress, deliveryAddress);
            if (alternativeDistance) {
                distanceInput.value = alternativeDistance;
                if (distanceStatus) {
                    distanceStatus.textContent = `✅ Alternatif servis (${alternativeDistance} km)`;
                    distanceStatus.style.color = 'green';
                }
                calculatePrice().catch(error => console.error('Hesaplama hatası:', error));
                return;
            }

            // Hiçbiri çalışmazsa yaklaşık hesaplama
            const estimatedDistance = estimateDistanceFromText(pickupAddress, deliveryAddress);
            if (estimatedDistance) {
                distanceInput.value = estimatedDistance;
                if (distanceStatus) {
                    distanceStatus.textContent = `⚠️ Tahmini mesafe (${estimatedDistance} km)`;
                    distanceStatus.style.color = 'orange';
                }
                calculatePrice().catch(error => console.error('Hesaplama hatası:', error));
            }

        } catch (error) {
            console.error('Mesafe hesaplama hatası:', error);
            if (distanceStatus) {
                distanceStatus.textContent = '❌ Otomatik hesaplama başarısız - Manuel girin';
                distanceStatus.style.color = 'red';
            }
        }
    }

    // Google Maps Distance Matrix API
    async function calculateDistanceWithGoogle(pickup, delivery) {
        try {
            // Google Maps API Key gerekli (gerçek projede environment variable kullanın)
            const API_KEY = 'YOUR_GOOGLE_MAPS_API_KEY'; // Bu kısım gerçek projede güvenli şekilde saklanmalı

            if (API_KEY === 'YOUR_GOOGLE_MAPS_API_KEY') {
                // API key yoksa alternatif sisteme geç
                return null;
            }

            const response = await fetch(`https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(pickup + ', Turkey')}&destinations=${encodeURIComponent(delivery + ', Turkey')}&units=metric&key=${API_KEY}`, {
                method: 'GET'
            });

            if (response.ok) {
                const data = await response.json();

                if (data.status === 'OK' && data.rows[0]?.elements[0]?.status === 'OK') {
                    const distanceMeters = data.rows[0].elements[0].distance.value;
                    const distanceKm = Math.round(distanceMeters / 1000);
                    return distanceKm;
                }
            }
        } catch (error) {
            console.warn('Google Maps API hatası:', error);
        }
        return null;
    }

    // Alternatif mesafe hesaplama servisleri
    async function calculateDistanceWithAlternatives(pickup, delivery) {
        // OpenRoute Service API
        try {
            const response = await fetch(`https://api.openrouteservice.org/v2/directions/driving-car?api_key=YOUR_ORS_API_KEY&start=longitude,latitude&end=longitude,latitude`, {
                method: 'GET'
            });

            // API key olmadığı için şimdilik null döndür
            return null;
        } catch (error) {
            console.warn('Alternatif servis hatası:', error);
        }
        return null;
    }

    // Gelişmiş metin bazlı mesafe hesaplama algoritması
    function estimateDistanceFromText(pickup, delivery) {
        const pickupLower = pickup.toLowerCase().trim();
        const deliveryLower = delivery.toLowerCase().trim();

        // Türkiye'nin 81 ili ve aralarındaki yaklaşık mesafeler (km)
        const cityDistanceMatrix = {
            'istanbul': {
                'izmir': 340, 'ankara': 450, 'bursa': 230, 'kocaeli': 100, 'tekirdağ': 140,
                'antalya': 720, 'adana': 940, 'gaziantep': 1050, 'konya': 650, 'samsun': 735,
                'trabzon': 1069, 'erzurum': 1280, 'kayseri': 770, 'diyarbakır': 1330, 'malatya': 1100
            },
            'ankara': {
                'istanbul': 450, 'izmir': 550, 'bursa': 380, 'antalya': 520, 'adana': 480,
                'konya': 260, 'kayseri': 320, 'samsun': 420, 'trabzon': 650, 'erzurum': 900,
                'eskişehir': 230, 'kırıkkale': 80, 'çankırı': 140, 'sinop': 360
            },
            'izmir': {
                'istanbul': 340, 'ankara': 550, 'muğla': 120, 'denizli': 200, 'manisa': 40,
                'aydın': 60, 'uşak': 180, 'afyon': 280, 'antalya': 420, 'balıkesir': 240,
                'çanakkale': 340, 'kütahya': 220
            },
            'bursa': {
                'istanbul': 230, 'ankara': 380, 'izmir': 350, 'bilecik': 80, 'kütahya': 120,
                'balıkesir': 190, 'çanakkale': 220, 'yalova': 90, 'sakarya': 180
            },
            'antalya': {
                'istanbul': 720, 'ankara': 520, 'izmir': 420, 'konya': 350, 'adana': 550,
                'mersin': 500, 'isparta': 130, 'burdur': 90, 'muğla': 380, 'denizli': 300
            },
            'adana': {
                'ankara': 480, 'istanbul': 940, 'antalya': 550, 'mersin': 70, 'gaziantep': 220,
                'kayseri': 350, 'konya': 350, 'hatay': 200, 'osmaniye': 80, 'kahramanmaraş': 120
            },
            'kocaeli': {
                'istanbul': 100, 'ankara': 350, 'sakarya': 60, 'düzce': 120, 'bursa': 200,
                'yalova': 80, 'bolu': 170, 'zonguldak': 280
            }
        };

        // İlçe ve mahalle bazında daha hassas hesaplama
        const districtEstimates = {
            'kadıköy': { base_city: 'istanbul', adjustment: 5 },
            'üsküdar': { base_city: 'istanbul', adjustment: 8 },
            'beyoğlu': { base_city: 'istanbul', adjustment: 0 },
            'fatih': { base_city: 'istanbul', adjustment: 0 },
            'şişli': { base_city: 'istanbul', adjustment: 3 },
            'beşiktaş': { base_city: 'istanbul', adjustment: 2 },
            'bornova': { base_city: 'izmir', adjustment: 15 },
            'konak': { base_city: 'izmir', adjustment: 0 },
            'karşıyaka': { base_city: 'izmir', adjustment: 10 },
            'çankaya': { base_city: 'ankara', adjustment: 0 },
            'keçiören': { base_city: 'ankara', adjustment: 12 },
            'mamak': { base_city: 'ankara', adjustment: 18 }
        };

        // İlçe/mahalle eşleşmesi kontrolü
        function findCityFromDistrict(address) {
            for (const [district, info] of Object.entries(districtEstimates)) {
                if (address.includes(district)) {
                    return { city: info.base_city, adjustment: info.adjustment };
                }
            }
            return null;
        }

        // Şehir isimlerini tespit et
        let pickupCity = null, deliveryCity = null;
        let pickupAdjustment = 0, deliveryAdjustment = 0;

        // İlçe bazında şehir tespiti
        const pickupDistrict = findCityFromDistrict(pickupLower);
        const deliveryDistrict = findCityFromDistrict(deliveryLower);

        if (pickupDistrict) {
            pickupCity = pickupDistrict.city;
            pickupAdjustment = pickupDistrict.adjustment;
        }
        if (deliveryDistrict) {
            deliveryCity = deliveryDistrict.city;
            deliveryAdjustment = deliveryDistrict.adjustment;
        }

        // Şehir ismi kontrolü
        if (!pickupCity) {
            for (const city of Object.keys(cityDistanceMatrix)) {
                if (pickupLower.includes(city)) {
                    pickupCity = city;
                    break;
                }
            }
        }

        if (!deliveryCity) {
            for (const city of Object.keys(cityDistanceMatrix)) {
                if (deliveryLower.includes(city)) {
                    deliveryCity = city;
                    break;
                }
            }
        }

        // Mesafe hesaplama
        if (pickupCity && deliveryCity) {
            if (pickupCity === deliveryCity) {
                // Aynı şehir içi mesafe
                const intraCityDistance = pickupCity === 'istanbul' ? 35 :
                                        pickupCity === 'ankara' ? 25 :
                                        pickupCity === 'izmir' ? 20 : 15;
                return Math.max(5, intraCityDistance + Math.abs(pickupAdjustment - deliveryAdjustment));
            } else {
                // Şehirler arası mesafe
                const baseDistance = cityDistanceMatrix[pickupCity]?.[deliveryCity] ||
                                   cityDistanceMatrix[deliveryCity]?.[pickupCity];
                if (baseDistance) {
                    return baseDistance + pickupAdjustment + deliveryAdjustment;
                }
            }
        }

        // Coğrafi bölge bazında tahmin
        const regions = {
            'marmara': ['istanbul', 'bursa', 'kocaeli', 'tekirdağ', 'edirne', 'kırklareli', 'çanakkale', 'balıkesir', 'yalova', 'sakarya', 'bilecik'],
            'ege': ['izmir', 'manisa', 'aydın', 'muğla', 'denizli', 'uşak', 'kütahya', 'afyon'],
            'akdeniz': ['antalya', 'mersin', 'adana', 'hatay', 'isparta', 'burdur', 'osmaniye', 'kahramanmaraş'],
            'ic_anadolu': ['ankara', 'konya', 'kayseri', 'eskişehir', 'sivas', 'yozgat', 'kırıkkale', 'çankırı', 'karaman'],
            'karadeniz': ['samsun', 'trabzon', 'ordu', 'giresun', 'rize', 'artvin', 'gümüşhane', 'bayburt'],
            'dogu': ['erzurum', 'kars', 'ağrı', 'iğdır', 'ardahan'],
            'güneydogu': ['diyarbakır', 'şanlıurfa', 'gaziantep', 'mardin', 'batman', 'siirt', 'şırnak', 'kilis']
        };

        function getRegion(cityName) {
            for (const [region, cities] of Object.entries(regions)) {
                if (cities.some(city => cityName.includes(city))) {
                    return region;
                }
            }
            return null;
        }

        const pickupRegion = getRegion(pickupLower);
        const deliveryRegion = getRegion(deliveryLower);

        if (pickupRegion && deliveryRegion) {
            if (pickupRegion === deliveryRegion) {
                return 120; // Aynı bölge içi
            } else {
                // Bölgeler arası mesafe tahmini
                const interRegionDistances = {
                    'marmara-ege': 280,
                    'marmara-ic_anadolu': 350,
                    'marmara-akdeniz': 600,
                    'marmara-karadeniz': 500,
                    'ege-akdeniz': 380,
                    'ege-ic_anadolu': 400,
                    'ic_anadolu-akdeniz': 450,
                    'ic_anadolu-karadeniz': 420,
                    'akdeniz-dogu': 850,
                    'ic_anadolu-dogu': 750,
                    'karadeniz-dogu': 650
                };

                const regionPair1 = `${pickupRegion}-${deliveryRegion}`;
                const regionPair2 = `${deliveryRegion}-${pickupRegion}`;

                return interRegionDistances[regionPair1] || interRegionDistances[regionPair2] || 500;
            }
        }

        // Son çare: Ortalama Türkiye mesafesi
        return 280;
    }

    // Manuel mesafe girme toggle
    function toggleManualDistance() {
        const distanceInput = document.getElementById('distance');
        const manualBtn = document.getElementById('manual-distance-btn');
        const distanceStatus = document.getElementById('distance-status');

        if (distanceInput.hasAttribute('readonly')) {
            distanceInput.removeAttribute('readonly');
            distanceInput.focus();
            manualBtn.textContent = 'Otomatik Hesapla';
            if (distanceStatus) {
                distanceStatus.textContent = 'Manuel mesafe giriliyor';
                distanceStatus.style.color = 'blue';
            }
        } else {
            distanceInput.setAttribute('readonly', true);
            manualBtn.textContent = 'Manuel Mesafe Gir';
            calculateDistanceFromAddresses();
        }
    }

    // İller arası mesafe hesaplama (yedek sistem)
    function calculateDistanceFromCities() {
        const pickupCity = document.getElementById('pickup-city')?.value;
        const deliveryCity = document.getElementById('delivery-city')?.value;
        const distanceInput = document.getElementById('distance');

        if (pickupCity && deliveryCity && distanceInput) {
            // Basit il mesafe tablosu (kilometreler)
            const cityDistances = {
                '34-35': 340, // İstanbul-İzmir
                '35-34': 340, // İzmir-İstanbul
                '34-06': 450, // İstanbul-Ankara
                '06-34': 450, // Ankara-İstanbul
                '35-06': 550, // İzmir-Ankara
                '06-35': 550, // Ankara-İzmir
                '34-41': 100, // İstanbul-Kocaeli
                '41-34': 100, // Kocaeli-İstanbul
                '34-59': 140, // İstanbul-Tekirdağ
                '59-34': 140, // Tekirdağ-İstanbul
                '34-16': 230, // İstanbul-Bursa
                '16-34': 230, // Bursa-İstanbul
                '35-48': 120, // İzmir-Muğla
                '48-35': 120, // Muğla-İzmir
                '35-20': 200, // İzmir-Denizli
                '20-35': 200, // Denizli-İzmir
                '06-38': 320, // Ankara-Kayseri
                '38-06': 320, // Kayseri-Ankara
                '06-42': 260, // Ankara-Konya
                '42-06': 260, // Konya-Ankara
                // Aynı il
                '34-34': 25,  // İstanbul içi
                '35-35': 20,  // İzmir içi
                '06-06': 15,  // Ankara içi
                '41-41': 10,  // Kocaeli içi
                '59-59': 12,  // Tekirdağ içi
                '16-16': 18   // Bursa içi
            };

            const key = `${pickupCity}-${deliveryCity}`;
            const distance = cityDistances[key];

            if (distance) {
                distanceInput.value = distance;
                // Mesafe güncellendiğinde hesaplamayı tetikle
                calculatePrice().catch(error => {
                    console.error('Hesaplama hatası:', error);
                });
            } else if (pickupCity === deliveryCity) {
                // Aynı il içi varsayılan mesafe
                distanceInput.value = 20;
                calculatePrice().catch(error => {
                    console.error('Hesaplama hatası:', error);
                });
            }
        }
    }

    // Form validation and submission
    const quoteForm = document.getElementById('quote-form');
    if (quoteForm) {
        quoteForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Get form data
            const formData = new FormData(this);
            const data = {};
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }

            // Validate required fields
            const requiredFields = ['name', 'phone', 'pickup-address', 'delivery-address', 'item-details'];
            const missingFields = requiredFields.filter(field => !data[field] || data[field].trim() === '');

            if (missingFields.length > 0) {
                alert('Lütfen tüm zorunlu alanları doldurunuz.');
                return;
            }

            // Check privacy consent
            if (!data['privacy-consent']) {
                alert('Kişisel veriler işlenmesi onayını vermelisiniz.');
                return;
            }

            // Create WhatsApp message
            const message = createWhatsAppMessage(data);
            const whatsappUrl = `https://wa.me/905543879019?text=${encodeURIComponent(message)}`;
            
            // Show success message
            showFormSuccess();
            
            // Open WhatsApp
            window.open(whatsappUrl, '_blank');
        });
    }

    function createWhatsAppMessage(data) {
        let message = `🚚 *EMA LOJİSTİK TEKLIF TALEBİ*\n\n`;
        message += `👤 *Müşteri Bilgileri:*\n`;
        message += `• Ad Soyad: ${data.name}\n`;
        message += `• Telefon: ${data.phone}\n`;
        if (data.email) message += `• E-posta: ${data.email}\n`;
        
        message += `\n📦 *Hizmet Detayları:*\n`;
        if (data['service-type']) message += `• Hizmet Türü: ${getServiceTypeName(data['service-type'])}\n`;
        message += `• Alış Adresi: ${data['pickup-address']}\n`;
        message += `• Teslim Adresi: ${data['delivery-address']}\n`;
        
        if (data['pickup-floor']) message += `• Alış Katı: ${data['pickup-floor']}\n`;
        if (data['delivery-floor']) message += `• Teslim Katı: ${data['delivery-floor']}\n`;
        
        message += `• Eşya Detayları: ${data['item-details']}\n`;
        
        if (data['preferred-date'] || data['preferred-time']) {
            message += `\n⏰ *Tercih Edilen Zaman:*\n`;
            if (data['preferred-date']) message += `• Tarih: ${data['preferred-date']}\n`;
            if (data['preferred-time']) message += `• Saat: ${data['preferred-time']}\n`;
        }
        
        if (data['additional-notes']) {
            message += `\n📝 *Ek Notlar:*\n${data['additional-notes']}\n`;
        }
        
        message += `\n✅ Teklif talep edildi - Lütfen detaylı fiyat bilgisi veriniz.`;
        
        return message;
    }

    function getServiceTypeName(serviceType) {
        const serviceTypes = {
            'ev': 'Ev Ta�Y��ma',
            'ofis': 'Ofis Ta�Y��ma',
            'parca-esya': 'Parça Eşya Taşıma',
            'ayni-gun': 'Aynı Gün Teslimat',
            'paketleme': 'Paketleme Hizmeti',
            'kat-hizmeti': 'Kat Hizmeti',
            'acil': 'Acil Taşıma'
        };
        return serviceTypes[serviceType] || serviceType;
    }

    function showFormSuccess() {
        const submitButton = document.querySelector('.form-submit');
        if (submitButton) {
            const originalText = submitButton.innerHTML;
            submitButton.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 12l2 2 4-4"/>
                    <circle cx="12" cy="12" r="10"/>
                </svg>
                Gönderildi!
            `;
            submitButton.disabled = true;
            
            setTimeout(() => {
                submitButton.innerHTML = originalText;
                submitButton.disabled = false;
            }, 3000);
        }
    }

    // Input validation
    function validateInput(input, min, max) {
        let value = parseInt(input.value);
        if (isNaN(value) || value < min) {
            input.value = min;
        } else if (value > max) {
            input.value = max;
        }
    }

    if (distanceInput) {
        distanceInput.addEventListener('blur', function() {
            validateInput(this, 1, 200);
            calculatePrice().catch(error => console.error('Hesaplama hatası:', error));
        });
    }

    if (floorPickupInput) {
        floorPickupInput.addEventListener('blur', function() {
            validateInput(this, 0, 30);
            calculatePrice().catch(error => console.error('Hesaplama hatası:', error));
        });
    }

    if (floorDeliveryInput) {
        floorDeliveryInput.addEventListener('blur', function() {
            validateInput(this, 0, 30);
            calculatePrice().catch(error => console.error('Hesaplama hatası:', error));
        });
    }

    // Intersection Observer for reveal animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, observerOptions);

    // Observe all elements with reveal class
    const revealElements = document.querySelectorAll('.reveal');
    revealElements.forEach(element => {
        observer.observe(element);
    });

    // Smooth scrolling for anchor links
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                const headerHeight = header.offsetHeight;
                const targetPosition = target.offsetTop - headerHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // Set minimum date for preferred date input
    const preferredDateInput = document.getElementById('preferred-date');
    if (preferredDateInput) {
        const today = new Date().toISOString().split('T')[0];
        preferredDateInput.min = today;
    }

    // Phone number formatting
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function() {
            let value = this.value.replace(/\D/g, '');
            if (value.startsWith('90')) {
                value = value.substring(2);
            }
            if (value.startsWith('0')) {
                value = value.substring(1);
            }
            
            if (value.length >= 10) {
                value = value.substring(0, 10);
                const formatted = `(${value.substring(0, 3)}) ${value.substring(3, 6)} ${value.substring(6, 8)} ${value.substring(8, 10)}`;
                this.value = formatted;
            }
        });
    }

    // Add loading states for better UX
    const calculatorInputs = document.querySelectorAll('.calculator input, .calculator select');
    calculatorInputs.forEach(input => {
        if (input) {
            input.addEventListener('change', function() {
                if (calculatedPriceElement) {
                    calculatedPriceElement.style.opacity = '0.7';
                    setTimeout(() => {
                        calculatedPriceElement.style.opacity = '1';
                    }, 200);
                }
            });
        }
    });

    // Performance optimization: Debounce scroll handler
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Apply debouncing to scroll handler
    const debouncedScrollHandler = debounce(handleScroll, 10);
    window.removeEventListener('scroll', handleScroll);
    window.addEventListener('scroll', debouncedScrollHandler, { passive: true });

    // Van carousel functionality - auto-only
    const vanCarousel = document.querySelector('.van-carousel');
    if (vanCarousel) {
        const slides = vanCarousel.querySelectorAll('.van-slide');
        let currentSlide = 0;
        let slideInterval;

        function showSlide(index) {
            // Hide all slides
            slides.forEach(slide => slide.classList.remove('active'));

            // Show current slide
            if (slides[index]) {
                slides[index].classList.add('active');
            }

            currentSlide = index;
        }

        function nextSlide() {
            const nextIndex = (currentSlide + 1) % slides.length;
            showSlide(nextIndex);
        }

        function startAutoSlide() {
            slideInterval = setInterval(nextSlide, 7000); // 7 seconds
        }

        // Auto-start the carousel
        startAutoSlide();
    }

    // Region cards modal functionality
    const regionCards = document.querySelectorAll('.region-card');
    const modal = document.getElementById('district-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    // Modal kapatma event listener'larını düzgün tanımlayalım
    function setupModalListeners() {
        const modalClose = document.getElementById('modal-close');
        const modalBackdrop = document.querySelector('.district-modal__backdrop');

        if (modalClose) {
            modalClose.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                closeModal();
            });
        }

        if (modalBackdrop) {
            modalBackdrop.addEventListener('click', function(e) {
                if (e.target === modalBackdrop) {
                    closeModal();
                }
            });
        }

        // Modal içerik alanına tıklandığında kapanmasını engelle
        const modalContent = document.querySelector('.district-modal__content');
        if (modalContent) {
            modalContent.addEventListener('click', function(e) {
                e.stopPropagation();
            });
        }
    }

    function openModal(regionData, title) {
        modalTitle.innerHTML = title;
        modalBody.innerHTML = regionData;
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';

        // Modal açıldıktan sonra event listener'ları yeniden kuruyoruz
        setTimeout(setupModalListeners, 100);
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    regionCards.forEach(card => {
        const toggle = card.querySelector('.region-card__toggle');

        if (toggle) {
            toggle.addEventListener('click', function() {
                const regionName = card.dataset.region;
                const regionTitle = card.querySelector('.region-card__title').textContent;
                const regionSubtitle = card.querySelector('.region-card__subtitle').textContent;
                const districtsSection = card.querySelector('.region-card__districts');

                if (districtsSection) {
                    const districtColumns = districtsSection.querySelector('.district-columns');

                    // Bölge bilgileri
                    const regionInfo = {
                        'istanbul': {
                            icon: '🌉',
                            subtitle: 'Türkiye\'nin kalbi',
                            intro: 'İstanbul\'un her köşesine hızlı ve güvenilir teslimat hizmeti sunuyoruz. Boğaz\'ın iki yakasında da deneyimli ekibimizle yanınızdayız.',
                            introIcon: '🚛'
                        },
                        'kocaeli': {
                            icon: '🏭',
                            subtitle: 'Endüstrinin merkezi',
                            intro: 'Kocaeli\'nin endüstriyel bölgelerinde özel ekipmanlarımızla fabrika içi nakliye ve ağır yük taşımacılığı yapıyoruz.',
                            introIcon: '⚙️'
                        },
                        'tekirdag': {
                            icon: '🌾',
                            subtitle: 'Trakya\'nın incisi',
                            intro: 'Tekirdağ\'ın kırsal alanlarında da zorlu coğrafyaya uygun araçlarımızla güvenilir taşımacılık hizmeti veriyoruz.',
                            introIcon: '🚜'
                        },
                        'turkiye': {
                            icon: '🇹🇷',
                            subtitle: '81 il özel hizmet',
                            intro: 'Ana bölgelerimiz dışında Türkiye\'nin her yerine özel talep üzerine profesyonel hizmet sunuyoruz.',
                            introIcon: '🗺️'
                        }
                    };

                    const info = regionInfo[regionName] || regionInfo['turkiye'];

                    let modalContent = `
                        <div class="district-modal__intro">
                            <p class="district-modal__intro-text">${info.intro}</p>
                        </div>
                        <div class="modal-district-columns">
                    `;

                    const columns = districtColumns.querySelectorAll('.district-column');
                    columns.forEach(column => {
                        const columnTitle = column.querySelector('h4').textContent;
                        const tags = column.querySelectorAll('.district-tag');

                        // Kolon tipini belirle
                        let columnType = 'main';
                        if (columnTitle.includes('Özel') || columnTitle.includes('Special')) {
                            columnType = 'special';
                        } else if (columnTitle.includes('Kırsal') || columnTitle.includes('Köy')) {
                            columnType = 'rural';
                        }

                        modalContent += `
                            <div class="modal-district-column" data-type="${columnType}">
                                <h4>${columnTitle}</h4>
                                <div class="modal-district-tags">
                        `;

                        tags.forEach(tag => {
                            const isSpecial = tag.classList.contains('special');
                            const tagClass = isSpecial ? 'modal-district-tag special' : 'modal-district-tag';
                            modalContent += `<span class="${tagClass}">${tag.textContent}</span>`;
                        });

                        modalContent += `
                                </div>
                            </div>
                        `;
                    });

                    modalContent += '</div>';

                    const fullTitle = `
                        <div class="district-modal__title-wrapper">
                            <div>
                                <div class="district-modal__title">${regionTitle}</div>
                                <div class="district-modal__subtitle">${info.subtitle}</div>
                            </div>
                        </div>
                    `;

                    openModal(modalContent, fullTitle);
                }
            });
        }
    });

    // ESC tuşu ile kapatma
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
            closeModal();
        }
    });

    // İlk kez modal listener'larını kur
    setupModalListeners();

    // Belirli tarih için gerçek zamanlı veri güncelleme
    async function updateEconomicDataForDate(targetDate) {
        const timestamp = targetDate.toISOString();
        const dateString = targetDate.toLocaleDateString('tr-TR');


        try {
            // Paralel olarak o günün verilerini çek
            await Promise.all([
                updateFuelPricesForDate(targetDate),
                updateInflationRateForDate(targetDate)
            ]);

            // Güncelleme zamanını kaydet
            economicFactors.lastUpdated = timestamp;
            economicFactors.calculationTime = targetDate.toLocaleString('tr-TR');
            economicFactors.calculationDate = dateString;


        } catch (error) {
            // Sessizce hata ele al ve yedek değerlerle devam et
            economicFactors.fuelPricePerLiter = 54.50;
            economicFactors.inflationRate = 0.3295;
            economicFactors.dataSource = 'FALLBACK';
        }
    }

    // Başlangıç için temel veri yükleme
    async function initializeEconomicData() {
        const today = new Date();
        await updateEconomicDataForDate(today);
    }

    // Sayfa yüklendiğinde sistem başlat
    initializeEconomicData();

});

// Step Management Functions
function initializeStepSystem() {
    // Initialize service type selection listeners
    const serviceRadios = document.querySelectorAll('input[name="service-type"]');
    serviceRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            const nextBtn = document.getElementById('next-step-1');
            if (nextBtn) {
                nextBtn.disabled = false;
            }
        });
    });

    // Initialize address inputs for distance calculation
    const pickupAddress = document.getElementById('pickup-address');
    const deliveryAddress = document.getElementById('delivery-address');

    if (pickupAddress && deliveryAddress) {
        const addressDebounceTimeout = 1000;
        let addressTimeout;

        const handleAddressChange = () => {
            clearTimeout(addressTimeout);
            addressTimeout = setTimeout(() => {
                calculateDistanceFromAddresses();
                updateStep2NextButton();
            }, addressDebounceTimeout);
        };

        pickupAddress.addEventListener('input', handleAddressChange);
        deliveryAddress.addEventListener('input', handleAddressChange);
    }

    // Update current step display
    updateStepDisplay();
}

function nextStep() {
    if (currentStep < totalSteps) {
        // Validate current step
        if (!validateCurrentStep()) {
            return;
        }

        // Mark current step as completed
        markStepCompleted(currentStep);

        // Move to next step
        currentStep++;

        // Handle special step logic
        if (currentStep === 3) {
            populateDetailInputs();
        } else if (currentStep === 4) {
            calculateFinalPriceWithStorage();
        }

        updateStepDisplay();
    }
}

function prevStep() {
    if (currentStep > 1) {
        // Mark current step as inactive
        markStepInactive(currentStep);

        // Move to previous step
        currentStep--;

        updateStepDisplay();
    }
}

function updateStepDisplay() {
    // Update progress indicators
    for (let i = 1; i <= totalSteps; i++) {
        const stepElement = document.querySelector(`[data-step="${i}"]`);
        const stepForm = document.getElementById(`step-${i}`);

        if (stepElement) {
            stepElement.classList.remove('active', 'completed');

            if (i < currentStep) {
                stepElement.classList.add('completed');
            } else if (i === currentStep) {
                stepElement.classList.add('active');
            }
        }

        if (stepForm) {
            stepForm.classList.remove('active');
            if (i === currentStep) {
                stepForm.classList.add('active');
            }
        }
    }
}

function markStepCompleted(step) {
    const stepElement = document.querySelector(`[data-step="${step}"]`);
    if (stepElement) {
        stepElement.classList.remove('active');
        stepElement.classList.add('completed');
    }
}

function markStepInactive(step) {
    const stepElement = document.querySelector(`[data-step="${step}"]`);
    if (stepElement) {
        stepElement.classList.remove('active', 'completed');
    }
}

function validateCurrentStep() {
    switch (currentStep) {
        case 1:
            return validateStep1();
        case 2:
            return validateStep2();
        case 3:
            return validateStep3();
        default:
            return true;
    }
}

function validateStep1() {
    const selectedService = document.querySelector('input[name="service-type"]:checked');
    if (!selectedService) {
        alert('Lütfen bir taşıma türü seçin.');
        return false;
    }
    return true;
}

function validateStep2() {
    const pickupAddress = document.getElementById('pickup-address')?.value?.trim();
    const deliveryAddress = document.getElementById('delivery-address')?.value?.trim();
    const distance = document.getElementById('distance')?.value;

    if (!pickupAddress) {
        alert('Lütfen alış adresini girin.');
        return false;
    }
    if (!deliveryAddress) {
        alert('Lütfen teslim adresini girin.');
        return false;
    }
    if (!distance || distance <= 0) {
        alert('Mesafe hesaplanamadı. Lütfen adresleri kontrol edin veya manuel mesafe girin.');
        return false;
    }
    return true;
}

function validateStep3() {
    // Step 3 validation can be optional for most fields
    return true;
}

function updateStep2NextButton() {
    const nextBtn = document.getElementById('next-step-2');
    const pickupAddress = document.getElementById('pickup-address')?.value?.trim();
    const deliveryAddress = document.getElementById('delivery-address')?.value?.trim();
    const distance = document.getElementById('distance')?.value;

    if (nextBtn) {
        nextBtn.disabled = !(pickupAddress && deliveryAddress && distance && distance > 0);
    }
}

function populateDetailInputs() {
    const selectedService = document.querySelector('input[name="service-type"]:checked');
    const detailInputsContainer = document.getElementById('detail-inputs');

    if (!selectedService || !detailInputsContainer) return;

    const serviceValue = selectedService.value;
    let detailsHTML = '';

    // Common inputs for all service types
    detailsHTML += `
        <div class="form-row">
            <div class="form-group">
                <label for="pickup-floor" class="form-label">Kaçıncı Kattan Alınacak?</label>
                <select id="pickup-floor" class="form-select">
                    <option value="0">Zemin Kat</option>
                    <option value="1">1. Kat</option>
                    <option value="2">2. Kat</option>
                    <option value="3">3. Kat</option>
                    <option value="4">4. Kat</option>
                    <option value="5">5. Kat ve üzeri</option>
                </select>
            </div>
            <div class="form-group">
                <label for="delivery-floor" class="form-label">Kaçıncı Kata Çıkarılacak?</label>
                <select id="delivery-floor" class="form-select">
                    <option value="0">Zemin Kat</option>
                    <option value="1">1. Kat</option>
                    <option value="2">2. Kat</option>
                    <option value="3">3. Kat</option>
                    <option value="4">4. Kat</option>
                    <option value="5">5. Kat ve üzeri</option>
                </select>
            </div>
        </div>

        <div class="form-row">
            <div class="form-group">
                <label for="volume" class="form-label">Yaklaşık Hacim (m³)</label>
                <input type="number" id="volume" class="form-input" placeholder="Örn: 2.5" min="0.1" step="0.1" value="1">
                <small class="form-hint">1m³ ≈ orta boy koltuk</small>
            </div>
            <div class="form-group">
                <label class="checkbox">
                    <input type="checkbox" id="has-elevator-pickup">
                    <span class="checkbox__mark"></span>
                    <span class="checkbox__text">Alış adresinde asansör var</span>
                </label>
                <label class="checkbox">
                    <input type="checkbox" id="has-elevator-delivery">
                    <span class="checkbox__mark"></span>
                    <span class="checkbox__text">Teslim adresinde asansör var</span>
                </label>
            </div>
        </div>
    `;

    // Service-specific inputs
    if (serviceValue == "1.5") { // Ev taşıma
        detailsHTML += `
            <div class="form-row">
                <div class="form-group form-group--full">
                    <label class="form-label">Özel Eşyalar (Ek Ücret)</label>
                    <div class="checkbox-group">
                        <label class="checkbox">
                            <input type="checkbox" id="piano">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Piyano (+%50)</span>
                        </label>
                        <label class="checkbox">
                            <input type="checkbox" id="large-appliances">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Beyaz Eşya (+%15)</span>
                        </label>
                        <label class="checkbox">
                            <input type="checkbox" id="antique">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Antika/Değerli Eşyalar (+%25)</span>
                        </label>
                        <label class="checkbox">
                            <input type="checkbox" id="glass-items">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Cam/Kırılabilir Eşyalar (+%10)</span>
                        </label>
                    </div>
                </div>
            </div>
        `;
    } else if (serviceValue == "1.25") { // Ofis taşıma
        detailsHTML += `
            <div class="form-row">
                <div class="form-group form-group--full">
                    <label class="form-label">Ofis Ekipmanları (Ek Ücret)</label>
                    <div class="checkbox-group">
                        <label class="checkbox">
                            <input type="checkbox" id="server-equipment">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Sunucu/Network Ekipmanları (+%40)</span>
                        </label>
                        <label class="checkbox">
                            <input type="checkbox" id="safe">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Kasa/Güvenlik Ekipmanları (+%35)</span>
                        </label>
                        <label class="checkbox">
                            <input type="checkbox" id="archive">
                            <span class="checkbox__mark"></span>
                            <span class="checkbox__text">Arşiv Kutuları (50+ adet) (+%10)</span>
                        </label>
                    </div>
                </div>
            </div>
        `;
    }

    // Common additional services
    detailsHTML += `
        <div class="form-row">
            <div class="form-group form-group--full">
                <label class="form-label">Ek Hizmetler</label>
                <div class="checkbox-group">
                    <label class="checkbox">
                        <input type="checkbox" id="packing">
                        <span class="checkbox__mark"></span>
                        <span class="checkbox__text">Paketleme Hizmeti</span>
                    </label>
                    <label class="checkbox">
                        <input type="checkbox" id="insurance">
                        <span class="checkbox__mark"></span>
                        <span class="checkbox__text">Ek Sigorta</span>
                    </label>
                    <label class="checkbox">
                        <input type="checkbox" id="express">
                        <span class="checkbox__mark"></span>
                        <span class="checkbox__text">Hızlı Teslimat</span>
                    </label>
                </div>
            </div>
        </div>
    `;

    detailInputsContainer.innerHTML = detailsHTML;
}

async function calculateFinalPrice() {
    const resultContainer = document.getElementById('calculation-result');
    if (!resultContainer) return;

    try {
        // Show loading state
        resultContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <div class="loading-spinner">Hesaplanıyor...</div>
            </div>
        `;

        // Calculate the price and get detailed breakdown
        await calculatePrice();
        const priceData = await getDetailedPriceBreakdown();

        // Create detailed breakdown HTML
        resultContainer.innerHTML = createDetailedPriceHTML(priceData);

    } catch (error) {
        console.error('Final price calculation error:', error);
        resultContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #dc2626;">
                <p>Fiyat hesaplanırken bir hata oluştu. Lütfen tekrar deneyin.</p>
            </div>
        `;
    }
}

async function getDetailedPriceBreakdown() {
    // Get service details
    const selectedService = document.querySelector('input[name="service-type"]:checked');
    const serviceType = getServiceTypeName(selectedService?.value);

    // Get address details
    const pickupAddress = document.getElementById('pickup-address')?.value || '';
    const deliveryAddress = document.getElementById('delivery-address')?.value || '';
    const distance = parseFloat(document.getElementById('distance')?.value) || 0;

    // Get detail inputs
    const volume = parseFloat(document.getElementById('volume')?.value) || 1;
    const pickupFloor = parseInt(document.getElementById('pickup-floor')?.value) || 0;
    const deliveryFloor = parseInt(document.getElementById('delivery-floor')?.value) || 0;

    // Get economic data
    const today = new Date();
    await updateEconomicDataForDate(today);

    // Calculate base prices
    const servicePricing = getServicePricing(selectedService?.value);
    const basePrice = servicePricing.basePrice;
    const perKmRate = servicePricing.perKmRate;

    // Distance cost
    const distanceCost = distance * perKmRate;

    // Floor costs
    const elevatorPickup = document.getElementById('has-elevator-pickup')?.checked;
    const elevatorDelivery = document.getElementById('has-elevator-delivery')?.checked;

    const floorCostPerFloor = 50;
    let floorCost = 0;
    if (pickupFloor > 0 && !elevatorPickup) {
        floorCost += pickupFloor * floorCostPerFloor;
    }
    if (deliveryFloor > 0 && !elevatorDelivery) {
        floorCost += deliveryFloor * floorCostPerFloor;
    }

    // Volume multiplier
    const volumeMultiplier = Math.max(1, volume * 0.2 + 0.8);

    // Special items costs
    let specialItemsCost = 0;
    let specialItems = [];

    const specialInputs = [
        { id: 'piano', name: 'Piyano', multiplier: 1.5 },
        { id: 'large-appliances', name: 'Beyaz Eşya', multiplier: 1.15 },
        { id: 'antique', name: 'Antika/Değerli Eşyalar', multiplier: 1.25 },
        { id: 'glass-items', name: 'Cam/Kırılabilir Eşyalar', multiplier: 1.1 },
        { id: 'electronics', name: 'Elektronik Eşyalar', multiplier: 1.08 },
        { id: 'server-equipment', name: 'Sunucu/Network Ekipmanları', multiplier: 1.4 },
        { id: 'safe', name: 'Kasa/Güvenlik Ekipmanları', multiplier: 1.35 },
        { id: 'archive', name: 'Arşiv Kutuları', multiplier: 1.1 }
    ];

    let totalSpecialMultiplier = 1;
    specialInputs.forEach(item => {
        const checkbox = document.getElementById(item.id);
        if (checkbox && checkbox.checked) {
            specialItems.push(item.name);
            totalSpecialMultiplier *= item.multiplier;
        }
    });

    // Additional services
    let additionalServices = [];
    let additionalServicesCost = 0;

    if (document.getElementById('packing')?.checked) {
        additionalServices.push('Paketleme Hizmeti');
        additionalServicesCost += 200;
    }
    if (document.getElementById('insurance')?.checked) {
        additionalServices.push('Ek Sigorta');
        additionalServicesCost += 100;
    }
    if (document.getElementById('express')?.checked) {
        additionalServices.push('Hızlı Teslimat');
        additionalServicesCost += 300;
    }

    // Fuel and inflation adjustment
    const fuelAdjustment = (currentFuelPrice / 45) * 0.15; // 15% fuel impact
    const inflationAdjustment = (currentInflationRate / 100) * 0.1; // 10% inflation impact
    const economicMultiplier = 1 + fuelAdjustment + inflationAdjustment;

    // Calculate subtotal
    const subtotal = ((basePrice + distanceCost + floorCost) * volumeMultiplier * totalSpecialMultiplier * economicMultiplier) + additionalServicesCost;

    // VAT
    const vatRate = 0.20;
    const vatAmount = subtotal * vatRate;
    const totalPrice = subtotal + vatAmount;

    return {
        serviceType,
        pickupAddress,
        deliveryAddress,
        distance,
        volume,
        pickupFloor,
        deliveryFloor,
        elevatorPickup,
        elevatorDelivery,
        basePrice,
        perKmRate,
        distanceCost,
        floorCost,
        volumeMultiplier,
        specialItems,
        additionalServices,
        additionalServicesCost,
        fuelPrice: currentFuelPrice,
        inflationRate: currentInflationRate,
        economicMultiplier,
        subtotal,
        vatAmount,
        totalPrice
    };
}

function getServicePricing(serviceValue) {
    switch (serviceValue) {
        case '1': return { basePrice: 200, perKmRate: 8 };
        case '1.25': return { basePrice: 350, perKmRate: 12 };
        case '1.5': return { basePrice: 500, perKmRate: 15 };
        default: return { basePrice: 200, perKmRate: 8 };
    }
}

function getServiceTypeName(serviceValue) {
    switch (serviceValue) {
        case '1': return 'Parça Eşya Taşıma';
        case '1.25': return 'Ofis Taşıma';
        case '1.5': return 'Ev Taşıma';
        default: return 'Parça Eşya Taşıma';
    }
}

function createDetailedPriceHTML(data) {
    return `
        <div class="price-result-card">
            <div class="price-result-header">
                <h3 class="price-result-title">Teklif Detayları</h3>
                <div class="quote-number">Teklif No: ${generateQuoteNumber()}</div>
            </div>

            <div class="price-result-content">
                <!-- Service Summary -->
                <div class="service-summary">
                    <div class="service-info">
                        <h4>${data.serviceType}</h4>
                        <div class="route">
                            <span class="route-point">📍 ${data.pickupAddress}</span>
                            <span class="route-arrow">→</span>
                            <span class="route-point">📍 ${data.deliveryAddress}</span>
                        </div>
                        <div class="distance-info">Mesafe: ${data.distance} km</div>
                    </div>
                </div>

                <!-- Price Breakdown -->
                <div class="price-breakdown">
                    <div class="breakdown-section">
                        <h5>Temel Ücretler</h5>
                        <div class="price-item">
                            <span>Taban Fiyat (${data.serviceType}):</span>
                            <span>₺${data.basePrice.toFixed(2)}</span>
                        </div>
                        <div class="price-item">
                            <span>Mesafe Ücreti (${data.distance} km × ₺${data.perKmRate}):</span>
                            <span>₺${data.distanceCost.toFixed(2)}</span>
                        </div>
                        ${data.floorCost > 0 ? `
                        <div class="price-item">
                            <span>Kat Ücreti (${data.pickupFloor + data.deliveryFloor} kat):</span>
                            <span>₺${data.floorCost.toFixed(2)}</span>
                        </div>
                        ` : ''}
                    </div>

                    ${data.specialItems.length > 0 ? `
                    <div class="breakdown-section">
                        <h5>Özel Eşyalar</h5>
                        ${data.specialItems.map(item => `
                            <div class="price-item special">
                                <span>${item}</span>
                                <span>Ek ücret dahil</span>
                            </div>
                        `).join('')}
                    </div>
                    ` : ''}

                    ${data.additionalServices.length > 0 ? `
                    <div class="breakdown-section">
                        <h5>Ek Hizmetler</h5>
                        ${data.additionalServices.map(service => `
                            <div class="price-item">
                                <span>${service}</span>
                                <span>Dahil</span>
                            </div>
                        `).join('')}
                        <div class="price-item">
                            <span>Ek Hizmetler Toplamı:</span>
                            <span>₺${data.additionalServicesCost.toFixed(2)}</span>
                        </div>
                    </div>
                    ` : ''}

                    <div class="breakdown-section">
                        <h5>Ekonomik Faktörler</h5>
                        <div class="price-item economic">
                            <span>Yakıt Fiyatı (₺${data.fuelPrice.toFixed(2)}/L):</span>
                            <span>Hesaplamaya dahil</span>
                        </div>
                        <div class="price-item economic">
                            <span>Enflasyon Oranı (%${data.inflationRate.toFixed(1)}):</span>
                            <span>Hesaplamaya dahil</span>
                        </div>
                    </div>

                    <div class="breakdown-section totals">
                        <div class="price-item subtotal">
                            <span>Ara Toplam:</span>
                            <span>₺${data.subtotal.toFixed(2)}</span>
                        </div>
                        <div class="price-item vat">
                            <span>KDV (%20):</span>
                            <span>₺${data.vatAmount.toFixed(2)}</span>
                        </div>
                        <div class="price-item total">
                            <span>GENEL TOPLAM:</span>
                            <span>₺${data.totalPrice.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div class="result-actions">
                    <button class="btn btn--primary" onclick="shareToWhatsApp()">
                        📱 WhatsApp'ta Paylaş
                    </button>
                    <button class="btn btn--outline" onclick="downloadPDF()">
                        📄 PDF İndir
                    </button>
                    <a href="contact.html" class="btn btn--accent">
                        📞 Kesin Teklif Al
                    </a>
                </div>

                <div class="disclaimer">
                    <p><strong>Not:</strong> Bu tahmini bir fiyattır. Kesin fiyat için lütfen bizimle iletişime geçin.
                    Fiyatlar güncel ekonomik veriler baz alınarak hesaplanmıştır.</p>
                </div>
            </div>
        </div>
    `;
}

function generateQuoteNumber() {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `EMA${year}${month}${day}${random}`;
}

// Global variable to store the last calculated price data
let lastPriceData = null;

// Update the calculateFinalPrice function to store the data
async function calculateFinalPriceWithStorage() {
    const resultContainer = document.getElementById('calculation-result');
    if (!resultContainer) return;

    try {
        // Show loading state
        resultContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <div class="loading-spinner">Hesaplanıyor...</div>
            </div>
        `;

        // Calculate the price and get detailed breakdown
        await calculatePrice();
        lastPriceData = await getDetailedPriceBreakdown();

        // Create detailed breakdown HTML
        resultContainer.innerHTML = createDetailedPriceHTML(lastPriceData);

    } catch (error) {
        console.error('Final price calculation error:', error);
        resultContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #dc2626;">
                <p>Fiyat hesaplanırken bir hata oluştu. Lütfen tekrar deneyin.</p>
            </div>
        `;
    }
}

// WhatsApp sharing function
function shareToWhatsApp() {
    if (!lastPriceData) {
        alert('Fiyat bilgisi bulunamadı. Lütfen tekrar hesaplatın.');
        return;
    }

    const message = createWhatsAppQuoteMessage(lastPriceData);
    const whatsappUrl = `https://wa.me/905543879019?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
}

function createWhatsAppQuoteMessage(data) {
    let message = `🚚 *EMA LOJİSTİK - FİYAT TEKLİFİ*\n`;
    message += `Teklif No: ${data.quoteNumber || generateQuoteNumber()}\n\n`;

    message += `📦 *Hizmet Türü:* ${data.serviceType}\n`;
    message += `📍 *Güzergah:*\n`;
    message += `   • Alış: ${data.pickupAddress}\n`;
    message += `   • Teslim: ${data.deliveryAddress}\n`;
    message += `📏 *Mesafe:* ${data.distance} km\n\n`;

    message += `💰 *FİYAT DETAYI:*\n`;
    message += `├─ Taban Fiyat: ₺${data.basePrice.toFixed(2)}\n`;
    message += `├─ Mesafe Ücreti: ₺${data.distanceCost.toFixed(2)}\n`;

    if (data.floorCost > 0) {
        message += `├─ Kat Ücreti: ₺${data.floorCost.toFixed(2)}\n`;
    }

    if (data.specialItems.length > 0) {
        message += `├─ Özel Eşyalar: ${data.specialItems.join(', ')}\n`;
    }

    if (data.additionalServices.length > 0) {
        message += `├─ Ek Hizmetler: ${data.additionalServices.join(', ')} (₺${data.additionalServicesCost.toFixed(2)})\n`;
    }

    message += `├─ Ara Toplam: ₺${data.subtotal.toFixed(2)}\n`;
    message += `├─ KDV (%20): ₺${data.vatAmount.toFixed(2)}\n`;
    message += `╰─ **TOPLAM: ₺${data.totalPrice.toFixed(2)}**\n\n`;

    message += `📊 *Güncel Verilerle Hesaplandı:*\n`;
    message += `• Yakıt: ₺${data.fuelPrice.toFixed(2)}/L\n`;
    message += `• Enflasyon: %${data.inflationRate.toFixed(1)}\n\n`;

    message += `⚠️ *Bu tahmini bir fiyattır.*\n`;
    message += `Kesin fiyat için lütfen iletişime geçin.\n\n`;
    message += `🕐 ${new Date().toLocaleString('tr-TR')}\n`;
    message += `🌐 www.emalojistik.com`;

    return message;
}

// PDF download function (simplified version using browser print)
async function downloadPDF() {
    if (!lastPriceData) {
        alert('Fiyat bilgisi bulunamadı. Lütfen tekrar hesaplatın.');
        return;
    }

    // Create a new window with the quote content
    const printWindow = window.open('', '_blank', 'width=800,height=600');

    const pdfContent = createPDFContent(lastPriceData);

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>EMA Lojistik - Fiyat Teklifi</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 20px;
                    color: #333;
                }
                .header {
                    text-align: center;
                    border-bottom: 2px solid #2c3e50;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }
                .logo {
                    font-size: 28px;
                    font-weight: bold;
                    color: #2c3e50;
                }
                .quote-info {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 30px;
                }
                .section {
                    margin-bottom: 30px;
                }
                .section h3 {
                    background: #f8f9fa;
                    padding: 10px;
                    margin-bottom: 15px;
                    border-left: 4px solid #2c3e50;
                }
                .route {
                    background: #f8f9fa;
                    padding: 15px;
                    border-radius: 8px;
                    margin-bottom: 20px;
                }
                .price-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 20px;
                }
                .price-table th, .price-table td {
                    padding: 12px;
                    text-align: left;
                    border-bottom: 1px solid #ddd;
                }
                .price-table th {
                    background-color: #f8f9fa;
                    font-weight: bold;
                }
                .total-row {
                    font-weight: bold;
                    font-size: 1.2em;
                    background-color: #2c3e50;
                    color: white;
                }
                .footer {
                    margin-top: 40px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                    border-top: 1px solid #ddd;
                    padding-top: 20px;
                }
                @media print {
                    .no-print { display: none; }
                    body { margin: 0; }
                }
            </style>
        </head>
        <body>
            ${pdfContent}
            <div class="no-print" style="text-align: center; margin-top: 30px;">
                <button onclick="window.print()" style="background: #2c3e50; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; font-size: 16px;">PDF Olarak Kaydet</button>
            </div>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();
}

function createPDFContent(data) {
    const date = new Date().toLocaleString('tr-TR');
    const quoteNumber = data.quoteNumber || generateQuoteNumber();

    return `
        <div class="header">
            <div class="logo">EMA LOJİSTİK</div>
            <div style="margin-top: 10px; font-size: 18px;">Fiyat Teklifi</div>
        </div>

        <div class="quote-info">
            <div>
                <strong>Teklif No:</strong> ${quoteNumber}<br>
                <strong>Tarih:</strong> ${date}
            </div>
            <div>
                <strong>Hizmet Türü:</strong> ${data.serviceType}
            </div>
        </div>

        <div class="section">
            <h3>Güzergah Bilgileri</h3>
            <div class="route">
                <strong>Alış Adresi:</strong> ${data.pickupAddress}<br>
                <strong>Teslim Adresi:</strong> ${data.deliveryAddress}<br>
                <strong>Toplam Mesafe:</strong> ${data.distance} km
            </div>
        </div>

        <div class="section">
            <h3>Fiyat Detayları</h3>
            <table class="price-table">
                <thead>
                    <tr>
                        <th>Açıklama</th>
                        <th style="text-align: right;">Tutar</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Taban Fiyat (${data.serviceType})</td>
                        <td style="text-align: right;">₺${data.basePrice.toFixed(2)}</td>
                    </tr>
                    <tr>
                        <td>Mesafe Ücreti (${data.distance} km × ₺${data.perKmRate})</td>
                        <td style="text-align: right;">₺${data.distanceCost.toFixed(2)}</td>
                    </tr>
                    ${data.floorCost > 0 ? `
                    <tr>
                        <td>Kat Ücreti</td>
                        <td style="text-align: right;">₺${data.floorCost.toFixed(2)}</td>
                    </tr>
                    ` : ''}
                    ${data.additionalServicesCost > 0 ? `
                    <tr>
                        <td>Ek Hizmetler (${data.additionalServices.join(', ')})</td>
                        <td style="text-align: right;">₺${data.additionalServicesCost.toFixed(2)}</td>
                    </tr>
                    ` : ''}
                    <tr>
                        <td><strong>Ara Toplam</strong></td>
                        <td style="text-align: right;"><strong>₺${data.subtotal.toFixed(2)}</strong></td>
                    </tr>
                    <tr>
                        <td>KDV (%20)</td>
                        <td style="text-align: right;">₺${data.vatAmount.toFixed(2)}</td>
                    </tr>
                    <tr class="total-row">
                        <td><strong>GENEL TOPLAM</strong></td>
                        <td style="text-align: right;"><strong>₺${data.totalPrice.toFixed(2)}</strong></td>
                    </tr>
                </tbody>
            </table>
        </div>

        ${data.specialItems.length > 0 ? `
        <div class="section">
            <h3>Özel Eşyalar</h3>
            <ul>
                ${data.specialItems.map(item => `<li>${item}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        <div class="section">
            <h3>Ekonomik Veriler</h3>
            <p>Bu teklif güncel ekonomik veriler baz alınarak hazırlanmıştır:</p>
            <ul>
                <li>Güncel Yakıt Fiyatı: ₺${data.fuelPrice.toFixed(2)}/Litre</li>
                <li>Güncel Enflasyon Oranı: %${data.inflationRate.toFixed(1)}</li>
            </ul>
        </div>

        <div class="footer">
            <p><strong>Önemli Notlar:</strong></p>
            <p>• Bu tahmini bir fiyat teklifidir. Kesin fiyat için lütfen bizimle iletişime geçin.</p>
            <p>• Fiyatlar güncel ekonomik koşullar ve yakıt fiyatları baz alınarak hesaplanmıştır.</p>
            <p>• Teklif 7 gün süreyle geçerlidir.</p>
            <br>
            <p><strong>İletişim:</strong> Tel: 0554 387 90 19 | Web: www.emalojistik.com</p>
        </div>
    `;
}

// Selection System Functions
let selectedPickup = null;
let selectedDelivery = null;
let selectedDetails = {
    volume: null,
    pickupFloor: null,
    deliveryFloor: null,
    elevator: null
};

function initializeSelectionHandlers() {
    // Location card handlers
    document.addEventListener('click', function(e) {
        const locationCard = e.target.closest('.location-card');
        if (locationCard) {
            handleLocationSelection(locationCard);
        }

        const volumeCard = e.target.closest('.volume-card');
        if (volumeCard) {
            handleVolumeSelection(volumeCard);
        }

        const floorCard = e.target.closest('.floor-card');
        if (floorCard) {
            handleFloorSelection(floorCard);
        }

        const elevatorCard = e.target.closest('.elevator-card');
        if (elevatorCard) {
            handleElevatorSelection(elevatorCard);
        }
    });
}

function handleLocationSelection(card) {
    const currentStep = getCurrentStepNumber();

    if (currentStep === 2) {
        // Pickup selection
        const allCards = document.querySelectorAll('#step-2 .location-card');
        allCards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');

        selectedPickup = {
            location: card.dataset.location,
            address: card.dataset.address,
            name: card.querySelector('h4').textContent
        };

        // Show selection display and enable next button
        const selectedDisplay = document.getElementById('selected-pickup');
        const pickupDisplay = document.getElementById('pickup-display');
        const nextBtn = document.getElementById('next-step-2');

        if (selectedDisplay && pickupDisplay && nextBtn) {
            selectedDisplay.style.display = 'block';
            pickupDisplay.textContent = selectedPickup.name;
            nextBtn.disabled = false;
        }

    } else if (currentStep === 2.5) { // Step 2b
        // Delivery selection
        const allCards = document.querySelectorAll('#step-2b .location-card');
        allCards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');

        selectedDelivery = {
            location: card.dataset.location,
            address: card.dataset.address,
            name: card.querySelector('h4').textContent
        };

        // Calculate and show route
        calculateRouteDistance();
        showRouteSummary();

        const nextBtn = document.getElementById('next-step-2b');
        if (nextBtn) {
            nextBtn.disabled = false;
        }
    }
}

function handleVolumeSelection(card) {
    const allCards = document.querySelectorAll('.volume-card');
    allCards.forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');

    selectedDetails.volume = parseFloat(card.dataset.volume);
    checkStep3Completion();
}

function handleFloorSelection(card) {
    const allCards = card.parentElement.querySelectorAll('.floor-card');
    allCards.forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');

    if (card.dataset.pickupFloor !== undefined) {
        selectedDetails.pickupFloor = parseInt(card.dataset.pickupFloor);
    } else if (card.dataset.deliveryFloor !== undefined) {
        selectedDetails.deliveryFloor = parseInt(card.dataset.deliveryFloor);
    }

    checkStep3Completion();
}

function handleElevatorSelection(card) {
    const allCards = document.querySelectorAll('.elevator-card');
    allCards.forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');

    selectedDetails.elevator = card.dataset.elevator;
    checkStep3Completion();
}

function getCurrentStepNumber() {
    const activeStep = document.querySelector('.form-step.active');
    if (!activeStep) return 1;

    const stepId = activeStep.id;
    if (stepId === 'step-2b') return 2.5;
    return parseInt(stepId.replace('step-', ''));
}

function showDeliverySelection() {
    // Hide step-2, show step-2b
    document.getElementById('step-2').classList.remove('active');
    document.getElementById('step-2b').classList.add('active');
}

function backToPickupSelection() {
    // Hide step-2b, show step-2
    document.getElementById('step-2b').classList.remove('active');
    document.getElementById('step-2').classList.add('active');
}

function clearPickupSelection() {
    selectedPickup = null;
    const allCards = document.querySelectorAll('#step-2 .location-card');
    allCards.forEach(c => c.classList.remove('selected'));

    const selectedDisplay = document.getElementById('selected-pickup');
    const nextBtn = document.getElementById('next-step-2');

    if (selectedDisplay) selectedDisplay.style.display = 'none';
    if (nextBtn) nextBtn.disabled = true;
}

function calculateRouteDistance() {
    if (!selectedPickup || !selectedDelivery) return;

    // Predefined distances between cities
    const cityDistances = {
        'istanbul-ankara': 450,
        'istanbul-izmir': 340,
        'istanbul-bursa': 230,
        'istanbul-antalya': 720,
        'istanbul-kocaeli': 100,
        'ankara-izmir': 550,
        'ankara-bursa': 380,
        'ankara-antalya': 520,
        'ankara-kocaeli': 350,
        'izmir-bursa': 350,
        'izmir-antalya': 420,
        'izmir-kocaeli': 440,
        'bursa-antalya': 650,
        'bursa-kocaeli': 200,
        'antalya-kocaeli': 820
    };

    const route1 = `${selectedPickup.location}-${selectedDelivery.location}`;
    const route2 = `${selectedDelivery.location}-${selectedPickup.location}`;

    let distance = cityDistances[route1] || cityDistances[route2];

    if (!distance) {
        // Same city
        if (selectedPickup.location === selectedDelivery.location) {
            distance = 25;
        } else {
            // Default distance for uncalculated routes
            distance = 300;
        }
    }

    // Store distance globally
    window.selectedDistance = distance;
}

function showRouteSummary() {
    const routeSummary = document.getElementById('route-summary');
    const pickupRoute = document.getElementById('pickup-route');
    const deliveryRoute = document.getElementById('delivery-route');
    const routeDistance = document.getElementById('route-distance');

    if (routeSummary && pickupRoute && deliveryRoute && routeDistance) {
        pickupRoute.textContent = selectedPickup.name;
        deliveryRoute.textContent = selectedDelivery.name;
        routeDistance.textContent = `${window.selectedDistance} km`;
        routeSummary.style.display = 'block';
    }
}

function checkStep3Completion() {
    const nextBtn = document.getElementById('next-step-3');
    if (!nextBtn) return;

    const isComplete = selectedDetails.volume !== null &&
                      selectedDetails.pickupFloor !== null &&
                      selectedDetails.deliveryFloor !== null &&
                      selectedDetails.elevator !== null;

    nextBtn.disabled = !isComplete;
}

// Navigate to contact page with selected service
function goToServicePage() {
    const selected = document.querySelector('input[name="service-type"]:checked');
    let svc = 'parca';
    if (selected) {
        const id = selected.id || '';
        if (id.includes('ev')) svc = 'ev';
        else if (id.includes('ofis')) svc = 'ofis';
        else svc = 'parca';
    }
    window.location.href = `contact.html?service=${svc}`;
}

// New function for simplified calculator interface
async function calculateAndShowResult() {
    try {
        // Update volume select based on service type selection
        const serviceType = document.querySelector('input[name="service-type"]:checked');
        if (serviceType) {
            const volumeSelect = document.getElementById('volume');
            if (volumeSelect) {
                volumeSelect.value = serviceType.value;
            }
        }

        // Calculate price using existing function
        await calculatePrice();

        // Get detailed price breakdown
        const priceData = await getDetailedPriceBreakdown();

        // Show result in a modal or result section
        showCalculationResult(priceData);

    } catch (error) {
        console.error('Calculation error:', error);
        alert('Hesaplama sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    }
}

function showCalculationResult(priceData) {
    // Create result modal HTML
    const resultHTML = `
        <div class="result-modal-overlay" id="resultModal">
            <div class="result-modal">
                <div class="result-modal-header">
                    <h3>Tahmini Fiyat</h3>
                    <button class="result-modal-close" onclick="closeResultModal()">&times;</button>
                </div>
                <div class="result-modal-body">
                    <div class="price-breakdown">
                        <div class="price-item">
                            <span>Taban Fiyat:</span>
                            <span>₺${priceData.basePrice}</span>
                        </div>
                        <div class="price-item">
                            <span>Mesafe Ücreti:</span>
                            <span>₺${priceData.distancePrice}</span>
                        </div>
                        <div class="price-item">
                            <span>Kat Ücreti:</span>
                            <span>₺${priceData.floorPrice}</span>
                        </div>
                        <div class="price-item">
                            <span>Yakıt Maliyeti:</span>
                            <span>₺${priceData.fuelPrice}</span>
                        </div>
                        <div class="price-item">
                            <span>Ek Hizmetler:</span>
                            <span>₺${priceData.extrasPrice}</span>
                        </div>
                        <div class="price-item price-item--vat">
                            <span>KDV (%20):</span>
                            <span>₺${priceData.vatPrice}</span>
                        </div>
                    </div>
                    <div class="price-total">
                        <span class="price-total__label">Toplam Tutar:</span>
                        <span class="price-total__amount">₺${priceData.totalPrice}</span>
                    </div>
                    <p class="result-disclaimer">
                        * Bu tahmini bir fiyattır. Kesin fiyat için teklif talep edin.
                    </p>
                </div>
                <div class="result-modal-footer">
                    <a href="contact.html" class="btn btn--primary">Teklif Al</a>
                    <button class="btn btn--outline" onclick="closeResultModal()">Kapat</button>
                </div>
            </div>
        </div>
    `;

    // Add result modal to page
    document.body.insertAdjacentHTML('beforeend', resultHTML);
}

function closeResultModal() {
    const modal = document.getElementById('resultModal');
    if (modal) {
        modal.remove();
    }
}

// Add event listeners for new calculator interface
document.addEventListener('DOMContentLoaded', function() {
    // Service type change handler for new interface
    const serviceTypeRadios = document.querySelectorAll('input[name="service-type"]');
    serviceTypeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            // Show/hide specific details based on service type
            const homeDetails = document.getElementById('home-details');
            const officeDetails = document.getElementById('office-details');

            if (homeDetails) homeDetails.style.display = 'none';
            if (officeDetails) officeDetails.style.display = 'none';

            if (this.id === 'service-ev' && homeDetails) {
                homeDetails.style.display = 'block';
            } else if (this.id === 'service-ofis' && officeDetails) {
                officeDetails.style.display = 'block';
            }
        });
    });

    // Auto-update distance when cities change
    const pickupCitySelect = document.getElementById('pickup-city');
    const deliveryCitySelect = document.getElementById('delivery-city');

    if (pickupCitySelect) {
        pickupCitySelect.addEventListener('change', updateDistanceForCities);
    }
    if (deliveryCitySelect) {
        deliveryCitySelect.addEventListener('change', updateDistanceForCities);
    }
});

function updateDistanceForCities() {
    const pickupCity = document.getElementById('pickup-city')?.value;
    const deliveryCity = document.getElementById('delivery-city')?.value;
    const distanceInput = document.getElementById('distance');

    if (pickupCity && deliveryCity && distanceInput) {
        // Simple distance calculation between major cities
        const distances = {
            '34-06': 450, // Istanbul-Ankara
            '34-35': 550, // Istanbul-Izmir
            '34-16': 150, // Istanbul-Bursa
            '34-07': 700, // Istanbul-Antalya
            '34-41': 100, // Istanbul-Kocaeli
            '06-35': 650, // Ankara-Izmir
            '06-16': 350, // Ankara-Bursa
            '06-07': 550, // Ankara-Antalya
            '06-41': 380, // Ankara-Kocaeli
            '35-16': 200, // Izmir-Bursa
            '35-07': 350, // Izmir-Antalya
            '35-41': 450, // Izmir-Kocaeli
            '16-07': 650, // Bursa-Antalya
            '16-41': 120, // Bursa-Kocaeli
            '07-41': 750  // Antalya-Kocaeli
        };

        const key1 = `${pickupCity}-${deliveryCity}`;
        const key2 = `${deliveryCity}-${pickupCity}`;

        const distance = distances[key1] || distances[key2] || (pickupCity === deliveryCity ? 30 : 100);
        distanceInput.value = distance;
    }
}

// Calculator is now properly initialized at the top of the file

// Initialize step-by-step calculator
function initStepCalculator() {
    // Service type selection
    document.querySelectorAll('.selection-card').forEach(card => {
        card.addEventListener('click', function() {
            // Remove previous selection
            document.querySelectorAll('.selection-card').forEach(c => c.classList.remove('selected'));

            // Add selection to clicked card
            this.classList.add('selected');

            // Store data
            calculatorData.serviceValue = this.dataset.value;
            calculatorData.serviceType = this.dataset.type;

            // Update hidden volume select
            const volumeSelect = document.getElementById('volume');
            if (volumeSelect) {
                volumeSelect.value = this.dataset.value;
            }

            // Enable next button
            enableNextButton();
        });
    });

    // City selection for pickup
    document.querySelectorAll('#step-2 .city-grid:first-child .city-card').forEach(card => {
        card.addEventListener('click', function() {
            // Remove previous selection
            document.querySelectorAll('#step-2 .city-grid:first-child .city-card').forEach(c => c.classList.remove('selected'));

            // Add selection
            this.classList.add('selected');

            // Store data
            calculatorData.pickupCity = this.dataset.city;
            document.getElementById('pickup-city').value = this.dataset.city;

            checkLocationComplete();
        });
    });

    // City selection for delivery
    document.querySelectorAll('#step-2 .city-grid:last-child .city-card').forEach(card => {
        card.addEventListener('click', function() {
            // Remove previous selection
            document.querySelectorAll('#step-2 .city-grid:last-child .city-card').forEach(c => c.classList.remove('selected'));

            // Add selection
            this.classList.add('selected');

            // Store data
            calculatorData.deliveryCity = this.dataset.city;
            document.getElementById('delivery-city').value = this.dataset.city;

            checkLocationComplete();
        });
    });

    // Floor selection for pickup
    document.querySelectorAll('#step-3 .floor-grid:first-child .floor-card').forEach(card => {
        card.addEventListener('click', function() {
            // Remove previous selection
            document.querySelectorAll('#step-3 .floor-grid:first-child .floor-card').forEach(c => c.classList.remove('selected'));

            // Add selection
            this.classList.add('selected');

            // Store data
            calculatorData.pickupFloor = this.dataset.floor;
            document.getElementById('floor-pickup').value = this.dataset.floor;

            checkFloorsComplete();
        });
    });

    // Floor selection for delivery
    document.querySelectorAll('#step-3 .floor-grid:last-child .floor-card').forEach(card => {
        card.addEventListener('click', function() {
            // Remove previous selection
            document.querySelectorAll('#step-3 .floor-grid:last-child .floor-card').forEach(c => c.classList.remove('selected'));

            // Add selection
            this.classList.add('selected');

            // Store data
            calculatorData.deliveryFloor = this.dataset.floor;
            document.getElementById('floor-delivery').value = this.dataset.floor;

            checkFloorsComplete();
        });
    });

    // Extra services selection
    document.querySelectorAll('#step-4 .service-card').forEach(card => {
        card.addEventListener('click', function() {
            // Toggle selection
            this.classList.toggle('selected');

            const service = this.dataset.service;
            if (this.classList.contains('selected')) {
                if (!calculatorData.extraServices.includes(service)) {
                    calculatorData.extraServices.push(service);
                }
            } else {
                calculatorData.extraServices = calculatorData.extraServices.filter(s => s !== service);
            }

            // Update hidden inputs
            document.getElementById(service).checked = this.classList.contains('selected');
        });
    });
}

function checkLocationComplete() {
    if (calculatorData.pickupCity && calculatorData.deliveryCity) {
        // Calculate distance
        updateDistanceForCities();

        // Show route info
        showRouteInfo();

        enableNextButton();
    }
}

function showRouteInfo() {
    const routeInfo = document.getElementById('route-info');
    const routeFrom = document.getElementById('route-from');
    const routeTo = document.getElementById('route-to');
    const routeDistance = document.getElementById('route-distance');

    if (routeInfo && routeFrom && routeTo && routeDistance) {
        // Get city names
        const cities = {
            '34': 'İstanbul',
            '06': 'Ankara',
            '35': 'İzmir',
            '16': 'Bursa',
            '07': 'Antalya',
            '41': 'Kocaeli'
        };

        routeFrom.textContent = cities[calculatorData.pickupCity] || calculatorData.pickupCity;
        routeTo.textContent = cities[calculatorData.deliveryCity] || calculatorData.deliveryCity;

        const distance = document.getElementById('distance').value;
        routeDistance.textContent = `${distance} km`;

        routeInfo.style.display = 'block';
    }
}

function checkFloorsComplete() {
    if (calculatorData.pickupFloor !== null && calculatorData.deliveryFloor !== null) {
        enableNextButton();
    }
}

function enableNextButton() {
    document.querySelector('.nav-btn--next').disabled = false;
}

function disableNextButton() {
    document.querySelector('.nav-btn--next').disabled = true;
}

function nextStep() {
    if (currentStep < totalSteps) {
        // Hide current step
        document.getElementById(`step-${currentStep}`).classList.remove('active');

        // Mark current step as completed
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('completed');

        // Update step lines
        updateStepIndicator();

        // Move to next step
        currentStep++;

        // Show next step
        document.getElementById(`step-${currentStep}`).classList.add('active');

        // Update step indicator
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');

        // Update navigation buttons
        updateNavigationButtons();

        // If it's the final step, calculate price
        if (currentStep === totalSteps) {
            calculateFinalPrice();
        }
    }
}

function prevStep() {
    if (currentStep > 1) {
        // Hide current step
        document.getElementById(`step-${currentStep}`).classList.remove('active');

        // Remove active from current step
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('active');

        // Move to previous step
        currentStep--;

        // Show previous step
        document.getElementById(`step-${currentStep}`).classList.add('active');

        // Update step indicator
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('completed');

        // Update step lines
        updateStepIndicator();

        // Update navigation buttons
        updateNavigationButtons();
    }
}

function updateStepIndicator() {
    // Update completed lines
    for (let i = 1; i < currentStep; i++) {
        const line = document.querySelector(`[data-step="${i}"] + .step-line`);
        if (line) line.classList.add('completed');
    }
}

function updateNavigationButtons() {
    const backBtn = document.querySelector('.nav-btn--back');
    const nextBtn = document.querySelector('.nav-btn--next');

    // Back button
    backBtn.disabled = currentStep === 1;

    // Next button
    if (currentStep === totalSteps) {
        nextBtn.style.display = 'none';
    } else {
        nextBtn.style.display = 'block';
        nextBtn.disabled = !isStepComplete(currentStep);
    }
}

function isStepComplete(step) {
    switch(step) {
        case 1:
            return calculatorData.serviceType !== null;
        case 2:
            return calculatorData.pickupCity !== null && calculatorData.deliveryCity !== null;
        case 3:
            return calculatorData.pickupFloor !== null && calculatorData.deliveryFloor !== null;
        case 4:
            return true; // Extra services are optional
        default:
            return false;
    }
}

async function calculateFinalPrice() {
    try {
        // Calculate price using existing function
        await calculatePrice();

        // Get detailed price breakdown
        const priceData = await getDetailedPriceBreakdown();

        // Show price in the result step
        document.getElementById('final-price').textContent = `₺${priceData.totalPrice}`;

        // Show price breakdown
        const breakdownHTML = `
            <div class="price-item">
                <span>Taban Fiyat:</span>
                <span>₺${priceData.basePrice}</span>
            </div>
            <div class="price-item">
                <span>Mesafe Ücreti:</span>
                <span>₺${priceData.distancePrice}</span>
            </div>
            <div class="price-item">
                <span>Kat Ücreti:</span>
                <span>₺${priceData.floorPrice}</span>
            </div>
            <div class="price-item">
                <span>Yakıt Maliyeti:</span>
                <span>₺${priceData.fuelPrice}</span>
            </div>
            <div class="price-item">
                <span>Ek Hizmetler:</span>
                <span>₺${priceData.extrasPrice}</span>
            </div>
            <div class="price-item">
                <span>KDV (%20):</span>
                <span>₺${priceData.vatPrice}</span>
            </div>
        `;

        document.getElementById('price-breakdown').innerHTML = breakdownHTML;

    } catch (error) {
        console.error('Price calculation error:', error);
        document.getElementById('final-price').textContent = 'Hesaplama Hatası';
    }
}

function restartCalculator() {
    // Reset data
    currentStep = 1;
    calculatorData = {
        serviceType: null,
        serviceValue: null,
        pickupCity: null,
        deliveryCity: null,
        pickupFloor: null,
        deliveryFloor: null,
        extraServices: []
    };

    // Reset UI
    document.querySelectorAll('.step-content').forEach(step => step.classList.remove('active'));
    document.querySelectorAll('.step-dot').forEach(dot => {
        dot.classList.remove('active', 'completed');
    });
    document.querySelectorAll('.step-line').forEach(line => line.classList.remove('completed'));
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));

    // Show first step
    document.getElementById('step-1').classList.add('active');
    document.querySelector('[data-step="1"]').classList.add('active');

    // Reset navigation
    updateNavigationButtons();

    // Clear hidden inputs
    document.querySelectorAll('#volume, #pickup-city, #delivery-city, #distance, #floor-pickup, #floor-delivery').forEach(input => {
        if (input) input.value = '';
    });

    // Clear checkboxes
    document.querySelectorAll('#packing, #insurance, #express').forEach(checkbox => {
        if (checkbox) checkbox.checked = false;
    });
}

// New Selection Functions for Calculator Steps
function selectServiceType(card) {

    // Remove previous selections
    document.querySelectorAll('#step-1 .selection-card').forEach(c => c.classList.remove('selected'));

    // Add selection to clicked card
    card.classList.add('selected');

    // Update calculator data
    calculatorData.serviceType = card.dataset.type;
    calculatorData.serviceValue = parseFloat(card.dataset.value);


    // Update hidden input for backward compatibility
    const volumeSelect = document.getElementById('volume');
    if (volumeSelect) {
        volumeSelect.value = card.dataset.value;
    }

    // Auto advance to next step after a short delay
    setTimeout(() => {
        advanceToNextStep();
    }, 500);
}

function selectPickupCity(card) {
    // Remove previous selections
    document.querySelectorAll('#step-2 .city-grid:first-of-type .city-card').forEach(c => c.classList.remove('selected'));

    // Add selection to clicked card
    card.classList.add('selected');

    // Update calculator data
    calculatorData.pickupCity = card.dataset.city;

    // Update hidden input
    const pickupCityInput = document.getElementById('pickup-city');
    if (pickupCityInput) {
        pickupCityInput.value = card.dataset.city;
    }

    // Check if both cities are selected to show route info and auto-advance
    checkLocationSelection();
}

function selectDeliveryCity(card) {
    // Remove previous selections
    document.querySelectorAll('#step-2 .city-grid:last-of-type .city-card').forEach(c => c.classList.remove('selected'));

    // Add selection to clicked card
    card.classList.add('selected');

    // Update calculator data
    calculatorData.deliveryCity = card.dataset.city;

    // Update hidden input
    const deliveryCityInput = document.getElementById('delivery-city');
    if (deliveryCityInput) {
        deliveryCityInput.value = card.dataset.city;
    }

    // Check if both cities are selected to show route info and auto-advance
    checkLocationSelection();
}

async function checkLocationSelection() {
    console.log('=== LOCATION SELECTION CHECK ===');
    console.log('Calculator data:', calculatorData);

    // Tüm gerekli alanlar seçildi mi kontrol et
    const hasPickupCity = calculatorData.pickupCity;
    const hasDeliveryCity = calculatorData.deliveryCity;
    const hasPickupDistrict = calculatorData.pickupDistrict;
    const hasDeliveryDistrict = calculatorData.deliveryDistrict;
    const hasPickupNeighborhood = calculatorData.pickupNeighborhood;
    const hasDeliveryNeighborhood = calculatorData.deliveryNeighborhood;

    console.log('Location status:', {
        hasPickupCity, hasDeliveryCity, hasPickupDistrict, hasDeliveryDistrict, hasPickupNeighborhood, hasDeliveryNeighborhood
    });

    if (hasPickupCity && hasDeliveryCity && hasPickupDistrict && hasDeliveryDistrict && hasPickupNeighborhood && hasDeliveryNeighborhood) {
        try {
            console.log('All locations selected, calculating distance...');
            showLoadingMessage('Mesafe hesaplanıyor...');

            // Direkt fallback kullan çünkü API çalışmıyor
            const distance = await locationsAPI.calculateFallbackDistance(calculatorData.pickupCity, calculatorData.deliveryCity);
            console.log('Calculated distance:', distance);

            // Mesafeyi calculator data'ya kaydet
            calculatorData.distance = distance;

            // Update distance input
            const distanceInput = document.getElementById('distance');
            if (distanceInput) {
                distanceInput.value = distance;
            }

            // Show route info
            await updateRouteInfo(distance);

            // Auto advance to next step after a short delay
            setTimeout(() => {
                advanceToNextStep();
            }, 1500);
        } catch (error) {
            console.error('Mesafe hesaplama hatası:', error);
            hideLoadingMessage();

            // Hata durumunda varsayılan 400km mesafe kullan
            const fallbackDistance = 400;
            calculatorData.distance = fallbackDistance;

            const distanceInput = document.getElementById('distance');
            if (distanceInput) {
                distanceInput.value = fallbackDistance;
            }

            await updateRouteInfo(fallbackDistance);

            setTimeout(() => {
                advanceToNextStep();
            }, 1000);
        }
    }
}

function selectPickupFloor(card) {
    // Remove previous selections
    document.querySelectorAll('#step-3 .floor-group:first-of-type .floor-card').forEach(c => c.classList.remove('selected'));

    // Add selection to clicked card
    card.classList.add('selected');

    // Update calculator data
    calculatorData.pickupFloor = parseInt(card.dataset.floor);

    // Update hidden input
    const floorPickupInput = document.getElementById('floor-pickup');
    if (floorPickupInput) {
        floorPickupInput.value = card.dataset.floor;
    }

    // Check if both floors are selected to auto-advance
    checkFloorSelection();
}

function selectDeliveryFloor(card) {
    // Remove previous selections
    document.querySelectorAll('#step-3 .floor-group:last-of-type .floor-card').forEach(c => c.classList.remove('selected'));

    // Add selection to clicked card
    card.classList.add('selected');

    // Update calculator data
    calculatorData.deliveryFloor = parseInt(card.dataset.floor);

    // Update hidden input
    const floorDeliveryInput = document.getElementById('floor-delivery');
    if (floorDeliveryInput) {
        floorDeliveryInput.value = card.dataset.floor;
    }

    // Check if both floors are selected to auto-advance
    checkFloorSelection();
}

function checkFloorSelection() {
    if (calculatorData.pickupFloor !== null && calculatorData.deliveryFloor !== null) {
        // Auto advance to next step after a short delay
        setTimeout(() => {
            advanceToNextStep();
        }, 500);
    }
}

function toggleService(card) {
    const service = card.dataset.service;

    // Toggle selection
    if (card.classList.contains('selected')) {
        card.classList.remove('selected');
        // Remove from extra services
        const index = calculatorData.extraServices.indexOf(service);
        if (index > -1) {
            calculatorData.extraServices.splice(index, 1);
        }
    } else {
        card.classList.add('selected');
        // Add to extra services
        if (!calculatorData.extraServices.includes(service)) {
            calculatorData.extraServices.push(service);
        }
    }

    // Update hidden inputs
    const checkbox = document.getElementById(service);
    if (checkbox) {
        checkbox.checked = card.classList.contains('selected');
    }

    // Update navigation button state (user can proceed with or without extra services)
    updateNavigationButtons();
}

// API ile il/ilçe/mahalle verilerini yükle
async function loadLocationData() {
    try {
        const provinces = await locationsAPI.getProvinces();

        // İlleri dropdown'a yükle
        const pickupProvince = document.getElementById('pickup-province');
        const deliveryProvince = document.getElementById('delivery-province');

        if (pickupProvince && deliveryProvince) {
            console.log('=== PROVINCES DEBUG ===');
            console.log('Total provinces:', provinces.length);
            console.log('Istanbul province:', provinces.find(p => p.name === 'İstanbul'));

            provinces.forEach(province => {
                const pickupOption = document.createElement('option');
                pickupOption.value = province.id;
                pickupOption.textContent = province.name;
                pickupProvince.appendChild(pickupOption);

                const deliveryOption = document.createElement('option');
                deliveryOption.value = province.id;
                deliveryOption.textContent = province.name;
                deliveryProvince.appendChild(deliveryOption);
            });
        }

        return provinces;
    } catch (error) {
        console.error('❌ İl verileri yüklenemedi:', error);
        return [];
    }
}

// İlçeleri yükle
async function loadDistricts(provinceId, targetSelectId) {
    console.log('=== LOAD DISTRICTS ===');
    console.log('Loading districts for provinceId:', provinceId);

    const selectElement = document.getElementById(targetSelectId);

    try {
        // Loading state
        if (selectElement) {
            selectElement.innerHTML = '<option value="">Yükleniyor...</option>';
            selectElement.disabled = true;
        }

        const districts = await locationsAPI.getDistricts(provinceId);
        console.log('Received districts:', districts.length);
        if (districts.length > 0) {
            console.log('First district:', districts[0]);
        }

        if (selectElement) {
            // Önce temizle
            selectElement.innerHTML = '<option value="">İlçe seçiniz...</option>';

            // İlçeleri ekle
            districts.forEach(district => {
                const option = document.createElement('option');
                option.value = district.id;
                option.textContent = district.name;
                selectElement.appendChild(option);
            });

            selectElement.disabled = false;
        }

        return districts;
    } catch (error) {
        console.error('❌ İlçe verileri yüklenemedi:', error);

        if (selectElement) {
            selectElement.innerHTML = '<option value="">Hata: İlçeler yüklenemedi</option>';
            selectElement.disabled = true;
        }

        return [];
    }
}

// Mahalleleri yükle
async function loadNeighborhoods(districtId, targetSelectId) {
    if (!districtId || districtId === '') {
        return [];
    }

    const selectElement = document.getElementById(targetSelectId);

    try {
        // Loading state
        if (selectElement) {
            selectElement.innerHTML = '<option value="">Yükleniyor...</option>';
            selectElement.disabled = true;
        }

        const neighborhoods = await locationsAPI.getNeighborhoods(districtId);

        if (selectElement) {
            selectElement.innerHTML = '<option value="">Mahalle seçiniz...</option>';

            if (neighborhoods && neighborhoods.length > 0) {
                neighborhoods.forEach(neighborhood => {
                    const option = document.createElement('option');
                    option.value = neighborhood.id;
                    option.textContent = neighborhood.name;
                    selectElement.appendChild(option);
                });
                selectElement.disabled = false;
            } else {
                selectElement.innerHTML = '<option value="">Bu ilçe için mahalle bulunamadı</option>';
                selectElement.disabled = true;
            }
        }

        return neighborhoods;
    } catch (error) {
        console.error('❌ Mahalle verileri yüklenemedi:', error);

        if (selectElement) {
            selectElement.innerHTML = '<option value="">Hata: Mahalleler yüklenemedi</option>';
            selectElement.disabled = true;
        }

        return [];
    }
}

// Yeni API sistemini kullan - location selectorları güncelle
function updateLocationSelectors() {
    // İl dropdown'larına event listener ekle
    const pickupProvince = document.getElementById('pickup-province');
    const deliveryProvince = document.getElementById('delivery-province');

    if (pickupProvince) {
        pickupProvince.addEventListener('change', async function() {
            console.log('=== PROVINCE CHANGE EVENT ===');
            console.log('Selected province value:', this.value, 'Type:', typeof this.value);
            console.log('Selected province text:', this.options[this.selectedIndex].text);

            await loadDistricts(this.value, 'pickup-district');
            // İlçe değiştiğinde mahalle temizle
            const neighborhoodSelect = document.getElementById('pickup-neighborhood');
            if (neighborhoodSelect) {
                neighborhoodSelect.innerHTML = '<option value="">Önce ilçe seçiniz...</option>';
                neighborhoodSelect.disabled = true;
            }
            updateLocationData('pickup');
        });
    }

    if (deliveryProvince) {
        deliveryProvince.addEventListener('change', async function() {
            await loadDistricts(this.value, 'delivery-district');
            // İlçe değiştiğinde mahalle temizle
            const neighborhoodSelect = document.getElementById('delivery-neighborhood');
            if (neighborhoodSelect) {
                neighborhoodSelect.innerHTML = '<option value="">Önce ilçe seçiniz...</option>';
                neighborhoodSelect.disabled = true;
            }
            updateLocationData('delivery');
        });
    }

    // İlçe dropdown'larına event listener ekle
    const pickupDistrict = document.getElementById('pickup-district');
    const deliveryDistrict = document.getElementById('delivery-district');

    if (pickupDistrict) {
        pickupDistrict.addEventListener('change', async function() {
            await loadNeighborhoods(this.value, 'pickup-neighborhood');
            updateLocationData('pickup');
        });
    }

    if (deliveryDistrict) {
        deliveryDistrict.addEventListener('change', async function() {
            await loadNeighborhoods(this.value, 'delivery-neighborhood');
            updateLocationData('delivery');
        });
    }

    // Mahalle dropdown'larına event listener ekle
    const pickupNeighborhood = document.getElementById('pickup-neighborhood');
    const deliveryNeighborhood = document.getElementById('delivery-neighborhood');

    if (pickupNeighborhood) {
        pickupNeighborhood.addEventListener('change', function() {
            updateLocationData('pickup');
        });
    }

    if (deliveryNeighborhood) {
        deliveryNeighborhood.addEventListener('change', function() {
            updateLocationData('delivery');
        });
    }
}

async function getCityName(cityCode) {
    try {
        const provinces = await locationsAPI.getProvinces();
        const province = provinces.find(p => p.id === cityCode);
        return province ? province.name : 'Bilinmeyen Şehir';
    } catch (error) {
        console.error('Şehir adı alınamadı:', error);
        return 'Bilinmeyen Şehir';
    }
}

// Initialize location selectors with API
async function initLocationSelectors() {
    try {
        // API'den il verilerini yükle
        await loadLocationData();

        // Event listener'ları ekle
        updateLocationSelectors();

    } catch (error) {
        console.error('❌ Location selectors başlatılamadı:', error);
        // Hata durumunda yedek sistem çalışır
    }
}


function setupLocationCascade(type) {
    const provinceSelect = document.getElementById(`${type}-province`);
    const districtSelect = document.getElementById(`${type}-district`);
    const neighborhoodSelect = document.getElementById(`${type}-neighborhood`);

    if (!provinceSelect || !districtSelect || !neighborhoodSelect) return;

    // Province change handler
    provinceSelect.addEventListener('change', function() {
        const provinceCode = this.value;

        // Reset district and neighborhood
        resetSelect(districtSelect, 'İlçe seçiniz...');
        resetSelect(neighborhoodSelect, 'Önce ilçe seçiniz...');
        neighborhoodSelect.disabled = true;

        if (provinceCode && turkishLocations[provinceCode]) {
            // Populate districts
            const districts = turkishLocations[provinceCode].districts;
            populateSelect(districtSelect, districts, 'İlçe seçiniz...');
            districtSelect.disabled = false;
        } else {
            districtSelect.disabled = true;
        }

        updateLocationData(type);
    });

    // District change handler
    districtSelect.addEventListener('change', function() {
        const provinceCode = provinceSelect.value;
        const districtCode = this.value;

        // Reset neighborhood
        resetSelect(neighborhoodSelect, 'Mahalle seçiniz...');

        if (provinceCode && districtCode && turkishLocations[provinceCode]) {
            const district = turkishLocations[provinceCode].districts[districtCode];
            if (district && district.neighborhoods) {
                // Populate neighborhoods
                const neighborhoods = district.neighborhoods.reduce((acc, name, index) => {
                    acc[index] = name;
                    return acc;
                }, {});
                populateSelect(neighborhoodSelect, neighborhoods, 'Mahalle seçiniz...');
                neighborhoodSelect.disabled = false;
            }
        }

        updateLocationData(type);
    });

    // Neighborhood change handler
    neighborhoodSelect.addEventListener('change', function() {
        updateLocationData(type);
    });
}

function resetSelect(selectElement, placeholder) {
    selectElement.innerHTML = `<option value="">${placeholder}</option>`;
}

function populateSelect(selectElement, options, placeholder) {
    resetSelect(selectElement, placeholder);

    Object.entries(options).forEach(([key, value]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = typeof value === 'object' ? value.name : value;
        selectElement.appendChild(option);
    });
}

function updateLocationData(type) {
    const provinceCode = document.getElementById(`${type}-province`).value;
    const districtCode = document.getElementById(`${type}-district`).value;
    const neighborhoodCode = document.getElementById(`${type}-neighborhood`).value;

    if (provinceCode) {
        // Update calculator data
        if (type === 'pickup') {
            calculatorData.pickupCity = provinceCode;
            calculatorData.pickupDistrict = districtCode;
            calculatorData.pickupNeighborhood = neighborhoodCode;
        } else {
            calculatorData.deliveryCity = provinceCode;
            calculatorData.deliveryDistrict = districtCode;
            calculatorData.deliveryNeighborhood = neighborhoodCode;
        }

        // Update hidden inputs for backward compatibility
        const cityInput = document.getElementById(`${type}-city`);
        if (cityInput) {
            cityInput.value = provinceCode;
        }


        // Check if both locations are selected for auto-advance
        if (calculatorData.pickupCity && calculatorData.deliveryCity) {
            checkLocationSelection();
        }
    }
}

// Initialize city search functionality
function initCitySearch() {
    const pickupSearchInput = document.getElementById('pickup-city-search');
    const deliverySearchInput = document.getElementById('delivery-city-search');
    const pickupDropdown = document.getElementById('pickup-city-dropdown');
    const deliveryDropdown = document.getElementById('delivery-city-dropdown');

    if (pickupSearchInput && pickupDropdown) {
        setupCitySearch(pickupSearchInput, pickupDropdown, 'pickup');
    }

    if (deliverySearchInput && deliveryDropdown) {
        setupCitySearch(deliverySearchInput, deliveryDropdown, 'delivery');
    }
}

function setupCitySearch(input, dropdown, type) {
    input.addEventListener('input', function() {
        const query = this.value.toLowerCase();
        if (query.length < 2) {
            dropdown.classList.remove('active');
            return;
        }

        const filteredCities = Object.entries(turkishCities).filter(([code, name]) =>
            name.toLowerCase().includes(query)
        );

        displayCityResults(dropdown, filteredCities, type);
    });

    input.addEventListener('focus', function() {
        if (this.value.length >= 2) {
            dropdown.classList.add('active');
        }
    });

    document.addEventListener('click', function(e) {
        if (!input.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.remove('active');
        }
    });
}

function displayCityResults(dropdown, cities, type) {
    dropdown.innerHTML = '';

    if (cities.length === 0) {
        dropdown.innerHTML = '<div class="dropdown-item">Sonuç bulunamadı</div>';
    } else {
        cities.slice(0, 10).forEach(([code, name]) => {
            const item = document.createElement('div');
            item.className = 'dropdown-item';
            item.textContent = name;
            item.dataset.city = code;
            item.addEventListener('click', function() {
                if (type === 'pickup') {
                    selectCityFromSearch(code, name, 'pickup');
                } else {
                    selectCityFromSearch(code, name, 'delivery');
                }
                dropdown.classList.remove('active');
            });
            dropdown.appendChild(item);
        });
    }

    dropdown.classList.add('active');
}

function selectCityFromSearch(cityCode, cityName, type) {

    // Clear existing selections
    const targetGrid = type === 'pickup' ?
        '#step-2 .city-grid:first-of-type .city-card' :
        '#step-2 .city-grid:last-of-type .city-card';

    document.querySelectorAll(targetGrid).forEach(c => c.classList.remove('selected'));

    // Update calculator data
    if (type === 'pickup') {
        calculatorData.pickupCity = cityCode;
        document.getElementById('pickup-city-search').value = cityName;
        const pickupCityInput = document.getElementById('pickup-city');
        if (pickupCityInput) pickupCityInput.value = cityCode;
    } else {
        calculatorData.deliveryCity = cityCode;
        document.getElementById('delivery-city-search').value = cityName;
        const deliveryCityInput = document.getElementById('delivery-city');
        if (deliveryCityInput) deliveryCityInput.value = cityCode;
    }

    // Check if both cities are selected
    checkLocationSelection();
}

// Yedek mesafe hesaplama sistemi
function calculateDistanceFallback(fromCity, toCity) {
    // Distance matrix between major Turkish cities (approximate km)
    const distances = {
        '34': { '34': 0, '06': 450, '35': 560, '16': 230, '07': 729, '41': 103 },
        '06': { '34': 450, '06': 0, '35': 587, '16': 360, '07': 545, '41': 415 },
        '35': { '34': 560, '06': 587, '35': 0, '16': 375, '07': 518, '41': 467 },
        '16': { '34': 230, '06': 360, '35': 375, '16': 0, '07': 637, '41': 177 },
        '07': { '34': 729, '06': 545, '35': 518, '16': 637, '07': 0, '41': 683 },
        '41': { '34': 103, '06': 415, '35': 467, '16': 177, '07': 683, '41': 0 }
    };

    return distances[fromCity] && distances[fromCity][toCity] ? distances[fromCity][toCity] : 500;
}

// Loading mesajı göster
function showLoadingMessage(message) {
    const routeInfo = document.getElementById('route-info');
    if (routeInfo) {
        routeInfo.innerHTML = `<div class="loading-message">${message}</div>`;
        routeInfo.style.display = 'block';
    }
}

// Loading mesajını gizle
function hideLoadingMessage() {
    // updateRouteInfo tarafından üstezilecek
}

// Route bilgilerini güncelle
async function updateRouteInfo(distance) {
    const routeInfo = document.getElementById('route-info');
    const routeFrom = document.getElementById('route-from');
    const routeTo = document.getElementById('route-to');
    const routeDistance = document.getElementById('route-distance');

    if (routeInfo && routeFrom && routeTo && routeDistance) {
        const fromCityName = await getCityName(calculatorData.pickupCity);
        const toCityName = await getCityName(calculatorData.deliveryCity);

        routeFrom.textContent = fromCityName;
        routeTo.textContent = toCityName;
        routeDistance.textContent = `${distance} km`;
        routeInfo.style.display = 'block';
    }
}

// Function to advance to next step - avoiding conflicts with existing nextStep functions
function advanceToNextStep() {

    if (currentStep < totalSteps) {
        // Hide current step
        const currentStepElement = document.getElementById(`step-${currentStep}`);
        if (currentStepElement) {
            currentStepElement.classList.remove('active');
        }

        // Mark current step as completed
        const currentDot = document.querySelector(`[data-step="${currentStep}"]`);
        if (currentDot) {
            currentDot.classList.remove('active');
            currentDot.classList.add('completed');
        }

        // Update step lines
        const stepLines = document.querySelectorAll('.step-line');
        if (stepLines[currentStep - 1]) {
            stepLines[currentStep - 1].classList.add('completed');
        }

        // Move to next step
        currentStep++;

        // Show next step
        const nextStepElement = document.getElementById(`step-${currentStep}`);
        if (nextStepElement) {
            nextStepElement.classList.add('active');
        }

        // Update step indicator
        const nextDot = document.querySelector(`[data-step="${currentStep}"]`);
        if (nextDot) {
            nextDot.classList.add('active');
        }

        // Special handling for final step
        if (currentStep === 5) {
            // Calculate and show final price
            calculateAndShowFinalPrice();
        }

        // Update navigation buttons if function exists
        if (typeof updateNavigationButtons === 'function') {
            updateNavigationButtons();
        }
    } else {
    }
}

// Calculate and show final price
function calculateAndShowFinalPrice() {
    try {
        // Get existing calculator function
        if (typeof calculatePrice === 'function') {
            calculatePrice();
        }
    } catch (error) {
        console.error('Price calculation error:', error);
        // Fallback calculation
        document.getElementById('final-price').textContent = '₺1,500';
    }
}

// Test function to manually advance steps
function testAdvance() {
    advanceToNextStep();
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    if (document.querySelector('.price-calculator')) {
        initStepCalculator();
        initLocationSelectors();
        if (typeof updateNavigationButtons === 'function') {
            updateNavigationButtons();
        }

        // Add test function to window for console testing
        window.testAdvance = testAdvance;
        window.selectServiceType = selectServiceType;

    } else {
    }
});
