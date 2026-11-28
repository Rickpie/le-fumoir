import { motion } from 'framer-motion'

function Card({ hover = false, className = '', style, children, ...props }) {
  return (
    <motion.div
      whileHover={hover ? { y: -4, borderColor: 'var(--f-accent)' } : {}}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={`rounded-2xl border overflow-hidden ${className}`}
      style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', ...style }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export default Card
