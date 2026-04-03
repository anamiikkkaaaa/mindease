// controllers/helplineController.js
const axios = require('axios');
const cheerio = require('cheerio');

// In-memory cache so we don't scrape on every request
let helplineCache = null;
let lastScraped = null;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Hardcoded seed data — always available even if scrape fails
const SEED_HELPLINES = [
  { country: 'India', organization: 'iCall', phone: '9152987821', url: 'https://icallhelpline.org', crisis: true },
  { country: 'India', organization: 'Vandrevala Foundation', phone: '1860-2662-345', url: 'https://www.vandrevalafoundation.com', crisis: true },
  { country: 'India', organization: 'AASRA', phone: '91-22-27546669', url: 'http://www.aasra.info', crisis: true },
  { country: 'USA', organization: '988 Suicide & Crisis Lifeline', phone: '988', url: 'https://988lifeline.org', crisis: true },
  { country: 'USA', organization: 'Crisis Text Line', phone: 'Text HOME to 741741', url: 'https://www.crisistextline.org', crisis: true },
  { country: 'UK', organization: 'Samaritans', phone: '116 123', url: 'https://www.samaritans.org', crisis: true },
  { country: 'UK', organization: 'Mind', phone: '0300 123 3393', url: 'https://www.mind.org.uk', crisis: false },
  { country: 'Australia', organization: 'Lifeline', phone: '13 11 14', url: 'https://www.lifeline.org.au', crisis: true },
  { country: 'Australia', organization: 'Beyond Blue', phone: '1300 22 4636', url: 'https://www.beyondblue.org.au', crisis: false },
  { country: 'Canada', organization: 'Crisis Services Canada', phone: '1-833-456-4566', url: 'https://www.crisisservicescanada.ca', crisis: true },
  { country: 'Germany', organization: 'Telefonseelsorge', phone: '0800 111 0 111', url: 'https://www.telefonseelsorge.de', crisis: true },
  { country: 'France', organization: 'SOS Amitié', phone: '09 72 39 40 50', url: 'https://www.sos-amitie.com', crisis: true },
  { country: 'Japan', organization: 'Inochi no Denwa', phone: '0120-783-556', url: 'https://www.inochinodenwawa.or.jp', crisis: true },
  { country: 'Brazil', organization: 'CVV', phone: '188', url: 'https://www.cvv.org.br', crisis: true },
  { country: 'South Africa', organization: 'SADAG', phone: '0800 456 789', url: 'https://www.sadag.org', crisis: true },
  { country: 'New Zealand', organization: 'Lifeline NZ', phone: '0800 543 354', url: 'https://www.lifeline.org.nz', crisis: true },
  { country: 'Ireland', organization: 'Samaritans Ireland', phone: '116 123', url: 'https://www.samaritans.org/ireland', crisis: true },
  { country: 'Pakistan', organization: 'Umang', phone: '0317-4288665', url: 'https://umang.com.pk', crisis: true },
  { country: 'Bangladesh', organization: 'Kaan Pete Roi', phone: '01779-554391', url: 'https://kaanpeteroi.org', crisis: true },
  { country: 'Singapore', organization: 'SOS', phone: '1767', url: 'https://www.sos.org.sg', crisis: true },
];

// Attempt to scrape WHO's mental health atlas / findahelpline.com
const scrapeHelplines = async () => {
  try {
    const { data } = await axios.get('https://findahelpline.com', { timeout: 10000 });
    const $ = cheerio.load(data);
    const scraped = [];

    // findahelpline.com structure (may change — seed data is the safety net)
    $('[data-country]').each((_, el) => {
      const country = $(el).attr('data-country');
      const name = $(el).find('.org-name, h3, .name').first().text().trim();
      const phone = $(el).find('.phone, [href^="tel:"]').first().text().trim();
      const url = $(el).find('a[href^="http"]').first().attr('href') || '';
      if (country && name) {
        scraped.push({ country, organization: name, phone: phone || 'See website', url, crisis: true });
      }
    });

    return scraped.length > 10 ? scraped : SEED_HELPLINES;
  } catch {
    // Scrape failed — return seed data silently
    return SEED_HELPLINES;
  }
};

// GET /api/helplines  — optionally filter by ?country=India
const getHelplines = async (req, res) => {
  try {
    const now = Date.now();
    const cacheExpired = !lastScraped || now - lastScraped > CACHE_TTL_MS;

    if (!helplineCache || cacheExpired) {
      helplineCache = await scrapeHelplines();
      lastScraped = now;
    }

    let results = helplineCache;

    const { country, crisis } = req.query;
    if (country) {
      results = results.filter((h) =>
        h.country.toLowerCase().includes(country.toLowerCase())
      );
    }
    if (crisis === 'true') {
      results = results.filter((h) => h.crisis === true);
    }

    // Group by country for frontend display
    const grouped = results.reduce((acc, h) => {
      if (!acc[h.country]) acc[h.country] = [];
      acc[h.country].push(h);
      return acc;
    }, {});

    res.status(200).json({ success: true, total: results.length, grouped });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/helplines/countries — list of available countries
const getCountries = async (req, res) => {
  try {
    if (!helplineCache) helplineCache = SEED_HELPLINES;
    const countries = [...new Set(helplineCache.map((h) => h.country))].sort();
    res.status(200).json({ success: true, countries });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getHelplines, getCountries };
