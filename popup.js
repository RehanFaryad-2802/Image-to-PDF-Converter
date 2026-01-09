
let images = [];
let generatedPdfBlob = null;
let generatedPdfUrl = null;
let startTime = null;

// Default settings
let settings = {
    pageSize: 'letter',
    orientation: 'portrait',
    imagesPerPage: 1,
    marginSize: 10,
    imageSpacing: 5,
    imageQuality: 'medium',
    addPageNumbers: true,
    addImageNames: false,
    addWatermark: false,
    watermarkText: 'CONFIDENTIAL',
    watermarkOpacity: 30,
    customWidth: 210,
    customHeight: 297
};

// Tab switching
document.querySelectorAll('.tab-btn').forEach(button => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        button.classList.add('active');
        document.getElementById(button.dataset.tab).classList.add('active');
    });
});

// Settings initialization
function initSettings() {
    // Load saved settings from storage
    chrome.storage.local.get(['pdfSettings'], (result) => {
        if (result.pdfSettings) {
            settings = { ...settings, ...result.pdfSettings };
            applySettingsToUI();
        }
        updatePDFPreview();
    });
    
    // Event listeners for settings
    document.getElementById('pageSize').addEventListener('change', function() {
        const isCustom = this.value === 'custom';
        document.getElementById('customSizeGroup').style.display = isCustom ? 'block' : 'none';
        settings.pageSize = this.value;
        updatePDFPreview();
    });
    
    document.getElementById('orientation').addEventListener('change', function() {
        settings.orientation = this.value;
        updatePDFPreview();
    });
    
    document.getElementById('imagesPerPage').addEventListener('change', function() {
        settings.imagesPerPage = this.value === 'auto' ? 'auto' : parseInt(this.value);
        updatePDFPreview();
    });
    
    document.getElementById('marginSize').addEventListener('input', function() {
        settings.marginSize = parseInt(this.value);
        document.getElementById('marginValue').textContent = `${this.value} mm`;
        updatePDFPreview();
    });
    
    document.getElementById('imageSpacing').addEventListener('input', function() {
        settings.imageSpacing = parseInt(this.value);
        document.getElementById('spacingValue').textContent = `${this.value} mm`;
        updatePDFPreview();
    });
    
    document.getElementById('imageQuality').addEventListener('change', function() {
        settings.imageQuality = this.value;
    });
    
    document.getElementById('addPageNumbers').addEventListener('change', function() {
        settings.addPageNumbers = this.checked;
    });
    
    document.getElementById('addImageNames').addEventListener('change', function() {
        settings.addImageNames = this.checked;
    });
    
    document.getElementById('addWatermark').addEventListener('change', function() {
        settings.addWatermark = this.checked;
        document.getElementById('watermarkGroup').style.display = this.checked ? 'block' : 'none';
    });
    
    document.getElementById('watermarkText').addEventListener('input', function() {
        settings.watermarkText = this.value;
    });
    
    document.getElementById('watermarkOpacity').addEventListener('input', function() {
        settings.watermarkOpacity = parseInt(this.value);
        document.getElementById('opacityValue').textContent = `${this.value}%`;
    });
    
    document.getElementById('customWidth').addEventListener('input', function() {
        settings.customWidth = parseInt(this.value);
        updatePDFPreview();
    });
    
    document.getElementById('customHeight').addEventListener('input', function() {
        settings.customHeight = parseInt(this.value);
        updatePDFPreview();
    });
    
    document.getElementById('saveSettings').addEventListener('click', () => {
        chrome.storage.local.set({ pdfSettings: settings }, () => {
            showStatus('Settings saved!', 'success');
        });
    });
    
    document.getElementById('resetSettings').addEventListener('click', () => {
        resetSettings();
        showStatus('Settings reset to default', 'info');
    });
}

