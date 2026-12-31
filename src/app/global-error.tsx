"use client";

//last resort for errors in the root layout, so it can't use the styles or components of the site
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
    return (
        <html lang="en">
            <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#09090c", color: "#f4f4f5", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
                <title>CryptoDash didn&apos;t load</title>
                <main>
                    <h1 style={{ fontSize: "1.25rem" }}>CryptoDash didn&apos;t load</h1>
                    <p style={{ color: "#b4b4bb" }}>Something went wrong on our side. Try again in a moment.</p>
                    <button type="button" onClick={retry} style={{ padding: "0.6rem 1.2rem", border: 0, borderRadius: 10, background: "#b0a9fd", color: "#110d2c", fontWeight: 600, cursor: "pointer" }}>Try again</button>
                </main>
            </body>
        </html>
    );
}
