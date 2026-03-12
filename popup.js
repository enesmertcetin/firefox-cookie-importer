document.addEventListener('DOMContentLoaded', function() {
    const cookiesInput = document.getElementById('cookiesInput');
    const importBtn = document.getElementById('importBtn');
    const allDomainsCheckbox = document.getElementById('allDomainsCheckbox');
    const status = document.getElementById('status');

    // Status mesajı göster
    function showStatus(message, type = 'success') {
        status.textContent = message;
        status.className = type;
        status.style.display = 'block';

        // 5 saniye sonra gizle
        setTimeout(() => {
            status.style.display = 'none';
        }, 5000);
    }

    // Import butonu click handler
    importBtn.addEventListener('click', async function() {
        const cookieData = cookiesInput.value.trim();
        
        if (!cookieData) {
            showStatus('Lütfen cookie verilerini yapıştırın!', 'error');
            return;
        }

        // Buton durumunu değiştir
        importBtn.textContent = 'Import ediliyor...';
        importBtn.disabled = true;

        try {
            // Mevcut domain'i al (all domains seçilmemişse)
            let currentDomain = '';
            
            if (!allDomainsCheckbox.checked) {
                try {
                    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    if (activeTab?.url) {
                        const url = new URL(activeTab.url);
                        currentDomain = url.hostname;
                    }
                } catch (error) {
                    console.warn('Active tab alınamadı:', error);
                }
            }

            // Cookie'leri import et
            const result = await importCookies(cookieData, currentDomain, 'overwrite');

            // Sonucu göster
            const message = `Başarılı! ${result.importedCount} cookie import edildi, ${result.skippedCount} atlandı (${result.format} formatı)`;
            showStatus(message, 'success');

            // Input'u temizle
            cookiesInput.value = '';

        } catch (error) {
            console.error('Import hatası:', error);
            showStatus(`Hata: ${error.message}`, 'error');
        } finally {
            // Buton durumunu eski haline getir
            importBtn.textContent = 'Cookie\'leri Import Et';
            importBtn.disabled = false;
        }
    });

    // Selenium için global fonksiyon
    window.seleniumImportCookies = async function(cookieData, allDomains = true) {
        try {
            const currentDomain = allDomains ? '' : window.location.hostname;
            const result = await importCookies(cookieData, currentDomain, 'overwrite');
            return result;
        } catch (error) {
            return { error: error.message };
        }
    };

    // Selenium için hazır olduğunu bildir
    window.simpleCookieImporterReady = true;
    console.log('Simple Cookie Importer hazır - seleniumImportCookies() kullanılabilir');
});
