const express = require('express');
const axios = require('axios');
const cors = require('cors');
const { JSDOM } = require('jsdom');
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

        const document = doc.window.document;

        // 1. Remove heavy, unsafe, or non-text elements
        const elementsToRemove = document.querySelectorAll(
            'script, style, link[rel="stylesheet"], noscript, iframe, video, audio, canvas, svg, embed, object, map, area, picture, source'
        );
        elementsToRemove.forEach(el => el.remove());

        // 2. Replace images with text placeholders
        const images = document.querySelectorAll('img');
        images.forEach(img => {
            const altText = img.getAttribute('alt') || '';
            const titleText = img.getAttribute('title') || '';
            const desc = altText || titleText;
            
            const placeholder = document.createElement('span');
            placeholder.className = 'text-image-placeholder';
            // Make the placeholder look slightly distinct
            placeholder.style.color = '#888';
            placeholder.style.fontStyle = 'italic';
            placeholder.style.fontSize = '0.9em';
            placeholder.textContent = desc ? ` [Ảnh: ${desc}] ` : ' [Ảnh] ';
            
            img.parentNode.replaceChild(placeholder, img);
        });

        // 3. Remove inline styles, classes, ids, and interactive attributes from ALL remaining elements
        const allElements = document.querySelectorAll('*');
        allElements.forEach(el => {
            el.removeAttribute('style');
            el.removeAttribute('class');
            el.removeAttribute('id');
            
            // Remove event handlers (onclick, onload, etc.)
            const attrs = Array.from(el.attributes);
            for (let attr of attrs) {
                if (attr.name.toLowerCase().startsWith('on')) {
                    el.removeAttribute(attr.name);
                }
            }
        });

        // 4. Convert relative links to absolute links
        // Because we extract innerHTML, relative links would otherwise be resolved against our proxy domain
        const links = document.querySelectorAll('a');
        links.forEach(a => {
            if (a.href) {
                if (a.href.startsWith('javascript:')) {
                    a.removeAttribute('href'); // Remove javascript links since we stripped JS
                } else {
                    a.setAttribute('href', a.href); // a.href gets the absolute URL from JSDOM
                }
            }
        });

        // 5. Extract body content
        const pageTitle = document.title || 'Trang web không có tiêu đề';
        const cleanBody = document.body.innerHTML;

        res.json({
            title: pageTitle,
            content: cleanBody,
            url: targetUrl
        });

    } catch (error) {
        console.error('Error fetching/parsing URL:', error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
        }
        res.status(500).json({ error: `Lỗi tải trang: ${error.message}. (Trang web có thể chặn IP hoặc link không tồn tại)` });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
