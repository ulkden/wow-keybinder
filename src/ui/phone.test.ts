import { expect, it } from 'vitest';
import { isPhone } from './phone.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)';
const CHROME = `${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`;
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';

it.each([
  ['Safari on an iPhone', `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`, 320, true],
  ['Firefox on an iPhone', `${IPHONE} FxiOS/146.0 Mobile/15E148 Safari/605.1.15`, 430, true],
  ['Chrome on Android', CHROME, 412, true],
  ['Chrome on Android, the largest phone', CHROME, 599, true],
  ['Firefox on Android', 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0', 412, true],
  ['an open foldable, the smallest', CHROME, 600, false],
  ['an open foldable', CHROME, 700, false],
  ['a small Android tablet', `${ANDROID} Chrome/143.0.0.0 Safari/537.36`, 590, false],
  ['an Android tablet', `${ANDROID} Chrome/143.0.0.0 Safari/537.36`, 800, false],
  ['an iPad', `${IPHONE.replace('iPhone;', 'iPad;')} Mobile/15E148 Safari/604.1`, 744, false],
  ['an iPad that says Mac', `${MAC} Version/18.5 Safari/605.1.15`, 744, false],
  ['Windows, zoomed', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0', 320, false],
  ['a Mac, zoomed', `${MAC} Version/18.5 Safari/605.1.15`, 320, false],
  ['Linux, zoomed', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/143.0.0.0', 320, false],
  ['a browser that says nothing', '', 390, false],
])('%s', (_, userAgent, shorterSide, phone) => {
  expect(isPhone(userAgent, shorterSide)).toBe(phone);
});
