// Türkiye İl/İlçe/Mahalle API Sistemi
class TurkishLocationsAPI {
    constructor() {
        // Mesafe hesaplama için NosyAPI
        this.distanceBaseUrl = 'https://www.nosyapi.com/apiv2/service';
        this.distanceApiKey = 'lMTKEBHQKocPdYTeaijMMdGOvAeA71kUd7avmcRXFgOOiWpLp5XcE8dhLHjt';

        // İl/İlçe/Mahalle için Türkiye API
        this.locationBaseUrl = 'https://turkiyeapi.dev/api/v1';
        this.locationApiKey = ''; // Bu API key gerektirmiyor

        this.cache = new Map();
        this.cacheExpiry = 24 * 60 * 60 * 1000; // 24 saat

    }

    // Debug: Cache temizleme metodu
    clearCache() {
        this.cache.clear();
        console.log('Cache temizlendi');
    }

    // İlleri getir - Konum API'sinden
    async getProvinces() {
        const cacheKey = 'provinces';
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const response = await fetch(`${this.locationBaseUrl}/provinces`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data && data.data && Array.isArray(data.data)) {
                const formattedProvinces = data.data.map(province => ({
                    id: province.id,
                    name: province.name
                }));

                this.cache.set(cacheKey, formattedProvinces);
                setTimeout(() => this.cache.delete(cacheKey), this.cacheExpiry);

                return formattedProvinces;
            } else {
                throw new Error('Invalid API response format');
            }
        } catch (error) {
            console.error('İl verileri alınamadı:', error);
            return [];
        }
    }

    // İlçeleri getir - Konum API'sinden
    async getDistricts(provinceId) {
        // provinceId'yi integer'a çevir (string veya integer olabilir)
        const normalizedProvinceId = parseInt(provinceId);

        if (isNaN(normalizedProvinceId)) {
            console.error('Invalid provinceId:', provinceId);
            return [];
        }

        const cacheKey = `districts_${normalizedProvinceId}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const response = await fetch(`${this.locationBaseUrl}/districts`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data && data.data && Array.isArray(data.data)) {
                console.log('=== FILTERING DEBUG ===');
                console.log('Total API districts:', data.data.length);
                console.log('Looking for provinceId:', normalizedProvinceId, 'type:', typeof normalizedProvinceId);
                console.log('Sample district structure:', data.data[0]);
                console.log('Sample provinceId from API:', data.data[0]?.provinceId, 'type:', typeof data.data[0]?.provinceId);

                // Seçilen ile ait ilçeleri filtrele - Hem string hem integer karşılaştırması
                const provinceDistricts = data.data.filter(district => {
                    const apiProvinceId = district.provinceId;
                    // Hem string hem integer eşleşmesini kontrol et
                    const matches = apiProvinceId === normalizedProvinceId ||
                                   parseInt(apiProvinceId) === normalizedProvinceId ||
                                   String(apiProvinceId) === String(normalizedProvinceId);
                    return matches;
                });

                console.log('Filtered districts count:', provinceDistricts.length);
                if (provinceDistricts.length > 0) {
                    console.log('Sample filtered district:', provinceDistricts[0]);
                }

                if (provinceDistricts.length === 0) {
                    console.error(`No districts found for province ${normalizedProvinceId}`);
                    console.log('Available provinceIds (first 10):', [...new Set(data.data.map(d => d.provinceId))].slice(0, 10));
                    return [];
                }

                const formattedDistricts = provinceDistricts.map(district => ({
                    id: district.id,
                    name: district.name,
                    provinceId: district.provinceId
                }));

                this.cache.set(cacheKey, formattedDistricts);
                setTimeout(() => this.cache.delete(cacheKey), this.cacheExpiry);

                return formattedDistricts;
            } else {
                throw new Error('Invalid API response format');
            }
        } catch (error) {
            console.error('Districts API error:', error);
            return [];
        }
    }


    // Mahalleleri getir - Konum API'sinden
    async getNeighborhoods(districtId) {
        // districtId'yi integer'a çevir (string veya integer olabilir)
        const normalizedDistrictId = parseInt(districtId);

        if (isNaN(normalizedDistrictId)) {
            console.error('Invalid districtId:', districtId);
            return [];
        }

        const cacheKey = `neighborhoods_${normalizedDistrictId}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const response = await fetch(`${this.locationBaseUrl}/neighborhoods`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data && data.data && Array.isArray(data.data)) {
                console.log('=== NEIGHBORHOOD FILTERING DEBUG ===');
                console.log('Total API neighborhoods:', data.data.length);
                console.log('Looking for districtId:', normalizedDistrictId, 'type:', typeof normalizedDistrictId);
                if (data.data.length > 0) {
                    console.log('Sample neighborhood structure:', data.data[0]);
                    console.log('Sample districtId from API:', data.data[0]?.districtId, 'type:', typeof data.data[0]?.districtId);
                }

                // Seçilen ilçeye ait mahalleleri filtrele - Hem string hem integer karşılaştırması
                const districtNeighborhoods = data.data.filter(neighborhood => {
                    const apiDistrictId = neighborhood.districtId;
                    // Hem string hem integer eşleşmesini kontrol et
                    const matches = apiDistrictId === normalizedDistrictId ||
                                   parseInt(apiDistrictId) === normalizedDistrictId ||
                                   String(apiDistrictId) === String(normalizedDistrictId);
                    return matches;
                });

                console.log('Filtered neighborhoods count:', districtNeighborhoods.length);
                if (districtNeighborhoods.length > 0) {
                    console.log('Sample filtered neighborhood:', districtNeighborhoods[0]);
                }

                if (districtNeighborhoods.length === 0) {
                    console.error(`No neighborhoods found for district ${normalizedDistrictId}`);
                    console.log('Available districtIds (first 10):', [...new Set(data.data.map(n => n.districtId))].slice(0, 10));
                    return [];
                }

                return this.formatNeighborhoods(districtNeighborhoods, normalizedDistrictId);
            } else {
                throw new Error('Invalid API response format');
            }
        } catch (error) {
            console.error('Neighborhoods API error:', error);
            return [];
        }
    }

    // Mahalle formatla helper fonksiyonu
    formatNeighborhoods(neighborhoods, districtId) {
        const normalizedDistrictId = parseInt(districtId);

        const formattedNeighborhoods = neighborhoods.map(neighborhood => ({
            id: neighborhood.id || neighborhood._id || Math.floor(Math.random() * 1000000),
            name: neighborhood.name || neighborhood.mahalle_adi || neighborhood.neighborhood_name || 'Bilinmeyen Mahalle'
        }));

        this.cache.set(`neighborhoods_${normalizedDistrictId}`, formattedNeighborhoods);
        setTimeout(() => this.cache.delete(`neighborhoods_${normalizedDistrictId}`), this.cacheExpiry);

        return formattedNeighborhoods;
    }

    // District name by ID helper fonksiyonu
    async getDistrictNameById(districtId) {
        try {
            const districts = await this.getDistricts();
            const district = districts.find(d => d.id === districtId.toString());
            return district ? district.name : null;
        } catch (error) {
            console.error('District name alınamadı:', error);
            return null;
        }
    }

    // Tüm ilçeleri getir
    async getDistricts() {
        const cacheKey = 'all_districts';
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const response = await fetch(`${this.locationBaseUrl}/districts`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (data && data.data && Array.isArray(data.data)) {
                const formattedDistricts = data.data.map(district => ({
                    id: district.id.toString(),
                    name: district.name,
                    provinceId: district.provinceId
                }));

                this.cache.set(cacheKey, formattedDistricts);
                setTimeout(() => this.cache.delete(cacheKey), this.cacheExpiry);

                return formattedDistricts;
            }
        } catch (error) {
            console.error('Districts API hatası:', error);
            return [];
        }
    }


    // Şehirler arası mesafe hesaplama - Fallback sistemi
    async calculateDistance(fromCityId, toCityId) {
        const normalizedFromId = parseInt(fromCityId);
        const normalizedToId = parseInt(toCityId);

        if (isNaN(normalizedFromId) || isNaN(normalizedToId)) {
            console.error('Invalid city IDs:', fromCityId, toCityId);
            return { distance: 0, duration: 0, from: fromCityId, to: toCityId };
        }

        const cacheKey = `distance_${normalizedFromId}_${normalizedToId}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            // Önce API'yi dene (timeout ile)
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 saniye timeout

            const response = await fetch(
                `${this.distanceBaseUrl}/distance/cities-calculate-code?apikey=${this.distanceApiKey}&from=${normalizedFromId}&to=${normalizedToId}`,
                { signal: controller.signal }
            );

            clearTimeout(timeoutId);

            if (response.ok) {
                const data = await response.json();
                if (data.status === 'success' && data.result) {
                    const distance = {
                        distance: data.result.distance,
                        duration: data.result.duration,
                        from: normalizedFromId,
                        to: normalizedToId,
                        source: 'api'
                    };

                    this.cache.set(cacheKey, distance);
                    setTimeout(() => this.cache.delete(cacheKey), this.cacheExpiry);
                    return distance;
                }
            }

            // API başarısız, fallback kullan
            throw new Error(`API response failed: ${response.status}`);
        } catch (error) {
            // Fallback: Sabit mesafe tablosu kullan
            console.warn(`Distance API failed for ${normalizedFromId} to ${normalizedToId}, using fallback:`, error.message);

            const fallbackDistance = this.calculateFallbackDistance(normalizedFromId, normalizedToId);
            const result = {
                distance: fallbackDistance,
                duration: Math.round(fallbackDistance / 80 * 60), // 80 km/h ortalama hız
                from: normalizedFromId,
                to: normalizedToId,
                source: 'fallback'
            };

            this.cache.set(cacheKey, result);
            setTimeout(() => this.cache.delete(cacheKey), this.cacheExpiry);
            return result;
        }
    }

    // Fallback mesafe hesaplama
    calculateFallbackDistance(fromCityId, toCityId) {
        // Türkiye'nin başlıca şehirler arası mesafeler (km)
        // 34: İstanbul, 6: Ankara, 35: İzmir, 16: Bursa, 7: Antalya, 41: Kocaeli, 17: Çanakkale
        // 1: Adana, 3: Afyon, 4: Ağrı, 5: Amasya, 8: Artvin, 9: Aydın, 10: Balıkesir
        const distances = {
            '34': { '34': 0, '6': 450, '35': 560, '16': 230, '7': 729, '41': 103, '17': 255, '1': 925, '3': 460, '4': 1470, '5': 420, '8': 695, '9': 480, '10': 340 },
            '6': { '34': 450, '6': 0, '35': 587, '16': 360, '7': 545, '41': 415, '17': 480, '1': 470, '3': 250, '4': 985, '5': 210, '8': 710, '9': 520, '10': 400 },
            '35': { '34': 560, '6': 587, '35': 0, '16': 375, '7': 518, '41': 467, '17': 300, '1': 775, '3': 350, '4': 1200, '5': 620, '8': 980, '9': 130, '10': 205 },
            '16': { '34': 230, '6': 360, '35': 375, '16': 0, '7': 637, '41': 177, '17': 155, '1': 815, '3': 285, '4': 1385, '5': 380, '8': 795, '9': 290, '10': 185 },
            '7': { '34': 729, '6': 545, '35': 518, '16': 637, '7': 0, '41': 683, '17': 580, '1': 525, '3': 420, '4': 1065, '5': 615, '8': 980, '9': 385, '10': 465 },
            '41': { '34': 103, '6': 415, '35': 467, '16': 177, '7': 683, '41': 0, '17': 180, '1': 890, '3': 385, '4': 1445, '5': 355, '8': 745, '9': 385, '10': 255 },
            '17': { '34': 255, '6': 480, '35': 300, '16': 155, '7': 580, '41': 180, '17': 0, '1': 770, '3': 340, '4': 1340, '5': 435, '8': 850, '9': 240, '10': 120 },
            '1': { '34': 925, '6': 470, '35': 775, '16': 815, '7': 525, '41': 890, '17': 770, '1': 0, '3': 420, '4': 545, '5': 520, '8': 650, '9': 645, '10': 650 },
            '3': { '34': 460, '6': 250, '35': 350, '16': 285, '7': 420, '41': 385, '17': 340, '1': 420, '3': 0, '4': 735, '5': 270, '8': 680, '9': 285, '10': 220 },
            '4': { '34': 1470, '6': 985, '35': 1200, '16': 1385, '7': 1065, '41': 1445, '17': 1340, '1': 545, '3': 735, '4': 0, '5': 865, '8': 520, '9': 1070, '10': 1220 },
            '5': { '34': 420, '6': 210, '35': 620, '16': 380, '7': 615, '41': 355, '17': 435, '1': 520, '3': 270, '4': 865, '5': 0, '8': 485, '9': 555, '10': 355 },
            '8': { '34': 695, '6': 710, '35': 980, '16': 795, '7': 980, '41': 745, '17': 850, '1': 650, '3': 680, '4': 520, '5': 485, '8': 0, '9': 850, '10': 730 },
            '9': { '34': 480, '6': 520, '35': 130, '16': 290, '7': 385, '41': 385, '17': 240, '1': 645, '3': 285, '4': 1070, '5': 555, '8': 850, '9': 0, '10': 175 },
            '10': { '34': 340, '6': 400, '35': 205, '16': 185, '7': 465, '41': 255, '17': 120, '1': 650, '3': 220, '4': 1220, '5': 355, '8': 730, '9': 175, '10': 0 }
        };

        const from = fromCityId.toString();
        const to = toCityId.toString();

        // Aynı şehir
        if (from === to) {
            return 0;
        }

        // Direkt mesafe varsa
        if (distances[from] && distances[from][to] !== undefined) {
            return distances[from][to];
        }

        // Ters yön kontrol et
        if (distances[to] && distances[to][from] !== undefined) {
            return distances[to][from];
        }

        // Bilinmeyen şehirler için coğrafi bölgeye göre tahmini mesafe
        const fromInt = parseInt(from);
        const toInt = parseInt(to);

        // Anadolu içi ortalama mesafe
        if (fromInt <= 81 && toInt <= 81) {
            const diff = Math.abs(fromInt - toInt);
            if (diff <= 5) return 150; // Yakın iller
            if (diff <= 15) return 300; // Orta mesafe
            if (diff <= 30) return 500; // Uzak iller
            return 700; // Çok uzak iller
        }

        // Varsayılan mesafe
        return 400;
    }

}

// Global instance
const locationsAPI = new TurkishLocationsAPI();