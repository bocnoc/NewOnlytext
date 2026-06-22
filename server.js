const express = require('express');
const axios = require('axios');
const cors = require('cors');
const { JSDOM } = require('jsdom');
const { Readability } = require('@mozilla/readability');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/read', async (req, res) => {
    const targetUrl = req.query.url;
    if (!targetUrl) {
        return res.status(400).json({ error: 'Missing url parameter' });
    }

    try {
        // Fetch the HTML content
        const response = await axios.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5'
            },
            timeout: 15000 // 15 seconds timeout
        });

        // Parse with JSDOM
        // Passing the url option ensures relative URLs in the document become absolute
        const doc = new JSDOM(response.data, {
            url: targetUrl
        });

        // Remove scripts, stylesheets, and noscript tags before passing to Readability
        // This makes parsing faster and sometimes more accurate
        const document = doc.window.document;
        const elementsToRemove = document.querySelectorAll('script, style, noscript, link[rel="stylesheet"]');
        elementsToRemove.forEach(el => el.remove());

        // Extract content using Readability
        const reader = new Readability(document);
        const article = reader.parse();

        if (!article) {
             return res.status(500).json({ error: 'Could not parse article from this URL.' });
        }

        res.json({
            title: article.title,
            content: article.content,
            textContent: article.textContent,
            length: article.length,
            siteName: article.siteName,
            byline: article.byline,
            url: targetUrl
        });

    } catch (error) {
        console.error('Error fetching/parsing URL:', error.message);
        res.status(500).json({ error: 'Failed to fetch or parse the requested URL. It might be blocking access or invalid.' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
