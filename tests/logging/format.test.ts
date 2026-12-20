import { describe, it, expect } from 'vitest';
import { formatDuration } from '../../src/logging/format';

describe('formatDuration', () => {
	it.each([
		[0, '0ms'],
		[999.9, '999ms'],
		[1250, '1s250ms'],
		[61_005, '1m1s5ms'],
		[3_599_999, '59m59s999ms'],
		[3_600_000, '60m0s0ms'],
		[3_601_001, '60m1s1ms'],
		[7_200_000, '120m0s0ms'],
		[2_147_483_648, '35791m23s648ms']
	])('formats %s ms as %s', (duration, expected) => {
		expect(formatDuration(duration)).toBe(expected);
	});
});
