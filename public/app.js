document.addEventListener('DOMContentLoaded', () => {
    const urlForm = document.getElementById('url-form');
    const urlInput = document.getElementById('url-input');
    const themeToggle = document.getElementById('theme-toggle');
    
    const welcomeMsg = document.getElementById('welcome-message');
    const loadingSpinner = document.getElementById('loading-spinner');
    const errorMsg = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    
    const articleContainer = document.getElementById('article-container');
    const articleTitle = document.getElementById('article-title');
    const articleMeta = document.getElementById('article-meta');
    const articleContent = document.getElementById('article-content');
    const homeLink = document.getElementById('home-link');

    if (homeLink) {
        homeLink.addEventListener('click', (e) => {
            e.preventDefault();
            urlInput.value = '';
            showState('welcome');
            history.pushState(null, '', '/');
        });
    }

    // Theme logic
    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.textContent = '☀️';
    }

    themeToggle.addEventListener('click', () => {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        if (isDark) {
            document.body.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            themeToggle.textContent = '🌙';
        } else {
            document.body.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            themeToggle.textContent = '☀️';
        }
    });

    urlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        let url = urlInput.value.trim();
        if (!url) return;

        // Determine if input is a search query or a direct URL
        // If it contains spaces or doesn't have a dot (and isn't localhost/http), it's a search
        const isSearch = url.includes(' ') || (!url.includes('.') && !url.startsWith('http') && !url.startsWith('localhost'));

        if (isSearch) {
            url = `https://search.brave.com/search?q=${encodeURIComponent(url)}`;
        } else {
            // Auto-add protocol if missing
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                url = 'https://' + url;
            }
        }

        urlInput.value = url;
        loadArticle(url);
        history.pushState({ url }, '', `?url=${encodeURIComponent(url)}`);
    });

    window.addEventListener('popstate', (event) => {
        const urlParams = new URLSearchParams(window.location.search);
        const url = urlParams.get('url');
        if (url) {
            urlInput.value = url;
            loadArticle(url);
        } else {
            showState('welcome');
            urlInput.value = '';
        }
    });

    const urlParams = new URLSearchParams(window.location.search);
    const initialUrl = urlParams.get('url');
    if (initialUrl) {
        urlInput.value = initialUrl;
        loadArticle(initialUrl);
    }

    function showState(state) {
        welcomeMsg.classList.add('hidden');
        loadingSpinner.classList.add('hidden');
        errorMsg.classList.add('hidden');
        articleContainer.classList.add('hidden');

        if (state === 'welcome') welcomeMsg.classList.remove('hidden');
        if (state === 'loading') loadingSpinner.classList.remove('hidden');
        if (state === 'error') errorMsg.classList.remove('hidden');
        if (state === 'article') articleContainer.classList.remove('hidden');
    }

    async function loadArticle(url) {
        showState('loading');
        
        try {
            const response = await fetch(`/api/read?url=${encodeURIComponent(url)}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Lỗi khi tải trang web.');
            }

            articleTitle.textContent = data.title || 'Không có tiêu đề';
            
            if (articleMeta) {
                articleMeta.style.display = 'none'; // Hide article metadata since we browse general websites now
            }
            
            articleContent.innerHTML = data.content || '<p>Không thể trích xuất nội dung trang web này.</p>';
            
            interceptLinks();

            showState('article');
            window.scrollTo(0, 0);

        } catch (error) {
            console.error(error);
            errorText.textContent = error.message;
            showState('error');
        }
    }

    function interceptLinks() {
        const links = articleContent.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetUrl = link.href;
                if (targetUrl && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://'))) {
                    urlInput.value = targetUrl;
                    loadArticle(targetUrl);
                    history.pushState({ url: targetUrl }, '', `?url=${encodeURIComponent(targetUrl)}`);
                }
            });
        });
    }
});
