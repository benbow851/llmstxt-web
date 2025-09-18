const express = require('express');
const cors = require('cors');
const path = require('path');
const { URL } = require('url');
const cheerio = require('cheerio');
const picomatch = require('picomatch');
const { request } = require('undici');
const Sitemapper = require('sitemapper');
const TurndownService = require('turndown');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize sitemapper
const sitemap = new Sitemapper();

// Sitemap detection paths
const sitemapPaths = [
    '/sitemap.xml',
    '/sitemap_index.xml',
    '/sitemap.php',
    '/sitemap.asp',
    '/sitemaps.xml',
    '/sitemap/',
    '/wp-sitemap.xml'
];

// Helper functions from the original llmstxt tool
async function fetchHtml(url) {
  try {
    const { body } = await request(url);
    const rawHtml = await body.text();
    return rawHtml;
  } catch (error) {
    console.error('Error fetching HTML:', error.message);
    return null;
  }
}

async function getTitle(html) {
  try {
    const $ = cheerio.load(html);
    return $('head > title').text().trim();
  } catch (error) {
    console.error('Error getting title:', error.message);
    return null;
  }
}

async function getDescription(html) {
  try {
    const $ = cheerio.load(html);

    // Check for <meta name="description">
    let description = $('head > meta[name="description"]').attr('content');

    // Fallback to <meta property="og:description">
    if (!description) {
      description = $('head > meta[property="og:description"]').attr('content');
    }

    // Fallback to <meta name="twitter:description">
    if (!description) {
      description = $('head > meta[name="twitter:description"]').attr('content');
    }

    return description;
  } catch (error) {
    console.error('Error getting description:', error.message);
    return null;
  }
}

// Check if URL is already a sitemap
function isSitemapUrl(url) {
  const sitemapPatterns = [
    /sitemap\.xml$/i,
    /sitemap_index\.xml$/i,
    /sitemap\.php$/i,
    /sitemap\.asp$/i,
    /sitemaps\.xml$/i,
    /wp-sitemap\.xml$/i
  ];
  
  return sitemapPatterns.some(pattern => pattern.test(url));
}

// Find sitemap automatically with better error handling
async function findSitemap(websiteUrl) {
  try {
    // Ensure URL has protocol
    if (!websiteUrl.startsWith('http://') && !websiteUrl.startsWith('https://')) {
      websiteUrl = 'https://' + websiteUrl;
    }

    const baseUrl = new URL(websiteUrl).origin;
    console.log('Looking for sitemap for:', baseUrl);
    
    // Try each sitemap path
    for (const path of sitemapPaths) {
      const sitemapUrl = baseUrl + path;
      console.log('Trying sitemap:', sitemapUrl);
      
      try {
        const response = await request(sitemapUrl, { 
          method: 'HEAD',
          timeout: 5000
        });
        
        if (response.statusCode === 200) {
          console.log('Found sitemap:', sitemapUrl);
          return sitemapUrl;
        }
      } catch (error) {
        console.log('Failed to access:', sitemapUrl, error.message);
        // Continue to next path
        continue;
      }
    }
    
    // If no sitemap found, try to find sitemap links in robots.txt
    try {
      const robotsUrl = baseUrl + '/robots.txt';
      console.log('Checking robots.txt:', robotsUrl);
      
      const response = await request(robotsUrl, { timeout: 5000 });
      if (response.statusCode === 200) {
        const robotsText = await response.body.text();
        const sitemapMatches = robotsText.match(/Sitemap:\s*(.+)/gi);
        
        if (sitemapMatches && sitemapMatches.length > 0) {
          const sitemapUrl = sitemapMatches[0].replace(/Sitemap:\s*/i, '').trim();
          console.log('Found sitemap in robots.txt:', sitemapUrl);
          return sitemapUrl;
        }
      }
    } catch (error) {
      console.log('Failed to check robots.txt:', error.message);
    }
    
    console.log('No sitemap found for:', baseUrl);
    return null;
  } catch (error) {
    console.error('Error finding sitemap:', error);
    return null;
  }
}

