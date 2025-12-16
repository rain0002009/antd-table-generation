
import { ConfigProvider, Layout, Typography } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import WizardGenerator from './components/WizardGenerator';
import './App.css'

dayjs.locale('zh-cn');

const { Header, Content, Footer } = Layout;
const { Title } = Typography;

function App() {
	return (
		<ConfigProvider locale={zhCN}>
			<Layout className="min-h-screen flex flex-col">
				<Header className="flex items-center bg-white border-b border-gray-200 px-6 h-16 shadow-sm sticky top-0 z-10">
					<Title level={4} style={{ margin: 0 }}>Antd Table Config Generator</Title>
				</Header>
				<Content className="p-6 bg-gray-50 flex-1">
					<div className="max-w-7xl mx-auto">
						<WizardGenerator />
					</div>
				</Content>
				<Footer className="text-center text-gray-400 py-4 bg-gray-50">
					Antd Table Generator ©{new Date().getFullYear()}
				</Footer>
			</Layout>
		</ConfigProvider>
	);
}

export default App;
