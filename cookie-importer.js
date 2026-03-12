// Tek bir cookie'yi browser'a kaydeder
async function saveSingleCookie(cookie, currentDomain, conflictResolution = 'overwrite') {
    try {
        // Domain kontrolü
        if (currentDomain && !isDomainMatch(cookie.domain, currentDomain)) {
            console.warn(`Domain uyumsuzluğu: ${cookie.name} (${cookie.domain} != ${currentDomain})`);
            return false;
        }

        // Domain'i normalize et
        let domain = cookie.domain.startsWith('.') ? cookie.domain.slice(1) : cookie.domain;
        let path = cookie.path.startsWith('/') ? cookie.path : '/' + cookie.path;

        // URL oluştur
        const protocol = cookie.secure ? 'https' : 'http';
        const url = `${protocol}://${domain}${path}`;

        // Mevcut cookie'yi kontrol et
        const existingCookie = await chrome.cookies.get({
            url: url,
            name: cookie.name
        });

        // Çakışma durumunu yönet
        if (existingCookie) {
            switch (conflictResolution) {
                case 'skip':
                    return false;
                case 'rename':
                    cookie.name = `${cookie.name}_${Date.now()}`;
                    break;
                // 'overwrite' için hiçbir şey yapmaya gerek yok
            }
        }

        // Cookie detaylarını hazırla
        const cookieDetails = {
            url: url,
            name: cookie.name,
            value: cookie.value,
            path: path,
            secure: cookie.secure,
            httpOnly: cookie.httpOnly
        };

        // Expiration date ekle (eğer varsa ve gelecekte ise)
        if (cookie.expiration && cookie.expiration > Date.now() / 1000) {
            cookieDetails.expirationDate = cookie.expiration;
        }

        // Domain ekle (host cookie değilse)
        if (!cookie.name.startsWith('__Host-')) {
            cookieDetails.domain = cookie.domain.startsWith('.') ? cookie.domain : '.' + cookie.domain;
        }

        // Cookie'yi kaydet
        await chrome.cookies.set(cookieDetails);
        return true;

    } catch (error) {
        console.error(`Cookie kaydetme hatası (${cookie.name}):`, error);
        return false;
    }
}

// Domain eşleşmesi kontrolü
function isDomainMatch(cookieDomain, currentDomain) {
    if (!currentDomain) return true; // All domains mode

    const normalizedCookie = cookieDomain.startsWith('.') ? cookieDomain.slice(1) : cookieDomain;
    const cookieParts = normalizedCookie.split('.');
    const hostParts = currentDomain.split('.');

    return hostParts.slice(-cookieParts.length).join('.') === normalizedCookie;
}

// Ana cookie import fonksiyonu
async function importCookies(cookieString, currentDomain = '', conflictResolution = 'overwrite') {
    try {
        const { cookies, format } = parseCookieString(cookieString);
        
        if (cookies.length === 0) {
            throw new Error('Geçerli cookie bulunamadı');
        }

        console.log(`${cookies.length} ${format} cookie import ediliyor...`);

        // Cookie'leri paralel olarak kaydet
        const results = await Promise.all(
            cookies.map(cookie => saveSingleCookie(cookie, currentDomain, conflictResolution))
        );

        const importedCount = results.filter(success => success).length;
        const skippedCount = results.length - importedCount;

        return {
            importedCount,
            skippedCount,
            format,
            totalCount: cookies.length
        };

    } catch (error) {
        console.error('Cookie import hatası:', error);
        throw error;
    }
}
