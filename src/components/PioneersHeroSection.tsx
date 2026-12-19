import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Zap, Sparkles } from 'lucide-react';
import AnimatedCounter from '@/components/AnimatedCounter';
import heroBackground from '@/assets/ChatGPT Image Apr 27, 2026, 08_49_47 AM.png';
import { useILOStats } from '@/hooks/useILOStats';
import { getDepositNetworkId } from '@/config/blockchain-profile';
import {
  getIloDepositButtonLabel,
  getIloDepositHelperLine,
} from '@/lib/genesis-product-copy';

const PioneersHeroSection = () => {
  const navigate = useNavigate();
  const { stats } = useILOStats();

  const handleJoinClick = () => {
    navigate('/deposit');
  };
  
  const totalSpots = stats.totalSpots;
  const joined = stats.spotsTaken;
  const spotsLeft = stats.spotsRemaining;
  const progress = stats.progressPercentage;
  const depositNetworkId = getDepositNetworkId();
  const depositButtonLabel = getIloDepositButtonLabel(depositNetworkId);
  const depositHelperLine = getIloDepositHelperLine(depositNetworkId);

  return (
    <section className="relative min-h-[calc(100vh-6rem)] flex flex-col items-center justify-center px-4 pt-24 pb-20 overflow-hidden">
      {/* Hero background image */}
      <div
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage: `url(${heroBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      {/* Dark overlay for readability - more transparent for better text visibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/35 to-background/60" />
      {/* Purple glow at top */}
      <div className="absolute inset-0 bg-hero-glow pointer-events-none opacity-40" />
      
      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center max-w-4xl mx-auto"
      >
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="badge-primary mb-8 inline-flex items-center gap-2 text-white border-white/40 bg-black/40 backdrop-blur-sm"
        >
          <Zap className="w-3 h-3" />
          Chaos Star Universe • Sarakt Genesis • Limited to {totalSpots.toLocaleString()} Early Participants
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8"
        >
          <span className="block text-gradient-cosmic">Sarakt Genesis</span>
          <span className="block text-foreground">Wave 1</span>
        </motion.h1>
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7 }}
          className="text-xl md:text-2xl font-semibold text-muted-foreground mb-8"
        >
          Digital collectibles on Base with holder benefits in Chaos Star Universe
        </motion.h2>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-xl md:text-2xl text-muted-foreground mb-12"
        >
          Enter Sarakt, the Genesis world of Chaos Star Universe, through the Initial Land Offering and establish your
          position in a scalable World-as-a-Service economy.
        </motion.p>

        {/* Progress Bar - Enhanced */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: 0.7, duration: 0.8 }}
          className="max-w-md mx-auto mb-12"
        >
          <div className="flex justify-between gap-4 text-sm sm:text-base mb-3">
            <span className="flex items-center gap-2 text-white font-medium [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
              <Sparkles className="w-4 h-4 shrink-0 text-primary [filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.75))]" aria-hidden />
              Progress
            </span>
            <span className="text-white font-semibold tabular-nums text-right [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
              <AnimatedCounter target={spotsLeft} duration={2} /> spots remaining
            </span>
          </div>
          <div className="h-4 bg-muted/50 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ delay: 1, duration: 1.5, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-primary via-accent to-primary relative"
              style={{ boxShadow: '0 0 20px hsl(var(--accent) / 0.5)' }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
            </motion.div>
          </div>
        </motion.div>

        {/* CTA Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="flex flex-col items-center gap-4"
        >
          <button 
            onClick={handleJoinClick}
            className="btn-primary-glow text-lg animate-pulse-glow"
          >
            {depositButtonLabel}
          </button>
          {depositHelperLine ? (
            <p className="text-sm text-muted-foreground max-w-md text-center">{depositHelperLine}</p>
          ) : null}
        </motion.div>
      </motion.div>
    </section>
  );
};

export default PioneersHeroSection;
