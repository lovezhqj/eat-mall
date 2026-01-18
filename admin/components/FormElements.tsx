import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    children: React.ReactNode;
}

const variantStyles = {
    primary: {
        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
        color: 'white',
        border: 'none',
        boxShadow: '0 4px 14px rgba(249,115,22,0.3)',
    },
    secondary: {
        background: 'white',
        color: '#374151',
        border: '1px solid #e5e7eb',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    },
    danger: {
        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        color: 'white',
        border: 'none',
        boxShadow: '0 4px 14px rgba(239,68,68,0.3)',
    },
    ghost: {
        background: 'transparent',
        color: '#6b7280',
        border: 'none',
        boxShadow: 'none',
    },
};

const sizeStyles = {
    sm: { padding: '8px 16px', fontSize: '12px', borderRadius: '8px' },
    md: { padding: '12px 20px', fontSize: '14px', borderRadius: '12px' },
    lg: { padding: '16px 28px', fontSize: '16px', borderRadius: '14px' },
};

export const Button: React.FC<ButtonProps> = ({
    variant = 'primary',
    size = 'md',
    children,
    style,
    disabled,
    ...props
}) => {
    return (
        <button
            {...props}
            disabled={disabled}
            style={{
                ...variantStyles[variant],
                ...sizeStyles[size],
                fontWeight: '600',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
                transition: 'all 0.2s ease',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                ...style,
            }}
        >
            {children}
        </button>
    );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, style, ...props }) => {
    return (
        <div style={{ marginBottom: '16px' }}>
            {label && (
                <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px',
                }}>
                    {label}
                </label>
            )}
            <input
                {...props}
                style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: '14px',
                    border: error ? '1px solid #ef4444' : '1px solid #e5e7eb',
                    borderRadius: '12px',
                    outline: 'none',
                    transition: 'all 0.2s',
                    background: '#f9fafb',
                    ...style,
                }}
                onFocus={e => {
                    e.currentTarget.style.borderColor = '#f97316';
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.1)';
                }}
                onBlur={e => {
                    e.currentTarget.style.borderColor = error ? '#ef4444' : '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                }}
            />
            {error && (
                <p style={{
                    fontSize: '12px',
                    color: '#ef4444',
                    marginTop: '6px',
                }}>{error}</p>
            )}
        </div>
    );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    options: { value: string; label: string }[];
}

export const Select: React.FC<SelectProps> = ({ label, options, style, ...props }) => {
    return (
        <div style={{ marginBottom: '16px' }}>
            {label && (
                <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px',
                }}>
                    {label}
                </label>
            )}
            <select
                {...props}
                style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: '14px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    outline: 'none',
                    background: '#f9fafb',
                    cursor: 'pointer',
                    ...style,
                }}
            >
                {options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
            </select>
        </div>
    );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
}

export const Textarea: React.FC<TextareaProps> = ({ label, style, ...props }) => {
    return (
        <div style={{ marginBottom: '16px' }}>
            {label && (
                <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '8px',
                }}>
                    {label}
                </label>
            )}
            <textarea
                {...props}
                style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: '14px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    outline: 'none',
                    background: '#f9fafb',
                    resize: 'vertical',
                    minHeight: '100px',
                    ...style,
                }}
            />
        </div>
    );
};
