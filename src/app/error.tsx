'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main id="main" className="error-page"><h1>A little pause.</h1><p>We couldn’t load this page. Please try again in a moment.</p><button onClick={reset} className="button">Try again</button></main>;}