function applySettingsToUI() {
    document.getElementById('pageSize').value = settings.pageSize;
    document.getElementById('orientation').value = settings.orientation;
    document.getElementById('imagesPerPage').value = settings.imagesPerPage;
    document.getElementById('marginSize').value = settings.marginSize;
    document.getElementById('imageSpacing').value = settings.imageSpacing;
    document.getElementById('imageQuality').value = settings.imageQuality;
    document.getElementById('addPageNumbers').checked = settings.addPageNumbers;
    document.getElementById('addImageNames').checked = settings.addImageNames;
    document.getElementById('addWatermark').checked = settings.addWatermark;
    document.getElementById('watermarkText').value = settings.watermarkText;
    document.getElementById('watermarkOpacity').value = settings.watermarkOpacity;
    document.getElementById('customWidth').value = settings.customWidth;
    document.getElementById('customHeight').value = settings.customHeight;
    
    document.getElementById('marginValue').textContent = `${settings.marginSize} mm`;
    document.getElementById('spacingValue').textContent = `${settings.imageSpacing} mm`;
    document.getElementById('opacityValue').textContent = `${settings.watermarkOpacity}%`;
    
    document.getElementById('customSizeGroup').style.display = settings.pageSize === 'custom' ? 'block' : 'none';
    document.getElementById('watermarkGroup').style.display = settings.addWatermark ? 'block' : 'none';
}

function resetSettings() {
    settings = {
        pageSize: 'letter',
        orientation: 'portrait',
        imagesPerPage: 1,
        marginSize: 10,
        imageSpacing: 5,
        imageQuality: 'medium',
        addPageNumbers: true,
        addImageNames: false,
        addWatermark: false,
        watermarkText: 'CONFIDENTIAL',
        watermarkOpacity: 30,
        customWidth: 210,
        customHeight: 297
    };
    applySettingsToUI();
    chrome.storage.local.set({ pdfSettings: settings });
}

function updatePDFPreview() {
    if (images.length === 0) {
        document.getElementById('pdfSummary').style.display = 'none';
        return;
    }
    
    const imagesCount = images.length;
    let totalPages = 0;
    
    if (settings.imagesPerPage === 'auto') {
        // Auto mode: try to fit as many as possible
        totalPages = Math.ceil(imagesCount / 6); // Estimate
    } else {
        totalPages = Math.ceil(imagesCount / settings.imagesPerPage);
    }
    
    document.getElementById('totalPages').textContent = totalPages;
    document.getElementById('imagesPerPagePreview').textContent = 
        settings.imagesPerPage === 'auto' ? 'Auto-fit' : settings.imagesPerPage;
    document.getElementById('pageSizePreview').textContent = 
        settings.pageSize === 'custom' ? 
        `${settings.customWidth}×${settings.customHeight}mm` : 
        settings.pageSize;
    
    // Estimate file size (rough approximation)
    const avgImageSize = images.reduce((sum, img) => sum + img.data.length, 0) / images.length;
    const estimatedSizeMB = ((avgImageSize * imagesCount) / (1024 * 1024)).toFixed(1);
    document.getElementById('estimatedSize').textContent = `~${estimatedSizeMB} MB`;
    
    document.getElementById('pdfSummary').style.display = 'block';
}

// Add images from URLs
document.getElementById('addFromUrls').addEventListener('click', async () => {
    const urlsText = document.getElementById('imageUrls').value;
    const urls = urlsText.split('\n').filter(url => url.trim());
    
    if (urls.length === 0) {
        showStatus('Please enter at least one URL', 'error');
        return;
    }
    
    showStatus('Loading images...', 'info');
    
    for (const url of urls) {
        try {
            const imageData = await fetchImageFromUrl(url);
            images.push({
                url: url,
                name: `image_${Date.now()}_${images.length}.jpg`,
                data: imageData
            });
        } catch (error) {
            console.error('Error loading image:', error);
            showStatus(`Error loading image from ${url}`, 'error');
        }
    }
    
    updateImageList();
    updatePDFPreview();
    showStatus(`Added ${urls.length} images`, 'success');
});

