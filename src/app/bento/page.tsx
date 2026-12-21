import { BentoList } from '@/bento/list';
import { Bar, Foot } from '@/site/bar';
import { shareMeta } from '@/site/site';

import '@/bento/boards.css';

export const metadata = shareMeta(
  'Bento grids, Rim Light',
  'Bento grids made of eight glowing shapes. Open any tile in the generator, or copy a whole grid as React.',
  '/bento',
);

export default function Page() {
  return (
    <>
      <Bar page="bento" />
      <main className="bento">
        <div className="bento-head">
          <h1>Bento grids</h1>
          <p>Eight shapes and their rims. Press a tile to change it in the generator, or copy a whole grid as React.</p>
        </div>
        <BentoList />
      </main>
      <Foot />
    </>
  );
}
