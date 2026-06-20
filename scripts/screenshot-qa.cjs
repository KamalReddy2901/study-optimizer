const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const SCREENS_DIR = path.join(__dirname, '..', 'screenshots');
fs.mkdirSync(SCREENS_DIR, { recursive: true });

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  });

  const page = await browser.newPage();

  // Set viewport to a nice desktop size
  await page.setViewport({ width: 1440, height: 900 });
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US' });

  const BASE = 'http://localhost:5173';

  // Wait for app to be ready
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 15000 });
  await new Promise(r => setTimeout(r, 1500)); // let fonts + animations settle

  // SCREEN 1: Landing page
  console.log('📸 Screenshot: Landing page...');
  await page.screenshot({
    path: path.join(SCREENS_DIR, '01-landing.png'),
    fullPage: true,
  });

  // SCREEN 2: Input page — click "Understand" mode card
  console.log('📸 Screenshot: Input page (understand mode)...');
  const modeCards = await page.$$('.mode-card');
  if (modeCards.length >= 1) {
    await modeCards[0].click();
    await page.waitForSelector('.input-page', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({
      path: path.join(SCREENS_DIR, '02-input-understand.png'),
      fullPage: true,
    });
  }

  // SCREEN 2b: Input page — exam mode
  console.log('📸 Screenshot: Input page (exam mode)...');
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 10000 });
  await new Promise(r => setTimeout(r, 800));
  const modeCards2 = await page.$$('.mode-card');
  if (modeCards2.length >= 2) {
    await modeCards2[1].click();
    await page.waitForSelector('.input-page', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({
      path: path.join(SCREENS_DIR, '03-input-exam.png'),
      fullPage: true,
    });
  }

  // SCREEN 3: Processing page — navigate to input, submit
  console.log('📸 Screenshot: Processing page...');
  // We need to enter a topic and click generate to reach processing
  // Navigate to input first
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 10000 });
  await new Promise(r => setTimeout(r, 800));
  const modeCards3 = await page.$$('.mode-card');
  if (modeCards3.length >= 1) {
    await modeCards3[0].click();
    await page.waitForSelector('.input-page', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 500));

    // Fill in topic
    const topicInput = await page.$('#topic');
    if (topicInput) {
      await topicInput.click();
      await topicInput.type('Machine Learning Fundamentals');
      await new Promise(r => setTimeout(r, 300));
    }

    // Click generate (even without files, to see the processing UI)
    const generateBtn = await page.$('.btn--primary.btn--lg');
    if (generateBtn) {
      await generateBtn.click();
      await page.waitForSelector('.processing-page', { timeout: 5000 }).catch(() => {
        console.log('  ⚠ Processing page selector not found, trying fallback...');
      });
      await new Promise(r => setTimeout(r, 1500));
      await page.screenshot({
        path: path.join(SCREENS_DIR, '04-processing.png'),
        fullPage: true,
      });
    }
  }

  // SCREEN 4: History panel (open from any non-landing page)
  console.log('📸 Screenshot: History panel...');
  try {
    // Try to navigate to input page first to get the topbar
    await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 10000 });
    await new Promise(r => setTimeout(r, 500));
    const mc = await page.$$('.mode-card');
    if (mc.length >= 1) {
      await mc[0].click();
      await page.waitForSelector('.input-page', { timeout: 5000 });
      await new Promise(r => setTimeout(r, 500));
    }

    const historyBtn = await page.$('[aria-label="History"]');
    if (historyBtn) {
      await historyBtn.click();
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({
        path: path.join(SCREENS_DIR, '05-history.png'),
        fullPage: false,
      });
    }
  } catch (e) {
    console.log('  ⚠ Could not capture history panel:', e.message);
  }

  // SCREEN 5: API Key modal
  console.log('📸 Screenshot: API Key modal...');
  try {
    const settingsBtn = await page.$('[aria-label="Settings"]');
    if (settingsBtn) {
      await settingsBtn.click();
      await new Promise(r => setTimeout(r, 600));
      await page.screenshot({
        path: path.join(SCREENS_DIR, '06-apikey.png'),
        fullPage: false,
      });
    }
  } catch (e) {
    console.log('  ⚠ Could not capture API key modal:', e.message);
  }

  // SCREEN 6: Landing — scroll down to see pipeline + features section
  console.log('📸 Screenshot: Landing (scroll down)...');
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 10000 });
  await new Promise(r => setTimeout(r, 800));
  await page.evaluate(() => {
    // Scroll to the pipeline section
    const pipeline = document.querySelector('.landing-pipeline');
    if (pipeline) pipeline.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({
    path: path.join(SCREENS_DIR, '07-landing-scroll.png'),
    fullPage: false,
  });

  console.log('\n✅ All screenshots saved to:', SCREENS_DIR);
  await browser.close();
})();
