// Netscape formatındaki cookie'leri parse eder
function parseNetscapeCookies(cookieString) {
    const cookies = [];
    const lines = cookieString.split('\n');

    for (let line of lines) {
        line = line.trim();
        if (!line.length) continue;

        const isHttpOnly = line.startsWith('#HttpOnly_');
        if (isHttpOnly) {
            line = line.substring(10); // #HttpOnly_ prefix'ini kaldır
        } else if (line.startsWith('#')) {
            continue; // Diğer comment satırlarını atla
        }

        try {
            const fields = line.split('\t');
            if (fields.length < 7) {
                continue; // Geçersiz satır
            }

            const domain = fields[0];
            const includeSubdomains = fields[1].toLowerCase() === 'true';
            const path = fields[2];
            const secure = fields[3].toLowerCase() === 'true';
            const expiration = parseInt(fields[4], 10);
            const name = fields[5];
            const value = fields[6];

            cookies.push({
                domain: domain,
                includeSubdomains: includeSubdomains,
                path: path,
                secure: secure,
                expiration: expiration,
                name: name,
                value: value,
                httpOnly: isHttpOnly
            });
        } catch (error) {
            console.warn('Cookie parse hatası:', line, error);
        }
    }

    return cookies;
}

// Cookie formatını tespit eder
function detectCookieFormat(cookieString) {
    try {
        const parsed = JSON.parse(cookieString);
        if (Array.isArray(parsed) && parsed.every(c => c.name && c.value && c.domain)) {
            return 'JSON';
        }
    } catch {
        // JSON değil
    }

    // Netscape formatını kontrol et
    const netscapeCookies = parseNetscapeCookies(cookieString);
    if (netscapeCookies.length > 0) {
        return 'Netscape';
    }

    return 'Unknown';
}

// Cookie string'ini parse eder ve standart formata çevirir
function parseCookieString(cookieString) {
    const format = detectCookieFormat(cookieString);
    let cookies = [];

    if (format === 'JSON') {
        try {
            const jsonCookies = JSON.parse(cookieString);
            cookies = jsonCookies.map(cookie => ({
                domain: cookie.domain,
                path: cookie.path || '/',
                secure: cookie.secure || false,
                expiration: cookie.expiration || cookie.expires || cookie.expirationDate || 0,
                name: cookie.name,
                value: cookie.value,
                httpOnly: cookie.httpOnly || false,
                includeSubdomains: cookie.domain.startsWith('.')
            }));
        } catch (error) {
            console.error('JSON parse hatası:', error);
        }
    } else if (format === 'Netscape') {
        cookies = parseNetscapeCookies(cookieString);
    }

    return { cookies, format };
}
