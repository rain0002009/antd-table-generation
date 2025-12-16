
import React, { useState, useEffect } from 'react';
import { Table, Checkbox, Input, Button, Select, Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { HolderOutlined, ArrowRightOutlined, ArrowLeftOutlined, SwapOutlined, SettingOutlined } from '@ant-design/icons';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ColumnItem, reparseFromRaw } from '../utils/parser';

interface StepProcessProps {
    items: ColumnItem[];
    setItems: React.Dispatch<React.SetStateAction<ColumnItem[]>>;
    headers: string[]; // Explicit headers passed from parser
    onNext: () => void;
    onPrev: () => void;
}

interface SortableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
    'data-row-key': string;
}

// Sortable Row Component
const SortableRow = ({ children, ...props }: SortableRowProps) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: props['data-row-key'],
    });

    const style: React.CSSProperties = {
        ...props.style,
        transform: CSS.Transform.toString(transform && { ...transform, scaleY: 1 }),
        transition,
        cursor: 'move',
        ...(isDragging ? { position: 'relative', zIndex: 9999 } : {}),
    };

    return (
        <tr {...props} ref={setNodeRef} style={style} {...attributes}>
            {React.Children.map(children, (child) => {
                if (React.isValidElement(child) && child.key === 'sort') {
                    return React.cloneElement(child as React.ReactElement<any>, {
                        children: (
                            <div {...listeners} className="cursor-grab p-2 text-gray-400 hover:text-gray-600">
                                <HolderOutlined />
                            </div>
                        ),
                    });
                }
                return child;
            })}
        </tr>
    );
};

const StepProcess: React.FC<StepProcessProps> = ({ items, setItems, headers, onNext, onPrev }) => {
    const [labelColIdx, setLabelColIdx] = useState(0);
    const [dataColIdx, setDataColIdx] = useState(2);
    const [isExcelMode, setIsExcelMode] = useState(false);

    // Detect mode based on headers presence
    useEffect(() => {
        if (headers && headers.length > 0) {
            setIsExcelMode(true);
        } else {
            setIsExcelMode(false);
        }
    }, [headers]);

    const handleRemap = (newLabelIdx: number, newDataIdx: number) => {
        setLabelColIdx(newLabelIdx);
        setDataColIdx(newDataIdx);
        const newItems = reparseFromRaw(items, newLabelIdx, newDataIdx);
        setItems(newItems);
    };

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (active.id !== over?.id) {
            setItems((prev) => {
                const oldIndex = prev.findIndex((i) => i.id === active.id);
                const newIndex = prev.findIndex((i) => i.id === over?.id);
                return arrayMove(prev, oldIndex, newIndex);
            });
        }
    };

    const handleCheck = (id: string, checked: boolean) => {
        setItems((prev) => prev.map(item => item.id === id ? { ...item, checked } : item));
    };

    const handleChange = (id: string, field: 'label' | 'dataIndex', value: string) => {
        setItems((prev) => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
    };

    const columns: ColumnsType<ColumnItem> = [
        {
            title: '',
            dataIndex: 'sort',
            width: 40,
            className: 'drag-visible',
            key: 'sort',
        },
        {
            title: (
                <Checkbox
                    checked={items.length > 0 && items.every(i => i.checked)}
                    indeterminate={items.some(i => i.checked) && !items.every(i => i.checked)}
                    onChange={(e) => setItems(prev => prev.map(i => ({ ...i, checked: e.target.checked })))}
                />
            ),
            dataIndex: 'checked',
            width: 40,
            render: (val, record) => (
                <Checkbox checked={val} onChange={(e) => handleCheck(record.id, e.target.checked)} />
            ),
        },
        {
            title: (
                <span>
                    Label
                    {isExcelMode && <span className="text-xs text-blue-500 ml-1">(第{labelColIdx + 1}列)</span>}
                </span>
            ),
            dataIndex: 'label',
            render: (text, record) => (
                <Input
                    value={text}
                    onChange={(e) => handleChange(record.id, 'label', e.target.value)}
                    variant="borderless"
                    className="hover:bg-gray-50 focus:bg-white focus:ring-1 ring-blue-500"
                />
            ),
        },
        {
            title: (
                <span>
                    DataIndex
                    {isExcelMode && <span className="text-xs text-blue-500 ml-1">(第{dataColIdx + 1}列)</span>}
                </span>
            ),
            dataIndex: 'dataIndex',
            render: (text, record) => (
                <Input
                    value={text}
                    onChange={(e) => handleChange(record.id, 'dataIndex', e.target.value)}
                    variant="borderless"
                    className="font-mono text-sm hover:bg-gray-50 focus:bg-white focus:ring-1 ring-blue-500"
                />
            ),
        },
    ];

    return (
        <div className="max-w-5xl mx-auto space-y-4">

            {isExcelMode && (
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-900">
                        <SettingOutlined />
                        <span className="font-semibold">Excel 列映射配置</span>
                        <span className="text-xs text-blue-600 ml-2 border-l border-blue-200 pl-2">
                            调整下方规则以正确读取数据
                        </span>
                    </div>
                    <Space wrap>
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">Label 取自:</span>
                            <Select
                                value={labelColIdx}
                                onChange={(val) => handleRemap(val, dataColIdx)}
                                size="middle"
                                style={{ width: 180 }}
                                options={headers.map((preview, i) => ({
                                    label: `第 ${i + 1} 列 (${preview.substring(0, 10)}${preview.length > 10 ? '...' : ''})`,
                                    value: i
                                }))}
                            />
                        </div>
                        <SwapOutlined className="text-blue-300" />
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">DataIndex 取自:</span>
                            <Select
                                value={dataColIdx}
                                onChange={(val) => handleRemap(labelColIdx, val)}
                                size="middle"
                                style={{ width: 180 }}
                                options={headers.map((preview, i) => ({
                                    label: `第 ${i + 1} 列 (${preview.substring(0, 10)}${preview.length > 10 ? '...' : ''})`,
                                    value: i
                                }))}
                            />
                        </div>
                    </Space>
                </div>
            )}

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                <div className="mb-4 font-semibold text-gray-700 text-lg flex justify-between items-center">
                    <span>列配置与排序</span>
                    {!isExcelMode && <span className="text-xs text-gray-400 font-normal">TS 模式 (自动解析)</span>}
                </div>

                <div className="mb-6 border rounded-md overflow-hidden">
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={items.map((i) => i.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <Table
                                components={{
                                    body: {
                                        row: SortableRow,
                                    },
                                }}
                                rowKey="id"
                                columns={columns}
                                dataSource={items}
                                pagination={false}
                                size="small"
                                scroll={{ y: 500 }}
                            />
                        </SortableContext>
                    </DndContext>
                </div>

                <div className="flex justify-between pt-4 border-t border-gray-50">
                    <Button onClick={onPrev} icon={<ArrowLeftOutlined />}>上一步</Button>
                    <Button type="primary" onClick={onNext} icon={<ArrowRightOutlined />}>下一步：预览代码</Button>
                </div>
            </div>
        </div>
    );
};

export default StepProcess;
