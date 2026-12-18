import { Metadata } from 'next';
import Script from 'next/script';

export const metadata: Metadata = {
    referrer: 'no-referrer',
};

export default function PlayerLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            {children}
            <Script
                id="google-cast-sdk"
                src="https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1"
                strategy="afterInteractive"
            />
        </>
    );
}
