/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */

import { processManager } from '../runtime/process-manager';
import type { Closable } from '../shared/types';

type ClosableConstructor = new (...args: any[]) => Closable;

/**
 * Decorator to automatically close the instance on process exit.
 * Stage 3 decorator that registers the instance with the process manager after construction.
 * @param value - The constructor of the class to decorate
 * @param _context - The decorator context (unused)
 */
export function closeOnExit<T extends ClosableConstructor>(value: T, _context: ClassDecoratorContext<T>): T {
	// Return a new class that extends the original and registers with processManager
	return class extends value {
		// TypeScript requires the use of any[] for generic mixin constructors
		constructor(...args: any[]) {
			super(...args);
			processManager.addCloseable(this);
		}
	};
}