import dynamic from 'next/dynamic'
import BootScreen from 'components/lock-screen/boot-screen'

const Shell = dynamic(() => import('components/shell'), { ssr: false, loading: () => <BootScreen /> })

const Home = () => <Shell />

export default Home
