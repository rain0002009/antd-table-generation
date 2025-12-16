
import React, { useState } from 'react';
import { Steps } from 'antd';
import { FormOutlined, SettingOutlined, EyeOutlined } from '@ant-design/icons';
import StepInput from './StepInput';
import StepProcess from './StepProcess';
import StepResult from './StepResult';
import { ColumnItem } from '../utils/parser';

const WizardGenerator: React.FC = () => {
    const [current, setCurrent] = useState(0);
    const [items, setItems] = useState<ColumnItem[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);

    const next = () => {
        setCurrent(current + 1);
    };

    const prev = () => {
        setCurrent(current - 1);
    };

    const handleInputComplete = (newItems: ColumnItem[], newHeaders?: string[]) => {
        setItems(newItems);
        setHeaders(newHeaders || []);
        setCurrent(1);
    };

    const handleStepChange = (value: number) => {
        if (value > 0 && items.length === 0) {
            return;
        }
        setCurrent(value);
    };

    const steps = [
        {
            title: '数据输入',
            icon: <FormOutlined />,
        },
        {
            title: '数据处理',
            icon: <SettingOutlined />,
        },
        {
            title: '预览与代码',
            icon: <EyeOutlined />,
        },
    ];

    return (
        <div className="space-y-8">
            <Steps
                current={current}
                items={steps}
                onChange={handleStepChange}
                className="max-w-3xl mx-auto cursor-pointer"
            />

            <div className="mt-8">
                {current === 0 && <StepInput onNext={handleInputComplete} />}
                {current === 1 && (
                    <StepProcess
                        items={items}
                        setItems={setItems}
                        headers={headers}
                        onNext={next}
                        onPrev={prev}
                    />
                )}
                {current === 2 && (
                    <StepResult
                        items={items}
                        onPrev={prev}
                    />
                )}
            </div>
        </div>
    );
};

export default WizardGenerator;
