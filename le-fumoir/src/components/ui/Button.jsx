import { motion } from 'framer-motion'

const VARIANTS = {
  primary: { background: 'var(--f-accent)', color: 'var(--f-on-accent)', border: '1px solid transparent' },
  secondary: { background: 'var(--f-card)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' },
  ghost: { background: 'transparent', color: 'var(--f-text)', border: '1px solid transparent' },
  danger: { background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 40%, transparent)' },
}

const SIZES = {
  sm: { padding: '0.5rem 0.9rem', fontSize: '0.8rem' },
  md: { padding: '0.7rem 1.4rem', fontSize: '0.9rem' },
  lg: { padding: '0.9rem 1.8rem', fontSize: '1rem' },
}

function Button({ variant = 'primary', size = 'md', icon, disabled, className = '', style, children, ...props }) {
  return (
    <motion.button
      whileHover={disabled ? {} : { y: -2 }}
      whileTap={disabled ? {} : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold ${className}`}
      style={{
        ...VARIANTS[variant],
        ...SIZES[size],
        opacity: disabled ? 0.55 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...style,
      }}
      {...props}
    >
      {icon}
      {children}
    </motion.button>
  )
}

export default Button
