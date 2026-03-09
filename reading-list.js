class ReadingListApp {
    constructor() {
        this.articles = this.loadArticles();
        this.filteredArticles = [...this.articles];
        this.currentView = 'list';
        this.categoryColors = {
            'Technologie': '#3b82f6',
            'Design': '#ec4899',
            'Business': '#8b5cf6',
            'Science': '#10b981',
            'Culture': '#f59e0b',
            'Éducation': '#06b6d4',
            'Santé': '#ef4444',
            'Autre': '#6b7280'
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateStats();
        this.updateTagFilter();
        this.renderArticles();
    }

    setupEventListeners() {
        document.getElementById('addArticleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addArticle();
        });

        document.getElementById('editArticleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEdit();
        });

        document.getElementById('searchInput').addEventListener('input', () => {
            this.applyFilters();
        });

        document.getElementById('statusFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('tagFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('sortBy').addEventListener('change', () => {
            this.applyFilters();
        });
    }

    loadArticles() {
        const stored = localStorage.getItem('readingList');
        return stored ? JSON.parse(stored) : [];
    }

    saveArticles() {
        localStorage.setItem('readingList', JSON.stringify(this.articles));
    }

    addArticle() {
        const article = {
            id: Date.now().toString(),
            url: document.getElementById('articleUrl').value,
            title: document.getElementById('articleTitle').value,
            description: document.getElementById('articleDescription').value,
            category: document.getElementById('articleCategory').value,
            tags: this.parseTags(document.getElementById('articleTags').value),
            notes: document.getElementById('articleNotes').value,
            status: 'toRead',
            dateAdded: new Date().toISOString(),
            dateRead: null
        };

        this.articles.unshift(article);
        this.saveArticles();
        this.updateStats();
        this.updateTagFilter();
        this.applyFilters();

        document.getElementById('addArticleForm').reset();
        this.closeAddModal();

        this.showNotification('Article ajouté avec succès!');
    }

    exportData() {
        const json = JSON.stringify(this.articles, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const date = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `liste-de-lecture-${date}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('Export téléchargé !');
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                if (!Array.isArray(imported)) throw new Error();

                const existing = new Set(this.articles.map(a => a.id));
                const newArticles = imported.filter(a => !existing.has(a.id));

                this.articles = [...newArticles, ...this.articles];
                this.saveArticles();
                this.updateStats();
                this.updateTagFilter();
                this.applyFilters();
                this.showNotification(`${newArticles.length} article(s) importé(s) !`);
            } catch {
                this.showNotification('Fichier invalide.', true);
            }
            event.target.value = '';
        };
        reader.readAsText(file);
    }

    openAddModal() {
        document.getElementById('addModal').classList.add('active');
        setTimeout(() => {
            document.getElementById('articleUrl').focus();
        }, 100);
    }

    closeAddModal() {
        document.getElementById('addModal').classList.remove('active');
        document.getElementById('addArticleForm').reset();
    }

    parseTags(tagsString) {
        return tagsString
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0);
    }

    deleteArticle(id) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cet article?')) {
            this.articles = this.articles.filter(article => article.id !== id);
            this.saveArticles();
            this.updateStats();
            this.updateTagFilter();
            this.applyFilters();
            this.showNotification('Article supprimé');
        }
    }

    toggleStatus(id) {
        const article = this.articles.find(a => a.id === id);
        if (article) {
            article.status = article.status === 'toRead' ? 'read' : 'toRead';
            article.dateRead = article.status === 'read' ? new Date().toISOString() : null;
            this.saveArticles();
            this.updateStats();
            this.applyFilters();
        }
    }

    openEditModal(id) {
        const article = this.articles.find(a => a.id === id);
        if (article) {
            document.getElementById('editArticleId').value = article.id;
            document.getElementById('editArticleUrl').value = article.url;
            document.getElementById('editArticleTitle').value = article.title;
            document.getElementById('editArticleDescription').value = article.description || '';
            document.getElementById('editArticleCategory').value = article.category || 'Autre';
            document.getElementById('editArticleTags').value = article.tags.join(', ');
            document.getElementById('editArticleNotes').value = article.notes || '';

            document.getElementById('editModal').classList.add('active');
            setTimeout(() => {
                document.getElementById('editArticleUrl').focus();
            }, 100);
        }
    }

    saveEdit() {
        const id = document.getElementById('editArticleId').value;
        const article = this.articles.find(a => a.id === id);

        if (article) {
            article.url = document.getElementById('editArticleUrl').value;
            article.title = document.getElementById('editArticleTitle').value;
            article.description = document.getElementById('editArticleDescription').value;
            article.category = document.getElementById('editArticleCategory').value;
            article.tags = this.parseTags(document.getElementById('editArticleTags').value);
            article.notes = document.getElementById('editArticleNotes').value;

            this.saveArticles();
            this.updateTagFilter();
            this.applyFilters();
            this.closeEditModal();
            this.showNotification('Article modifié avec succès!');
        }
    }

    closeEditModal() {
        document.getElementById('editModal').classList.remove('active');
    }

    applyFilters() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const statusFilter = document.getElementById('statusFilter').value;
        const tagFilter = document.getElementById('tagFilter').value;
        const sortBy = document.getElementById('sortBy').value;

        this.filteredArticles = this.articles.filter(article => {
            const matchesSearch =
                article.title.toLowerCase().includes(searchTerm) ||
                (article.description || '').toLowerCase().includes(searchTerm) ||
                (article.category || '').toLowerCase().includes(searchTerm) ||
                article.tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
                (article.notes || '').toLowerCase().includes(searchTerm);

            const matchesStatus = statusFilter === 'all' || article.status === statusFilter;

            const matchesTag = tagFilter === 'all' || article.tags.includes(tagFilter);

            return matchesSearch && matchesStatus && matchesTag;
        });

        // Sort articles
        this.filteredArticles.sort((a, b) => {
            switch (sortBy) {
                case 'dateAdded':
                    return new Date(b.dateAdded) - new Date(a.dateAdded);
                case 'dateAddedOld':
                    return new Date(a.dateAdded) - new Date(b.dateAdded);
                case 'title':
                    return a.title.localeCompare(b.title);
                case 'titleDesc':
                    return b.title.localeCompare(a.title);
                default:
                    return 0;
            }
        });

        this.renderArticles();
    }

    updateStats() {
        const total = this.articles.length;
        const toRead = this.articles.filter(a => a.status === 'toRead').length;
        const read = this.articles.filter(a => a.status === 'read').length;

        document.getElementById('totalCount').textContent = total;
        document.getElementById('toReadCount').textContent = toRead;
        document.getElementById('readCount').textContent = read;
    }

    updateTagFilter() {
        const allTags = new Set();
        this.articles.forEach(article => {
            article.tags.forEach(tag => allTags.add(tag));
        });

        const tagFilter = document.getElementById('tagFilter');
        const currentValue = tagFilter.value;

        tagFilter.innerHTML = '<option value="all">Toutes les catégories</option>';

        Array.from(allTags).sort().forEach(tag => {
            const option = document.createElement('option');
            option.value = tag;
            option.textContent = tag;
            tagFilter.appendChild(option);
        });

        if (allTags.has(currentValue)) {
            tagFilter.value = currentValue;
        }
    }

    changeView(view) {
        this.currentView = view;

        // Update active button
        document.querySelectorAll('.view-toggle').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });

        this.renderArticles();
    }

    renderArticles() {
        const container = document.getElementById('articlesList');
        document.getElementById('displayedCount').textContent = this.filteredArticles.length;

        // Update container classes
        container.className = 'articles-list';
        if (this.currentView === 'compact') {
            container.classList.add('compact-view');
        } else if (this.currentView === 'categories') {
            container.classList.add('categories-view');
        }

        if (this.filteredArticles.length === 0) {
            container.innerHTML = '<p class="empty-state">Aucun article trouvé.</p>';
            return;
        }

        if (this.currentView === 'categories') {
            this.renderCategoriesView(container);
        } else {
            container.innerHTML = this.filteredArticles.map(article => this.renderArticleCard(article)).join('');
        }
    }

    renderCategoriesView(container) {
        const categories = {};

        // Group articles by category
        this.filteredArticles.forEach(article => {
            const category = article.category || 'Autre';
            if (!categories[category]) {
                categories[category] = [];
            }
            categories[category].push(article);
        });

        // Render each category group
        const html = Object.keys(categories)
            .sort()
            .map(category => {
                const articles = categories[category];
                const color = this.categoryColors[category] || '#6b7280';

                return `
                    <div class="category-group">
                        <div class="category-group-header">
                            <div class="category-color-indicator" style="background-color: ${color}"></div>
                            <h3 class="category-group-title">${category}</h3>
                            <span class="category-count">(${articles.length})</span>
                        </div>
                        <div class="category-articles">
                            ${articles.map(article => this.renderArticleCard(article)).join('')}
                        </div>
                    </div>
                `;
            }).join('');

        container.innerHTML = html;
    }

    renderArticleCard(article) {
        const dateAdded = new Date(article.dateAdded).toLocaleDateString('fr-FR');
        const dateRead = article.dateRead ? new Date(article.dateRead).toLocaleDateString('fr-FR') : '';
        const category = article.category || 'Autre';

        return `
            <div class="article-card ${article.status}" data-category="${category}">
                <div class="article-header">
                    <h3 class="article-title">
                        <a href="${article.url}" target="_blank" rel="noopener noreferrer">${this.escapeHtml(article.title)}</a>
                    </h3>
                    <span class="article-status status-${article.status}">
                        ${article.status === 'toRead' ? '📖 À lire' : '✅ Lu'}
                    </span>
                </div>

                <div class="article-meta">
                    <span>➕ Ajouté le ${dateAdded}</span>
                    ${dateRead ? `<span>✓ Lu le ${dateRead}</span>` : ''}
                </div>

                ${article.description ? `
                    <div class="article-description">${this.escapeHtml(article.description)}</div>
                ` : ''}

                ${article.notes ? `
                    <div class="article-notes">
                        <strong>📝 Notes:</strong> ${this.escapeHtml(article.notes)}
                    </div>
                ` : ''}

                <div class="article-tags">
                    <span class="tag category-tag" data-category="${category}">${this.escapeHtml(category)}</span>
                    ${article.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join('')}
                </div>

                <div class="article-actions">
                    <button class="btn ${article.status === 'toRead' ? 'btn-success' : 'btn-secondary'}"
                            onclick="app.toggleStatus('${article.id}')">
                        ${article.status === 'toRead' ? 'Marquer comme lu' : 'Marquer comme à lire'}
                    </button>
                    <button class="btn btn-edit" onclick="app.openEditModal('${article.id}')">
                        Modifier
                    </button>
                    <button class="btn btn-danger" onclick="app.deleteArticle('${article.id}')">
                        Supprimer
                    </button>
                </div>
            </div>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, isError = false) {
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${isError ? '#c4372f' : '#2c2816'};
            color: white;
            padding: 12px 20px;
            border-radius: 6px;
            box-shadow: 0 4px 16px rgba(44, 40, 22, 0.2);
            z-index: 2000;
            animation: slideIn 0.2s ease;
            font-size: 0.9rem;
            border: 1px solid #1a1710;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.2s ease';
            setTimeout(() => notification.remove(), 200);
        }, 2500);
    }
}

function closeAddModal() {
    app.closeAddModal();
}

function closeEditModal() {
    app.closeEditModal();
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

const app = new ReadingListApp();
