import { AppProps } from 'next/app'
import Head from 'next/head'
import 'styles/main.scss'

const MyApp = ({ Component, pageProps }: AppProps) => (
    <>
        <Head>
            <title>Windows 10 Web</title>
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <meta name="description" content="The Windows 10 desktop experience, rebuilt for the web." />
        </Head>
        <Component {...pageProps} />
    </>
)

export default MyApp
