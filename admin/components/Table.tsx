import React from 'react';

interface Column<T> {
    key: string;
    header: string;
    width?: string;
    render?: (item: T) => React.ReactNode;
}

interface TableProps<T> {
    columns: Column<T>[];
    data: T[];
    keyField: keyof T;
    loading?: boolean;
    emptyMessage?: string;
}

export function Table<T>({ columns, data, keyField, loading, emptyMessage = '暂无数据' }: TableProps<T>) {
    if (loading) {
        return (
            <div style={{
                padding: '60px',
                textAlign: 'center',
                color: '#9ca3af',
            }}>
                <div style={{
                    width: '40px',
                    height: '40px',
                    border: '3px solid #f3f4f6',
                    borderTopColor: '#f97316',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto 16px',
                }} />
                加载中...
                <style>{`
                    @keyframes spin {
                        from { transform: rotate(0deg); }
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div style={{
                padding: '60px',
                textAlign: 'center',
                color: '#9ca3af',
            }}>
                {emptyMessage}
            </div>
        );
    }

    return (
        <div style={{ overflowX: 'auto' }}>
            <table style={{
                width: '100%',
                borderCollapse: 'collapse',
            }}>
                <thead>
                    <tr style={{ background: '#f9fafb' }}>
                        {columns.map(col => (
                            <th
                                key={col.key}
                                style={{
                                    padding: '14px 16px',
                                    textAlign: 'left',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    color: '#6b7280',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                    width: col.width,
                                    borderBottom: '1px solid #e5e7eb',
                                }}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map(item => (
                        <tr
                            key={String(item[keyField])}
                            style={{
                                transition: 'background 0.2s',
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.background = '#f9fafb';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.background = 'transparent';
                            }}
                        >
                            {columns.map(col => (
                                <td
                                    key={col.key}
                                    style={{
                                        padding: '16px',
                                        fontSize: '14px',
                                        color: '#374151',
                                        borderBottom: '1px solid #f3f4f6',
                                    }}
                                >
                                    {col.render ? col.render(item) : String((item as Record<string, unknown>)[col.key] ?? '')}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
