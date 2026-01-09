// Background script for handling downloads and permissions

chrome.runtime.onInstalled.addListener(() => {
    console.log('Image to PDF Converter installed');
});

// Listen for messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'downloadPDF') {
        chrome.downloads.download({
            url: request.url,
            filename: request.filename,
            saveAs: true
        });
    }
});