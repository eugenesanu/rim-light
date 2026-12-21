import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Mark } from '@/site/mark';
import { Studio } from '@/site/studio';

/** The React tab shows the very file this site draws with, so what people copy is what they saw. */
const source = readFileSync(join(process.cwd(), 'src/light/rim-light.tsx'), 'utf8');

export default function Page() {
  return (
    <>
      <header className="bar">
        <span className="brand">
          <Mark />
          Rim Light
        </span>
        <a className="key" href="#made">
          How it’s made
        </a>
      </header>
      <main>
        <Studio source={source} />
      </main>
      <footer className="foot">
        <Mark />
        <p>
          By <a href="https://eugenesanu.com">Eugen Eşanu</a>, in the look of{' '}
          <a href="https://agentsparts.com">Agent Parts</a>
        </p>
      </footer>
    </>
  );
}
