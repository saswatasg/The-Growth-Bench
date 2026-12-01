import { blogPosts as defaultPosts } from '@/content/blog';
import { testimonialsData as defaultTestimonials } from '@/data/testimonials';
import { supabase } from '@/lib/supabase';

const STORAGE_KEY = 'tgb_blog_posts';
const TESTIMONIALS_KEY = 'tgb_testimonials';
const CTAS_KEY = 'tgb_blog_ctas';

export const defaultCTAs = {
  midArticle: {
    text: 'Want this applied to your brand?',
    button: "Book a Free Audit Call",
    note: "or chat with us on WhatsApp"
  },
  bottomCTA: {
    text: 'Ready to put these insights to work?',
    button: "Book a Free Audit Call",
    secondary: "Chat on WhatsApp"
  }
};

export const loadPosts = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultPosts;
};

export const loadCTAs = () => {
  try {
    const saved = localStorage.getItem(CTAS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return { ...defaultCTAs };
};

const postTime = (p) => {
  const t = Date.parse(p?.published || `1 ${p?.date || ""}`);
  return Number.isNaN(t) ? 0 : t;
};

/**
 * Posts from src/content/blog.js (written by the blog engine) merged with posts
 * published from the admin (Supabase). Same slug: the admin version wins, keeping
 * any fields only the file has. Newest first.
 */
export function mergePosts(remote = []) {
  const bySlug = new Map(defaultPosts.map((p) => [p.slug, p]));
  for (const p of remote) if (p?.slug) bySlug.set(p.slug, { ...bySlug.get(p.slug), ...p });
  return [...bySlug.values()].sort((a, b) => postTime(b) - postTime(a));
}

export async function fetchPostsFromSupabase() {
  if (!supabase) return mergePosts();

  try {
    const { data, error } = await supabase
      .from('site_content')
      .select('content_json')
      .eq('content_type', 'blog_post')
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (error || !data?.length) return mergePosts();

    const posts = mergePosts(data.map(row => row.content_json).filter(Boolean));

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch {}

    return posts;
  } catch {
    return mergePosts();
  }
}

export async function fetchTestimonialsFromSupabase() {
  if (!supabase) return defaultTestimonials;

  try {
    const { data, error } = await supabase
      .from('site_content')
      .select('content_json')
      .eq('content_type', 'testimonial')
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (error || !data?.length) return defaultTestimonials;

    const testimonials = data.map(row => row.content_json).filter(Boolean);

    try {
      localStorage.setItem(TESTIMONIALS_KEY, JSON.stringify(testimonials));
    } catch {}

    return testimonials;
  } catch {
    return defaultTestimonials;
  }
}
