import Link from 'next/link';

import { Bar } from '@/site/bar';
import { Horizon } from '@/site/horizon';

export default function NotFound() {
  return (
    <div className="about">
      <Horizon />
      <Bar />
      <main>
        <h1>This page isn’t here</h1>
        <p className="about-role">The link may be old, or have a typo in it.</p>
        <div className="about-keys">
          <Link className="key" data-main href="/">
            Go to Rim Light
          </Link>
        </div>
      </main>
    </div>
  );
}