// Enhanced function to fetch all URLs from sitemap (including sitemap indices)
async function fetchAllUrlsFromSitemap(sitemapUrl) {
  try {
    console.log('Fetching URLs from sitemap:', sitemapUrl);
    
    // First, try to get the sitemap content
    const response = await request(sitemapUrl, { timeout: 10000 });
    if (response.statusCode !== 200) {
      throw new Error(`Failed to fetch sitemap: ${response.statusCode}`);
    }
    
    const sitemapContent = await response.body.text();
    const $ = cheerio.load(sitemapContent, { xmlMode: true });
    
    // Check if this is a sitemap index (contains <sitemap> elements)
    const sitemapElements = $('sitemap');
    if (sitemapElements.length > 0) {
      console.log('Found sitemap index with', sitemapElements.length, 'sub-sitemaps');
      
      const allUrls = [];
      
      // Process each sub-sitemap
      for (let i = 0; i < sitemapElements.length; i++) {
        const sitemapElement = sitemapElements.eq(i);
        const subSitemapUrl = sitemapElement.find('loc').text().trim();
        
        if (subSitemapUrl) {
          console.log('Processing sub-sitemap:', subSitemapUrl);
          
          try {
            // Fetch URLs from this sub-sitemap
            const subUrls = await fetchUrlsFromSingleSitemap(subSitemapUrl);
            allUrls.push(...subUrls);
            console.log('Found', subUrls.length, 'URLs in sub-sitemap');
          } catch (error) {
            console.error('Error processing sub-sitemap:', subSitemapUrl, error.message);
            // Continue with other sub-sitemaps
          }
        }
      }
      
      console.log('Total URLs found from all sub-sitemaps:', allUrls.length);
      return allUrls;
    } else {
      // This is a regular sitemap, not an index
      console.log('Processing regular sitemap');
      return await fetchUrlsFromSingleSitemap(sitemapUrl);
    }
    
  } catch (error) {
    console.error('Error fetching URLs from sitemap:', error);
    throw error;
  }
}

// Fetch URLs from a single sitemap
async function fetchUrlsFromSingleSitemap(sitemapUrl) {
  try {
    const response = await request(sitemapUrl, { timeout: 10000 });
    if (response.statusCode !== 200) {
      throw new Error(`Failed to fetch sitemap: ${response.statusCode}`);
    }
    
    const sitemapContent = await response.body.text();
    const $ = cheerio.load(sitemapContent, { xmlMode: true });
    
    const urls = [];
    
    // Look for <url> elements
    $('url').each((index, element) => {
      const urlElement = $(element);
      const loc = urlElement.find('loc').text().trim();
      if (loc) {
        urls.push(loc);
      }
    });
    
    return urls;
  } catch (error) {
    console.error('Error fetching URLs from single sitemap:', error);
    throw error;
  }
}

function parseSubstitutionCommand(command) {
  const match = command.match(/^s\/(.*?)\/(.*?)\/([gimsuy]*)$/);

  if (match) {
    const pattern = match[1];
    const replacement = match[2];
    const flags = match[3] || '';
    return { pattern: new RegExp(pattern, flags), replacement };
  } else {
    throw new Error('Invalid substitution command format');
  }
}

function parseSection(uri) {
  try {
    const url = new URL(uri);
    const segments = url.pathname.split('/').filter(Boolean);
    return segments[0] || 'ROOT';
  } catch (error) {
    return 'ROOT';
  }
}

function substituteTitle(title, command) {
  if (!command || command.length < 1 || !command.startsWith('s/')) {
    return title;
  }

  const { pattern, replacement } = parseSubstitutionCommand(command);
  return title.replace(pattern, replacement);
}