// Drag and drop functionality
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseFiles');

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.style.background = '#e8f4fc';
});

dropZone.addEventListener('dragleave', () => {
    dropZone.style.background = '#f8f9fa';
});

dropZone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropZone.style.background = '#f8f9fa';
    
    const files = Array.from(e.dataTransfer.files).filter(file => 
        file.type.startsWith('image/')
    );
    
    await processFiles(files);
});

browseBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files).filter(file => 
        file.type.startsWith('image/')
    );
    
    await processFiles(files);
    fileInput.value = '';
});

async function processFiles(files) {
    if (files.length === 0) {
        showStatus('No valid image files selected', 'error');
        return;
    }
    
    showStatus(`Processing ${files.length} images...`, 'info');
    
    for (const file of files) {
        try {
            const imageData = await readFileAsDataURL(file);
            images.push({
                url: URL.createObjectURL(file),
                name: file.name,
                data: imageData,
                file: file
            });
        } catch (error) {
            console.error('Error reading file:', error);
            showStatus(`Error reading ${file.name}`, 'error');
        }
    }
    
    updateImageList();
    updatePDFPreview();
    showStatus(`Added ${files.length} images`, 'success');
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function fetchImageFromUrl(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        return await readFileAsDataURL(blob);
    } catch (error) {
        throw new Error(`Failed to fetch image: ${error.message}`);
    }
}

function updateImageList() {
    const imageList = document.getElementById('imageList');
    const imageCount = document.getElementById('imageCount');
    
    imageList.innerHTML = '';
    imageCount.textContent = images.length;
    
    images.forEach((image, index) => {
        const div = document.createElement('div');
        div.className = 'image-item';
        
        div.innerHTML = `
            <img src="${image.url}" alt="Thumbnail">
            <div class="image-info">
                <div class="image-name">${image.name}</div>
                <div class="image-size">${image.data.length > 1000000 ? 
                    `${(image.data.length / 1024 / 1024).toFixed(1)} MB` : 
                    `${(image.data.length / 1024).toFixed(0)} KB`}</div>
            </div>
            <button class="remove-btn" data-index="${index}">×</button>
        `;
        
        imageList.appendChild(div);
    });
    
    // Add remove event listeners
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.target.dataset.index);
            images.splice(index, 1);
            updateImageList();
            updatePDFPreview();
        });
    });
}

// Clear all images
document.getElementById('clearAll').addEventListener('click', () => {
    images = [];
    generatedPdfBlob = null;
    generatedPdfUrl = null;
    updateDownloadButton(false);
    updateImageList();
    updatePDFPreview();
    showStatus('All images cleared', 'info');
});

// Show progress during PDF generation
function showProgress(show) {
    const progressSection = document.getElementById('progressSection');
    if (show) {
        progressSection.style.display = 'block';
        // Disable buttons during processing
        document.getElementById('generatePdf').disabled = true;
        document.getElementById('clearAll').disabled = true;
        document.getElementById('downloadPdf').disabled = true;
        document.getElementById('addFromUrls').disabled = true;
        document.getElementById('browseFiles').disabled = true;
        document.getElementById('saveSettings').disabled = true;
        document.getElementById('resetSettings').disabled = true;
    } else {
        progressSection.style.display = 'none';
        // Re-enable buttons
        document.getElementById('generatePdf').disabled = false;
        document.getElementById('clearAll').disabled = false;
        document.getElementById('addFromUrls').disabled = false;
        document.getElementById('browseFiles').disabled = false;
        document.getElementById('saveSettings').disabled = false;
        document.getElementById('resetSettings').disabled = false;
    }
}

