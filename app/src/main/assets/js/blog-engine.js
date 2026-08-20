/**
 * Webkar Studio - Dynamic Blog Engine
 * =============================================================================
 * Automatically renders Blog Listings, Category Pages, Subcategory Pages,
 * and Single Post Templates from the central `data/posts.js` repository.
 * 100% compatible with GitHub Pages & Android WebView.
 * =============================================================================
 */

(function(window) {
  'use strict';

  // Determine relative root prefix based on nesting depth of current page
  function getRootPrefix() {
    // If the page explicitly defined window.BLOG_ROOT_PREFIX, use it
    if (typeof window.BLOG_ROOT_PREFIX === 'string') {
      return window.BLOG_ROOT_PREFIX;
    }
    const path = window.location.pathname.replace(/\\/g, '/');
    if (path.includes('/blog/') || path.includes('/blog')) {
      const segments = path.split('/').filter(Boolean);
      const blogIndex = segments.indexOf('blog');
      if (blogIndex !== -1) {
        const depth = segments.length - 1 - blogIndex;
        if (depth === 0) return './';
        if (depth === 1) return '../';
        if (depth === 2) return '../../';
        if (depth >= 3) return '../../../';
      }
    }
    return './';
  }

  const rootPrefix = getRootPrefix();

  function resolvePath(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('//') || path.startsWith('data:')) {
      return path;
    }
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    return rootPrefix + cleanPath;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (e) {
      return dateStr;
    }
  }

  // Build a standard Blog Card HTML
  function renderBlogCardHtml(post) {
    const postUrl = resolvePath(`blog/post.html?slug=${encodeURIComponent(post.slug)}`);
    const catUrl = resolvePath(`blog/${post.categorySlug}/index.html`);
    const subcatUrl = resolvePath(`blog/${post.categorySlug}/${post.subcategorySlug}/index.html`);
    const imgUrl = resolvePath(post.featuredImage || 'images/hero-preview.webp');

    return `
      <article class="blog-card" data-category="${post.categorySlug}" data-subcategory="${post.subcategorySlug}">
        <a href="${postUrl}" class="blog-card-thumb-link" aria-label="${post.title}">
          <img src="${imgUrl}" alt="${post.title}" class="blog-card-thumb" loading="lazy" onerror="this.src='${resolvePath('images/hero-preview.webp')}'">
          <div class="blog-card-badge-group">
            <span class="blog-card-badge">${post.category}</span>
          </div>
        </a>
        <div class="blog-card-body">
          <div class="blog-card-meta">
            <span><i class="far fa-calendar-alt"></i> ${formatDate(post.date)}</span>
            <span>•</span>
            <span><i class="far fa-clock"></i> ${post.readingTime || '5 min'}</span>
          </div>
          <h3 class="blog-card-title">
            <a href="${postUrl}">${post.title}</a>
          </h3>
          <p class="blog-card-excerpt">${post.excerpt}</p>
          <div class="blog-card-footer">
            <a href="${subcatUrl}" style="font-size:0.78rem;color:var(--text-muted);text-decoration:none;">
              📁 ${post.subcategory}
            </a>
            <a href="${postUrl}" class="blog-read-more-link">
              वाचा <i class="fas fa-arrow-right"></i>
            </a>
          </div>
        </div>
      </article>
    `;
  }

  // ---------------------------------------------------------------------------
  // 1. Single Post Page Renderer (/blog/post.html?slug=...)
  // ---------------------------------------------------------------------------
  function initSinglePostPage() {
    if (!window.WebkarBlog) return;

    const urlParams = new URLSearchParams(window.location.search);
    let slug = urlParams.get('slug');

    if (!slug && window.WebkarBlog.posts.length > 0) {
      slug = window.WebkarBlog.posts[0].slug;
    }

    const post = window.WebkarBlog.getPostBySlug(slug);
    const container = document.getElementById('singlePostApp');

    if (!container) return;

    if (!post) {
      container.innerHTML = `
        <div class="container text-center" style="padding:160px 20px 80px;">
          <h1 style="font-size:2.2rem;margin-bottom:16px;">लेख सापडला नाही (Article Not Found)</h1>
          <p style="color:var(--text-muted);margin-bottom:24px;">तुम्ही शोधत असलेला लेख उपलब्ध नाही किंवा लिंक बदलली आहे.</p>
          <a href="${resolvePath('blog.html')}" class="btn btn-primary">
            <i class="fas fa-arrow-left"></i> सर्व ब्लॉग लेख पहा
          </a>
        </div>
      `;
      return;
    }

    // Dynamic SEO Updates
    document.title = `${post.title} | Webkar Studio Blog`;
    
    // Update or create Meta Description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = post.excerpt;

    // Canonical link
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    const fullCanonicalUrl = window.location.origin + window.location.pathname + `?slug=${post.slug}`;
    canonical.href = fullCanonicalUrl;

    // JSON-LD Schemas (Article + BreadcrumbList)
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": post.title,
      "description": post.excerpt,
      "image": resolvePath(post.featuredImage),
      "datePublished": post.date,
      "dateModified": post.modifiedDate || post.date,
      "author": {
        "@type": "Person",
        "name": post.author
      },
      "publisher": {
        "@type": "Organization",
        "name": "Webkar Studio",
        "logo": {
          "@type": "ImageObject",
          "url": resolvePath("images/hero-preview.webp")
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": fullCanonicalUrl
      }
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": resolvePath("index.html")
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Blog",
          "item": resolvePath("blog.html")
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": post.category,
          "item": resolvePath(`blog/${post.categorySlug}/index.html`)
        },
        {
          "@type": "ListItem",
          "position": 4,
          "name": post.subcategory,
          "item": resolvePath(`blog/${post.categorySlug}/${post.subcategorySlug}/index.html`)
        },
        {
          "@type": "ListItem",
          "position": 5,
          "name": post.title,
          "item": fullCanonicalUrl
        }
      ]
    };

    const schemaScript = document.createElement('script');
    schemaScript.type = 'application/ld+json';
    schemaScript.textContent = JSON.stringify([articleSchema, breadcrumbSchema]);
    document.head.appendChild(schemaScript);

    // Build URL Paths for UI
    const homeUrl = resolvePath('index.html');
    const blogHomeUrl = resolvePath('blog.html');
    const catUrl = resolvePath(`blog/${post.categorySlug}/index.html`);
    const subcatUrl = resolvePath(`blog/${post.categorySlug}/${post.subcategorySlug}/index.html`);
    const featuredImgUrl = resolvePath(post.featuredImage || 'images/hero-preview.webp');

    // Parse Content to generate Table of Contents
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = post.content;
    const headings = tempDiv.querySelectorAll('h2, h3');
    let tocHtml = '';

    headings.forEach((h, index) => {
      const headingId = `section-${index + 1}`;
      h.id = headingId;
      const isH3 = h.tagName.toLowerCase() === 'h3';
      tocHtml += `
        <li>
          <a href="#${headingId}" class="toc-link" style="${isH3 ? 'padding-left:18px;font-size:0.8rem;' : ''}">
            ${h.textContent}
          </a>
        </li>
      `;
    });

    const parsedContentHtml = tempDiv.innerHTML;

    // Tags HTML
    const tagsHtml = (post.tags || []).map(t => {
      return `<a href="${blogHomeUrl}?tag=${encodeURIComponent(t)}" class="tag-badge">#${t}</a>`;
    }).join(' ');

    // Prev / Next Posts
    const allPosts = window.WebkarBlog.getAllPosts();
    const currentIndex = allPosts.findIndex(p => p.id === post.id);
    const prevPost = currentIndex > 0 ? allPosts[currentIndex - 1] : null;
    const nextPost = currentIndex < allPosts.length - 1 ? allPosts[currentIndex + 1] : null;

    let prevNextHtml = '';
    if (prevPost || nextPost) {
      prevNextHtml = `
        <div class="prev-next-nav">
          ${prevPost ? `
            <a href="${resolvePath(`blog/post.html?slug=${prevPost.slug}`)}" class="nav-card">
              <span class="nav-label"><i class="fas fa-arrow-left"></i> मागील लेख</span>
              <span class="nav-title">${prevPost.title}</span>
            </a>
          ` : `<div></div>`}
          ${nextPost ? `
            <a href="${resolvePath(`blog/post.html?slug=${nextPost.slug}`)}" class="nav-card" style="text-align:right;">
              <span class="nav-label">पुढील लेख <i class="fas fa-arrow-right"></i></span>
              <span class="nav-title">${nextPost.title}</span>
            </a>
          ` : `<div></div>`}
        </div>
      `;
    }

    // Related Posts (3 items)
    const relatedPosts = window.WebkarBlog.getRelatedPosts(post, 3);
    const relatedCardsHtml = relatedPosts.map(p => renderBlogCardHtml(p)).join('');

    // Render Full Page Markup
    container.innerHTML = `
      <div class="container single-post-container">
        <!-- Breadcrumbs -->
        <nav class="blog-breadcrumbs" aria-label="Breadcrumb">
          <a href="${homeUrl}"><i class="fas fa-home"></i> होम</a>
          <span class="sep">/</span>
          <a href="${blogHomeUrl}">ब्लॉग</a>
          <span class="sep">/</span>
          <a href="${catUrl}">${post.category}</a>
          <span class="sep">/</span>
          <a href="${subcatUrl}">${post.subcategory}</a>
          <span class="sep">/</span>
          <span class="current">${post.title}</span>
        </nav>

        <!-- Post Header -->
        <header class="post-header-area">
          <div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px;">
            <a href="${catUrl}" class="cat-pill" style="font-size:0.8rem;padding:6px 14px;">${post.category}</a>
            <a href="${subcatUrl}" class="subcat-chip active">${post.subcategory}</a>
          </div>
          <h1 class="post-h1-title">${post.title}</h1>
          <div class="post-author-bar">
            <span>👤 <strong>${post.author}</strong> (${post.authorRole || 'Web Strategist'})</span>
            <span>📅 प्रकाशित: ${formatDate(post.date)}</span>
            ${post.modifiedDate ? `<span>🔄 अपडेट: ${formatDate(post.modifiedDate)}</span>` : ''}
            <span>⏱️ ${post.readingTime || '5 min read'}</span>
          </div>
        </header>

        <!-- Featured Media -->
        <div class="post-featured-media">
          <img src="${featuredImgUrl}" alt="${post.title}" onerror="this.src='${resolvePath('images/hero-preview.webp')}';">
        </div>

        <!-- 2-Column Grid (Content + Sticky Sidebar) -->
        <div class="post-layout-grid">
          <!-- Article Main Body -->
          <main class="article-main-body">
            <div class="article-content" id="articleBodyContent">
              ${parsedContentHtml}
            </div>

            <!-- Tags Cloud -->
            <div style="margin:36px 0;">
              <h4 style="font-size:0.95rem;font-weight:700;color:var(--text-muted);margin-bottom:12px;">🏷️ संबंधित टॅग्ज:</h4>
              <div class="tags-cloud-wrapper">
                ${tagsHtml}
              </div>
            </div>

            <!-- Social Sharing Bar -->
            <div class="social-share-bar">
              <span style="font-size:0.92rem;font-weight:700;color:var(--text-white);">
                <i class="fas fa-share-nodes" style="color:var(--primary);margin-right:6px;"></i> हा उपयुक्त लेख शेअर करा:
              </span>
              <div class="share-btn-group">
                <button class="share-btn whatsapp" onclick="WebkarBlogEngine.shareWhatsApp('${encodeURIComponent(post.title)}', '${encodeURIComponent(fullCanonicalUrl)}')" title="WhatsApp वर शेअर करा" aria-label="Share on WhatsApp">
                  <i class="fab fa-whatsapp"></i>
                </button>
                <button class="share-btn facebook" onclick="WebkarBlogEngine.shareFacebook('${encodeURIComponent(fullCanonicalUrl)}')" title="Facebook वर शेअर करा" aria-label="Share on Facebook">
                  <i class="fab fa-facebook-f"></i>
                </button>
                <button class="share-btn linkedin" onclick="WebkarBlogEngine.shareLinkedIn('${encodeURIComponent(fullCanonicalUrl)}')" title="LinkedIn वर शेअर करा" aria-label="Share on LinkedIn">
                  <i class="fab fa-linkedin-in"></i>
                </button>
                <button class="share-btn twitter" onclick="WebkarBlogEngine.shareTwitter('${encodeURIComponent(post.title)}', '${encodeURIComponent(fullCanonicalUrl)}')" title="X वर शेअर करा" aria-label="Share on X">
                  <i class="fab fa-x-twitter"></i>
                </button>
                <button class="share-btn copy" onclick="WebkarBlogEngine.copyLink('${fullCanonicalUrl}')" title="लिंक कॉपी करा" aria-label="Copy Link">
                  <i class="fas fa-link"></i>
                </button>
              </div>
            </div>

            <!-- Author Bio Card -->
            <div class="author-bio-card">
              <div class="author-bio-avatar">${post.author.charAt(0)}</div>
              <div>
                <h4 style="font-size:1.15rem;font-weight:800;color:var(--text-white);margin-bottom:4px;">${post.author}</h4>
                <p style="font-size:0.85rem;color:var(--primary);margin-bottom:8px;">${post.authorRole || 'Lead Web Consultant at Webkar Studio'}</p>
                <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.5;">
                  महाराष्ट्रातील लहान व मध्यम व्यवसायांना डिजिटल बनवून त्यांची विक्री आणि ब्रँड व्हॅल्यू वाढवण्यासाठी आम्ही काम करतो.
                </p>
              </div>
            </div>

            <!-- Prev / Next Navigation -->
            ${prevNextHtml}

            <!-- In-Article Conversion CTA -->
            <div class="blog-cta-box">
              <h3>तुमच्या व्यवसायासाठी अशीच हाय-कन्व्हर्टिंग वेबसाईट हवी आहे?</h3>
              <p>Webkar Studio सोबत फक्त ₹४,९९९ पासून सुरू होणाऱ्या पॅकेजेसमध्ये अवघ्या ३ ते ५ दिवसांत तुमची व्यावसायिक वेबसाईट लाईव्ह करा.</p>
              <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;">
                <button class="btn btn-whatsapp" onclick="window.openWhatsApp('नमस्कार Webkar Studio, मी &quot;${post.title}&quot; हा लेख वाचला आणि मला माझ्या व्यवसायासाठी वेबसाईट बनवायची आहे.')">
                  <i class="fab fa-whatsapp"></i> व्हॉट्सॲपवर मोफत चर्चा करा
                </button>
                <a href="${resolvePath('index.html#portfolio')}" class="btn btn-secondary">
                  16+ लाईव्ह डिझाइन्स पहा
                </a>
              </div>
            </div>
          </main>

          <!-- Sticky Sidebar (TOC + Fast Action) -->
          <aside class="post-sidebar-sticky">
            ${tocHtml ? `
              <div class="toc-card">
                <div class="toc-heading">
                  <i class="fas fa-list-ol text-gradient"></i> या लेखातील मुद्दे (TOC)
                </div>
                <ul class="toc-list">
                  ${tocHtml}
                </ul>
              </div>
            ` : ''}

            <!-- Free Demo Callout Card in Sidebar -->
            <div class="toc-card" style="background:linear-gradient(135deg, var(--bg-card) 0%, rgba(59,130,246,0.1) 100%);">
              <h4 style="font-size:1.1rem;font-weight:800;color:var(--text-white);margin-bottom:8px;">
                🚀 मोफत वेबसाईट डेमो मिळवा!
              </h4>
              <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:16px;">
                तुमच्या बिझनेसच्या गरजेनुसार कस्टम डिझाइन लेआउट आम्ही लगेच तयार करून दाखवू.
              </p>
              <button class="btn btn-primary btn-sm" style="width:100%;" onclick="window.openWhatsApp('नमस्कार Webkar Studio, मला माझ्या व्यवसायासाठी मोफत डेमो पाहायचा आहे.')">
                <i class="fab fa-whatsapp"></i> डेमो बुक करा
              </button>
            </div>
          </aside>
        </div>

        <!-- Related Posts Section -->
        ${relatedPosts.length > 0 ? `
          <div style="margin-top:70px;border-top:1px solid var(--border-color);padding-top:50px;">
            <div style="text-align:center;margin-bottom:36px;">
              <span class="badge-pill">अधिक वाचा</span>
              <h2 style="font-size:2rem;font-weight:900;margin-top:8px;">संबंधित लेख (Related Articles)</h2>
            </div>
            <div class="blog-grid">
              ${relatedCardsHtml}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    // Smooth scroll for TOC links
    document.querySelectorAll('.toc-link').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href').substring(1);
        const targetElement = document.getElementById(targetId);
        if (targetElement) {
          const navOffset = 90;
          const elementPosition = targetElement.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - navOffset;
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Category Hub Page Renderer (/blog/[category-slug]/index.html)
  // ---------------------------------------------------------------------------
  function initCategoryHubPage(categorySlug) {
    if (!window.WebkarBlog) return;

    const cat = window.WebkarBlog.getCategoryBySlug(categorySlug);
    const container = document.getElementById('categoryHubApp');
    if (!container) return;

    if (!cat) {
      container.innerHTML = `<div class="container" style="padding:140px 20px;"><h1>कॅटेगरी सापडली नाही</h1></div>`;
      return;
    }

    document.title = `${cat.name} (${cat.marathiName}) | Webkar Studio`;
    
    // Meta Description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = `${cat.seoIntro} ${cat.shortDesc}`;

    const homeUrl = resolvePath('index.html');
    const blogHomeUrl = resolvePath('blog.html');
    const matchingPosts = window.WebkarBlog.getPostsByCategory(categorySlug);

    // Subcategories cards
    const subcatsHtml = cat.subcategories.map(s => {
      const sUrl = resolvePath(`blog/${cat.slug}/${s.slug}/index.html`);
      const postCount = window.WebkarBlog.getPostsBySubcategory(cat.slug, s.slug).length;
      return `
        <a href="${sUrl}" class="subcat-showcase-card">
          <div class="icon-box"><i class="fas ${s.icon}"></i></div>
          <h4 style="font-size:1.15rem;font-weight:800;color:var(--text-white);margin-bottom:6px;">${s.name}</h4>
          <p style="font-size:0.84rem;color:var(--primary);font-weight:600;margin-bottom:8px;">${s.marathiName}</p>
          <p style="font-size:0.85rem;color:var(--text-muted);line-height:1.5;margin-bottom:14px;flex-grow:1;">${s.desc}</p>
          <div style="font-size:0.8rem;color:var(--text-muted);display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:10px;">
            <span>📚 ${postCount} लेख</span>
            <span style="color:var(--primary);font-weight:700;">पहा &rarr;</span>
          </div>
        </a>
      `;
    }).join('');

    // Posts Grid
    const postsGridHtml = matchingPosts.length > 0
      ? matchingPosts.map(p => renderBlogCardHtml(p)).join('')
      : `
        <div style="grid-column:1/-1;text-align:center;padding:60px 20px;background:var(--bg-card);border-radius:var(--radius-lg);border:1px solid var(--border-color);">
          <i class="fas fa-feather" style="font-size:2.5rem;color:var(--primary);margin-bottom:14px;"></i>
          <h3 style="font-size:1.4rem;">या कॅटेगरीमध्ये लवकरच नवीन लेख जोडले जातील!</h3>
          <p style="color:var(--text-muted);margin-bottom:20px;">नवीन लेख प्रकाशित करण्यासाठी <code>data/posts.js</code> मध्ये एक नवीन पोस्ट जोडा.</p>
        </div>
      `;

    // Other Categories
    const otherCats = window.WebkarBlog.categories.filter(c => c.slug !== categorySlug);
    const otherCatsHtml = otherCats.map(c => {
      const cUrl = resolvePath(`blog/${c.slug}/index.html`);
      return `
        <a href="${cUrl}" class="cat-pill">
          <i class="fas ${c.icon}"></i> ${c.name}
        </a>
      `;
    }).join('');

    container.innerHTML = `
      <div class="blog-hero">
        <div class="container text-center">
          <nav class="blog-breadcrumbs" style="justify-content:center;" aria-label="Breadcrumb">
            <a href="${homeUrl}"><i class="fas fa-home"></i> होम</a>
            <span class="sep">/</span>
            <a href="${blogHomeUrl}">ब्लॉग</a>
            <span class="sep">/</span>
            <span class="current">${cat.name}</span>
          </nav>
          <span class="badge-pill">कॅटेगरी हब</span>
          <h1 class="blog-hero-title">${cat.name}</h1>
          <p class="blog-hero-desc">${cat.seoIntro}</p>
        </div>
      </div>

      <div class="container" style="padding:60px 20px;">
        <!-- Subcategories Grid Section -->
        <div style="margin-bottom:60px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
            <h2 style="font-size:1.8rem;font-weight:900;">${cat.name} मधील उप-विभाग (Subcategories)</h2>
            <span style="color:var(--text-muted);font-size:0.9rem;">एकूण ${cat.subcategories.length} उप-विभाग</span>
          </div>
          <div class="category-cards-grid">
            ${subcatsHtml}
          </div>
        </div>

        <!-- Matching Posts Grid -->
        <div style="margin-bottom:60px;">
          <h2 style="font-size:1.8rem;font-weight:900;margin-bottom:24px;">या कॅटेगरीमधील सर्व लेख (${matchingPosts.length})</h2>
          <div class="blog-grid">
            ${postsGridHtml}
          </div>
        </div>

        <!-- Other Categories Navigation -->
        <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius-lg);padding:30px;text-align:center;margin-bottom:50px;">
          <h3 style="font-size:1.3rem;font-weight:800;margin-bottom:16px;">इतर मुख्य कॅटेगरीज एक्सप्लोर करा:</h3>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;">
            ${otherCatsHtml}
          </div>
        </div>

        <!-- High Converting CTA -->
        <div class="blog-cta-box">
          <h3>तुमच्या ${cat.marathiName} साठी आधुनिक वेबसाईट हवी आहे?</h3>
          <p>Webkar Studio च्या माध्यमातून तुमच्या व्यवसायाची विक्री वाढवणारी वेबसाईट अवघ्या ३ ते ५ दिवसांत सुरू करा.</p>
          <button class="btn btn-whatsapp" onclick="window.openWhatsApp('नमस्कार Webkar Studio, मला ${cat.name} बद्दल वेबसाईट बनवायची आहे.')">
            <i class="fab fa-whatsapp"></i> मोफत चर्चा करा
          </button>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // 3. Subcategory Page Renderer (/blog/[category-slug]/[subcat-slug]/index.html)
  // ---------------------------------------------------------------------------
  function initSubcategoryPage(categorySlug, subcategorySlug) {
    if (!window.WebkarBlog) return;

    const cat = window.WebkarBlog.getCategoryBySlug(categorySlug);
    const subcat = window.WebkarBlog.getSubcategoryBySlug(categorySlug, subcategorySlug);
    const container = document.getElementById('subcategoryApp');
    if (!container) return;

    if (!cat || !subcat) {
      container.innerHTML = `<div class="container" style="padding:140px 20px;"><h1>उप-कॅटेगरी सापडली नाही</h1></div>`;
      return;
    }

    document.title = `${subcat.name} (${subcat.marathiName}) | ${cat.name} | Webkar Studio`;

    const homeUrl = resolvePath('index.html');
    const blogHomeUrl = resolvePath('blog.html');
    const catUrl = resolvePath(`blog/${cat.slug}/index.html`);
    const matchingPosts = window.WebkarBlog.getPostsBySubcategory(categorySlug, subcategorySlug);

    // Sibling subcategories
    const siblingSubcats = cat.subcategories.map(s => {
      const sUrl = resolvePath(`blog/${cat.slug}/${s.slug}/index.html`);
      const isActive = s.slug === subcategorySlug ? 'active' : '';
      return `
        <a href="${sUrl}" class="subcat-chip ${isActive}">
          <i class="fas ${s.icon}"></i> ${s.name}
        </a>
      `;
    }).join('');

    const postsGridHtml = matchingPosts.length > 0
      ? matchingPosts.map(p => renderBlogCardHtml(p)).join('')
      : `
        <div style="grid-column:1/-1;text-align:center;padding:60px 20px;background:var(--bg-card);border-radius:var(--radius-lg);border:1px solid var(--border-color);">
          <i class="fas fa-book-open" style="font-size:2.5rem;color:var(--primary);margin-bottom:14px;"></i>
          <h3 style="font-size:1.4rem;">या उप-कॅटेगरीमध्ये लवकरच लेख जोडला जाईल!</h3>
          <p style="color:var(--text-muted);margin-bottom:20px;">नवीन लेख प्रकाशित करण्यासाठी फक्त <code>data/posts.js</code> मध्ये <code>subcategorySlug: "${subcategorySlug}"</code> देऊन नवीन ऑब्जेक्ट टाका.</p>
          <a href="${catUrl}" class="btn btn-secondary">
            <i class="fas fa-arrow-left"></i> ${cat.name} कडे परत जा
          </a>
        </div>
      `;

    container.innerHTML = `
      <div class="blog-hero">
        <div class="container text-center">
          <nav class="blog-breadcrumbs" style="justify-content:center;" aria-label="Breadcrumb">
            <a href="${homeUrl}"><i class="fas fa-home"></i> होम</a>
            <span class="sep">/</span>
            <a href="${blogHomeUrl}">ब्लॉग</a>
            <span class="sep">/</span>
            <a href="${catUrl}">${cat.name}</a>
            <span class="sep">/</span>
            <span class="current">${subcat.name}</span>
          </nav>
          <span class="badge-pill">${cat.name} &bull; सब-कॅटेगरी</span>
          <h1 class="blog-hero-title">${subcat.name}</h1>
          <p class="blog-hero-desc">${subcat.desc}</p>
        </div>
      </div>

      <div class="container" style="padding:50px 20px;">
        <!-- Sibling Subcategories Navigation Bar -->
        <div style="margin-bottom:40px;">
          <h4 style="font-size:0.95rem;color:var(--text-muted);margin-bottom:12px;">📁 ${cat.name} मधील सर्व उप-विभाग:</h4>
          <div class="subcategory-scroll-bar">
            ${siblingSubcats}
          </div>
        </div>

        <!-- Matching Posts Grid -->
        <div style="margin-bottom:60px;">
          <h2 style="font-size:1.8rem;font-weight:900;margin-bottom:24px;">उपलब्ध मार्गदर्शक लेख (${matchingPosts.length})</h2>
          <div class="blog-grid">
            ${postsGridHtml}
          </div>
        </div>

        <!-- High Converting CTA -->
        <div class="blog-cta-box">
          <h3>तुमच्या ${subcat.marathiName} साठी कस्टम वेबसाईट डिझाइन हवी आहे?</h3>
          <p>आमच्यासोबत काम करून तुमच्या व्यवसायाला डिजिटल बनवा आणि दररोज नवीन इन्क्वायरी मिळवा.</p>
          <button class="btn btn-whatsapp" onclick="window.openWhatsApp('नमस्कार Webkar Studio, मला ${subcat.name} बद्दल वेबसाईटची चौकशी करायची आहे.')">
            <i class="fab fa-whatsapp"></i> मोफत कन्सल्टेशन सुरू करा
          </button>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // 4. Main Blog Listing Page Renderer (/blog.html)
  // ---------------------------------------------------------------------------
  function initMainBlogListingPage() {
    if (!window.WebkarBlog) return;

    const container = document.getElementById('mainBlogListingApp');
    if (!container) return;

    const urlParams = new URLSearchParams(window.location.search);
    const initialTag = urlParams.get('tag');

    const homeUrl = resolvePath('index.html');
    const allPosts = window.WebkarBlog.getAllPosts();
    const featuredPosts = window.WebkarBlog.getFeaturedPosts();
    const allTags = window.WebkarBlog.getAllTags();

    // Categories nav pills
    const catPillsHtml = window.WebkarBlog.categories.map(c => {
      const cUrl = resolvePath(`blog/${c.slug}/index.html`);
      return `
        <a href="${cUrl}" class="cat-pill" data-category="${c.slug}">
          <i class="fas ${c.icon}"></i> ${c.name}
        </a>
      `;
    }).join('');

    // Tags Cloud
    const tagsCloudHtml = allTags.map(t => {
      const isActive = initialTag && initialTag.toLowerCase() === t.toLowerCase() ? 'active' : '';
      return `<button class="tag-badge ${isActive}" onclick="WebkarBlogEngine.filterByTag('${t}', this)">#${t}</button>`;
    }).join(' ');

    // Featured Hero Post
    let heroPostHtml = '';
    if (featuredPosts.length > 0) {
      const hero = featuredPosts[0];
      const heroUrl = resolvePath(`blog/post.html?slug=${hero.slug}`);
      const heroImgUrl = resolvePath(hero.featuredImage || 'images/hero-preview.webp');
      heroPostHtml = `
        <div class="featured-post-hero">
          <div class="hero-img-wrap">
            <a href="${heroUrl}">
              <img src="${heroImgUrl}" alt="${hero.title}" loading="lazy" onerror="this.src='${resolvePath('images/hero-preview.webp')}'">
            </a>
          </div>
          <div class="hero-content-wrap">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
              <span class="badge-pill" style="margin:0;">⭐ विशेष लेख (Featured)</span>
              <span style="font-size:0.8rem;color:var(--text-muted);">${hero.category}</span>
            </div>
            <h2 style="font-size:1.75rem;font-weight:900;line-height:1.3;margin-bottom:14px;">
              <a href="${heroUrl}" style="color:var(--text-white);text-decoration:none;">${hero.title}</a>
            </h2>
            <p style="color:var(--text-muted);font-size:0.95rem;line-height:1.6;margin-bottom:20px;">
              ${hero.excerpt}
            </p>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:0.85rem;color:var(--text-muted);">
                <span>👤 ${hero.author}</span> &bull; <span>⏱️ ${hero.readingTime}</span>
              </div>
              <a href="${heroUrl}" class="btn btn-primary btn-sm">
                संपूर्ण वाचा <i class="fas fa-arrow-right"></i>
              </a>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <!-- Blog Hero Header -->
      <div class="blog-hero">
        <div class="container text-center">
          <nav class="blog-breadcrumbs" style="justify-content:center;" aria-label="Breadcrumb">
            <a href="${homeUrl}"><i class="fas fa-home"></i> होम</a>
            <span class="sep">/</span>
            <span class="current">ब्लॉग व मार्गदर्शक</span>
          </nav>
          <span class="badge-pill">वेबसाइट ज्ञान व व्यवसाय वाढ</span>
          <h1 class="blog-hero-title">Webkar Studio <span class="text-gradient">ब्लॉग</span></h1>
          <p class="blog-hero-desc">
            महाराष्ट्रातील स्थानिक व्यवसायांसाठी वेबसाईट डिझाइन, खर्च, फीचर्स, लोकल एसईओ (Local SEO) आणि व्यवसाय वाढवण्याच्या सिद्ध पद्धती.
          </p>

          <!-- Search Input -->
          <div class="blog-search-wrapper">
            <i class="fas fa-search blog-search-icon"></i>
            <input type="text" id="blogSearchInput" class="blog-search-input" placeholder="कोणताही विषय किंवा कीवर्ड शोधा (उदा. WhatsApp Button, Gym, Local SEO)...">
          </div>
        </div>
      </div>

      <div class="container" style="padding:50px 20px;">
        <!-- Category Filter Pills -->
        <div class="blog-filter-bar">
          <div style="text-align:center;">
            <span style="font-size:0.85rem;font-weight:700;color:var(--text-muted);margin-bottom:10px;display:block;">
              📂 मुख्य ५ कॅटेगरीज निवडा:
            </span>
            <div class="category-nav-pills">
              <button class="cat-pill active" onclick="WebkarBlogEngine.filterByCategory('all', this)">
                <i class="fas fa-border-all"></i> सर्व लेख (${allPosts.length})
              </button>
              ${catPillsHtml}
            </div>
          </div>

          <!-- Tags Cloud -->
          <div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;padding-top:10px;">
            <span style="font-size:0.8rem;color:var(--text-muted);font-weight:700;">टॅग्ज:</span>
            ${tagsCloudHtml}
          </div>
        </div>

        <!-- Featured Post Hero -->
        ${heroPostHtml}

        <!-- Articles Grid Header & Live Counter -->
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
          <h2 style="font-size:1.8rem;font-weight:900;" id="articlesGridTitle">सर्व ताज्या पोस्ट्स (Latest Articles)</h2>
          <span id="resultsCountBadge" style="font-size:0.88rem;color:var(--primary);font-weight:700;background:rgba(59,130,246,0.1);padding:4px 14px;border-radius:20px;border:1px solid rgba(59,130,246,0.2);">
            ${allPosts.length} लेख उपलब्ध
          </span>
        </div>

        <!-- Main Articles Grid -->
        <div class="blog-grid" id="mainBlogCardsGrid">
          ${allPosts.map(p => renderBlogCardHtml(p)).join('')}
        </div>

        <!-- No Results Fallback -->
        <div id="noResultsState" style="display:none;text-align:center;padding:60px 20px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius-lg);margin-top:20px;">
          <i class="fas fa-search" style="font-size:2.5rem;color:var(--text-muted);margin-bottom:14px;"></i>
          <h3 style="font-size:1.4rem;font-weight:800;margin-bottom:8px;">कोणताही लेख सापडला नाही (No articles found)</h3>
          <p style="color:var(--text-muted);margin-bottom:20px;">कृपया दुसरा कीवर्ड टाकून पहा किंवा सर्व लेख पाहण्यासाठी फिल्टर रीसेट करा.</p>
          <button class="btn btn-secondary btn-sm" onclick="WebkarBlogEngine.resetFilters()">
            <i class="fas fa-rotate-left"></i> सर्व लेख दाखवा
          </button>
        </div>

        <!-- Bottom CTA -->
        <div class="blog-cta-box" style="margin-top:80px;">
          <h3>तुमच्या व्यवसायाची वेबसाईट आजच सुरू करा!</h3>
          <p>Webkar Studio च्या तज्ज्ञ टीमसोबत थेट संपर्क साधा आणि मोफत कन्सल्टेशन मिळवा.</p>
          <button class="btn btn-whatsapp" onclick="window.openWhatsApp('नमस्कार Webkar Studio, मला नवीन वेबसाईट सुरू करायची आहे.')">
            <i class="fab fa-whatsapp"></i> WhatsApp वर चॅट करा
          </button>
        </div>
      </div>
    `;

    // Setup Live Search Listener
    const searchInput = document.getElementById('blogSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', function(e) {
        WebkarBlogEngine.handleSearch(e.target.value);
      });
    }

    if (initialTag) {
      WebkarBlogEngine.filterByTag(initialTag);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Global Blog Engine Methods
  // ---------------------------------------------------------------------------
  window.WebkarBlogEngine = {
    initSinglePost: initSinglePostPage,
    initCategoryHub: initCategoryHubPage,
    initSubcategory: initSubcategoryPage,
    initMainBlogListing: initMainBlogListingPage,

    handleSearch: function(query) {
      const filtered = window.WebkarBlog.searchPosts(query);
      this.renderGridResults(filtered, query ? `"${query}" साठी शोध परिणाम` : 'सर्व ताज्या पोस्ट्स');
    },

    filterByCategory: function(catSlug, btnEl) {
      if (btnEl) {
        document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
        btnEl.classList.add('active');
      }
      if (catSlug === 'all') {
        this.renderGridResults(window.WebkarBlog.getAllPosts(), 'सर्व ताज्या पोस्ट्स');
      } else {
        const posts = window.WebkarBlog.getPostsByCategory(catSlug);
        const cat = window.WebkarBlog.getCategoryBySlug(catSlug);
        this.renderGridResults(posts, cat ? `${cat.name} मधील लेख` : 'फिल्टर केलेले लेख');
      }
    },

    filterByTag: function(tag, btnEl) {
      document.querySelectorAll('.tag-badge').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      const posts = window.WebkarBlog.getPostsByTag(tag);
      this.renderGridResults(posts, `#${tag} टॅग असलेले लेख`);
    },

    resetFilters: function() {
      const input = document.getElementById('blogSearchInput');
      if (input) input.value = '';
      document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
      const allPill = document.querySelector('.cat-pill[data-category="all"]');
      if (allPill) allPill.classList.add('active');
      document.querySelectorAll('.tag-badge').forEach(b => b.classList.remove('active'));
      this.renderGridResults(window.WebkarBlog.getAllPosts(), 'सर्व ताज्या पोस्ट्स');
    },

    renderGridResults: function(posts, titleText) {
      const grid = document.getElementById('mainBlogCardsGrid');
      const noResults = document.getElementById('noResultsState');
      const countBadge = document.getElementById('resultsCountBadge');
      const titleEl = document.getElementById('articlesGridTitle');

      if (titleEl && titleText) titleEl.textContent = titleText;
      if (countBadge) countBadge.textContent = `${posts.length} लेख उपलब्ध`;

      if (!grid) return;

      if (posts.length === 0) {
        grid.style.display = 'none';
        if (noResults) noResults.style.display = 'block';
      } else {
        grid.style.display = 'grid';
        if (noResults) noResults.style.display = 'none';
        grid.innerHTML = posts.map(p => renderBlogCardHtml(p)).join('');
      }
    },

    // Social Sharing Handlers
    shareWhatsApp: function(title, url) {
      const shareUrl = `https://api.whatsapp.com/send?text=${title}%20${url}`;
      window.open(shareUrl, '_blank');
    },

    shareFacebook: function(url) {
      const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
      window.open(shareUrl, '_blank', 'width=600,height=400');
    },

    shareLinkedIn: function(url) {
      const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
      window.open(shareUrl, '_blank', 'width=600,height=500');
    },

    shareTwitter: function(title, url) {
      const shareUrl = `https://twitter.com/intent/tweet?text=${title}&url=${url}`;
      window.open(shareUrl, '_blank', 'width=600,height=400');
    },

    copyLink: function(url) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
          if (typeof window.showToast === 'function') {
            window.showToast('✅ लिंक क्लिपबोर्डवर कॉपी झाली!');
          } else {
            alert('लिंक कॉपी झाली!');
          }
        });
      } else {
        const temp = document.createElement('input');
        temp.value = url;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        if (typeof window.showToast === 'function') {
          window.showToast('✅ लिंक क्लिपबोर्डवर कॉपी झाली!');
        } else {
          alert('लिंक कॉपी झाली!');
        }
      }
    }
  };

})(typeof window !== 'undefined' ? window : this);
