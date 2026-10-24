import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />

        {/* Original Clean Typography: Plus Jakarta Sans */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap"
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
                background-color: #F9FAFB;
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
                background-color: #F9FAFB;
              }

              /* Full fluid width on mobile screens */
              @media (max-width: 500px) {
                #root {
                  width: 100vw !important;
                  max-width: 100vw !important;
                  margin: 0 !important;
                  padding: 0 !important;
                }
              }

              /* Desktop view frame */
              @media (min-width: 501px) {
                body {
                  background-color: #E5E7EB;
                }
                #root {
                  align-items: center;
                  justify-content: flex-start;
                  padding: 20px 0;
                  background-color: #E5E7EB;
                }
                #root > div {
                  width: 100% !important;
                  max-width: 420px !important;
                  min-height: 90vh !important;
                  background-color: #F9FAFB !important;
                  border-radius: 36px !important;
                  box-shadow: 0 25px 60px rgba(185, 28, 28, 0.12) !important;
                  overflow-x: hidden !important;
                  overflow-y: auto !important;
                  border: 1.5px solid #E5E7EB !important;
                }
              }

              /* Force Plus Jakarta Sans across all elements on Web (Matches Image 1) */
              *, *::before, *::after, html, body, #root, div, span, p, a, input, button, select, textarea, [class*="r-"], [dir="auto"] {
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
                -webkit-font-smoothing: antialiased !important;
                -moz-osx-font-smoothing: grayscale !important;
                text-rendering: optimizeLegibility !important;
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