// Update progress bar
function updateProgress(current, total, currentImageName = '') {
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    const currentImageSpan = document.getElementById('currentImage');
    const processingTimeSpan = document.getElementById('processingTime');
    
    const percentage = Math.round((current / total) * 100);
    progressFill.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}%`;
    
    if (currentImageName) {
        const shortName = currentImageName.length > 20 ? 
            currentImageName.substring(0, 20) + '...' : currentImageName;
        currentImageSpan.textContent = `Processing ${shortName} (${current}/${total})`;
    } else {
        currentImageSpan.textContent = `Image ${current} of ${total}`;
    }
    
    // Update elapsed time
    if (startTime) {
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        processingTimeSpan.textContent = `Time: ${elapsed}s`;
    }
}

// Get page size based on settings
function getPageSize() {
    const sizes = {
        'A4': { width: 210, height: 297 },
        'letter': { width: 215.9, height: 279.4 },
        'legal': { width: 215.9, height: 355.6 },
        'A3': { width: 297, height: 420 },
        'A5': { width: 148, height: 210 }
    };
    
    if (settings.pageSize === 'custom') {
        return { width: settings.customWidth, height: settings.customHeight };
    }
    
    let size = sizes[settings.pageSize] || sizes['letter'];
    
    // Swap for landscape orientation
    if (settings.orientation === 'landscape') {
        return { width: size.height, height: size.width };
    }
    
    return size;
}

// Calculate image positions for grid layout
function calculateImagePositions(pageWidth, pageHeight, imagesCount) {
    const margin = settings.marginSize;
    const spacing = settings.imageSpacing;
    const imagesPerPage = settings.imagesPerPage === 'auto' ? 
        calculateAutoImagesPerPage(pageWidth, pageHeight) : 
        settings.imagesPerPage;
    
    let positions = [];
    let currentPage = 0;
    let currentPageImages = 0;
    
    for (let i = 0; i < imagesCount; i++) {
        if (currentPageImages >= imagesPerPage) {
            currentPage++;
            currentPageImages = 0;
        }
        
        const pageIndex = currentPageImages;
        const cols = Math.ceil(Math.sqrt(imagesPerPage));
        const rows = Math.ceil(imagesPerPage / cols);
        
        const col = pageIndex % cols;
        const row = Math.floor(pageIndex / cols);
        
        const availableWidth = pageWidth - (2 * margin) - ((cols - 1) * spacing);
        const availableHeight = pageHeight - (2 * margin) - ((rows - 1) * spacing);
        
        const cellWidth = availableWidth / cols;
        const cellHeight = availableHeight / rows;
        
        const x = margin + (col * (cellWidth + spacing));
        const y = margin + (row * (cellHeight + spacing));
        
        positions.push({
            page: currentPage,
            x: x,
            y: y,
            width: cellWidth,
            height: cellHeight
        });
        
        currentPageImages++;
    }
    
    return { positions, imagesPerPage, totalPages: currentPage + 1 };
}

function calculateAutoImagesPerPage(pageWidth, pageHeight) {
    // Simple algorithm to determine best fit
    const margin = settings.marginSize;
    const spacing = settings.imageSpacing;
    
    const availableWidth = pageWidth - (2 * margin);
    const availableHeight = pageHeight - (2 * margin);
    
    // Try different grid configurations
    const configs = [
        { cols: 1, rows: 1, count: 1 },
        { cols: 2, rows: 1, count: 2 },
        { cols: 2, rows: 2, count: 4 },
        { cols: 3, rows: 2, count: 6 },
        { cols: 3, rows: 3, count: 9 },
        { cols: 4, rows: 3, count: 12 }
    ];
    
    // Find the best configuration that fits
    for (let i = configs.length - 1; i >= 0; i--) {
        const config = configs[i];
        const cellWidth = (availableWidth - ((config.cols - 1) * spacing)) / config.cols;
        const cellHeight = (availableHeight - ((config.rows - 1) * spacing)) / config.rows;
        
        // Check if cells are reasonably sized (at least 50mm each)
        if (cellWidth >= 50 && cellHeight >= 50) {
            return config.count;
        }
    }
    
    return 1; // Fallback to 1 per page
}

// Load jsPDF library
async function loadJsPDF() {
    return new Promise((resolve, reject) => {
        if (window.jspdf) {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.src = chrome.runtime.getURL('libs/jspdf.umd.min.js');
        
        script.onload = () => {
            console.log('jsPDF loaded successfully');
            resolve();
        };
        
        script.onerror = (error) => {
            console.error('Failed to load jsPDF:', error);
            reject(new Error('Failed to load PDF library'));
        };
        
        document.head.appendChild(script);
    });
}

// Generate PDF with settings
document.getElementById('generatePdf').addEventListener('click', async () => {
    if (images.length === 0) {
        showStatus('No images to convert', 'error');
        return;
    }
    
    // Start tracking time
    startTime = Date.now();
    
    // Show progress section
    showProgress(true);
    updateProgress(0, images.length, 'Starting...');
    
    try {
        // Load jsPDF
        updateProgress(0, images.length, 'Loading PDF library...');
        try {
            await loadJsPDF();
        } catch (error) {
            showProgress(false);
            showStatus('Error: PDF library not found', 'error');
            return;
        }
        
        if (!window.jspdf || !window.jspdf.jsPDF) {
            throw new Error('jsPDF library not loaded correctly');
        }
        
        const { jsPDF } = window.jspdf;
        
        // Get page size
        const pageSize = getPageSize();
        const orientation = settings.orientation;
        
        // Create PDF with proper orientation
        const pdf = new jsPDF({
            orientation: orientation,
            unit: 'mm',
            format: settings.pageSize === 'custom' ? 
                [pageSize.width, pageSize.height] : 
                settings.pageSize
        });
        
        // Calculate image positions
        const { positions, imagesPerPage, totalPages } = calculateImagePositions(
            pageSize.width, 
            pageSize.height, 
            images.length
        );
        
        // Process each image
        for (let i = 0; i < images.length; i++) {
            const image = images[i];
            const position = positions[i];
            
            // Update progress
            updateProgress(i + 1, images.length, `Page ${position.page + 1}/${totalPages}: ${image.name}`);
            
            try {
                // Switch to correct page
                if (position.page > 0 && i > 0 && positions[i-1].page < position.page) {
                    pdf.addPage();
                }
                
                // Create image element
                const img = new Image();
                
                // Load image with timeout
                const imageLoadPromise = new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = () => reject(new Error('Failed to load image'));
                    img.src = image.data;
                    setTimeout(() => reject(new Error('Image load timeout')), 10000);
                });
                
                await imageLoadPromise;
                
                // Calculate scaling to fit cell
                const cellWidth = position.width;
                const cellHeight = position.height;
                
                let width = img.width;
                let height = img.height;
                
                // Convert pixels to mm (approximate: 96px = 25.4mm)
                const pxToMm = 25.4 / 96;
                width = width * pxToMm;
                height = height * pxToMm;
                
                // Scale to fit cell while maintaining aspect ratio
                const widthRatio = cellWidth / width;
                const heightRatio = cellHeight / height;
                const ratio = Math.min(widthRatio, heightRatio);
                
                width = width * ratio;
                height = height * ratio;
                
                // Center image in cell
                const x = position.x + (cellWidth - width) / 2;
                const y = position.y + (cellHeight - height) / 2;
                
                // Add image to PDF
                const format = image.data.split(';')[0].split('/')[1];
                pdf.addImage(image.data, format, x, y, width, height);
                
                // Add image name as caption if enabled
                if (settings.addImageNames) {
                    pdf.setFontSize(8);
                    pdf.setTextColor(100, 100, 100);
                    const textY = position.y + cellHeight + 3;
                    const text = image.name.length > 30 ? 
                        image.name.substring(0, 27) + '...' : image.name;
                    pdf.text(text, position.x, textY, { maxWidth: cellWidth });
                }
                
                // Add page numbers if enabled
                if (settings.addPageNumbers && (i === images.length - 1 || 
                    (i < images.length - 1 && positions[i+1].page > position.page))) {
                    pdf.setFontSize(10);
                    pdf.setTextColor(100, 100, 100);
                    pdf.text(`Page ${position.page + 1} of ${totalPages}`, 
                        pageSize.width - 20, pageSize.height - 10);
                }
                
                // Add watermark if enabled
                if (settings.addWatermark && settings.watermarkText) {
                    pdf.setFontSize(60);
                    pdf.setTextColor(200, 200, 200, settings.watermarkOpacity / 100);
                    pdf.setGState(new pdf.GState({ opacity: settings.watermarkOpacity / 100 }));
                    const textWidth = pdf.getTextWidth(settings.watermarkText);
                    const textX = (pageSize.width - textWidth) / 2;
                    const textY = pageSize.height / 2;
                    pdf.text(settings.watermarkText, textX, textY, { angle: 45 });
                }
                
            } catch (error) {
                console.error(`Error processing image ${image.name}:`, error);
                updateProgress(i + 1, images.length, `Error: ${image.name}`);
                continue;
            }
            
            // Small delay to show progress
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // Generate PDF blob
        generatedPdfBlob = pdf.output('blob');
        
        // Clean up old URL if exists
        if (generatedPdfUrl) {
            URL.revokeObjectURL(generatedPdfUrl);
        }
        
        // Create object URL for the PDF
        generatedPdfUrl = URL.createObjectURL(generatedPdfBlob);
        
        // Hide progress section
        showProgress(false);
        
        // Enable download button
        updateDownloadButton(true);
        
        // Calculate total time
        const totalTime = Math.round((Date.now() - startTime) / 1000);
        
        showStatus(`PDF generated in ${totalTime}s! ${totalPages} pages created`, 'success');
        
    } catch (error) {
        console.error('PDF generation error:', error);
        showProgress(false);
        showStatus(`Error: ${error.message}`, 'error');
    }
});

// Download PDF button handler
document.getElementById('downloadPdf').addEventListener('click', async () => {
    if (!generatedPdfBlob) {
        showStatus('No PDF generated yet. Please generate PDF first.', 'error');
        return;
    }
    
    try {
        showStatus('Starting download...', 'info');
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:]/g, '-');
        const filename = `images_${timestamp}.pdf`;
        
        chrome.downloads.download({
            url: generatedPdfUrl,
            filename: filename,
            saveAs: true
        }, (downloadId) => {
            if (chrome.runtime.lastError) {
                console.error('Download failed:', chrome.runtime.lastError);
                downloadPDFDirectly();
            } else {
                showStatus('PDF download started!', 'success');
            }
        });
        
    } catch (error) {
        console.error('Download error:', error);
        downloadPDFDirectly();
    }
});

// Direct download fallback
function downloadPDFDirectly() {
    if (!generatedPdfBlob) return;
    
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:]/g, '-');
    const filename = `images_${timestamp}.pdf`;
    
    const url = URL.createObjectURL(generatedPdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    
    showStatus('PDF downloaded!', 'success');
}

// Update download button state
function updateDownloadButton(enabled) {
    const downloadBtn = document.getElementById('downloadPdf');
    if (enabled) {
        downloadBtn.disabled = false;
        downloadBtn.classList.add('enabled');
        downloadBtn.title = 'Click to download the generated PDF';
    } else {
        downloadBtn.disabled = true;
        downloadBtn.classList.remove('enabled');
        downloadBtn.title = 'Generate PDF first to enable download';
    }
}

function showStatus(message, type) {
    const statusDiv = document.getElementById('status');
    statusDiv.textContent = message;
    statusDiv.className = 'status ' + type;
    
    if (type !== 'info') {
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}

// Initialize
initSettings();
updateImageList();
updateDownloadButton(false);