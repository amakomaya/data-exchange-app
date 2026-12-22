import PropTypes from 'prop-types'
import React from 'react'

export const Logo = ({ size = 32 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 128 128"
        role="img"
        aria-label="HMIS Report"
    >
        <rect width="128" height="128" rx="26" fill="#1F2A5C" />
        <path
            d="M38 92 L64 34 L90 92"
            fill="none"
            stroke="#fff"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <path
            d="M51 92 Q64 63 77 92"
            fill="none"
            stroke="#E0466A"
            strokeWidth="11"
            strokeLinecap="round"
        />
    </svg>
)

Logo.propTypes = { size: PropTypes.number }
