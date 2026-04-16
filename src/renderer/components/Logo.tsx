interface LogoProps {
    size?: number
    variant?: 'full' | 'icon'
    className?: string
}

export default function Logo({ size = 40, variant = 'icon', className = '' }: LogoProps) {
    if (variant === 'icon') {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={className}
            >
                {/* Background Circle with Gradient */}
                <defs>
                    <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#d946ef" />
                    </linearGradient>
                    <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>

                    {/* Glow Effect */}
                    <filter id="glow">
                        <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                        <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>

                {/* Main Circle Background */}
                <circle cx="50" cy="50" r="45" fill="url(#logoGradient)" opacity="0.9" />

                {/* Inner Circle */}
                <circle cx="50" cy="50" r="38" fill="rgba(255,255,255,0.1)" />

                {/* Chart/Graph Lines - representing portfolio growth */}
                <g filter="url(#glow)">
                    {/* Rising trend line */}
                    <path
                        d="M 25 60 L 35 50 L 45 55 L 55 40 L 65 45 L 75 30"
                        stroke="url(#accentGradient)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                    />

                    {/* Data points */}
                    <circle cx="25" cy="60" r="3" fill="#fbbf24" />
                    <circle cx="35" cy="50" r="3" fill="#fbbf24" />
                    <circle cx="45" cy="55" r="3" fill="#fbbf24" />
                    <circle cx="55" cy="40" r="3" fill="#fbbf24" />
                    <circle cx="65" cy="45" r="3" fill="#fbbf24" />
                    <circle cx="75" cy="30" r="3" fill="#fbbf24" />
                </g>

                {/* Dollar/Money Symbol */}
                <g transform="translate(50, 70)">
                    <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="white"
                        fontSize="20"
                        fontWeight="700"
                        opacity="0.9"
                    >
                        ₺
                    </text>
                </g>

                {/* Decorative corner elements */}
                <circle cx="20" cy="20" r="2" fill="white" opacity="0.3" />
                <circle cx="80" cy="20" r="2" fill="white" opacity="0.3" />
                <circle cx="20" cy="80" r="2" fill="white" opacity="0.3" />
                <circle cx="80" cy="80" r="2" fill="white" opacity="0.3" />
            </svg>
        )
    }

    // Full logo with text
    return (
        <div className={className} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg
                width={size}
                height={size}
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <defs>
                    <linearGradient id="logoGradientFull" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#d946ef" />
                    </linearGradient>
                    <linearGradient id="accentGradientFull" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>
                    <filter id="glowFull">
                        <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                        <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>

                <circle cx="50" cy="50" r="45" fill="url(#logoGradientFull)" opacity="0.9" />
                <circle cx="50" cy="50" r="38" fill="rgba(255,255,255,0.1)" />

                <g filter="url(#glowFull)">
                    <path
                        d="M 25 60 L 35 50 L 45 55 L 55 40 L 65 45 L 75 30"
                        stroke="url(#accentGradientFull)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                    />
                    <circle cx="25" cy="60" r="3" fill="#fbbf24" />
                    <circle cx="35" cy="50" r="3" fill="#fbbf24" />
                    <circle cx="45" cy="55" r="3" fill="#fbbf24" />
                    <circle cx="55" cy="40" r="3" fill="#fbbf24" />
                    <circle cx="65" cy="45" r="3" fill="#fbbf24" />
                    <circle cx="75" cy="30" r="3" fill="#fbbf24" />
                </g>

                <g transform="translate(50, 70)">
                    <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="white"
                        fontSize="20"
                        fontWeight="700"
                        opacity="0.9"
                    >
                        ₺
                    </text>
                </g>

                <circle cx="20" cy="20" r="2" fill="white" opacity="0.3" />
                <circle cx="80" cy="20" r="2" fill="white" opacity="0.3" />
                <circle cx="20" cy="80" r="2" fill="white" opacity="0.3" />
                <circle cx="80" cy="80" r="2" fill="white" opacity="0.3" />
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{
                    fontSize: size * 0.4,
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #d946ef 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    letterSpacing: '-0.02em'
                }}>
                    Portfolio
                </span>
                <span style={{
                    fontSize: size * 0.2,
                    color: 'var(--color-text-muted)',
                    fontWeight: 500,
                    marginTop: -4
                }}>
                    Finance Manager
                </span>
            </div>
        </div>
    )
}