function capitalizeString(str) {
  if (!str || typeof str !== 'string') {
    return '';
  }
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function cleanTitle(title) {
  if (!title) return '';
  return title.replace(/^\|\s*/, '').trim();
}

async function processInBatches(items, processor, concurrency = 5) {
  const results = [];
  const totalItems = items.length;

  for (let i = 0; i < totalItems; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchPromises = batch.map(async (item, index) => {
      const result = await processor(item, i + index);
      return result;
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  return results.filter(Boolean);
}

// API endpoint to detect sitemap
app.post('/api/detect-sitemap', async (req, res) => {
  try {
    const { websiteUrl } = req.body;
    
    if (!websiteUrl) {
      return res.status(400).json({ error: 'Website URL is required' });
    }

    const sitemapUrl = await findSitemap(websiteUrl);
    
    res.json({
      success: true,
      sitemapUrl: sitemapUrl,
      found: !!sitemapUrl
    });

  } catch (error) {
    console.error('Error detecting sitemap:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Extract domain from any URL (website or sitemap)
function extractDomain(url) {
  try {
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    const urlObj = new URL(url);
    return `${urlObj.protocol}//${urlObj.hostname}`;
  } catch (error) {
    console.error('Error extracting domain:', error);
    return null;
  }
}

// API endpoint to generate llms.txt
app.post('/api/generate', async (req, res) => {
  try {
    const {
      sitemapUrl,
      title,
      description,
      replaceTitle = [],
      concurrency = 5,
      fullContent = false,
      maxPages = null
    } = req.body;

    if (!sitemapUrl) {
      return res.status(400).json({ error: 'Sitemap URL is required' });
    }

    // Extract domain from input URL
    const domain = extractDomain(sitemapUrl);
    if (!domain) {
      return res.status(400).json({ error: 'Invalid URL provided' });
    }

    console.log('Extracted domain:', domain);

    let finalSitemapUrl = sitemapUrl;

    // If it's not a sitemap URL, try to find one
    if (!isSitemapUrl(sitemapUrl)) {
      console.log('Not a sitemap URL, trying to find sitemap...');
      const foundSitemap = await findSitemap(sitemapUrl);
      if (foundSitemap) {
        finalSitemapUrl = foundSitemap;
        console.log('Using found sitemap:', finalSitemapUrl);
      } else {
        return res.status(400).json({ 
          error: 'No sitemap found. Please provide a direct sitemap URL or ensure your website has a sitemap.xml file.' 
        });
      }
    }

    console.log('Processing sitemap:', finalSitemapUrl);
    const sections = {};

    // Fetch homepage content from domain root
    console.log('Fetching homepage content from:', domain);
    const homepageHtml = await fetchHtml(domain);
    let homepageTitle = 'Documentation';
    let homepageDescription = 'Generated documentation';
    
    if (homepageHtml) {
      homepageTitle = await getTitle(homepageHtml) || 'Documentation';
      homepageDescription = await getDescription(homepageHtml) || 'Generated documentation';
      console.log('Homepage title:', homepageTitle);
      console.log('Homepage description:', homepageDescription);
    } else {
      console.log('Could not fetch homepage content, using fallback');
    }

    // Fetch all URLs from sitemap (including sitemap indices)
    const allUrls = await fetchAllUrlsFromSitemap(finalSitemapUrl);
    console.log('Total URLs found:', allUrls.length);

    if (allUrls.length === 0) {
      return res.status(400).json({ 
        error: 'No URLs found in sitemap. The sitemap might be empty or inaccessible.' 
      });
    }

    // Apply max pages limit if specified
    let urlsToProcess = allUrls;
    if (maxPages && maxPages > 0) {
      urlsToProcess = allUrls.slice(0, maxPages);
      console.log(`Limited to first ${maxPages} pages (${urlsToProcess.length} URLs)`);
    }

    console.log('URLs to process:', urlsToProcess.length);

    // Process URLs
    const processUrl = async (url, index) => {
      // Fetch HTML
      const html = await fetchHtml(url);
      if (!html) {
        return null;
      }

      // Get title
      let pageTitle = await getTitle(html);
      if (!pageTitle) {
        return null;
      }

      // Apply title replacements
      for (const command of replaceTitle) {
        pageTitle = substituteTitle(pageTitle, command);
      }
      pageTitle = cleanTitle(pageTitle);

      // Get description
      const pageDescription = await getDescription(html);

      // Get section
      const section = parseSection(url);

      let result = { title: pageTitle, url, description: pageDescription, section };

      // If full content is requested, get the full markdown content
      if (fullContent) {
        const turndownService = new TurndownService({
          codeBlockStyle: 'fenced',
          headingStyle: 'atx',
          bulletListMarker: '-',
          emDelimiter: '*',
          hr: '---',
        });

        const $ = cheerio.load(html);
        const mainHtml = 
          $('main').html() ||
          $('[role=main]').html() ||
          $('.content, #content, .post, .docs, .article').first().html() ||
          $('article').html() ||
          $('body').html() ||
          html;

        const markdown = turndownService.turndown(mainHtml);
        result.markdown = markdown;
      }

      return result;
    };

    // Process URLs in batches
    const results = await processInBatches(urlsToProcess, processUrl, concurrency);

    // Organize results into sections
    for (const result of results) {
      if (!result) continue;

      const { title, url, description, section, markdown } = result;

      if (!sections[section]) {
        sections[section] = [];
      }

      sections[section].push({ title, url, description, markdown });
    }

    // Generate output with new template structure
    let output = '';

    // Handle root section (homepage)
    const root = sections.ROOT || [];
    delete sections.ROOT;

    // 1. Start with homepage using # - format: # Company Name: Description
    // Use the homepage data we fetched from the domain root
    if (homepageDescription && homepageDescription.trim()) {
      output += `# ${homepageTitle}: ${homepageDescription}\n\n`;
    } else {
      output += `# ${homepageTitle}:\n\n`;
    }

    // 2. Add Sitemaps section using ##
    output += `## Sitemaps:\n\n`;
    output += `[XML Sitemap](${finalSitemapUrl}): Includes all crawlable and indexable pages.\n\n`;

    // 3. Add other sections
    for (const section in sections) {
      if (sections[section].length > 0) {
        output += `## ${capitalizeString(section)}:\n\n`;
        for (const page of sections[section]) {
          output += `- [${page.title}](${page.url})${page.description ? ': ' + page.description : ''}\n`;
        }
        output += '\n';
      }
    }

    // 4. Add root pages if any (after other sections)
    if (root.length > 0) {
      output += `## Homepage:\n\n`;
      for (const page of root) {
        output += `- [${page.title}](${page.url})${page.description ? ': ' + page.description : ''}\n`;
      }
      output += '\n';
    }

    res.json({
      success: true,
      content: output,
      sitemapUrl: finalSitemapUrl,
      stats: {
        totalUrls: allUrls.length,
        processedUrls: results.length,
        sections: Object.keys(sections).length + (root.length > 0 ? 1 : 0),
        maxPages: maxPages
      }
    });

  } catch (error) {
    console.error('Error generating llms.txt:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});