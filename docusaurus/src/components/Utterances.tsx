import React, {useEffect, useRef} from 'react';
import {useColorMode} from '@docusaurus/theme-common';

/**
 * Utterances — page comments backed by GitHub Issues.
 * Requires the Utterances GitHub App on KonradKapanowski/docs-as-code-check.
 */
export default function Utterances(): React.ReactElement {
  const {colorMode} = useColorMode();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    el.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://utteranc.es/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('repo', 'KonradKapanowski/docs-as-code-check');
    script.setAttribute('issue-term', 'pathname');
    script.setAttribute('label', 'docs-comments');
    script.setAttribute(
      'theme',
      colorMode === 'dark' ? 'github-dark' : 'github-light',
    );
    el.appendChild(script);
  }, [colorMode]);

  return (
    <section style={{marginTop: '2.5rem'}}>
      <h2>Comments (Utterances)</h2>
      <p style={{opacity: 0.8, fontSize: '0.9em'}}>
        Powered by <strong>Utterances</strong> — GitHub Issues on{' '}
        <code>KonradKapanowski/docs-as-code-check</code>. Sign in with GitHub to
        comment.
      </p>
      <div ref={containerRef} />
    </section>
  );
}
