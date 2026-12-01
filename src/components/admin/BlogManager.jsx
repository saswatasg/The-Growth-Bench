import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit3, Trash2, Eye, EyeOff, Search, X, Save, ArrowLeft } from 'lucide-react';
import { listPosts, createPost, updatePost, deletePost, publishPost } from '@/lib/admin-api';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ breaks: true, gfm: true });

function PostEditor({ post, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: post?.title || '',
    content_key: post?.content_key || '',
    slug: post?.content_json?.slug || '',
    description: post?.content_json?.description || '',
    date: post?.content_json?.date || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    category: post?.content_json?.category || '',
    image: post?.content_json?.image || '/assets/images/og-growth-strategy.svg',
    readTime: post?.content_json?.readTime || 5,
    author: post?.content_json?.author || 'Team',
    excerpt: post?.content_json?.excerpt || '',
    featuredImage: post?.content_json?.featuredImage || '',
    markdown: post?.content_json?.markdown || post?.content_json?.body || '',
    featured: post?.content_json?.featured || false,
    tags: post?.content_json?.tags?.join(', ') || '',
    seoTitle: post?.content_json?.seo?.title || '',
    seoDescription: post?.content_json?.seo?.description || '',
    seoImage: post?.content_json?.seo?.image || '',
  });
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    try {
      const html = DOMPurify.sanitize(marked.parse(form.markdown || ''));
      setPreview(html);
    } catch { setPreview(''); }
  }, [form.markdown]);

  const autoSlug = form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const handleSave = async (asDraft = true) => {
    setSaving(true);
    try {
      const contentJson = {
        slug: form.slug || autoSlug,
        description: form.description,
        date: form.date,
        category: form.category,
        image: form.image,
        readTime: Number(form.readTime),
        author: form.author,
        excerpt: form.excerpt,
        featuredImage: form.featuredImage,
        body: form.markdown,
        markdown: form.markdown,
        featured: form.featured,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        seo: { title: form.seoTitle, description: form.seoDescription, image: form.seoImage },
      };
      const payload = {
        title: form.title,
        content_key: form.content_key || form.slug || autoSlug,
        content_json: contentJson,
        status: asDraft ? 'draft' : 'published',
      };
      if (post?.id) {
        await updatePost(post.id, payload);
      } else {
        await createPost(payload);
      }
      onSave();
    } catch (e) {
      alert('Error saving: ' + e.message);
    }
    setSaving(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={onCancel} className="p-2 rounded-lg hover:bg-soft-cloud text-mute"><ArrowLeft className="w-5 h-5" /></button>
        <h2 className="font-display text-heading-md text-ink">{post?.id ? 'Edit Post' : 'New Post'}</h2>
      </div>

      {/* Title */}
      <input
        type="text"
        value={form.title}
        onChange={e => setForm({ ...form, title: e.target.value })}
        placeholder="Post title"
        className="w-full px-4 py-3 text-body-lg text-ink bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 font-display"
      />

      {/* Slug */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-mute whitespace-nowrap">/resources/</span>
        <input
          type="text"
          value={form.slug || autoSlug}
          onChange={e => setForm({ ...form, slug: e.target.value })}
          className="flex-1 px-3 py-2 text-sm text-ink bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 font-mono"
        />
      </div>

      {/* Meta row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <input type="text" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Category" className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        <input type="text" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} placeholder="Date" className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        <input type="number" value={form.readTime} onChange={e => setForm({ ...form, readTime: e.target.value })} placeholder="Read time (min)" className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        <input type="text" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} placeholder="Author" className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
      </div>

      {/* Description */}
      <textarea
        value={form.description}
        onChange={e => setForm({ ...form, description: e.target.value })}
        placeholder="Post description (for meta and previews)"
        rows={2}
        className="w-full px-3 py-2 text-sm text-ink bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none"
      />

      {/* Tags */}
      <input
        type="text"
        value={form.tags}
        onChange={e => setForm({ ...form, tags: e.target.value })}
        placeholder="Tags (comma-separated)"
        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20"
      />

      {/* Featured image */}
      <input
        type="text"
        value={form.featuredImage}
        onChange={e => setForm({ ...form, featuredImage: e.target.value })}
        placeholder="Featured image URL"
        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20"
      />

      {/* Markdown editor */}
      <div className="border border-hairline-soft rounded-lg overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-2 bg-soft-cloud border-b border-hairline-soft">
          <span className="text-xs font-medium text-mute">Markdown</span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setForm({ ...form, _showSeo: !form._showSeo })}
            className="text-xs text-mute hover:text-ink"
          >
            SEO
          </button>
        </div>
        <div className="grid md:grid-cols-2 min-h-[300px]">
          <textarea
            value={form.markdown}
            onChange={e => setForm({ ...form, markdown: e.target.value })}
            placeholder="Write your post in Markdown..."
            className="w-full h-full min-h-[300px] p-4 text-sm font-mono text-ink bg-canvas border-r border-hairline-soft focus:outline-none resize-none"
          />
          <div
            className="prose prose-sm max-w-none p-4 overflow-auto bg-canvas"
            dangerouslySetInnerHTML={{ __html: preview || '<p class="text-mute text-sm">Preview will appear here...</p>' }}
          />
        </div>
      </div>

      {/* SEO section */}
      {form._showSeo && (
        <div className="bg-soft-cloud/50 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-medium text-ink">SEO</h3>
          <input type="text" value={form.seoTitle} onChange={e => setForm({ ...form, seoTitle: e.target.value })} placeholder="SEO title" className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
          <textarea value={form.seoDescription} onChange={e => setForm({ ...form, seoDescription: e.target.value })} placeholder="SEO description" rows={2} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none" />
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => handleSave(true)} disabled={saving || !form.title} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm border border-hairline-soft rounded-lg hover:bg-soft-cloud disabled:opacity-50">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Draft'}
        </button>
        <button onClick={() => handleSave(false)} disabled={saving || !form.title} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90 disabled:opacity-50">
          {saving ? 'Publishing...' : 'Publish'}
        </button>
      </div>
    </div>
  );
}

export default function BlogManager() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null = list, 'new' = new post, {id} = edit
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPosts({ status: filter === 'all' ? undefined : filter, limit: 100 });
      setPosts(res.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const filtered = posts.filter(p =>
    !search || p.title?.toLowerCase().includes(search.toLowerCase())
  );

  if (editing !== null) {
    return (
      <PostEditor
        post={editing === 'new' ? null : editing}
        onSave={() => { setEditing(null); load(); }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">Blog</h1>
        <button onClick={() => setEditing('new')} className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90">
          <Plus className="w-4 h-4" /> New Post
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-1 bg-soft-cloud rounded-lg p-1">
          {['all', 'published', 'draft', 'archived'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 text-xs rounded-md transition-colors ${filter === f ? 'bg-canvas text-ink shadow-sm font-medium' : 'text-mute hover:text-ink'}`}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mute" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search posts..." className="w-full pl-9 pr-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
      </div>

      {/* Posts table */}
      <div className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline-soft bg-soft-cloud/50">
                <th className="text-left px-4 py-3 font-medium text-mute">Title</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Status</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-32">Category</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Date</th>
                <th className="text-right px-4 py-3 font-medium text-mute w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-hairline-soft">
                    <td colSpan={5} className="px-4 py-3"><div className="h-4 bg-soft-cloud rounded animate-pulse w-48"></div></td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-mute">No posts found</td></tr>
              ) : filtered.map(post => (
                <tr key={post.id} className="border-b border-hairline-soft last:border-0 hover:bg-soft-cloud/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink truncate max-w-md">{post.title}</div>
                    <div className="text-xs text-mute truncate max-w-md">/{post.content_key}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 text-xs rounded-full font-medium ${
                      post.status === 'published' ? 'bg-success/10 text-success' :
                      post.status === 'draft' ? 'bg-yellow-50 text-yellow-700' :
                      'bg-soft-cloud text-mute'
                    }`}>
                      {post.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-mute text-xs">{post.content_json?.category || '—'}</td>
                  <td className="px-4 py-3 text-mute text-xs">{post.content_json?.date || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {post.status === 'draft' && (
                        <button onClick={async () => { await publishPost(post.id); load(); }} className="p-1.5 rounded hover:bg-success/10 text-success" title="Publish">
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => setEditing(post)} className="p-1.5 rounded hover:bg-soft-cloud text-mute" title="Edit">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button onClick={async () => { if (confirm('Delete this post?')) { await deletePost(post.id); load(); } }} className="p-1.5 rounded hover:bg-sale/10 text-sale" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
