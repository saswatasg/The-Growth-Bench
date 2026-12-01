import React from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBookingModal } from '@/context/BookingModalContext';

const HIDE_ON_PATHS = ['/training/', '/get-started'];

const StickyMobileCTA = () => {
  const { openBookingModal } = useBookingModal();
  const { pathname } = useLocation();

  if (HIDE_ON_PATHS.some(p => pathname.startsWith(p))) return null;

  return (
    <motion.div
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ delay: 2, duration: 0.4 }}
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-ink border-t border-ink/20 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <Button
        size="lg"
        className="w-full bg-canvas text-ink hover:bg-soft-cloud"
        onClick={openBookingModal}
        aria-label="Book a free audit call"
      >
        Book a Free Audit Call <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </motion.div>
  );
};

export default StickyMobileCTA;
