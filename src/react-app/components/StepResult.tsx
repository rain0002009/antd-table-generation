
import React, { useState, useEffect, useMemo } from 'react';
import { Table, Button, message } from 'antd';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import prism from 'react-syntax-highlighter/dist/esm/styles/prism/prism';
import { CopyOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { Resizable } from 'react-resizable';
import { ColumnItem } from '../utils/parser';
import 'react-resizable/css/styles.css';

SyntaxHighlighter.registerLanguage('tsx', tsx);

interface StepResultProps {
    items: ColumnItem[];
    onPrev: () => void;
}

// Helper to calculate smart width
const calcSmartWidth = (title: string): number => {
    let len = 0;
    for (let i = 0; i < title.length; i++) {
        if (title.charCodeAt(i) > 255) {
            len += 1; // Chinese / Wide char
        } else {
            len += 0.5; // English / Narrow char
        }
    }

    // Rule: If title exceeds 6 Chinese chars (len > 6)
    if (len > 6) {
        // 18px per unit logic (safe for 14px font + padding) + 32px base padding
        const calculated = Math.ceil(len * 18 + 32);
        // Round to nearest 10 for cleaner numbers
        return Math.ceil(calculated / 10) * 10;
    }

    return 150; // Default
};

// Resizable Header Component with Invisible Right-Border Handle
const ResizableTitle = (props: any) => {
    const { onResize, onResizeStop, width, ...restProps } = props;

    if (!width) {
        return <th {...restProps} />;
    }

    return (
        <Resizable
            width={width}
            height={0}
            handle={
                <span
                    className="react-resizable-handle"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                    }}
                    style={{
                        position: 'absolute',
                        right: '-5px',
                        bottom: 0,
                        zIndex: 10,
                        width: '10px',
                        height: '100%',
                        cursor: 'col-resize',
                        userSelect: 'none',
                    }}
                />
            }
            onResize={onResize}
            onResizeStop={onResizeStop}
            draggableOpts={{ enableUserSelectHack: false }}
        >
            <th {...restProps} />
        </Resizable>
    );
};

const StepResult: React.FC<StepResultProps> = ({ items, onPrev }) => {
    // activeItems represents the committed state (used for code generation)
    const [activeItems, setActiveItems] = useState<ColumnItem[]>([]);

    // draggingWidths represents the temporary visual state during drag
    const [draggingWidths, setDraggingWidths] = useState<{ [key: number]: number }>({});

    // Initialize active items on mount with Smart Width calculation
    useEffect(() => {
        setActiveItems(items.filter(i => i.checked).map(i => ({
            ...i,
            width: i.width || calcSmartWidth(i.label)
        })));
    }, [items]);

    const handleResize = (index: number) => (_: React.SyntheticEvent, { size }: { size: { width: number } }) => {
        setDraggingWidths(prev => ({
            ...prev,
            [index]: size.width
        }));
    };

    const handleResizeStop = (index: number) => (_: React.SyntheticEvent, { size }: { size: { width: number } }) => {
        // Commit the change
        const newItems = [...activeItems];
        newItems[index] = {
            ...newItems[index],
            width: size.width,
        };
        setActiveItems(newItems);
        // Clear dragging state for this index
        setDraggingWidths(prev => {
            const next = { ...prev };
            delete next[index];
            return next;
        });
    };

    const columns = activeItems.map((item, index) => ({
        title: item.label,
        dataIndex: item.dataIndex,
        width: draggingWidths[index] ?? item.width, // Prefer dragging width if active
        onHeaderCell: (column: any) => ({
            width: column.width,
            onResize: handleResize(index),
            onResizeStop: handleResizeStop(index),
        }),
    }));

    const exampleData = useMemo(() => [1, 2, 3].map(i => {
        const row: any = { key: i };
        activeItems.forEach(col => {
            row[col.dataIndex] = `${col.label} ${i}`;
        });
        return row;
    }), [activeItems]);

    // Code generation only depends on activeItems (committed state)
    const code = useMemo(() => {
        if (activeItems.length === 0) return '// No columns selected';

        const cols = activeItems.map(item => {
            let widthLine = '';
            if (item.width && item.width !== 150) {
                widthLine = `\n    width: ${Math.round(item.width)},`;
            }

            return `  {
    title: '${item.label}',
    dataIndex: '${item.dataIndex}',
    key: '${item.dataIndex}',${widthLine}
  },`;
        }).join('\n');

        return `import type { TableProps } from 'antd';

const columns: TableProps<DataType>['columns'] = [
${cols}
];`;
    }, [activeItems]);

    const handleCopy = () => {
        navigator.clipboard.writeText(code).then(() => {
            message.success('代码已复制到剪贴板');
        });
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                <div className="mb-4 font-semibold text-gray-700 text-lg">最终预览 & 代码生成</div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                        <div className="text-sm text-gray-400 mb-2">表格模拟预览 (拖动表头右侧边框调整宽)</div>
                        <div className="border rounded-md overflow-hidden bg-gray-50">
                            <Table
                                bordered
                                components={{
                                    header: {
                                        cell: ResizableTitle,
                                    },
                                }}
                                columns={columns}
                                dataSource={exampleData}
                                pagination={false}
                                scroll={{ x: 'max-content' }}
                                size="middle"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col h-full">
                        <div className="flex justify-between items-center mb-2">
                            <div className="text-sm text-gray-400">生成的代码</div>
                            <Button type="primary" size="small" onClick={handleCopy} icon={<CopyOutlined />}>复制</Button>
                        </div>
                        <div className="flex-1 overflow-hidden rounded-md border border-gray-200 h-[400px]">
                            <SyntaxHighlighter
                                language="tsx"
                                style={prism}
                                customStyle={{ margin: 0, height: '100%', borderRadius: 0 }}
                                showLineNumbers
                            >
                                {code}
                            </SyntaxHighlighter>
                        </div>
                    </div>
                </div>

                <div className="mt-8">
                    <Button onClick={onPrev} icon={<ArrowLeftOutlined />}>上一步</Button>
                </div>
            </div>
        </div>
    );
};

export default StepResult;
