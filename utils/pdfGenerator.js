const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const UPLOADS_DIR = path.join(__dirname, '../uploads/pdfs');

const ensureUploadDir = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

/**
 * Replace all {{placeholder}} in HTML template with form data values.
 */
const populateTemplate = (htmlTemplate, formData) => {
  let html = htmlTemplate;
  for (const [key, value] of Object.entries(formData)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    html = html.replace(regex, value || '');
  }
  // Replace any remaining unmatched placeholders with a blank
  html = html.replace(/{{[^}]+}}/g, '___________');
  return html;
};

/**
 * Generate PDF from HTML string. Returns the relative URL path.
 */
const generatePDF = async (htmlContent, documentId) => {
  ensureUploadDir();
  const filename = `doc_${documentId}_${uuidv4().slice(0, 8)}.pdf`;
  const filepath = path.join(UPLOADS_DIR, filename);

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    await page.pdf({
      path: filepath,
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
    });
    return `/uploads/pdfs/${filename}`;
  } finally {
    if (browser) await browser.close();
  }
};

module.exports = { populateTemplate, generatePDF };
