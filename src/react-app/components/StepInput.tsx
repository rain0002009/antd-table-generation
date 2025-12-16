
import React, { useState } from 'react';
import { Input, Button, message, Tooltip } from 'antd';
import { InfoCircleOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { detectAndParse, ColumnItem } from '../utils/parser';

const { TextArea } = Input;

interface StepInputProps {
    onNext: (items: ColumnItem[], headers?: string[]) => void;
}

const StepInput: React.FC<StepInputProps> = ({ onNext }) => {
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    const handleParse = () => {
        if (!input.trim()) {
            message.warning('请先粘贴内容');
            return;
        }

        setLoading(true);
        try {
            const result = detectAndParse(input);
            if (result.items.length === 0) {
                message.error('未能识别出有效列，请检查格式');
                return;
            }
            message.success(`成功识别 ${result.items.length} 列`);
            onNext(result.items, result.headers);
        } catch (e) {
            console.error(e);
            message.error('解析出错');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                <div className="mb-4 flex items-center justify-between">
                    <div className="font-semibold text-gray-700 flex items-center gap-2 text-lg">
                        数据录入
                        <Tooltip title="支持 Excel 3列复制 (表头/忽略/字段) 或 TypeScript Interface 定义">
                            <InfoCircleOutlined className="text-gray-400 cursor-help text-sm" />
                        </Tooltip>
                    </div>
                    <div className="text-xs text-gray-400">
                        自动识别 TS Interface 或 Excel 粘贴
                    </div>
                </div>

                <TextArea
                    rows={12}
                    placeholder="在此粘贴 Excel 数据 (例如: 姓名 \t name) 或 TypeScript Interface..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="font-mono text-sm mb-6"
                />

                <div className="flex justify-end">
                    <Button
                        type="primary"
                        icon={<ThunderboltOutlined />}
                        onClick={handleParse}
                        loading={loading}
                        size="large"
                        className="px-8"
                    >
                        开始生成
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default StepInput;
