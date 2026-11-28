import { motion } from 'framer-motion'

function IconButton({ icon, size = 38, variant = 'ghost', className = '', style, ...props }) {
  const base = variant === 'solid'
    ? { background: 'var(--f-accent)', color: '#FFFFFF', border: '1px solid transparent' }
    : { background: 'var(--f-card)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }

  return (
    <motion.button
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`inline-flex items-center justify-center rounded-full shrink-0 ${className}`}
      style={{ width: size, height: size, ...base, ...style }}
      {...props}
    >
      {icon}
    </motion.button>
  )
}

export default IconButton
