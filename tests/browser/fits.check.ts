import { inWindows, test } from './check';
import { allShows, endsAtTheFooter, takeTurns } from './walk';
import { EVERY, TOO_SHORT } from './windows';

inWindows(EVERY, (_, name) => {
  test('every part can be read', async ({ landing, page, report }) => {
    await landing.open();
    if (await landing.stacked()) {
      await report('the landing', !TOO_SHORT.includes(name) && 'scenes do not hold here, though the window is tall enough');
      await allShows(page, report);
    } else await takeTurns(landing, page, report);
    await endsAtTheFooter(landing, page, report);
  });
});

inWindows(['1440x900'], () => {
  test.use({ reducedMotion: 'reduce' });
  test('every part can be read with reduced motion', async ({ landing, page, report }) => {
    await landing.open();
    await report('the landing', !(await landing.stacked()) && 'the page still moves, though the visitor asked for less motion');
    await allShows(page, report);
    await endsAtTheFooter(landing, page, report);
  });
});
