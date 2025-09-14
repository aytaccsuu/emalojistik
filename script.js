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

    // Turkish economic factors (2024 values)
    const economicFactors = {
        fuelPricePerLiter: 32.50, // Current diesel price in Turkey (₺/L)
        fuelConsumptionPer100Km: 25, // Liters per 100km for commercial vehicles
        inflationRate: 0.65, // 65% annual inflation adjustment
        vatRate: 0.20, // 20% VAT
        laborCostPerHour: 75, // Average labor cost per hour (₺)
        baseOperatingCost: 400, // Base operating cost adjusted for inflation
        lastUpdated: new Date().toISOString().split('T')[0]
    };

    async function updateFuelPrices() {
        try {
            // In a real implementation, you would fetch from a fuel price API
            // For now, using realistic current Turkish fuel prices
            const fuelStatusElement = document.getElementById('fuel-status');
            if (fuelStatusElement) {
                fuelStatusElement.textContent = `Son güncelleme: ${economicFactors.lastUpdated} - Mazot: ₺${economicFactors.fuelPricePerLiter}/L`;
            }
        } catch (error) {
            console.log('Fuel price update unavailable, using default values');
        }
    }

    function calculatePrice() {
        const distance = parseInt(distanceInput?.value) || 0;
        const floorPickup = parseInt(floorPickupInput?.value) || 0;
        const floorDelivery = parseInt(floorDeliveryInput?.value) || 0;
        const volumeMultiplier = parseFloat(volumeSelect?.value) || 1;

        // Calculate fuel cost based on current prices
        const fuelCostPer100Km = (economicFactors.fuelConsumptionPer100Km * economicFactors.fuelPricePerLiter);
        const fuelCost = (distance / 100) * fuelCostPer100Km;

        // Base prices adjusted for Turkish economic conditions
        const basePrice = Math.round(economicFactors.baseOperatingCost * (1 + economicFactors.inflationRate));
        const pricePerKm = Math.round(fuelCostPer100Km / 100 * 2.5); // Fuel cost + vehicle wear + profit margin
        const pricePerFloor = Math.round(economicFactors.laborCostPerHour * 0.75); // 45 min per floor average

        const distancePrice = distance * pricePerKm;
        const floorPrice = (floorPickup + floorDelivery) * pricePerFloor;
        
        // Calculate extras with inflation adjustment
        let extrasPrice = 0;
        const inflationMultiplier = (1 + economicFactors.inflationRate);
        if (packingCheckbox?.checked) extrasPrice += Math.round(150 * inflationMultiplier);
        if (insuranceCheckbox?.checked) extrasPrice += Math.round(80 * inflationMultiplier);
        if (expressCheckbox?.checked) extrasPrice += Math.round(200 * inflationMultiplier);

        // Subtotal before VAT
        const subtotal = basePrice + distancePrice + floorPrice + fuelCost;
        const totalWithVolume = subtotal * volumeMultiplier;
        const totalWithExtras = totalWithVolume + extrasPrice;
        
        // Calculate VAT
        const vatAmount = totalWithExtras * economicFactors.vatRate;
        const finalTotal = totalWithExtras + vatAmount;

        // Round to nearest 10
        const roundedPrice = Math.round(finalTotal / 10) * 10;

        // Update breakdown display
        if (basePriceElement) basePriceElement.textContent = `₺${basePrice.toLocaleString('tr-TR')}`;
        if (distancePriceElement) distancePriceElement.textContent = `₺${distancePrice.toLocaleString('tr-TR')}`;
        if (floorPriceElement) floorPriceElement.textContent = `₺${floorPrice.toLocaleString('tr-TR')}`;
        if (fuelPriceElement) fuelPriceElement.textContent = `₺${Math.round(fuelCost).toLocaleString('tr-TR')}`;
        if (volumeMultiplierElement) volumeMultiplierElement.textContent = `x${volumeMultiplier}`;
        if (extrasPriceElement) extrasPriceElement.textContent = `₺${extrasPrice.toLocaleString('tr-TR')}`;
        if (vatPriceElement) vatPriceElement.textContent = `₺${Math.round(vatAmount).toLocaleString('tr-TR')}`;

        // Update final price
        if (calculatedPriceElement) {
            calculatedPriceElement.textContent = `₺${roundedPrice.toLocaleString('tr-TR')}`;
        }
    }

    // Add event listeners to calculator inputs
    if (distanceInput) {
        const calculatorInputs = [distanceInput, floorPickupInput, floorDeliveryInput, volumeSelect, packingCheckbox, insuranceCheckbox, expressCheckbox];
        
        calculatorInputs.forEach(input => {
            if (input) {
                if (input.type === 'checkbox') {
                    input.addEventListener('change', calculatePrice);
                } else {
                    input.addEventListener('input', calculatePrice);
                }
            }
        });

        // Calculate initial price and update fuel prices
        updateFuelPrices();
        calculatePrice();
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
            calculatePrice();
        });
    }

    if (floorPickupInput) {
        floorPickupInput.addEventListener('blur', function() {
            validateInput(this, 0, 30);
            calculatePrice();
        });
    }

    if (floorDeliveryInput) {
        floorDeliveryInput.addEventListener('blur', function() {
            validateInput(this, 0, 30);
            calculatePrice();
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

    console.log('EMA Lojistik website initialized successfully');
});