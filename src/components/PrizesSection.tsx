import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { PRIZES_COPY } from '@/lib/genesis-product-copy';

const PrizesSection = () => {
  return (
    <section className="relative py-24 px-4 bg-muted/30">
      <div className="max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 badge-gold mb-6">
            <Sparkles className="w-4 h-4" />
            Collectibles
          </div>
          <h2 className="section-title mb-4">{PRIZES_COPY.sectionTitle}</h2>
          <p className="text-lg text-muted-foreground">{PRIZES_COPY.sectionIntro}</p>
        </motion.div>
      </div>
    </section>
  );
};

export default PrizesSection;