import Link from 'next/link';

import { RimLight } from '@/light/rim-light';
import { Bar } from '@/site/bar';
import { AUTHOR, shareMeta } from '@/site/site';

export const metadata = shareMeta(
  'About Rim Light',
  `Designed and built by ${AUTHOR.name}, product designer and design engineer.`,
  '/about',
);

export default function Page() {
  return (
    <div className="about">
      <Bar page="about" />
      <main>
        <h1>{AUTHOR.name}</h1>
        <p className="about-role">Product designer and design engineer</p>
        <div className="about-words">
          <p>
            Rim Light started with a picture of a white ring, sharp at the top and blurred at the bottom. I wanted to
            know how to make one.
          </p>
          <p>
            A single blur can’t do it, because the blur has to change as it goes round the ring. So I built a tool that
            draws it and <Link href="/#made">shows each step</Link>. The first version only made rings. Now there are
            eight shapes, and a button that surprises you.
          </p>
          <p>
            The look comes from <a href="https://agentsparts.com">Agent Parts</a>, my free UI components for
            human-in-the-loop AI. I also made <a href="https://filtersui.com">FiltersUI</a>, filters for search pages.
          </p>
        </div>
        <div className="about-keys">
          <a className="key" data-main href={AUTHOR.url}>
            Visit eugenesanu.com
          </a>
          <a className="key" href={`${AUTHOR.url}/contact/`}>
            Get in touch
          </a>
        </div>
      </main>
      {/* A planet's edge along the bottom of the page. */}
      <div className="about-art">
        <RimLight
          width={5200}
          height={3000}
          y={1600}
          tilt={0}
          line={7}
          blur={60}
          soft={315}
          halo={85}
          tint={78}
          grain={0}
          top="#121212"
          bottom="#121212"
          glow="#ff8a7e"
          rim="#f2f2f2"
        />
      </div>
    </div>
  );
}
