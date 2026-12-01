import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import PageMeta from '@/components/PageMeta';
import HeroSection from '@/components/home/HeroSection';
import MarqueeBar from '@/components/home/MarqueeBar';
import ServicesOverview from '@/components/home/ServicesOverview';
import GrowthTimeline from '@/components/GrowthTimeline';
import ActivityProof from '@/components/ActivityProof';
import { fetchPostsFromSupabase, fetchTestimonialsFromSupabase } from '@/lib/blogUtils';
import { testimonialsData as defaultTestimonials } from '@/data/testimonials';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/motion';

const Home = () => {
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [posts, setPosts] = useState([]);
  const [testimonials, setTestimonials] = useState(defaultTestimonials);

  useEffect(() => {
    fetchTestimonialsFromSupabase().then(setTestimonials);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTestimonial(prev => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [testimonials.length]);

  useEffect(() => {
    fetchPostsFromSupabase().then(setPosts);
  }, []);

  return (
    <>
      <PageMeta />
      <HeroSection />
      <MarqueeBar />
      <ServicesOverview />
      <GrowthTimeline />
      <ActivityProof className="bg-ink" />

      {/* Training callout */}
      <motion.section {...fadeUp} className="bg-canvas py-[48px] md:py-[80px]">
        <div className="container-site text-center">
          <span className="text-label-xs text-mute uppercase tracking-wider">Training</span>
          <h2 className="font-display text-heading-lg text-ink mt-2 leading-none">We also certify teams.</h2>
          <p className="text-body-md text-mute mt-3 max-w-xl mx-auto leading-relaxed">
            Claude Practitioner Training — a 3-day live certification program. Structured fluency across Claude's full toolset, from Skills to MCP to automation.
          </p>
          <Link to="/training/claude-practitioner" className="inline-flex items-center gap-1 text-body-sm font-medium text-ink no-underline hover:text-mute transition-colors mt-4">
            Learn more <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.section>

      <motion.section {...fadeUp} className="bg-soft-cloud py-[48px] md:py-[100px]">
        <div className="container-site max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-label-xs text-mute uppercase tracking-wider">Client Results</span>
            <h2 className="font-display text-heading-xl md:text-display-md text-ink mt-2">Results that speak plainly.</h2>
          </div>

          <div className="relative mb-8 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTestimonial}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
                className="p-8 md:p-10 border border-hairline-soft bg-canvas max-w-2xl mx-auto"
              >
                <p className="text-body-md text-mute leading-relaxed mb-6">{testimonials[currentTestimonial].text}</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-ink/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-caption-sm text-ink font-bold">{testimonials[currentTestimonial].name.split(' ').map(n => n[0]).join('')}</span>
                  </div>
                  <div>
                    <p className="text-body-sm font-medium text-ink">{testimonials[currentTestimonial].name}</p>
                    <p className="text-caption-sm text-mute">{testimonials[currentTestimonial].title}</p>
                    {testimonials[currentTestimonial].metric && (
                      <span className="text-label-xs text-success">{testimonials[currentTestimonial].metric}</span>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex justify-center gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentTestimonial(i)}
                aria-label={`Show testimonial ${i + 1}`}
                className={`p-3 flex items-center justify-center rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40`}
              >
                <span className={`block rounded-full transition-all duration-300 ${
                  i === currentTestimonial ? 'bg-ink w-6 h-2' : 'bg-hairline hover:bg-mute/30 w-2 h-2'
                }`} />
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {posts.length > 0 && (
        <motion.section {...fadeUp} className="bg-canvas py-[48px] md:py-[100px]">
          <div className="container-site">
            <div className="text-center mb-12">
              <span className="text-label-xs text-mute uppercase tracking-wider">Latest Insights</span>
              <h2 className="font-display text-heading-xl md:text-display-md text-ink mt-2">Growth insights<br />that actually help.</h2>
            </div>

            <motion.div {...staggerContainer} className="grid md:grid-cols-3 gap-6">
              {posts.slice(0, 3).map((post) => (
                <motion.div key={post.slug} {...staggerChild}>
                  <Link to={`/resources/${post.slug}`} className="block p-6 border border-hairline-soft bg-canvas no-underline group h-full">
                    <span className="inline-block text-label-xs text-mute bg-soft-cloud px-3 py-1 rounded-full mb-3 uppercase">{post.category}</span>
                    <h3 className="text-heading-md text-ink mb-2 group-hover:text-mute transition-colors">{post.title}</h3>
                    <p className="text-body-sm text-mute leading-relaxed mb-3 line-clamp-2">{post.description}</p>
                    <p className="text-body-sm text-mute flex items-center gap-1">
                      Read the breakdown <ArrowRight className="w-3.5 h-3.5" />
                    </p>
                  </Link>
                </motion.div>
              ))}
            </motion.div>

            <div className="mt-10 text-center">
              <Link to="/resources" className="inline-flex items-center gap-1 text-body-sm font-medium text-ink no-underline hover:text-mute transition-colors">
                View all insights <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </motion.section>
      )}
    </>
  );
};

export default Home;
