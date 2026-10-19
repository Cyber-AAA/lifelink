import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />

        {/* Lufga-Style Geometric Display & Body Fonts: Plus Jakarta Sans & Outfit */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />

        <ScrollViewStyleReset />

        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body {
                margin: 0;
                padding: 0;
                width: 100%;
                min-height: 100%;
                background-color: #14050A;
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                -webkit-font-smoothing: antialiased;
                -moz-osx-font-smoothing: grayscale;
                overflow-x: hidden;
              }

              #root {
                display: flex;
                width: 100%;
                min-height: 100%;
                flex-direction: column;
                background-color: #14050A;
              }

              /* Full fluid width on mobile screens */
              @media (max-width: 500px) {
                #root {
                  width: 100vw !important;
                  max-width: 100vw !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  background-color: #18060B !important;
                }
              }

              /* Desktop view frame */
              @media (min-width: 501px) {
                body {
                  background-color: #0E0307;
                }
                #root {
                  align-items: center;
                  justify-content: flex-start;
                  padding: 20px 0;
                  background-color: #0E0307;
                }
                #root > div {
                  width: 100% !important;
                  max-width: 420px !important;
                  min-height: 90vh !important;
                  background-color: #18060B !important;
                  border-radius: 36px !important;
                  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.6) !important;
                  overflow-x: hidden !important;
                  overflow-y: auto !important;
                  border: 1.5px solid #36141F !important;
                }
              }

              * {
                box-sizing: border-box;
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
              }

              h1, h2, h3, .brand-title {
                font-family: 'Outfit', sans-serif !important;
              }

              input, button, select, textarea {
                font-family: 'Plus Jakarta Sans', sans-serif !important;
              }
              input:focus {
                outline: none !important;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
